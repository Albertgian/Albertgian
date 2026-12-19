#!/usr/bin/env bash
# ONE COMMAND: builds the whole episode from source.
#   bash scripts/render.sh            (resumable: finished film chunks are kept)
#   VOICES=1 bash scripts/render.sh   (also re-synthesise the dialogue with the TTS model)
# Outputs in deliverables/.
set -euo pipefail
cd "$(dirname "$0")/.."
NAME=Myth_or_Real_EP03; D=deliverables; mkdir -p $D out/film out/stills
step() { echo; echo "== $(date +%T) $*"; }

if [ "${VOICES:-0}" = 1 ] || [ ! -f src/data/dialogue.json ]; then step "dialogue (Kokoro English)"; .venv/bin/python tools/voices_en.py; fi
step "music + sfx + dialogue mix (-14 LUFS / -1 dBTP)"; .venv/bin/python tools/mix.py
step "bundle"; rm -rf out/bundle; npx remotion bundle --out-dir=out/bundle >/dev/null
step "3D film (chunked)"; bash scripts/render_film.sh
step "caption layer"; [ -s out/film/captions.mov ] || npx remotion render out/bundle CaptionLayer out/film/captions.mov \
	--codec=prores --prores-profile=4444 --image-format=png --pixel-format=yuva444p10le --muted --log=error
step "encode"
ENC=(-c:v libx264 -preset slow -crf 17 -profile:v high -pix_fmt yuv420p -r 30 -fps_mode cfr -g 60 -bf 2
     -color_primaries bt709 -color_trc bt709 -colorspace bt709 -c:a aac -b:a 256k -ar 48000 -ac 2 -movflags +faststart -t 60)
ffmpeg -loglevel error -y -i out/film/clean_master.mp4 -i public/mix.wav -map 0:v -map 1:a "${ENC[@]}" $D/${NAME}_Clean.mp4
ffmpeg -loglevel error -y -i out/film/clean_master.mp4 -i out/film/captions.mov -i public/mix.wav \
	-filter_complex "[0:v][1:v]overlay=0:0:format=auto,format=yuv420p[v]" -map "[v]" -map 2:a "${ENC[@]}" $D/${NAME}_Final.mp4
step "subtitles + stills"
node scripts/export_srt.mjs $D/${NAME}_English.srt
npx remotion still out/bundle Thumbnail $D/${NAME}_Thumbnail.png --log=error
npx remotion still out/bundle CharSheet $D/Character_Reference_Sheet.png --log=error
npx remotion still out/bundle EnvRef $D/Environment_Reference.png --log=error
step "verify"; bash scripts/verify.sh

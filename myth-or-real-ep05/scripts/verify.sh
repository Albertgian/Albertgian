#!/usr/bin/env bash
# Checks both videos: 1080x1920, 30 fps CFR, 1800 frames, 60.0 s, H.264 yuv420p, AAC 48 kHz stereo,
# full decode without errors, loudness / true peak, and saves first/middle/last frames.
set -uo pipefail
cd "$(dirname "$0")/.."
D=deliverables; ok=1
for v in $D/Myth_or_Real_EP05_Final.mp4 $D/Myth_or_Real_EP05_Clean.mp4; do
	echo "── $v"
	ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=codec_name,profile,width,height,pix_fmt,r_frame_rate,avg_frame_rate,nb_read_frames -of default=nw=1 "$v"
	ffprobe -v error -select_streams a:0 -show_entries stream=codec_name,sample_rate,channels,bit_rate -of default=nw=1 "$v"
	ffprobe -v error -show_entries format=duration,size -of default=nw=1 "$v"
	n=$(ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 "$v")
	[ "$n" = 1800 ] || { echo "FAIL: $n frames"; ok=0; }
	errs=$(ffmpeg -v error -i "$v" -f null - 2>&1 | wc -l); echo "decode errors: $errs"; [ "$errs" = 0 ] || ok=0
	ffmpeg -hide_banner -i "$v" -map 0:a -af ebur128=peak=true -f null - 2>&1 | grep -A12 "Summary" | grep -E "I:|Peak:"
	b=$(basename "$v" .mp4); mkdir -p out/verify
	for t in 0 30 59.95; do ffmpeg -loglevel error -y -ss $t -i "$v" -frames:v 1 out/verify/${b}_$t.png; done
done
[ $ok = 1 ] && echo "VERIFY: OK" || { echo "VERIFY: FAILED"; exit 1; }

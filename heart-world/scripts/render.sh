#!/bin/bash
# Render in resumable 150-frame chunks, join them and add the audio mix.
cd "$(dirname "$0")/.."
mkdir -p out/chunks
for i in $(seq 0 11); do
  S=$((i*150)); E=$((S+149)); f=out/chunks/c$(printf %02d $i).mp4
  if [ ! -s $f ]; then
    npx remotion render Main $f.tmp.mp4 --frames=$S-$E --concurrency=${CONCURRENCY:-4} --crf=17 --muted > out/chunks/log$i.txt 2>&1 && mv $f.tmp.mp4 $f || { echo "CHUNK $i FAILED"; tail -15 out/chunks/log$i.txt; exit 1; }
  fi
  echo "chunk $i done $(date +%T)"
done
for f in out/chunks/c*.mp4; do echo "file '$(basename $f)'"; done > out/chunks/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/chunks/list.txt -i public/mix.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart out/heart-world.mp4 && echo "FINAL DONE"

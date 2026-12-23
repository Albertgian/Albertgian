#!/bin/bash
# Resumable chunked render, then join and add audio.
cd "$(dirname "$0")/.."
mkdir -p out/chunks
S=0; STEP=150; TOTAL=1500; i=0
while [ $S -lt $TOTAL ]; do
  E=$((S+STEP-1)); [ $E -ge $TOTAL ] && E=$((TOTAL-1))
  f=out/chunks/c$(printf %02d $i).mp4
  if [ ! -s $f ]; then
    npx remotion render Main $f.tmp.mp4 --frames=$S-$E --concurrency=4 --crf=17 --muted > out/chunks/log$i.txt 2>&1 && mv $f.tmp.mp4 $f || { echo "CHUNK $i FAILED"; tail -15 out/chunks/log$i.txt; exit 1; }
  fi
  echo "chunk $i done ($S-$E)"
  S=$((E+1)); i=$((i+1))
done
ls out/chunks/c*.mp4 | sort | sed "s|^out/chunks/|file '|;s|$|'|" > out/chunks/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/chunks/list.txt -i public/mix.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1:LRA=11 -c:a aac -ar 44100 -b:a 256k -t 50 -movflags +faststart out/shadow-moves-first.mp4 && echo "FINAL DONE"

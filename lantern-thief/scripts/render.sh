#!/bin/bash
# Resumable chunked render, then join and add audio.
cd "$(dirname "$0")/.."
mkdir -p out/$1
DUR=$(python3 -c "import json,math;print(math.ceil(json.load(open('src/$1.json'))['duration']+(6 if '$1'=='Story' else 3)))")
S=0; STEP=150; TOTAL=$((DUR*30)); i=0
while [ $S -lt $TOTAL ]; do
  E=$((S+STEP-1)); [ $E -ge $TOTAL ] && E=$((TOTAL-1))
  f=out/$1/c$(printf %02d $i).mp4
  if [ ! -s $f ]; then
    npx remotion render $1 $f.tmp.mp4 --frames=$S-$E --concurrency=3 --timeout=180000 --crf=17 --muted > out/$1/log$i.txt 2>&1 && mv $f.tmp.mp4 $f || { echo "CHUNK $i FAILED"; tail -15 out/$1/log$i.txt; exit 1; }
  fi
  echo "chunk $i done ($S-$E)"
  S=$((E+1)); i=$((i+1))
done
ls out/$1/c*.mp4 | sort | sed "s|^out/$1/|file '|;s|$|'|" > out/$1/list.txt
ffmpeg -v error -y -f concat -safe 0 -i out/$1/list.txt -i public/$1-mix.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1:LRA=11 -c:a aac -ar 44100 -b:a 256k -t $DUR -movflags +faststart out/$1.mp4 && echo "FINAL DONE"

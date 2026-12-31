#!/bin/bash
# Render in resumable 150-frame chunks, join them and add the audio mix.
cd "$(dirname "$0")/.."
EP=${1:-}
OUT=out/chunks$EP
NAME=heart-world; [ "$EP" = 2 ] && NAME=who-is-summer; [ "$EP" = 3 ] && NAME=something-is-eating-lolo; [ "$EP" = 4 ] && NAME=why-did-lolo-stop; [ "$EP" = 5 ] && NAME=the-door-in-the-ice; [ "$EP" = 6 ] && NAME=the-match-seller; [ "$EP" = 7 ] && NAME=the-memory-price; [ "$EP" = 8 ] && NAME=the-air-seller; [ "$EP" = 9 ] && NAME=the-last-balloon; [ "$EP" = 10 ] && NAME=the-rain-thief; [ "$EP" = 11 ] && NAME=the-last-number; [ "$EP" = 12 ] && NAME=the-flower-liar; [ "$EP" = 13 ] && NAME=the-shadow-that-runs-ahead; [ "$EP" = 14 ] && NAME=the-button-under-his-pillow; [ "$EP" = 15 ] && NAME=the-boy-with-no-power; [ "$EP" = 16 ] && NAME=the-boy-with-no-dragon; [ "$EP" = 17 ] && NAME=never-wake-her; [ "$EP" = 18 ] && NAME=never-stop-the-train; [ "$EP" = 19 ] && NAME=the-girl-in-stone; [ "$EP" = 20 ] && NAME=never-stop-walking; [ "$EP" = 21 ] && NAME=the-mountain-man
mkdir -p $OUT
for i in $(seq 0 11); do
  S=$((i*150)); E=$((S+149)); f=$OUT/c$(printf %02d $i).mp4
  if [ ! -s $f ]; then
    npx remotion render Main$EP $f.tmp.mp4 --frames=$S-$E --concurrency=${CONCURRENCY:-4} --crf=17 --muted > $OUT/log$i.txt 2>&1 && mv $f.tmp.mp4 $f || { echo "CHUNK $i FAILED"; tail -15 $OUT/log$i.txt; exit 1; }
  fi
  echo "chunk $i done $(date +%T)"
done
for f in $OUT/c*.mp4; do echo "file '$(basename $f)'"; done > $OUT/list.txt
ffmpeg -v error -y -f concat -safe 0 -i $OUT/list.txt -i public/mix$EP.wav -map 0:v -map 1:a -c:v copy -af loudnorm=I=-14:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k -shortest -movflags +faststart out/$NAME.mp4 && echo "FINAL DONE"

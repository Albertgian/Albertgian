#!/usr/bin/env bash
# Renders the 3D film (no captions) in resumable 150-frame chunks, then joins them.
# Output: out/film/clean_master.mp4 (high-quality intermediate, CRF 8).
set -euo pipefail
cd "$(dirname "$0")/.."
CONC=${CONC:-4}; CHUNK=${CHUNK:-150}; TOTAL=1800
mkdir -p out/film/chunks
[ -d out/bundle ] || npx remotion bundle --out-dir=out/bundle
for ((s=0; s<TOTAL; s+=CHUNK)); do
	e=$((s+CHUNK-1)); n=$(printf "out/film/chunks/c%04d.mp4" $s)
	[ -s "$n" ] && { echo "skip $n"; continue; }
	echo "[$(date +%T)] frames $s-$e"
	npx remotion render out/bundle Clean "$n.tmp.mp4" --frames=$s-$e --concurrency=$CONC --muted --crf=8 --x264-preset=medium --log=error
	mv "$n.tmp.mp4" "$n"
done
ls out/film/chunks/c*.mp4 | sed "s/^/file '..\//; s/out\/film\///; s/$/'/" > out/film/list.txt
(cd out/film && sed -i "s#file '../chunks#file 'chunks#" list.txt && ffmpeg -loglevel error -y -f concat -safe 0 -i list.txt -c copy clean_master.mp4)
echo "done: out/film/clean_master.mp4"

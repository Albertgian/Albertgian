#!/bin/bash
# usage: scripts/sheet.sh out.png "Comp frame" "Comp frame" ...
out=$1; shift
files=()
for a in "$@"; do set -- $a; f=out/check/$1-$2.png; npx remotion still $1 $f --frame=$2 --scale=0.5 2>&1 | grep -i -A5 "error" ; files+=($f); done
python3 -c "
import sys
from PIL import Image
ims=[Image.open(f) for f in sys.argv[2:]]
o=Image.new('RGB',(sum(i.width for i in ims),ims[0].height))
x=0
for i in ims: o.paste(i,(x,0)); x+=i.width
o.save(sys.argv[1])" $out "${files[@]}"

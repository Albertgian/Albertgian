"""usage: python3 scripts/sheet.py out.png frame frame ...  (contact sheet of stills)"""
import subprocess, sys, os
from PIL import Image
comp, out, frames = sys.argv[1], sys.argv[2], [int(x) for x in sys.argv[3:]]
subprocess.run(['npx', 'remotion', 'bundle', 'src/index.ts', '--out-dir=out/bundle', '--log=error'], check=True)
ims = []
for f in frames:
    p = f'out/check/{comp}-{f}.png'
    r = subprocess.run(['npx', 'remotion', 'still', 'out/bundle', comp, p, f'--frame={f}', '--scale=0.3', '--log=error'], capture_output=True, text=True)
    if r.returncode: sys.exit(r.stdout[-3000:] + r.stderr[-3000:])
    ims.append(Image.open(p))
cols = 5; w, h = ims[0].size
sheet = Image.new('RGB', (w * cols, h * ((len(ims) + cols - 1) // cols)))
for i, im in enumerate(ims): sheet.paste(im, ((i % cols) * w, (i // cols) * h))
sheet.save(out)

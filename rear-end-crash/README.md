# The Rear-End Crash That Happened in Reverse

60-second-style vertical (1080×1920, 30 fps) 3D stickman mystery, built with Remotion + three.js.
No image files: stickmen, cars, houses, sky, textures and all sounds are generated in code.

- `src/characters/Stickman.tsx` reusable stickman: round head, black eyes/mouth, thin limbs, colored shirt / hoodie / jacket, 5 faces (`calm`, `angry`, `scared`, `happy`, `smug`), poseable arms/legs/head.
- `src/vehicles/Car.tsx` glossy clear-coat sedan (any color), opening driver door, brake + white reverse lights, dent, interior (dash clock, keys, mirror, dashcam).
- `src/world/` sky with sun glow, clouds, distant hills, warm sun with soft shadows, intersection suburb, parking lot, night street with string lights.
- `src/scenes/` the 12 scenes; `src/Main.tsx` assembles them with whip/rewind/flash transitions, captions and audio.
- `scripts/cut.py` silence cutter, `scripts/tr.py` word alignment, `scripts/mix.py` music + SFX + voice mix.
- `TIMINGS.md` start/end of every voice-over line.

```bash
npm install
npx remotion studio                      # preview
npx remotion still TestFrame out/test.png # faces + cars test frame
npx remotion render Main out/rear-end-crash.mp4
```
In a GPU-less machine Remotion uses software WebGL (`swangle`, set in `remotion.config.ts`).

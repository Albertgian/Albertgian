# Lighter Than Lies

50 s vertical story (1080x1920, 30 fps), procedural 3D in Remotion + three.js.

"In this world, every lie makes you lighter." Voice: Kokoro-82M `af_heart`
(a stock voice); music and SFX are synthesized in `scripts/mix.py`.

```bash
npm ci
python scripts/voice.py <kokoro_model_dir>   # public/Story-vo.wav + src/Story.json
python scripts/mix.py                        # public/Story-mix.wav
npm run render                               # out/Story.mp4
```

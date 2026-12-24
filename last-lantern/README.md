# The Last Lantern

54 s vertical story (1080x1920, 30 fps), procedural 3D in Remotion + three.js with
HDR bloom, mirror reflections and a film grade.

"In this world, your soul lives in a lantern." Five maps: rain city, red desert,
frozen sea, glow forest, sky temple. Voice: Kokoro-82M `af_heart` (a stock voice);
score, ambience and SFX are synthesized in `scripts/mix.py`.

```bash
npm ci
python scripts/voice.py <kokoro_model_dir>   # public/Story-vo.wav + src/Story.json
python scripts/mix.py                        # public/Story-mix.wav
npm run render                               # out/Story.mp4
```

# The Letter

51 s vertical story (1080x1920, 30 fps), procedural 3D in Remotion + three.js.

"In this world, you get one letter from your future self. Mine said, kill him."
Maps: clock town, train over wheat fields, drowned city, snow gates, inside the
great clock, cracking sky. Audio is voice only (Kokoro-82M `af_heart`, a stock voice).

```bash
npm ci
python scripts/voice.py <kokoro_model_dir>   # public/Story-vo.wav + src/Story.json
python scripts/mix.py                        # public/Story-mix.wav
npm run render                               # out/Story.mp4
```

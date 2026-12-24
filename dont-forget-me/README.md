# Don't Forget My Name

58 s vertical story (1080x1920, 30 fps), procedural 3D in Remotion + three.js.

"In this world, when everyone forgets you, you turn to glass."
Maps: snow cottage, the window room, neon memory market, dead carnival, endless
library, aurora lake. Audio is voice only (Kokoro-82M `af_heart`, a stock voice).

```bash
npm ci
python scripts/voice.py <kokoro_model_dir>   # public/Story-vo.wav + src/Story.json
python scripts/mix.py                        # public/Story-mix.wav
npm run render                               # out/Story.mp4
```

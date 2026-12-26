# The Sky Forgot How to Cry

A 52 s vertical "In this world..." story (Remotion + three.js). In this world it only rains when someone cries.

Voice-over is Kokoro-82M run offline. The music bed is the owner's own file, `assets/music.wav`, which is not committed.

```bash
npm install
python3 scripts/voice.py <kokoro_model_dir>
python3 scripts/mix.py
./scripts/render.sh Story
```

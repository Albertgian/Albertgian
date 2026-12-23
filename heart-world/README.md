# Inside the Ice Giant

60-second vertical (1080×1920, 30 fps) blocky 3D story, built with Remotion + three.js.
It continues the "village on the back of an ice giant" story. Every model, painting and sound is
generated in code; the narrator is Kokoro TTS (`af_heart`).

**Twist:** the narrator is the snow child Lolo has kept cold for two hundred years.

- `scripts/script.json` the 16 voice lines.
- `scripts/tts.py` Kokoro voice-over and word timings (`src/timeline.json`).
- `scripts/mix.py` music, sound effects and voice mix.
- `src/Scene.tsx` one shot per line, lighting moods; `src/worlds.tsx`, `src/characters.tsx` models.
- `src/PostFX.tsx` bloom, light shafts, depth of field, colour grade.

```bash
npm install
python scripts/tts.py kokoro-v1.0.onnx voices-v1.0.bin   # needs kokoro-onnx faster-whisper soundfile scipy
python scripts/mix.py
./scripts/render.sh                                      # out/heart-world.mp4
```

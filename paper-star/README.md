# The Red Paper Star

A 52-second vertical (1080x1920, 30 fps) story animation: "In this world, the Earth is dying, and someone has to find us a new one."

```bash
npm install
python scripts/voice.py <kokoro_model_dir>   # voice-over + word timings
python scripts/mix.py                        # voice + your own assets/music.wav (not committed) + synthesized effects
./scripts/render.sh Story                    # resumable render to out/Story.mp4
```

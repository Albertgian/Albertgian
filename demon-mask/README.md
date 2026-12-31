# The Demon's Mask

A 45-second vertical (1080x1920, 30 fps) story animation: "In this world, if you hate someone long enough, you turn into them."

```bash
npm install
python scripts/voice.py <kokoro_model_dir>   # voice-over + word timings
python scripts/mix.py                        # voice + your own assets/music.wav (not committed) + synthesized effects
./scripts/render.sh Story                    # resumable render to out/Story.mp4
```

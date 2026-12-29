# The Lantern Thief

"In this world, your life is a lantern in the sky." Two cuts of one story:

- `Story`: the full story, 1920x1080 (YouTube)
- `Short`: the teaser with a cliffhanger, 1080x1920 (YouTube Shorts)

Narration was generated with ElevenLabs (`assets/el/`); the script of record is in `scripts/voice.py`.

```bash
npm install
python scripts/voice_el.py         # cut the narration into lines and time the words
python scripts/mix.py Story        # narration + your own assets/music.wav (not committed) + synthesized effects
./scripts/render.sh Story          # resumable render to out/Story.mp4 (same for Short)
```

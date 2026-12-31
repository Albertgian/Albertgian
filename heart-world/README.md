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

## More stories from the same world

| # | Title | Twist | Output |
|---|-------|-------|--------|
| 2 | Who Is Summer? | Summer is Lolo's wife, the giant he forgot was behind him. | `out/who-is-summer.mp4` |
| 3 | Something Is Eating Lolo | The monster was the villagers, buying Grandma's halo-halo. | `out/something-is-eating-lolo.mp4` |
| 4 | Why Did Lolo Stop? | He waits for a tiny giant, while a far bigger one waits for him. | `out/why-did-lolo-stop.mp4` |
| 5 | The Door in the Ice (part 1) | The one waiting inside the giant is the narrator, grown old. Cliffhanger. | `out/the-door-in-the-ice.mp4` |
| 6 | The Match Seller (Kokoro `am_adam`, faster) | The new mayor is only the new person to blame. | `out/the-match-seller.mp4` |
| 7 | The Memory Price (neon city, `am_adam`) | The noodle lady was the narrator's mom. | `out/the-memory-price.mp4` |
| 8 | The Air Seller (under the sea, `am_adam`, voice only) | The narrator took the Keeper's job. | `out/the-air-seller.mp4` |
| 9 | The Last Balloon (sky islands, recorded ElevenLabs voice) | Falling is not dying; the balloon seller says it is. | `out/the-last-balloon.mp4` |
| 10 | The Rain Thief (desert, recorded ElevenLabs voice) | The cloud follows the cruel, and now it is the narrator's. | `out/the-rain-thief.mp4` |
| 11 | The Last Number (night city, many camera angles) | The only one who remembers is Mom, who no longer knows the narrator's face. | `out/the-last-number.mp4` |
| 12 | The Flower Liar (flower village, `am_adam`) | Dad secretly cut his roses; Mom was lying too; the narrator tells their first lie. | `out/the-flower-liar.mp4` |
| 13 | The Shadow That Runs Ahead (suburb street, `am_adam`) | The fallen shadow was the little brother's; saving him leaves the narrator with no tomorrow. | `out/the-shadow-that-runs-ahead.mp4` |
| 14 | The Button Under His Pillow (park, river, `am_adam`) | The narrator's one rewind was already spent saving them at six; the dog who reached them first still has his own. | `out/the-button-under-his-pillow.mp4` |
| 15 | The Boy With No Power (superhero city, `am_adam`) | Having no power beats the power-eating titan, and inside it is another boy who got nothing. | `out/the-boy-with-no-power.mp4` |
| 16 | The Boy With No Dragon (mountain kingdom, dragons, `am_adam`) | The shell was never empty: the baby inside it was the narrator. | `out/the-boy-with-no-dragon.mp4` |
| 17 | Never Wake Her (a village on a sleeping turtle, `am_adam`) | The wave she was fleeing is alive, and it opens its eyes. | `out/never-wake-her.mp4` |
| 18 | Never Stop the Train (a toy train in a giant bedroom, `am_adam`) | The snow was paint and the train is a toy; stopped, it looks broken to the child. | `out/never-stop-the-train.mp4` |
| 19 | The Girl in Stone (marble city and night forest, `am_adam`) | The forgotten girl was forgotten on purpose; once remembered, she takes every thought. | `out/the-girl-in-stone.mp4` |
| 20 | Never Stop Walking (a sand city and the garden under it, jointed walking avatars, `am_adam`) | The sand never kills; everyone's steps turn the wheels that light the king's tower. | `out/never-stop-walking.mp4` |
| 21 | The Mountain Man (based on the true story of Dashrath Manjhi, scenes dramatised, `am_adam`) | The official road came only after he died. | `out/the-mountain-man.mp4` |

Each has its own script (`scripts/script2.json` to `script16.json`) and shots (`src/ep2.tsx` to `ep15.tsx`).
Pass the episode number to each step: `tts.py <model> <voices> 2`, `mix.py 2`, `render.sh 2`.

Episode 9 uses a recording: `python scripts/el.py public/elevenlabs9.mp3 9` in place of `tts.py`.

Episodes 11 onward mix in `public/music11.wav`, a supplied background track that is not committed. Put it there before running `python scripts/mix.py 11`, `12`, `13`, `14`, `15` or `16`. Episodes 15 and 16 also add impact effects.

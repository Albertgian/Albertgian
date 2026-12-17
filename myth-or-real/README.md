# MYTH OR REAL? — EP01: "Is food still safe if you pick it up within 5 seconds?"

(Original Tagalog title: "Safe pa ba ang pagkain kapag napulot sa loob ng 5 seconds?")

A 60-second vertical (1080×1920, 30 fps, 1800 frames) English animated science short with burned-in English captions (an English SRT is included too).
The first cut was in Tagalog; its script is kept in `tools/script.py` (`LINES_TL`) and `audio/lines_tagalog/`.
The characters are 2D and drawn like a cartoon. They act inside real 3D sets: a Filipino kitchen at 4:30 PM,
a microscopic floor world and a small science lab. Every frame is generated from code in this folder.

## Deliverables (`deliverables/`)

| File | What it is |
|---|---|
| `Myth_or_Real_EP01_Final.mp4` | The finished episode with burned-in captions (H.264 High, CRF 17, yuv420p, AAC 256 kb/s 48 kHz stereo, faststart) |
| `Myth_or_Real_EP01_Clean.mp4` | The same episode without captions (for re-captioning or translation) |
| `Myth_or_Real_EP01_English.srt` | English subtitles, timed from the same cues as the burned-in captions |
| `Myth_or_Real_EP01_Thumbnail.png` | 1080×1920 thumbnail: shocked Kiko, the drumstick, three bacteria, the headline "5 SECONDS ONLY?!" |
| `Character_Reference_Sheet.png` | Kiko and Migs in turnaround views, their expressions, a height comparison, the three bacteria and the colour swatches |
| `Environment_Reference.png` | The kitchen (wide and table views), the micro floor world and the lab, rendered from the production sets |

Verified with ffprobe (`scripts/verify.sh`) for both MP4s:

- Video: 1800 frames, 1080×1920, 30/1 CFR, 60.000 s, H.264 High, yuv420p, `moov` before `mdat` (faststart).
- Decode: a full decode reports 0 errors.
- Audio: AAC 48 kHz stereo. Measured after AAC encoding: integrated −14.0 LUFS, true peak −1.6 dBTP.
  The mix is limited to −1.9 dBTP before encoding to leave headroom for codec overshoot.

## Quick start

```bash
bash scripts/setup.sh      # once: npm packages, headless Chromium, Python venv (installs only into this folder)
bash scripts/render.sh     # ONE command: mix → 3D film → captions → encode → SRT → stills → verify
```

`render.sh` can be resumed. The film renders in 150-frame chunks under `out/film/chunks/`, and chunks that
are already finished are skipped. To render the film again after you change a scene, delete
`out/film/chunks` and `out/film/captions.mov`. Add `VOICES=1` to synthesise the dialogue again with the TTS model (`tools/voices_en.py`).
On a 4-core CPU with no GPU, a full render takes about 2 hours (WebGL runs in software through SwiftShader/ANGLE).

Preview while you edit: `npx remotion studio` (compositions: `Main`, `Clean`, `CaptionLayer`, `Thumbnail`, `EnvRef`, `CharSheet`).

## How it is built (the editable project)

```
src/
  chars/rig.ts          2D character rig: Kiko & Migs (turn angles, IK arms and legs, hands, 18 expressions, visemes, cel shading, rim light)
  chars/bacteria.ts     Boss / Small / Lazy bacteria plus the crowd (moods, cilia, flagella, stopwatch prop)
  engine/Actor.ts       Puts a 2D character into 3D: a camera-facing card, a sun-facing shadow proxy (real cast shadows), contact shadows,
                        a "grip" layer so fingers wrap over 3D props, and re-rasterisation for close-ups
  engine/engine.ts      three.js renderer (ACES tone mapping, PCF soft shadows), camera lens in mm, the three sets
  engine/Film.tsx       Renders each frame. Motion blur comes from averaging sub-frames (used on whip-pans, the fall and the montage)
  world/kitchen.ts      Kitchen set: window wall with a low sun, tiles, counter, fridge, table, pendants, volumetric beams, dust
  world/micro.ts        Microscopic floor: displaced ground with cracks, dust boulders, fibres, droplets, the giant drumstick, transfer particles
  world/lab.ts          Lab stations: food type (cracker vs watermelon), surface (tile / steel / carpet), contact time (clock)
  world/props.ts        Drumstick (breading displacement), crumbs, plate, glass, carrot, pedal bin
  scenes/director.ts    THE EPISODE: 10 scenes, frame-accurate blocking, cameras, acting and FX, all as a function of the frame number
  scenes/kit.ts         Director helpers (dialogue → mouth, pose blending, IK targeting through the camera ray, character lighting)
  overlay/              Captions (keyword highlight), timer, arrows, factor labels, MYTH stamp, title card, disclaimer
  data/dialogue.json    Generated line timings + per-frame mouth openness and visemes
tools/
  script.py             The dialogue script: English lines (LINES_EN, used) and the original Tagalog lines (LINES_TL)
  voices_en.py          English voices (Kokoro) → fit each line to its slot → light shaping → dialogue.json
  voices.py             The original Tagalog voices (MMS-TTS), kept for reference
  seamless_tts.py, audition.py   Tagalog voice auditions (SeamlessM4T v2), kept for reference
  mix.py                Original music and SFX synthesised in code, ducking, loudness normalisation and true-peak limiting
  asr_check.py          Optional check that runs the dialogue back through Whisper
scripts/                setup.sh, render.sh (one command), render_film.sh (chunked), verify.sh, export_srt.mjs
```

### Storyboard → frames

| # | Frames | Beat |
|---|---|---|
| 1 | 0–149 | Kiko eats. The drumstick slips and falls in slow motion, crumbs burst, shock close-up, "FIVE SECONDS RULE!" lunge |
| 2 | 150–299 | Floor-level pickup. Migs walks in and catches his wrist. "You think bacteria have a timer?" Kiko freezes |
| 3 | 300–479 | Macro push into the breading → the micro world. The drumstick lands like a meteor and the bacteria react |
| 4 | 480–689 | Boss, Small (stopwatch) and Lazy. "Do we have an appointment?!" "Grab on now!" The crowd swarms onto the food |
| 5 | 690–929 | Science replay: slow-motion contact, transfer particles, timer, "Can happen in under 1 second!" |
| 6 | 930–1169 | Lab: food type, surface and contact time stations, each with its own label |
| 7 | 1170–1349 | Back in the kitchen. "So... even just one second?" "There's no guarantee it's safe." Sweat, gulp |
| 8 | 1350–1499 | "5-SECOND RULE → MYTH!" stamp. Kiko puts the drumstick in the bin |
| 9 | 1500–1709 | "Bro... what if I already ate it?" "That was the second one." Migs' reaction and the Lazy bacteria's quip |
| 10 | 1710–1799 | Carrot joke, Migs takes off his glasses, "MYTH OR REAL?" title |

## Making the next episode

1. Write the new lines in `tools/script.py` (the `say` text appears in captions, `tts` is the phonetic spelling) and run `VOICES=1 bash scripts/render.sh` once to get timings, or just `.venv/bin/python tools/voices_en.py`.
2. Copy `src/scenes/director.ts` and block the new scenes. Characters, expressions, sets, props and overlays can all be reused.
   Add a set under `src/world/` and register it in `engine.ts`.
3. Edit the music cues and SFX timeline in `tools/mix.py`. Every sound is a time-stamped function call.
4. Run `bash scripts/render.sh`.

## Voices — please read

The English dialogue uses **Kokoro-82M** (`kokoro-onnx`, run locally on the CPU, so no paid API was used). It was picked
as the clearest open English voice model available here. Each character has its own Kokoro voice:

| Character | Kokoro voice | Shaping |
|---|---|---|
| Narrator | `af_heart` | none |
| Kiko | `am_puck` | +1 semitone, slightly faster |
| Migs | `am_michael` | none |
| Boss bacteria | `am_fenrir` | −2.5 semitones (cartoon formants) |
| Small bacteria | `af_bella` | +3 semitones, faster |
| Lazy bacteria | `am_echo` | −1 semitone, slower |

Lines that would run into the next one are sped up a little (the most is 1.2×). A Whisper round-trip transcribed all
19 lines correctly apart from punctuation (for example "MYTH!" came back as "Myths.").

These are **synthetic voices, not professional voice acting**. For release, you can replace `audio/lines/*.wav` with
recorded takes (same file names) and re-run the timing step. `Recording_Script.md` has the lines, slots and directions.

**Licence:** Kokoro-82M is released under **Apache-2.0**, so the generated lines can be used commercially.
(The earlier Tagalog voices, MMS-TTS and SeamlessM4T, are CC-BY-NC 4.0, non-commercial.)

Music and sound effects are synthesised by `tools/mix.py` (no samples or libraries). They are original to this project.
Fonts: Poppins (SIL Open Font License).

## Science (what the episode claims, and the source)

Miranda, R. C. & Schaffner, D. W. (2016). *Longer Contact Times Increase Cross-Contamination of Enterobacter aerogenes
from Surfaces to Food.* Applied and Environmental Microbiology 82(21). Rutgers University.

- Bacteria can transfer in **less than 1 second** (the shortest contact time tested). → Scene 5, "Can happen in under 1 second!"
- Transfer depends on **the food** (moist watermelon picked up the most, gummy candy the least), **the surface**
  (carpet transferred less than tile or stainless steel) and **contact time** (longer contact → more transfer). → Scene 6
- The episode does **not** say that every dropped food will make you sick, that dry food is safe, or that Kiko will get sick.
  The verdict is: the five-second rule is a myth, and food dropped on a dirty floor is safer thrown away.
- No percentages are quoted. The bacteria are comedic visual metaphors, and an on-screen note says so
  ("Illustration only — real bacteria don't talk").

Script note: the final line is the English version of "nakakalinaw ba ng mata" ("do carrots really make your eyesight better?").
The brief spelled it "nakakalino"; the Tagalog script uses the corrected "nakakalinaw".

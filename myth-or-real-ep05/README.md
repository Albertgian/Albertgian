# MYTH OR REAL? — EP05: "Does cracking your knuckles cause arthritis?"

A 60-second vertical (1080×1920, 30 fps, 1800 frames) English animated science short with burned-in English captions
(an English SRT is included too). Same series, characters and engine as EP01–EP04; this folder is a self-contained
copy, so the earlier episodes are not touched. Kiko and Migs are 2D cartoon characters acting inside 3D sets: a new
**outdoor basketball court at golden hour** (low sun with long real-time shadows, chain-link fences, swaying trees,
a glass backboard with a moving net, birds, dust motes, falling leaves, court lights that blink on at dusk) and a new
**inside-the-knuckle micro-world** (a cut-away finger joint: bone heads with cartilage, the capsule, slippery synovial
fluid with dissolved gas that gathers, the joint pulling apart and a gas cavity forming with a POP). Every frame is
generated from code in this folder.

## Deliverables (`deliverables/`)

| File | What it is |
|---|---|
| `Myth_or_Real_EP05_Final.mp4` | The finished episode with burned-in captions (H.264 High, CRF 17, yuv420p, AAC 256 kb/s 48 kHz stereo, faststart) |
| `Myth_or_Real_EP05_Clean.mp4` | The same episode without captions |
| `Myth_or_Real_EP05_English.srt` | English subtitles, timed from the same cues as the burned-in captions |
| `Myth_or_Real_EP05_Thumbnail.png` | 1080×1920 thumbnail: Kiko cracking his knuckles, Migs panicking, Bubbles; headline "CRACKING KNUCKLES = ARTHRITIS?!" |
| `Character_Reference_Sheet.png` | Kiko and Migs turnarounds and expressions, plus Bubbles the gas bubble |
| `Environment_Reference.png` | Court (wide and hoop), inside the knuckle, and the "crack" moment, rendered from the production sets |

## Verification (measured on the delivered files)

| Check | Final | Clean |
|---|---|---|
| Video | H.264 High, 1080x1920, yuv420p, 30/1 CFR | same |
| Frames / duration | 1800 / 60.000 s | 1800 / 60.000 s |
| Decode errors | 0 | 0 |
| Audio | AAC-LC 48 kHz stereo | same |
| Integrated loudness | -14.0 LUFS | -14.0 LUFS |
| True peak (192 kHz) | -1.67 dBTP | -1.67 dBTP |
| Faststart (moov first) | yes | yes |
| Size | 72.7 MB | 71.6 MB |
| SRT | 51 cues | - |


## Quick start

```bash
bash scripts/setup.sh      # once, on a fresh clone: npm packages, headless Chromium, Python venv
bash scripts/render.sh     # ONE command: mix → 3D film → captions → encode → SRT → stills → verify
```

The film renders in resumable 150-frame chunks (`out/film/chunks/`). On a 4-core CPU without a GPU a full render takes
about 70–120 minutes. `VOICES=1 bash scripts/render.sh` re-synthesises the dialogue. Preview while editing:
`npx remotion studio` (compositions `Main`, `Clean`, `CaptionLayer`, `Preview`, `Thumbnail`, `EnvRef`, `CharSheet`).

## What changed from EP04

```
src/world/court.ts      NEW: outdoor half-court at golden hour — painted court with key, lines and 3-point arc, weathering
                        and bump; hoop with glass backboard and a 12-cord net that sways and swishes; chain-link fences
                        that cast shadows; swaying trees and bushes; bench with bag and bottle; light poles that switch
                        on at dusk; sky dome with clouds, sun disc and glow, skyline, birds, dust motes, falling leaves;
                        comic CRACK!/POP!/SWISH! bursts, pain glow, lollipop; a ball with spin and flight
src/world/joint.ts      NEW: inside the knuckle — two finger bones (ball head and cupped socket) with cartilage caps, the
                        joint capsule cut away, synovial fluid, dissolved-gas specks that gather, the joint pulling apart
                        and a gas cavity forming with a flash and ring; tendons, pulsing vessels, red cells
src/chars/bacteria.ts   NEW cast: Bubbles (the gas bubble, glossy)
src/engine/engine.ts    worlds 'court' and 'joint'
src/scenes/kit.ts       courtLight: character light follows the sun
src/scenes/director.ts  THE EPISODE (11 scenes, below) — opens with a 3-second hook
src/overlay/            X-ray "one doctor, one hand" card; EP05 hook, captions, thumbnail, reference sheets
tools/script.py         EP05 lines; tools/voices_en.py voices; tools/mix.py EP05 score and SFX (knuckle cracks, POP,
                        heartbeat, joint stretch, ball bounces, net swish, sneaker squeaks, outdoor ambience, birds)
```

### Storyboard → frames

| # | Frames | Beat |
|---|---|---|
| 1 | 0–81 | **HOOK (0–3 s):** on the court Kiko cracks his knuckles — CRACK! — Migs sprints in: "STOP! Don't crack your knuckles!" Title card "CRACKING KNUCKLES = ARTHRITIS?!" |
| 2 | 82–203 | Kiko, hands up, panicking: "Why?! Will my fingers fall off?!" Migs: "Worse! You'll get arthritis!" (zoom) |
| 3 | 204–293 | "Does cracking your knuckles really cause arthritis?" Crane orbit around the court |
| 4 | 294–377 | "Let's go inside a knuckle and find out." Kiko raises his fist; the camera pushes into the knuckle |
| 5 | 378–837 | Inside the joint: "slippery fluid, full of tiny dissolved gas" — the joint pulls apart, gas gathers and POP! Bubbles is born: "That's me!" "That crack is a gas bubble forming. No bones are breaking." Sleepy Bubbles: "I need a break before I can pop again!" (chips + illustration note) |
| 6 | 838–1061 | X-ray card: one doctor cracked the knuckles of only one hand for decades — neither hand got arthritis; bigger studies agree |
| 7 | 1062–1208 | Verdict: "CRACKING KNUCKLES CAUSES ARTHRITIS? → MYTH!" Kiko: "Yes! Crack party!" |
| 8 | 1209–1337 | "But wait. If it hurts, or your joint swells, see a doctor." (pain glow, chips) |
| 9 | 1338–1508 | Migs mimes a hard yank and winces: "don't yank your fingers hard". Kiko: "Gentle hands. Got it!" |
| 10 | 1509–1688 | "Now, are we playing or what?" Migs dribbles, bounce pass, Kiko shoots — SWISH — "Nothing but net!" Celebration as the sun sets |
| 11 | 1689–1799 | Kiko pulls out a lollipop: "Wait, does sugar make kids hyper?" Title, court lights on |

## Voices — please read

All dialogue uses **Kokoro-82M** (`kokoro-onnx`, run locally on the CPU — no paid API, Apache-2.0 licence, commercial use OK).

| Character | Kokoro voice | Shaping |
|---|---|---|
| Narrator | `af_heart` | none |
| Kiko | `am_puck` | +1 semitone, slightly faster |
| Migs | `am_michael` | none |
| Bubbles (the gas bubble) | `af_bella` | +2.5 semitones, slightly faster |

A Whisper round-trip (`tools/asr_check.py`) transcribed all 19 lines correctly apart from small differences ("MYTH!" is
heard as "Myths", and "does sugar" as "does the sugar"). These are **synthetic voices, not professional voice acting**;
`Recording_Script.md` lists every line by character for recording real voices (same file names in `audio/lines/`).

Music and sound effects are synthesised by `tools/mix.py` (no samples). Fonts: Poppins (SIL Open Font License).

## Science (what the episode claims, and the sources)

- **What the "crack" is:** finger joints sit in a capsule of slippery synovial fluid with gases dissolved in it. Pulling
  the joint apart drops the pressure and a gas cavity forms quickly; real-time MRI showed the sound comes with the cavity
  forming, not with bones breaking. [University of Alberta, "Pull my finger" (Kawchuk et al., 2015)](https://www.ualberta.ca/en/rehabilitation/news-and-events/news/2015/april/pull-my-finger-say-scientists-who-solve-knuckle-cracking-riddle.html);
  [Science News](https://www.sciencenews.org/article/researchers-pull-fingers-solve-why-knuckles-crack).
- **You can't crack it again right away:** it takes time for the gas to go back into the fluid (Harvard Health, below).
- **No arthritis:** Dr. Donald Unger cracked the knuckles of only one hand for decades and found no arthritis in either
  hand; larger studies comparing people who crack their knuckles with people who don't found no link.
  [Harvard Health, "Does cracking knuckles cause arthritis?"](https://www.health.harvard.edu/pain/does-cracking-knuckles-cause-arthritis);
  [Harvard Health blog](https://www.health.harvard.edu/blog/knuckle-cracking-annoying-and-harmful-or-just-annoying-2018051413797).
- **The caveats shown:** pain or swelling is a reason to see a doctor, and very forceful cracking/yanking has rarely
  caused injuries (Harvard Health, above).
- No percentages or case counts are quoted. Bubbles is a comedic visual metaphor and an on-screen note says so
  ("Illustration only — real gas bubbles don't talk").

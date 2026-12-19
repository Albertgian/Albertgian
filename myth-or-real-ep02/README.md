# MYTH OR REAL? — EP02: "Does swallowed gum stay in your stomach for 7 years?"

A 60-second vertical (1080×1920, 30 fps, 1800 frames) English animated science short with burned-in English captions
(an English SRT is included too). Same series, characters and engine as EP01 (`../myth-or-real/`); this folder is a
self-contained copy, so EP01 is not touched. Kiko and Migs are 2D cartoon characters acting inside 3D sets: the same
Filipino kitchen, plus a new stylized **stomach** and a **gut tunnel** that squeezes (peristalsis). Every frame is generated
from code in this folder.

## Deliverables (`deliverables/`)

| File | What it is |
|---|---|
| `Myth_or_Real_EP02_Final.mp4` | The finished episode with burned-in captions (H.264 High, CRF 17, yuv420p, AAC 256 kb/s 48 kHz stereo, faststart) |
| `Myth_or_Real_EP02_Clean.mp4` | The same episode without captions |
| `Myth_or_Real_EP02_English.srt` | English subtitles, timed from the same cues as the burned-in captions |
| `Myth_or_Real_EP02_Thumbnail.png` | 1080×1920 thumbnail: panicking Kiko, Gummy and Chief, headline "7 YEARS?! SWALLOWED GUM" |
| `Character_Reference_Sheet.png` | Kiko and Migs turnarounds and expressions, plus Gummy, Chief and Nib |
| `Environment_Reference.png` | Kitchen (wide and table), stomach and gut tunnel, rendered from the production sets |

**Verified (17 Dec 2026, `scripts/verify.sh`)** — both Final and Clean MP4s:

| Check | Result |
|---|---|
| Video | H.264 High, 1080×1920, yuv420p, 30/1 fps CFR, CRF 17, faststart |
| Frames / duration | 1800 frames decoded, 60.000 s, 0 decode errors |
| Audio | AAC 48 kHz stereo, −14.0 LUFS integrated, −1.44 dBTP true peak (4× oversampled, after AAC) |
| Subtitles | 51 English cues |

## Quick start

```bash
bash scripts/setup.sh      # once, on a fresh clone: npm packages, headless Chromium, Python venv
bash scripts/render.sh     # ONE command: mix → 3D film → captions → encode → SRT → stills → verify
```

The film renders in resumable 150-frame chunks (`out/film/chunks/`). On a 4-core CPU without a GPU a full render takes
about 2 hours. `VOICES=1 bash scripts/render.sh` re-synthesises the dialogue. Preview while editing: `npx remotion studio`
(compositions `Main`, `Clean`, `CaptionLayer`, `Preview`, `Thumbnail`, `EnvRef`, `CharSheet`).

## What changed from EP01

```
src/world/gut.ts        NEW: stomach cavern (folded walls, acid pool with bubbles, glossy wet floor) + gut tunnel whose
                        vertices are rebuilt every frame (circular folds + travelling squeeze rings), "sweeteners & flavors"
                        sparkles, landing splash, travel companions (corn kernels, seeds), the friendly gum "traffic jam"
src/chars/bacteria.ts   NEW cast: Gummy (the gum: wobbly blob, gloss, colour fade), Chief and Nib (enzyme workers in hard hats),
                        enzyme crew; new options: stretch, wave, pull, fade
src/world/props.ts      NEW props: gum pack (no brand), bubble-gum bubble + pop shards, wrapper, corn kernel, seed
src/engine/Actor.ts     mouth() helper so the 3D bubble sits on Kiko's 2D mouth
src/scenes/director.ts  THE EPISODE (10 scenes, below)
src/overlay/            NEW check / cross / warning chips and the "7 YEARS → A FEW DAYS" calendar; MYTH stamp with a custom header
tools/script.py         EP02 lines; tools/voices_en.py voices; tools/mix.py EP02 score and SFX (boing, stretch, crack, gurgle, slurp)
```

### Storyboard → frames

| # | Frames | Beat |
|---|---|---|
| 1 | 0–149 | Kiko chews, blows a bubble — POP — the gum slaps back on his face and he gulps it. "Oops! I swallowed my gum!" |
| 2 | 150–299 | Migs walks in: "Ooh. Now it stays in your stomach for seven years!" Kiko: "SEVEN YEARS?!" (record scratch) |
| 3 | 300–479 | Camera dives into Kiko's mouth, down the food pipe, into the stomach. The gum lands with a splat |
| 4 | 480–689 | Gummy: "I'm moving in!" Chief and the enzyme crew: "Break it down!" Tug-of-war, the gum stretches and snaps back |
| 5 | 690–929 | Sweeteners and flavours sparkle away (absorbed) and the gum fades; "Gum base: can't be digested"; Nib bounces on the rubbery gum |
| 6 | 930–1169 | Gut tunnel: squeeze rings push Gummy along with corn kernels and seeds. Calendar: "7 YEARS" crossed out → "A FEW DAYS" |
| 7 | 1170–1349 | Kitchen: "So it's not stuck in there for seven years?" "Nope. Just a few days." |
| 8 | 1350–1559 | "7 YEARS INSIDE YOU? → MYTH!" Kiko reaches for more gum, Migs wags a finger; a friendly "traffic jam" insert for a blockage; Kiko puts the gum up high, away from little kids |
| 9 | 1560–1713 | "Then where does it all go?" "You really wanna know?" "...Nope." Gummy waves "Bye-bye, Kiko!" at the bright end of the tunnel |
| 10 | 1714–1799 | Next-episode tease: Kiko cracks his knuckles, "does cracking your knuckles cause arthritis?" Migs takes off his glasses. Title |

## Voices — please read

All dialogue uses **Kokoro-82M** (`kokoro-onnx`, run locally on the CPU — no paid API, Apache-2.0 licence, commercial use OK).

| Character | Kokoro voice | Shaping |
|---|---|---|
| Narrator | `af_heart` | none |
| Kiko | `am_puck` | +1 semitone, slightly faster |
| Migs | `am_michael` | none |
| Gummy (the gum) | `af_sky` | +2.5 semitones (cartoon formants) |
| Chief (enzyme boss) | `bm_lewis` | −1 semitone |
| Nib (enzyme) | `af_nicole` | +3 semitones, faster |

A Whisper round-trip (`tools/asr_check.py`) transcribed all 17 lines correctly apart from punctuation (and "MYTH!" heard as
"Myths"). Two lines were re-voiced after the first check: Chief's "Team!" was heard as "Tame" with `bm_george`, and Migs'
"Uh-oh" was dropped, so it became "Ooh". These are **synthetic voices, not professional voice acting**;
`Recording_Script.md` lists every line by character for recording real voices (same file names in `audio/lines/`).

Music and sound effects are synthesised by `tools/mix.py` (no samples). Fonts: Poppins (SIL Open Font License).

## Science (what the episode claims, and the sources)

- **Your body can't digest the gum base** (the rubbery part), but it **does not stay in the stomach**: it moves through the
  digestive tract and leaves in stool, usually within days.
  Mayo Clinic expert answer, ["Swallowing gum: Is it harmful?"](https://www.mayoclinic.org/digestive-system/expert-answers/faq-20058446);
  [Mayo Clinic Minute: Does gum get stuck in your stomach?](https://newsnetwork.mayoclinic.org/discussion/mayo-clinic-minute-does-gum-get-stuck-in-your-stomach/);
  [Scientific American, "Fact or Fiction?: Chewing Gum Takes Seven Years to Digest"](https://www.scientificamerican.com/article/fact-or-fiction-chewing-gum-takes-seven-years-to-digest/);
  [Duke Health](https://www.dukehealth.org/blog/myth-or-fact-it-takes-seven-years-digest-chewing-gum).
- **Sweeteners and flavourings** are absorbed; the gum base (resins, elastomers, softeners) is not broken down.
  [Live Science](https://www.livescience.com/health/does-gum-really-take-7-years-to-digest).
- **Caveat:** swallowing a **large amount** of gum, especially for children (and with constipation), can cause a blockage.
  Mayo Clinic (above); [Cleveland Clinic](https://health.clevelandclinic.org/what-happens-when-you-swallow-gum/);
  [KidsHealth](https://kidshealth.org/en/parents/swallowed-gum.html); Milov D. E. et al. (1998), *Chewing gum bezoars of the
  gastrointestinal tract*, Pediatrics 102(2):e22.
- The episode does **not** say swallowing gum is good or that it is dangerous once; the verdict is "seven years? MYTH — but
  don't make it a habit". No hour counts or percentages are quoted (the narration says "usually ... in a few days").
  Gummy and the enzymes are comedic visual metaphors and an on-screen note says so ("Illustration only — real gum and
  enzymes don't talk"). The gum pack has no brand.

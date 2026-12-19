# MYTH OR REAL? — EP03: "Does touching a frog give you warts?"

A 60-second vertical (1080×1920, 30 fps, 1800 frames) English animated science short with burned-in English captions
(an English SRT is included too). Same series, characters and engine as EP01 and EP02; this folder is a self-contained
copy, so the earlier episodes are not touched. Kiko and Migs are 2D cartoon characters acting inside 3D sets: the same
Filipino kitchen, plus a new stylized **fingertip skin world** (fingerprint ridges, skin cells, a small scrape, a wart
that grows). Every frame is generated from code in this folder.

## Deliverables (`deliverables/`)

| File | What it is |
|---|---|
| `Myth_or_Real_EP03_Final.mp4` | The finished episode with burned-in captions (H.264 High, CRF 17, yuv420p, AAC 256 kb/s 48 kHz stereo, faststart) |
| `Myth_or_Real_EP03_Clean.mp4` | The same episode without captions |
| `Myth_or_Real_EP03_English.srt` | English subtitles, timed from the same cues as the burned-in captions |
| `Myth_or_Real_EP03_Thumbnail.png` | 1080×1920 thumbnail: panicking Kiko, Kokak the frog and Warty the virus, headline "FROG = WARTS?!" |
| `Character_Reference_Sheet.png` | Kiko and Migs turnarounds and expressions, plus Kokak, Warty and the skin cells |
| `Environment_Reference.png` | Kitchen (wide and sink), the fingertip skin and the wart, rendered from the production sets |

| Check | Final | Clean |
|---|---|---|
| Video | H.264 High, 1080x1920, yuv420p, 30/1 CFR | same |
| Frames / duration | 1800 / 60.000 s | 1800 / 60.000 s |
| Decode errors | 0 | 0 |
| Audio | AAC 48 kHz stereo | same |
| Loudness | −14.0 LUFS integrated | −14.0 LUFS |
| True peak (192 kHz oversampled) | −1.45 dBTP | −1.45 dBTP |
| Size | 36.8 MB | 35.6 MB |
| Subtitles | 47 cues (English SRT) | — |

## Quick start

```bash
bash scripts/setup.sh      # once, on a fresh clone: npm packages, headless Chromium, Python venv
bash scripts/render.sh     # ONE command: mix → 3D film → captions → encode → SRT → stills → verify
```

The film renders in resumable 150-frame chunks (`out/film/chunks/`). On a 4-core CPU without a GPU a full render takes
about 2 hours. `VOICES=1 bash scripts/render.sh` re-synthesises the dialogue. Preview while editing: `npx remotion studio`
(compositions `Main`, `Clean`, `CaptionLayer`, `Preview`, `Thumbnail`, `EnvRef`, `CharSheet`).

## What changed from EP02

```
src/world/skin.ts       NEW: fingertip skin world — fingerprint ridges, cobblestone skin cells (vertex colours), sweat-pore
                        droplets, a giant hair, a small scrape, a cauliflower wart mesh that grows, virus sparkles, soft haze
src/chars/bacteria.ts   NEW cast: Kokak (sitting frog drawn front-on: bumpy glands, big eyes, wide mouth; poses: point, cross
                        arms, puff, wave, high five, hand-rub with soap bubbles, blush), Warty (purple virus: capsid knobs,
                        villain moustache, conducting arms), skin cells
src/world/kitchen.ts    soap bottle + soap foam bubbles at the sink
src/engine/Actor.ts     `sink` option: puts a drawn character's feet on the ground
src/scenes/director.ts  THE EPISODE (11 scenes, below)
tools/script.py         EP03 lines; tools/voices_en.py voices; tools/mix.py EP03 score and SFX (croak, villain theme, water)
```

### Storyboard → frames

| # | Frames | Beat |
|---|---|---|
| 1 | 0–94 | Kiko is eating; a frog leaps in through the window onto the table. "HELP! A FROG!" |
| 2 | 95–179 | Migs walks in: "Don't touch it! You'll get warts!" Kiko hides his hands |
| 3 | 180–264 | Close on the frog, offended: "Excuse me?! I don't do warts!" |
| 4 | 265–539 | "Does touching a frog really give you warts?" Macro on the bumps: "they're glands, part of their skin" (chip). Kokak puffs up proudly: "Thank you!" |
| 5 | 540–629 | Kiko looks at his own fingers; the camera zooms into the fingertip — the skin world |
| 6 | 630–964 | Warty the wart virus pops up ("Did somebody say... warts?"), tiptoes to a scrape and dives in; skin cells pop out and pile up into a wart: "Multiply, my pretties!" |
| 7 | 965–1094 | Pull back on the wart: "Warts come from a human virus", "Spread: person to person", "NOT from frogs" |
| 8 | 1095–1209 | Kitchen: "FROGS GIVE YOU WARTS? → MYTH!" Kokak, arms crossed: "Told you!" |
| 9 | 1210–1394 | Tips: don't pick at warts, don't share towels, slippers in public showers |
| 10 | 1395–1644 | Kiko reaches to pet the frog; Migs: still wash your hands after touching a frog, they can carry Salmonella. Kokak, blushing: "...Yeah. That part's true." |
| 11 | 1645–1799 | High five! Kiko runs to the sink; both scrub with soap. Next-episode tease: "does sleeping with wet hair make you sick?" Title |

## Voices — please read

All dialogue uses **Kokoro-82M** (`kokoro-onnx`, run locally on the CPU — no paid API, Apache-2.0 licence, commercial use OK).

| Character | Kokoro voice | Shaping |
|---|---|---|
| Narrator | `af_heart` | none |
| Kiko | `am_puck` | +1 semitone, slightly faster |
| Migs | `am_michael` | none |
| Kokak (the frog) | `bm_george` | −1.5 semitones (cartoon formants) |
| Warty (the virus) | `bm_fable` | +1.5 semitones (cartoon formants) |

A Whisper round-trip (`tools/asr_check.py`) transcribed all 17 lines correctly apart from punctuation ("MYTH!" is heard
as "Myths"). Two lines were reworded after the first check: Kiko's scream became "HELP! A FROG!" (a bare "Aaah!" was
heard as "Yeah"), and Warty's "Grow, my pretties!" became "Multiply, my pretties!" ("grow" was heard as "grote").
These are **synthetic voices, not professional voice acting**; `Recording_Script.md` lists every line by character for
recording real voices (same file names in `audio/lines/`).

Music and sound effects are synthesised by `tools/mix.py` (no samples). Fonts: Poppins (SIL Open Font License).

## Science (what the episode claims, and the sources)

- **Warts are caused by a human virus** (human papillomavirus, HPV), not by frogs or toads; the bumps on toads are skin
  glands. [Mayo Clinic: Common warts](https://www.mayoclinic.org/diseases-conditions/common-warts/symptoms-causes/syc-20371125);
  [Wonderopolis / dermatologist explainers](https://wonderopolis.org/wonder/do-toads-really-give-you-warts);
  [Forest Preserve District of Will County, "Myth buster: Frogs and toads don't cause warts"](https://www.reconnectwithnature.org/news-events/the-buzz/myth-buster-frogs-and-toad-don-t-cause-warts/).
- **How warts spread:** the virus usually gets in through small breaks in the skin (cuts, scrapes, hangnails) and spreads
  by skin contact or shared things such as towels; picking at warts spreads them; warm wet surfaces such as public
  shower floors spread plantar warts. Mayo Clinic (above); [North Dakota HHS warts fact sheet](https://www.hhs.nd.gov/warts-factsheet).
- **Still wash your hands after touching frogs:** amphibians can carry *Salmonella* even when they look healthy.
  [CDC, "Take Care with Pet Reptiles and Amphibians"](https://webharvest.gov/congress115th/20190109072749/https://www.cdc.gov/Features/salmonellafrogturtle);
  [AVMA](https://avma.org/KB/Resources/Reference/Pages/Amphibians-Reptiles-and-Salmonella.aspx).
- No percentages or case counts are quoted. Warty, the skin cells and the talking frog are comedic visual metaphors and an
  on-screen note says so ("Illustration only — real frogs, viruses and skin cells don't talk"). The episode does not say
  frogs are dangerous to touch; it says they don't cause warts, and to wash your hands afterwards.

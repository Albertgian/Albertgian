# MYTH OR REAL? — EP04: "Does sleeping with wet hair make you sick?"

A 60-second vertical (1080×1920, 30 fps, 1800 frames) English animated science short with burned-in English captions
(an English SRT is included too). Same series, characters and engine as EP01–EP03; this folder is a self-contained
copy, so the earlier episodes are not touched. Kiko and Migs are 2D cartoon characters acting inside 3D sets: a new
**bedroom at night** (rain on the window, lightning, moonlight through venetian blinds, a warm bedside lamp, a turning
ceiling fan, fairy lights, a hallway light through the door) and a new **damp-pillow micro-world** (woven cotton
threads, water beads, a giant hair that snaps, fungus threads that spread, warm air that dries it all). Every frame is
generated from code in this folder.

## Deliverables (`deliverables/`)

| File | What it is |
|---|---|
| `Myth_or_Real_EP04_Final.mp4` | The finished episode with burned-in captions (H.264 High, CRF 17, yuv420p, AAC 256 kb/s 48 kHz stereo, faststart) |
| `Myth_or_Real_EP04_Clean.mp4` | The same episode without captions |
| `Myth_or_Real_EP04_English.srt` | English subtitles, timed from the same cues as the burned-in captions |
| `Myth_or_Real_EP04_Thumbnail.png` | 1080×1920 thumbnail: soaking-wet Kiko panicking, Coldy sneezing, Fungo waving; headline "WET HAIR = SICK?!" |
| `Character_Reference_Sheet.png` | Kiko and Migs turnarounds and expressions, plus Coldy, Fungo and the spores |
| `Environment_Reference.png` | Bedroom (wide and bed), the damp pillowcase and the fungus, rendered from the production sets |

## Verification (measured on the delivered files)

| Check | Final | Clean |
|---|---|---|
| Video | H.264 High, 1080x1920, yuv420p, 30/1 CFR | same |
| Frames / duration | 1800 / 60.000 s | 1800 / 60.000 s |
| Decode errors | 0 | 0 |
| Audio | AAC-LC 48 kHz stereo | same |
| Integrated loudness | -14.0 LUFS | -14.0 LUFS |
| True peak (192 kHz) | -1.51 dBTP | -1.51 dBTP |
| Faststart (moov first) | yes | yes |
| Size | 42.5 MB | 41.3 MB |
| SRT | 64 cues | - |


## Quick start

```bash
bash scripts/setup.sh      # once, on a fresh clone: npm packages, headless Chromium, Python venv
bash scripts/render.sh     # ONE command: mix → 3D film → captions → encode → SRT → stills → verify
```

The film renders in resumable 150-frame chunks (`out/film/chunks/`). On a 4-core CPU without a GPU a full render takes
about 70–120 minutes. `VOICES=1 bash scripts/render.sh` re-synthesises the dialogue. Preview while editing:
`npx remotion studio` (compositions `Main`, `Clean`, `CaptionLayer`, `Preview`, `Thumbnail`, `EnvRef`, `CharSheet`).

## What changed from EP03

```
src/world/bedroom.ts    NEW: night bedroom — plank floor, rug, door to a lit hallway, window with venetian blinds that cast
                        moon shadows, animated curtains, rain and drops sliding on the glass, lightning, city skyline,
                        bed with star duvet and puffy pillow (wet-spot decal that spreads), nightstand with lamp, clock
                        and tissue box, desk with laptop glow, posters, shelf, turning ceiling fan, twinkling fairy
                        lights, moon beams with dust, hair dryer with hot-air particles, fresh pillowcase, water splash
src/world/pillow.ts     NEW: damp pillow micro-world — woven threads, water film and beads, a giant hair that frays and
                        snaps, fungus hyphae that grow and colonies, spores, warm-air particles that dry and warm the scene
src/chars/bacteria.ts   NEW cast: Coldy (cold virus: red runny nose, red scarf, ACHOO spray), Fungo (mushroom-cap fungus,
                        fuzzy), spores and germs; `flee` (running away, sweat drops)
src/chars/rig.ts        wet hair (gloss + falling drops) and a towel turban
src/engine/Actor.ts     `roll` (lying down), `tiltK`, `onTop`
src/scenes/director.ts  THE EPISODE (12 scenes, below) — opens with a 3-second hook
tools/script.py         EP04 lines; tools/voices_en.py voices; tools/mix.py EP04 score and SFX (rain, thunder, sneeze,
                        splash, drips, crack, hair dryer, knuckle pops)
```

### Storyboard → frames

| # | Frames | Beat |
|---|---|---|
| 1 | 0–69 | **HOOK (0–3 s):** lightning, thunder; Kiko with soaking-wet hair is about to flop into bed — Migs bursts through the door: "STOP! Don't sleep with wet hair!" Title card "WET HAIR = SICK?!" |
| 2 | 70–196 | Kiko, hands over eyes: "Why?! Am I gonna go blind?!" Thunder. Migs: "Worse! You'll catch a cold!" |
| 3 | 197–287 | "Does sleeping with wet hair really make you sick?" Crane over the room |
| 4 | 288–375 | "A cold is caused by a virus, not by wet hair." Kiko shakes his head like a dog — splash (chips) |
| 5 | 376–545 | Coldy the cold virus pops out of the tissue box: "Ah-choo! That's me! I travel on sneezes, coughs, and unwashed hands!" Migs looks at his own hands (chips + illustration note) |
| 6 | 546–749 | Kiko drips on a bored Coldy: "No virus, no cold. Water can't make one appear." Verdict: "WET HAIR MAKES YOU SICK OR BLIND? → MYTH!" Kiko cheers |
| 7 | 750–911 | "Yes! Good night, pillow!" Kiko jumps into bed, splash. "But wait." He bolts up; push in on the soaked pillow |
| 8 | 912–1136 | Into the pillow: "a warm, damp pillow is a perfect home for fungus and bacteria." Fungo rises: "Ooh, it's wet! Move in, everybody!" — his crew pops up |
| 9 | 1137–1316 | Fungus party: "an itchy, flaky scalp". A giant wet hair rubs on the threads and SNAPS: "wet hair is weaker" (chips) |
| 10 | 1317–1400 | Warm air blows in: "Hot air?! Retreat! Retreat!" — the crew runs; the threads dry |
| 11 | 1401–1586 | Bedroom: Kiko dries his hair with a hair dryer while Migs swaps in a fresh pillowcase: "So dry your hair before bed, and change your pillowcase often." Kiko: "Dry hair, fresh pillow. Got it!" |
| 12 | 1587–1799 | Migs: "And wash your hands, so cold viruses stay away." Coldy peeks out and hides. Kiko cracks his knuckles: "Wait, does cracking your knuckles cause arthritis?" Title |

## Voices — please read

All dialogue uses **Kokoro-82M** (`kokoro-onnx`, run locally on the CPU — no paid API, Apache-2.0 licence, commercial use OK).

| Character | Kokoro voice | Shaping |
|---|---|---|
| Narrator | `af_heart` | none |
| Kiko | `am_puck` | +1 semitone, slightly faster |
| Migs | `am_michael` | none |
| Coldy (the cold virus) | `bm_lewis` | +2.5 semitones |
| Fungo (the pillow fungus) | `am_santa` | +1 semitone |

A Whisper round-trip (`tools/asr_check.py`) transcribed all 20 lines correctly apart from punctuation ("MYTH!" is heard
as "Myths"). Two lines were adjusted after the first check: Kiko's "Am I gonna go blind?!" is spoken as "Am I going to go
blind?" (it was heard as "Lego blind"), and the verdict line got pauses ("Wet hair, makes you sick, or blind? Myth!") so
it is not heard as "What hair". These are **synthetic voices, not professional voice acting**; `Recording_Script.md`
lists every line by character for recording real voices (same file names in `audio/lines/`).

Music and sound effects are synthesised by `tools/mix.py` (no samples). Fonts: Poppins (SIL Open Font License).

## Science (what the episode claims, and the sources)

- **Colds are caused by viruses, not by wet hair or being cold.** You only catch a cold if a cold virus reaches you;
  wet hair can't make one appear. [Cleveland Clinic, "Can You Get Sick From Going Outside With Wet Hair?"](https://health.clevelandclinic.org/can-wet-hair-make-you-sick);
  [Inquirer Lifestyle: sleeping with wet hair won't make you blind or sick](https://lifestyle.inquirer.net/506898/).
- **How colds spread:** droplets from sneezes and coughs, and hands that touch the virus and then the face; washing
  hands helps. Cleveland Clinic (above); [CDC, "About Common Cold"](https://www.cdc.gov/common-cold/index.html).
- **The real downsides of sleeping with wet hair:** a damp, warm pillow is a good place for fungi and bacteria, which can
  mean an itchy, flaky scalp (e.g. dandruff, fungal scalp problems); hair is weaker when wet, so rubbing on the pillow can
  make it break. [Sleep Foundation, "Is It Bad to Sleep With Wet Hair?"](https://www.sleepfoundation.org/sleep-faqs/is-it-bad-to-sleep-with-wet-hair);
  [Healthline](https://www.healthline.com/health/sleeping-with-hair-wet) (fungi such as *Malassezia* → dandruff or dermatitis); [TIME](https://time.com/5532533/is-it-bad-to-sleep-with-wet-hair).
- **Tips shown:** dry your hair before bed, change pillowcases often, wash your hands.
- No percentages or case counts are quoted. Coldy, Fungo and the spores are comedic visual metaphors and an on-screen
  note says so ("Illustration only — real viruses and fungi don't talk"). The episode does not say wet hair is harmless
  in every way; it says it doesn't cause colds or blindness, and gives the real reasons to dry it.

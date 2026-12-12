# Voice-over timings (tightened file: `public/voiceover.wav`, 46.51 s)

Every silence longer than 0.25 s in the ElevenLabs file was cut down to a 0.12 s breath
(-40 dB detection; cuts land inside silence with 5 ms fades, decoded once and kept as 16-bit 44.1 kHz WAV, no re-encode).
Original 54.05 s → 46.51 s (7.54 s removed, 24 cuts).

| # | Voice-over line | Line start | Line end | Scene in | Scene out | Frames (30 fps) |
|---|---|---|---|---|---|---|
| 1 | See that dent? Blaming the driver in back is the first mistake. | 0:00.00 | 0:03.75 | 0:00.00 | 0:03.83 | 0–115 |
| 2 | Ten seconds earlier, Ben pulled up behind a red car at a light. | 0:03.88 | 0:07.18 | 0:03.83 | 0:07.33 | 115–220 |
| 3 | His front tire stopped beside a crack in the road. Remember that crack. | 0:07.46 | 0:11.43 | 0:07.33 | 0:11.50 | 220–345 |
| 4 | Ben glanced at the clock. Bump! His keys swung. | 0:11.55 | 0:14.59 | 0:11.50 | 0:14.67 | 345–440 |
| 5 | The other driver jumped out and yelled, “Hey! You just hit me!” | 0:14.71 | 0:18.17 | 0:14.67 | 0:18.23 | 440–547 |
| 6 | Ben saw the dent. For a second, he believed the guy. | 0:18.30 | 0:21.56 | 0:18.23 | 0:21.63 | 547–649 |
| 7 | Ben snapped a photo. They pulled over, and he called his insurance company. | 0:21.68 | 0:25.32 | 0:21.63 | 0:25.37 | 649–761 |
| 8 | The woman on the phone asked, “What happened just before the bump?” | 0:25.45 | 0:28.71 | 0:25.37 | 0:28.77 | 761–863 |
| 9 | That’s when Ben remembered the little camera on his windshield. | 0:28.85 | 0:31.81 | 0:28.77 | 0:31.87 | 863–956 |
| 10 | He hit replay. Two white lights blinked on. The red bumper crept closer. | 0:31.95 | 0:36.55 | 0:31.87 | 0:36.60 | 956–1098 |
| 11 | Remember that crack? Ben’s tire never moved. The red car backed into him. | 0:36.67 | 0:41.86 | 0:36.60 | 0:41.93 | 1098–1258 |
| 12 | Be honest. Who did you blame first, and which clue changed your mind? | 0:41.99 | 0:46.27 | 0:41.93 | 0:47.50 | 1258–1425 |

Scene cuts sit in the middle of the pause between lines. Scene 12 holds 1 s past the voice for the final beat.
Word-level times (used for captions and key beats like “Bump!” at 13.00 s) are in `src/timeline.ts`.

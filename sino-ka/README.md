# Sino Ka? — Tagalog story short

Inspired by a publicly reported OFW homecoming (a daughter's mother with dementia did not recognise her):
https://filipinotimes.net/feature/2020/09/04/video-ofws-homecoming-turns-into-a-sad-reunion-with-mother-who-can-no-longer-recognize-her/

Names are changed. Dramatised and invented: the whispered message, the food set aside every day, the childhood memory, the suppers. The video says so on screen.

```bash
npm ci
python3 scripts/mix.py       # needs audio/{narr,nanay,trike}.mp3 and audio/music.wav (music is not committed)
node scripts/render.mjs
ffmpeg -i out/sino-ka.mp4 -c:v copy -af loudnorm=I=-15:TP=-1.5:LRA=11 -ar 48000 -c:a aac -b:a 192k out/Sino-Ka.mp4
```

"""Kokoro voice-over: one wav per line, then public/voiceover.wav + src/timeline.json.

Usage: python scripts/tts.py <model.onnx> <voices.bin>
"""
import json, os, re, sys
import numpy as np
import soundfile as sf
from scipy.signal import resample_poly
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
VOICE, SPEED, SR, FPS, TOTAL = "af_heart", 1.0, 24000, 30, 60.0
EP = sys.argv[3] if len(sys.argv) > 3 else ""
LINES = json.load(open(f"{ROOT}/scripts/script{EP}.json"))
# extra breathing room after a line (story beats before the twist)
EXTRA = {"": {3: .5, 4: .3, 8: .25, 9: .5, 10: .4, 11: .6, 13: .6, 14: .2},
         "16": {1: .3, 3: .2, 4: .3, 5: .45, 6: .35, 9: .45, 10: .3, 11: .2, 13: .4, 15: .45, 17: .3, 19: .45, 20: .4, 22: .45, 23: .35},
         "17": {1: .35, 3: .25, 4: .3, 6: .3, 8: .35, 11: .4, 12: .45, 13: .45, 15: .35, 18: .35, 20: .4, 22: .35, 23: .55},
         "19": {0: .3, 1: .3, 3: .4, 4: .35, 6: .3, 7: .25, 8: .45, 9: .3, 13: .35, 14: .4, 15: .4, 16: .35, 17: .2, 18: .3, 19: .5, 20: .4, 21: .3, 22: .35, 23: .45},
         "21": {0: .3, 1: .35, 5: .2, 9: .5, 10: .2, 12: .2, 14: .2, 19: .35, 20: .4, 23: .3, 24: .45, 25: .35},
         "20": {0: .2, 3: .15, 4: .2, 6: .2, 7: .2, 8: .3, 10: .35, 11: .2, 13: .45, 14: .4, 15: .25, 16: .15, 18: .25, 19: .2, 20: .45, 23: .25, 24: .25, 25: .5},
         "18": {1: .35, 3: .25, 6: .25, 7: .35, 9: .35, 10: .25, 12: .35, 14: .25, 15: .2, 16: .45, 17: .3, 18: .45, 19: .4, 21: .25, 22: .45, 23: .45},
         "2": {2: .3, 4: .5, 9: .2, 11: .6, 12: .9, 14: .5},
         "3": {0: .5, 5: .5, 8: .3, 9: .7, 10: .5, 13: .5, 14: .9},
         "4": {0: .5, 3: .4, 7: .4, 9: .4, 10: .5, 13: .5, 14: .9},
         "5": {1: .2, 2: .4, 5: .3, 7: .4, 11: .4, 12: .6, 14: .5},
         "6": {2: .15, 7: .35, 14: .2, 18: .2, 20: .15},
         "7": {10: .2, 12: .25, 14: .3, 16: .3, 21: .4},
         "8": {3: .2, 8: .3, 11: .4, 18: .2, 19: .7, 20: .5},
         "15": {1: .2, 2: .25, 3: .25, 4: .55, 5: .5, 7: .4, 9: .25, 11: .35, 13: .2, 15: .45, 16: .45, 18: .5, 20: .2, 22: .25, 23: .3},
         "14": {1: .2, 3: .25, 5: .25, 6: .45, 7: .3, 8: .2, 9: .25, 11: .5, 13: .35, 15: .25, 16: .25, 18: .3, 19: .3, 20: .2, 22: .35},
         "13": {2: .2, 4: .5, 5: .2, 6: .4, 7: .3, 10: .2, 13: .15, 14: .3, 17: .25, 18: .35, 19: .4, 20: .3, 21: .35},
         "12": {2: .2, 4: .25, 6: .2, 11: .25, 12: .3, 14: .35, 15: .2, 17: .2, 18: .35, 20: .4},
         "11": {2: .25, 4: .35, 5: .2, 10: .3, 14: .2, 16: .2, 17: .25, 18: .2, 19: .45}}[EP]
if EP in ("6", "7", "8", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21"):
    VOICE, SPEED = "am_adam", 1.2

def trim(a):
    i = np.where(np.abs(a) > 0.006)[0]
    return a[max(0, i[0] - 400): i[-1] + 1600]

kk = Kokoro(sys.argv[1], sys.argv[2])
speed = SPEED
for _ in range(4):
    clips = [trim(kk.create(t, voice=VOICE, speed=speed, lang="en-us")[0]) for t in LINES]
    speech = sum(len(c) for c in clips) / SR
    gaps = 0.4 + 0.22 * (len(LINES) - 1) + sum(EXTRA.values()) + 1.6
    print(f"speed {speed:.3f}: speech {speech:.1f}s + gaps {gaps:.1f}s")
    if EP in ("6", "7", "8", "11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21") or -0.5 < TOTAL - speech - gaps < 3.0:
        break
    speed = min(1.2, max(0.8, speed * speech / (TOTAL - gaps)))

whisper = WhisperModel("small.en", compute_type="int8")
# spread any leftover time evenly over the pauses so the video is exactly TOTAL
pad = max(0.0, (TOTAL - speech - gaps) / len(LINES))
track = np.zeros(int(TOTAL * SR), np.float32)
t, lines = 0.4, []
for n, (text, clip) in enumerate(zip(LINES, clips)):
    i = int(t * SR)
    track[i:i + len(clip)] = clip[:len(track) - i]
    d = len(clip) / SR
    a16 = resample_poly(clip, 2, 3).astype(np.float32)
    heard = [w for s in whisper.transcribe(a16, word_timestamps=True)[0] for w in s.words]
    words = text.split()
    if len(heard) == len(words):
        ws = [{"t": w, "s": round(t + h.start, 3), "e": round(t + h.end, 3)} for w, h in zip(words, heard)]
    else:  # fall back to spreading by length
        tot = sum(len(w) + 2 for w in words); c = 0; ws = []
        for w in words:
            s = t + d * c / tot; c += len(w) + 2
            ws.append({"t": w, "s": round(s, 3), "e": round(t + d * c / tot, 3)})
    lines.append({"s": round(t, 3), "e": round(t + d, 3), "words": ws})
    t += d + 0.22 + EXTRA.get(n, 0) + pad

if lines[-1]["e"] > TOTAL - 0.3:
    sys.exit(f"voice too long: ends at {lines[-1]['e']}")
# each scene starts 0.15 s before its line
for k, l in enumerate(lines):
    l["from"] = 0 if k == 0 else round((l["s"] - 0.15) * FPS)
for k, l in enumerate(lines):
    l["to"] = lines[k + 1]["from"] if k + 1 < len(lines) else int(TOTAL * FPS)
sf.write(f"{ROOT}/public/voiceover{EP}.wav", track, SR)
json.dump(lines, open(f"{ROOT}/src/timeline{EP}.json", "w"), indent=1)
for l in lines:
    print(l["s"], l["e"], " ".join(w["t"] for w in l["words"]))

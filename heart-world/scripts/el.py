"""Fit a recorded narration to the video: tighten pauses, speed up, write voiceover{EP}.wav + timeline{EP}.json.

Usage: python scripts/el.py <audio> <EP>
"""
import difflib, json, os, re, subprocess, sys, tempfile
from types import SimpleNamespace
import numpy as np
import soundfile as sf
from faster_whisper import WhisperModel

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, FPS, TOTAL, GAP = 48000, 30, 60.0, 0.4
src, EP = sys.argv[1], sys.argv[2]
LINES = json.load(open(f"{ROOT}/scripts/script{EP}.json"))
tmp = tempfile.mkdtemp()

def ff(*a): subprocess.run(["ffmpeg", "-v", "error", "-y", *a], check=True)
ff("-i", src, "-ac", "1", "-ar", str(SR), f"{tmp}/in.wav")
ff("-i", src, "-ac", "1", "-ar", "16000", f"{tmp}/w.wav")
audio = sf.read(f"{tmp}/in.wav", dtype="float32")[0]
model = WhisperModel("small.en", compute_type="int8")
heard = [w for s in model.transcribe(sf.read(f"{tmp}/w.wav", dtype="float32")[0], word_timestamps=True)[0] for w in s.words]
# match the script's words to the heard ones (spellings and splits can differ)
words = [w for l in LINES for w in l.split()]
norm = lambda w: re.sub(r"[^a-z]", "", w.lower())
sm = difflib.SequenceMatcher(None, [norm(w) for w in words], [norm(h.word) for h in heard], autojunk=False)
match = [None] * len(words)
for op, i1, i2, j1, j2 in sm.get_opcodes():
    if op != "equal":
        print("differs:", words[i1:i2], "heard", [h.word.strip() for h in heard[j1:j2]])
    for k in range(i1, i2):
        if j2 == j1:
            sys.exit(f"'{words[k]}' is not in the audio")
        lo = j1 + (k - i1) * (j2 - j1) // (i2 - i1)
        hi = max(lo, j1 + (k - i1 + 1) * (j2 - j1) // (i2 - i1) - 1)
        match[k] = SimpleNamespace(start=heard[lo].start, end=heard[hi].end)
groups, k = [], 0
for l in LINES:
    groups.append(match[k:k + len(l.split())]); k += len(l.split())
# cut each line out and close up the long pauses
parts, spans, t = [], [], 0.2
for i, g in enumerate(groups):
    a = max(0.0, g[0].start - 0.08)
    nxt = groups[i + 1][0].start - 0.1 if i + 1 < len(groups) else len(audio) / SR
    b = min(g[-1].end + 0.3, nxt)
    seg = audio[int(a * SR):int(b * SR)].copy()
    r = int(0.015 * SR)
    seg[:r] *= np.linspace(0, 1, r); seg[-r:] *= np.linspace(1, 0, r)
    parts.append((t, seg)); spans.append(t - a)
    t += len(seg) / SR + max(0.0, min(GAP, nxt + 0.1 - b) - 0.1)
track = np.zeros(int((t + 0.5) * SR), np.float32)
for start, seg in parts:
    i = int(start * SR); track[i:i + len(seg)] += seg
tempo = max(1.0, (t + 0.1) / (TOTAL - 0.8))
sf.write(f"{tmp}/tight.wav", track, SR)
ff("-i", f"{tmp}/tight.wav", "-af", f"atempo={tempo:.4f}", f"{tmp}/fast.wav")
out = np.zeros(int(TOTAL * SR), np.float32)
fast = sf.read(f"{tmp}/fast.wav", dtype="float32")[0]
out[:len(fast)] = fast[:len(out)]
sf.write(f"{ROOT}/public/voiceover{EP}.wav", out, SR)

lines = []
for text, g, off in zip(LINES, groups, spans):
    ws = [{"t": w, "s": round((h.start + off) / tempo, 3), "e": round((h.end + off) / tempo, 3)} for w, h in zip(text.split(), g)]
    lines.append({"s": ws[0]["s"], "e": ws[-1]["e"], "words": ws})
for k, l in enumerate(lines):
    l["from"] = 0 if k == 0 else round((l["s"] - 0.15) * FPS)
for k, l in enumerate(lines):
    l["to"] = lines[k + 1]["from"] if k + 1 < len(lines) else int(TOTAL * FPS)
json.dump(lines, open(f"{ROOT}/src/timeline{EP}.json", "w"), indent=1)
print(f"tempo {tempo:.3f}, last word ends {lines[-1]['e']}")
for l in lines:
    print(l["s"], l["e"], " ".join(w["t"] for w in l["words"]))

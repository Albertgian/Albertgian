"""Generate every dialogue line with the open Meta MMS-TTS Tagalog model, shape each
character's voice with Rubber Band (ffmpeg), measure durations, schedule the lines,
and write src/data/dialogue.json (start/end, per-frame mouth openness + viseme)."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf, torch
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(__file__))
from script import LINES_TL as LINES, VOICES
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio", "lines"); os.makedirs(OUT, exist_ok=True)
SR = 48000; FPS = 30

from transformers import VitsModel, AutoTokenizer
model = VitsModel.from_pretrained("facebook/mms-tts-tgl"); tok = AutoTokenizer.from_pretrained("facebook/mms-tts-tgl")

def synth(text, v, seed):
    parts = [p.strip() for p in re.split(r"([,.?!])", text)]
    audio = []; segs = []; t = 0.0
    i = 0
    while i < len(parts):
        seg = parts[i]; punct = parts[i+1] if i+1 < len(parts) else ""
        i += 2
        seg = re.sub(r"[^a-zñ' ]", "", seg.lower()).strip()
        if not seg: continue
        torch.manual_seed(seed)
        model.speaking_rate = v["rate"]; model.noise_scale = v["noise"]
        with torch.no_grad():
            w = model(**tok(seg, return_tensors="pt")).waveform[0].numpy()
        w = trim(w, 16000)
        segs.append((seg, round(t, 3), round(t + len(w)/16000, 3))); t += len(w)/16000
        audio.append(w)
        pause = {",": 0.14, ".": 0.24, "?": 0.22, "!": 0.16}.get(punct, 0.1)
        audio.append(np.zeros(int(pause*16000))); t += pause
    w = np.concatenate(audio[:-1]) if len(audio) > 1 else audio[0]
    return w, segs

def trim(w, sr, th=0.02):
    idx = np.where(np.abs(w) > th)[0]
    if len(idx) == 0: return w
    a = max(0, idx[0]-int(0.02*sr)); b = min(len(w), idx[-1]+int(0.05*sr))
    return w[a:b]

def shape(w16, v, path):
    tmp = path + ".raw.wav"
    sf.write(tmp, resample_poly(w16, 3, 1).astype(np.float32), SR)
    ratio = 2 ** (v["semitones"] / 12)
    af = f"rubberband=pitch={ratio:.5f}:formant={'preserved' if v['formant'] else 'shifted'}:pitchq=quality"
    af += ",highpass=f=70,equalizer=f=3000:t=q:w=1:g=2,volume=%.1fdB" % v["gain"]
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", af, "-ar", str(SR), "-ac", "1", path], check=True)
    os.remove(tmp)
    w, _ = sf.read(path)
    w = trim(w, SR, 0.01)
    w = w / (np.abs(w).max() + 1e-9) * 0.89
    sf.write(path, w.astype(np.float32), SR)
    return w

VOW = {"a": "A", "e": "E", "i": "E", "o": "O", "u": "U"}
def visemes(w, text):
    n = int(np.ceil(len(w) / SR * FPS))
    hop = SR // FPS
    rms = np.array([np.sqrt(np.mean(w[i*hop:(i+1)*hop]**2) + 1e-12) for i in range(n)])
    rms = np.convolve(rms, [0.25, 0.5, 0.25], "same")
    op = np.clip((rms / (np.percentile(rms, 90) + 1e-9)), 0, 1.15)
    op[rms < 0.02] = 0
    letters = [c for c in text.lower() if c.isalpha()]
    voiced = np.where(op > 0)[0]
    vis = ["X"] * n
    for k, f in enumerate(voiced):
        c = letters[min(len(letters)-1, int(k / max(1, len(voiced)) * len(letters)))]
        if c in "mbp": vis[f] = "M"
        elif c in "fv": vis[f] = "F"
        elif c in VOW: vis[f] = VOW[c]
        else:
            # consonant: use the next vowel in the word
            j = letters.index(c) if c in letters else 0
            nxt = next((VOW[x] for x in letters[min(len(letters)-1, int(k / max(1, len(voiced)) * len(letters))):] if x in VOW), "E")
            vis[f] = nxt
    return [round(float(x), 3) for x in op], "".join(vis)

data = []; t_free = 0.0
for i, (lid, spk, at, say, tts) in enumerate(LINES):
    v = VOICES[spk]; path = os.path.join(OUT, f"{lid}.wav")
    w16, segs = synth(tts, v, seed=100 + i)
    w = shape(w16, v, path)
    dur = len(w) / SR
    start = max(at, t_free + 0.12)
    t_free = start + dur
    op, vis = visemes(w, tts)
    data.append(dict(id=lid, speaker=spk, text=say, start=round(start, 3), dur=round(dur, 3), end=round(start+dur, 3),
                     open=op, vis=vis, segs=segs))
    print(f"{lid:3} {spk:8} at {at:6.2f} start {start:6.2f} dur {dur:5.2f} end {start+dur:6.2f}  {say}")
json.dump(data, open(os.path.join(ROOT, "src", "data", "dialogue.json"), "w"))

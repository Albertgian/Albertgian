"""English dialogue with Kokoro-82M (open model, Apache-2.0 licence, runs locally on CPU via ONNX).

For every line: synthesise each phrase (split at , . ? !) with the character's voice, join them with
short pauses (the phrase times become the caption / animation sync points), fit the line into its
slot (speed is raised a little if it would run into the next line), apply light character shaping,
and write audio/lines/<id>.wav plus src/data/dialogue.json (start/end, per-frame mouth openness,
visemes, phrase times).  Model files: ~/.cache/kokoro (downloaded by scripts/setup.sh)."""
import json, os, re, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(__file__))
from script import LINES_EN as LINES
from kokoro_onnx import Kokoro

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio", "lines"); os.makedirs(OUT, exist_ok=True)
SR = 48000; FPS = 30; KSR = 24000
CACHE = os.path.expanduser("~/.cache/kokoro")
K = Kokoro(os.path.join(CACHE, "kokoro-v1.0.onnx"), os.path.join(CACHE, "voices-v1.0.bin"))

# Voice per character: the clearest Kokoro voices, only lightly shaped so they stay easy to understand.
#   voice, speed, semitones, keep natural formants?, gain dB
VOICES = {
    "narrator": dict(voice="af_heart",   speed=1.00, semitones=0.0,  formant=True,  gain=0.0),
    "kiko":     dict(voice="am_puck",    speed=1.08, semitones=1.0,  formant=True,  gain=0.0),
    "migs":     dict(voice="am_michael", speed=1.02, semitones=0.0,  formant=True,  gain=0.0),
    "boss":     dict(voice="am_fenrir",  speed=0.98, semitones=-2.5, formant=False, gain=1.0),
    "small":    dict(voice="af_bella",   speed=1.10, semitones=3.0,  formant=False, gain=-1.0),
    "lazy":     dict(voice="am_echo",    speed=0.86, semitones=-1.0, formant=False, gain=0.0),
}
PAUSE = {",": 0.12, ".": 0.22, "?": 0.2, "!": 0.14}
MAX_SPEEDUP = 1.3


def phrases(text):
    out = []
    for m in re.finditer(r"([^,.?!]+)([,.?!]*)", text):
        seg = m.group(1).strip()
        if re.search(r"[A-Za-z]", seg):
            out.append((seg, (m.group(2) or ".")[-1]))
    return out


def trim(w, sr, th=0.01):
    idx = np.where(np.abs(w) > th)[0]
    if len(idx) == 0: return w
    return w[max(0, idx[0] - int(0.015 * sr)): idx[-1] + int(0.04 * sr)]


def synth(tts, v, speed):
    audio, segs, t = [], [], 0.0
    ph = phrases(tts)
    for k, (seg, p) in enumerate(ph):
        w, sr = K.create(seg + p, voice=v["voice"], speed=speed, lang="en-us")
        w = trim(np.asarray(w, np.float32), sr)
        segs.append([seg.lower(), round(t, 3), round(t + len(w) / sr, 3)])
        audio.append(w); t += len(w) / sr
        if k < len(ph) - 1:
            gap = PAUSE.get(p, 0.1); audio.append(np.zeros(int(gap * sr), np.float32)); t += gap
    return np.concatenate(audio), segs


def shape(w24, v, path, tempo=1.0):
    tmp = path + ".raw.wav"
    sf.write(tmp, resample_poly(w24, 2, 1).astype(np.float32), SR)
    af = []
    if abs(v["semitones"]) > 0.01 or abs(tempo - 1) > 0.001:
        af.append(f"rubberband=pitch={2 ** (v['semitones'] / 12):.5f}:tempo={tempo:.4f}:"
                  f"formant={'preserved' if v['formant'] else 'shifted'}:pitchq=quality")
    af.append("highpass=f=70,equalizer=f=3200:t=q:w=1:g=1.5,volume=%.1fdB" % v["gain"])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", ",".join(af), "-ar", str(SR), "-ac", "1", path], check=True)
    os.remove(tmp)
    w, _ = sf.read(path)
    w = (w / (np.abs(w).max() + 1e-9) * 0.89).astype(np.float32)
    sf.write(path, w, SR)
    return w


VOW = {"a": "A", "e": "E", "i": "E", "o": "O", "u": "U", "y": "E"}


def visemes(w, text):
    n = int(np.ceil(len(w) / SR * FPS)); hop = SR // FPS
    rms = np.array([np.sqrt(np.mean(w[i * hop:(i + 1) * hop] ** 2) + 1e-12) for i in range(n)])
    rms = np.convolve(rms, [0.25, 0.5, 0.25], "same")
    op = np.clip(rms / (np.percentile(rms, 90) + 1e-9), 0, 1.15); op[rms < 0.02] = 0
    letters = [c for c in text.lower() if c.isalpha()]
    voiced = np.where(op > 0)[0]; vis = ["X"] * n
    for k, f in enumerate(voiced):
        j = min(len(letters) - 1, int(k / max(1, len(voiced)) * len(letters))); c = letters[j]
        if c in "mbp": vis[f] = "M"
        elif c in "fv": vis[f] = "F"
        elif c in VOW: vis[f] = VOW[c]
        else: vis[f] = next((VOW[x] for x in letters[j:] if x in VOW), "E")
    return [round(float(x), 3) for x in op], "".join(vis)


if __name__ == "__main__":
    data, t_free = [], 0.0
    for i, (lid, spk, at, say, tts) in enumerate(LINES):
        v = VOICES[spk]
        nxt = LINES[i + 1][2] if i + 1 < len(LINES) else 59.85
        slot = nxt - at - 0.12                      # the line must end before the next one starts
        speed = v["speed"]
        w24, segs = synth(tts, v, speed)
        dur = len(w24) / KSR
        if dur > slot:                              # re-synthesise faster (Kokoro keeps it natural)
            speed = min(v["speed"] * MAX_SPEEDUP, v["speed"] * dur / slot * 1.02)
            w24, segs = synth(tts, v, speed); dur = len(w24) / KSR
        tempo = max(1.0, dur / slot) if dur > slot else 1.0
        path = os.path.join(OUT, f"{lid}.wav")
        w = shape(w24, v, path, tempo)
        segs = [[s, round(a / tempo, 3), round(b / tempo, 3)] for s, a, b in segs]
        dur = len(w) / SR
        start = max(at, t_free + 0.12); t_free = start + dur
        op, vis = visemes(w, tts)
        data.append(dict(id=lid, speaker=spk, text=say, start=round(start, 3), dur=round(dur, 3), end=round(start + dur, 3),
                         open=op, vis=vis, segs=segs))
        flag = "  (sped up %.2fx)" % (speed / v["speed"] * tempo) if speed != v["speed"] or tempo > 1 else ""
        print(f"{lid:3} {spk:8} at {at:6.2f} start {start:6.2f} dur {dur:5.2f} slot {slot:5.2f}{flag}  {say}")
    json.dump(data, open(os.path.join(ROOT, "src", "data", "dialogue.json"), "w"))
    print("wrote src/data/dialogue.json")

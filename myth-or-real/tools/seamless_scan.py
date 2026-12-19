"""Scan the speakers of Meta SeamlessM4T v2 (an open model that speaks Tagalog, CC-BY-NC 4.0).
Synthesises one Tagalog test line with every vocoder speaker id, measures each voice's pitch,
and writes audio/voice_scan/scan.json (+ one wav per speaker) so voices can be auditioned."""
import json, os, sys
import numpy as np, soundfile as sf, torch
from transformers import AutoProcessor, SeamlessM4Tv2ForTextToSpeech
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio", "voice_scan"); os.makedirs(OUT, exist_ok=True)
torch.set_num_threads(4)
proc = AutoProcessor.from_pretrained("facebook/seamless-m4t-v2-large")
model = SeamlessM4Tv2ForTextToSpeech.from_pretrained("facebook/seamless-m4t-v2-large").eval()
SR = model.config.sampling_rate


def say(text, spk, seed=0):
    torch.manual_seed(seed)
    inp = proc(text=text, src_lang="tgl", return_tensors="pt")
    with torch.no_grad():
        w = model.generate(**inp, tgt_lang="tgl", speaker_id=spk)[0].cpu().numpy().squeeze()
    return w


def f0(w, sr):
    import librosa
    f, v, _ = librosa.pyin(w.astype(np.float32), fmin=60, fmax=500, sr=sr)
    f = f[v] if v is not None else f
    return float(np.nanmedian(f)) if len(f) else 0.0


if __name__ == "__main__":
    text = sys.argv[1] if len(sys.argv) > 1 else "Hoy! Kakainin mo pa yan?"
    ids = range(int(sys.argv[2]) if len(sys.argv) > 2 else 200)
    res = []
    for s in ids:
        w = say(text, s)
        sf.write(os.path.join(OUT, f"spk{s:03d}.wav"), w, SR)
        res.append(dict(id=s, f0=round(f0(w, SR), 1), dur=round(len(w) / SR, 2)))
        print(res[-1], flush=True)
    json.dump(res, open(os.path.join(OUT, "scan.json"), "w"))

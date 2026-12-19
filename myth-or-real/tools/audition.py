"""Voice auditions: every speaking character gets the current voice (option 1) plus candidate voices
made with SeamlessM4T v2 (options 2+), each saying that character's own lines.
Writes audio/auditions/*.mp3 and Voice_Auditions.html (self-contained page with players)."""
import base64, os, subprocess, sys
import numpy as np, soundfile as sf
from scipy.signal import resample_poly
sys.path.insert(0, os.path.dirname(__file__))
from script import LINES_TL as LINES
import seamless_tts as T

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "audio", "auditions"); os.makedirs(OUT, exist_ok=True)
SR = 48000

# character -> (lines to audition, [(speaker_id, semitones, formant_preserved, tempo, description)])
CAST = {
    "kiko": (["K1", "K3", "K7"], [
        (12, 1.5, True, 1.10, "young guy, bright"),
        (115, 1.5, True, 1.10, "young guy, warmer"),
        (3, 2.0, True, 1.12, "younger, lighter"),
        (33, 1.0, True, 1.08, "young guy, raspy"),
        (24, 2.5, True, 1.12, "teen, energetic")]),
    "migs": (["M1", "M2", "M3"], [
        (1, 0.0, True, 1.05, "calm, deep"),
        (4, 0.0, True, 1.05, "calm, medium"),
        (51, 0.5, True, 1.05, "smooth"),
        (5, 0.0, True, 1.05, "steady, clear"),
        (36, 0.5, True, 1.05, "friendly")]),
    "narrator": (["N2"], [
        (0, 0.0, True, 1.08, "woman, bright"),
        (109, 0.0, True, 1.08, "woman, warm"),
        (13, 0.0, True, 1.08, "woman, lower"),
        (54, 0.0, True, 1.08, "man, clear"),
        (8, 0.0, True, 1.08, "man, documentary")]),
    "boss": (["B1", "B2"], [
        (199, -3.0, False, 1.0, "big, growly"),
        (183, -3.0, False, 1.0, "deep, villain-ish"),
        (166, -2.0, False, 1.0, "gruff"),
        (185, -4.0, False, 0.97, "very deep"),
        (1, -4.0, False, 1.0, "boomy cartoon")]),
    "small": (["S1"], [
        (43, 4.0, False, 1.12, "tiny, squeaky"),
        (21, 4.0, False, 1.12, "tiny, sweet"),
        (71, 5.0, False, 1.15, "chipmunk"),
        (69, 3.0, False, 1.10, "small, eager"),
        (12, 7.0, False, 1.15, "squeaky boy")]),
    "lazy": (["L1"], [
        (2, -1.0, False, 0.85, "sleepy drawl"),
        (39, -1.0, False, 0.85, "slow, nasal"),
        (45, -2.0, False, 0.82, "groggy"),
        (187, 0.0, False, 0.85, "lazy, mid"),
        (54, -1.5, False, 0.80, "very slow")]),
}
NAMES = {"kiko": "Kiko", "migs": "Migs", "narrator": "Narrator", "boss": "Boss Bacteria",
         "small": "Small Bacteria", "lazy": "Lazy Bacteria"}
TEXT = {l[0]: l[3] for l in LINES}


def shape(w16, semis, formant, tempo):
    """16 kHz -> 48 kHz, rubberband pitch/formant/tempo, cleanup EQ, normalised float32."""
    tmp = os.path.join(OUT, "_tmp.wav"); tmp2 = os.path.join(OUT, "_tmp2.wav")
    sf.write(tmp, resample_poly(w16, 3, 1).astype(np.float32), SR)
    af = (f"rubberband=pitch={2 ** (semis / 12):.5f}:tempo={tempo:.3f}:formant={'preserved' if formant else 'shifted'}"
          ":pitchq=quality,highpass=f=70,equalizer=f=3000:t=q:w=1:g=1.5")
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", tmp, "-af", af, "-ar", str(SR), "-ac", "1", tmp2], check=True)
    w, _ = sf.read(tmp2); os.remove(tmp); os.remove(tmp2)
    idx = np.where(np.abs(w) > 0.01)[0]
    if len(idx): w = w[max(0, idx[0] - 960): idx[-1] + 2400]
    return (w / (np.abs(w).max() + 1e-9) * 0.89).astype(np.float32)


def to_mp3(w, path):
    wav = path[:-4] + ".wav"; sf.write(wav, w, SR)
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "libmp3lame", "-b:a", "96k", path], check=True)
    os.remove(wav)


def gap(s=0.45):
    return np.zeros(int(s * SR), np.float32)


if __name__ == "__main__":
    rows = []
    for ch, (ids, cands) in CAST.items():
        opts = []
        cur = np.concatenate(sum([[sf.read(os.path.join(ROOT, "audio/lines", f"{i}.wav"))[0].astype(np.float32), gap()] for i in ids], []))
        p = os.path.join(OUT, f"{ch}_1.mp3"); to_mp3(cur, p); opts.append((1, "current voice (MMS-TTS)", p))
        for n, (spk, semis, formant, tempo, desc) in enumerate(cands, start=2):
            parts = []
            for i in ids:
                w16, said = T.say(TEXT[i], spk)
                assert said.strip() == TEXT[i].strip(), (i, said)
                parts += [shape(w16, semis, formant, tempo), gap()]
            p = os.path.join(OUT, f"{ch}_{n}.mp3"); to_mp3(np.concatenate(parts), p)
            opts.append((n, f"{desc} (voice #{spk})", p))
            print(ch, n, spk, flush=True)
        rows.append((ch, ids, opts))

    h = ["<!DOCTYPE html><html><head><meta charset='utf-8'><meta name='viewport' content='width=device-width,initial-scale=1'>",
         "<title>MYTH OR REAL? EP01 — Voice auditions</title><style>",
         "body{font-family:system-ui,sans-serif;max-width:760px;margin:24px auto;padding:0 16px;background:#faf7f0;color:#222}",
         "h1{font-size:22px}h2{margin:28px 0 4px;font-size:19px}.line{color:#666;font-style:italic;margin:0 0 10px;font-size:14px}",
         ".opt{display:flex;align-items:center;gap:12px;padding:8px 10px;margin:6px 0;background:#fff;border-radius:10px;box-shadow:0 1px 3px #0002}",
         ".n{font-weight:800;font-size:20px;width:28px;text-align:center;color:#d39b00}.d{flex:1;font-size:14px}audio{height:36px}",
         "</style></head><body><h1>MYTH OR REAL? EP01 — Voice auditions</h1>",
         "<p>Pick a number for every character and reply like: <b>Kiko 3, Migs 2, Narrator 4, Boss 2, Small 5, Lazy 3</b>.<br>",
         "Option 1 is the voice in the current cut. Options 2–6 are new and clearer (SeamlessM4T v2, local, free, non-commercial licence). ",
         "Pitch and speed can still be tweaked after you choose (e.g. “Kiko 3 but higher”).</p>"]
    for ch, ids, opts in rows:
        h.append(f"<h2>{NAMES[ch]}</h2><p class='line'>" + " / ".join(TEXT[i] for i in ids) + "</p>")
        for n, desc, p in opts:
            b64 = base64.b64encode(open(p, "rb").read()).decode()
            h.append(f"<div class='opt'><span class='n'>{n}</span><span class='d'>{desc}</span>"
                     f"<audio controls preload='none' src='data:audio/mpeg;base64,{b64}'></audio></div>")
    h.append("</body></html>")
    page = os.path.join(ROOT, "Voice_Auditions.html")
    open(page, "w").write("\n".join(h))
    print("wrote", page)

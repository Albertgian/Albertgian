"""EP01 soundtrack: original synthesized music + synthesized SFX + dialogue, mixed to
48 kHz stereo, -14 LUFS integrated, true peak <= -1 dBTP.  Everything here is generated
from code (no samples, no downloads), so the score and effects are fully original.

Usage:  .venv/bin/python tools/mix.py      ->  public/mix.wav, audio/stems/*.wav
"""
import json, os
import numpy as np
import soundfile as sf
import pyloudnorm as pyln
from scipy import signal

SR = 48000
DUR = 60.0
N = int(SR * DUR)
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rng = np.random.default_rng(7)
DLG = json.load(open(os.path.join(ROOT, "src/data/dialogue.json")))
L = {d["id"]: d for d in DLG}
F = lambda frame: frame / 30.0


def buf():
    return np.zeros((2, N), dtype=np.float64)


def put(b, x, t, gain=1.0, pan=0.0):
    """Add mono or stereo signal x at time t (s) with constant-power pan (-1..1)."""
    i = int(round(t * SR))
    if i >= N:
        return
    if x.ndim == 1:
        a = (pan + 1) * np.pi / 4
        x = np.vstack([x * np.cos(a), x * np.sin(a)]) * np.sqrt(2)
    n = min(x.shape[1], N - i)
    if i < 0:
        x = x[:, -i:]; n = min(x.shape[1], N); i = 0
    b[:, i:i + n] += gain * x[:, :n]


def env(n, a=0.005, d=0.1, s=0.0, r=0.05, hold=None):
    """ADSR envelope of total length n samples."""
    a_n, d_n, r_n = int(a * SR), int(d * SR), int(r * SR)
    e = np.full(n, float(s))
    if a_n: e[:min(a_n, n)] = np.linspace(0, 1, a_n)[:n]
    if d_n and a_n < n: e[a_n:a_n + d_n] = np.linspace(1, s, d_n)[:max(0, min(d_n, n - a_n))]
    if r_n and n > r_n: e[-r_n:] *= np.linspace(1, 0, r_n)
    return e


def mtof(m):
    return 440.0 * 2 ** ((m - 69) / 12)


def t_(dur):
    return np.arange(int(dur * SR)) / SR


def lp(x, fc, order=2):
    b, a = signal.butter(order, min(fc, SR / 2 - 100) / (SR / 2), "low")
    return signal.lfilter(b, a, x)


def hp(x, fc, order=2):
    b, a = signal.butter(order, fc / (SR / 2), "high")
    return signal.lfilter(b, a, x)


def bp(x, lo, hi, order=2):
    b, a = signal.butter(order, [lo / (SR / 2), hi / (SR / 2)], "band")
    return signal.lfilter(b, a, x)


def noise(dur):
    return rng.standard_normal(int(dur * SR))

# ───────────────────────────── instruments ─────────────────────────────

def pluck(m, dur=0.5, bright=0.5):
    """Karplus-Strong pizzicato string."""
    f = mtof(m); n = int(dur * SR); p = max(2, int(SR / f))
    y = np.zeros(n); y[:p] = rng.uniform(-1, 1, p)
    y[:p] = lp(y[:p], 1500 + 6000 * bright, 1)
    for i in range(p, n):
        y[i] = 0.5 * (y[i - p] + y[i - p + 1]) * 0.994
    return y * env(n, 0.002, dur, 0, 0.03) * 0.8


def pluck_fast(m, dur=0.45, bright=0.5):
    # vectorised approximation of a plucked string (sum of decaying harmonics)
    f = mtof(m); t = t_(dur); y = np.zeros_like(t)
    for k in range(1, 9):
        if f * k > 14000: break
        y += (bright ** (k - 1)) / k * np.sin(2 * np.pi * f * k * t) * np.exp(-t * (5 + 3.5 * k))
    return y * env(len(t), 0.002, 0.0, 1.0, 0.02)


def bassoon(m, dur, vel=1.0):
    f = mtof(m); t = t_(dur)
    vib = 1 + 0.004 * np.sin(2 * np.pi * 5.2 * t) * np.clip(t / 0.25, 0, 1)
    ph = 2 * np.pi * f * np.cumsum(vib) / SR
    y = 0.6 * np.sign(np.sin(ph)) * 0.5 + 0.5 * np.sin(ph) + 0.25 * np.sin(2 * ph)
    y = lp(y, 1400 + 900 * vel)
    return y * env(len(t), 0.02, 0.1, 0.8, 0.06) * 0.35 * vel


def saw(f, t, detune=0.0):
    ph = (f * (1 + detune) * t) % 1.0
    return 2 * ph - 1


def pad(ms, dur, bright=900, att=0.6):
    t = t_(dur); L_ = np.zeros_like(t); R_ = np.zeros_like(t)
    for m in ms:
        f = mtof(m)
        L_ += saw(f, t, -0.004) + saw(f, t, 0.003)
        R_ += saw(f, t, 0.004) + saw(f, t, -0.002)
    e = env(len(t), att, 0, 1, min(0.8, dur / 2))
    lfo = 1 + 0.15 * np.sin(2 * np.pi * 0.2 * t)
    return np.vstack([lp(L_, bright) * e * lfo, lp(R_, bright) * e / lfo]) * 0.06 / max(1, len(ms) ** 0.5)


def strings_trem(ms, dur, vel=1.0):
    t = t_(dur); y = np.zeros((2, len(t)))
    trem = 0.65 + 0.35 * np.sin(2 * np.pi * 9 * t)
    for i, m in enumerate(ms):
        f = mtof(m)
        y[0] += saw(f, t, -0.003 * (i + 1)); y[1] += saw(f, t, 0.003 * (i + 1))
    y = np.vstack([lp(y[0], 1800), lp(y[1], 1800)]) * trem
    return y * env(len(t), 0.4, 0, 1, 0.3) * 0.05 * vel


def bell(m, dur=1.5, vel=1.0):
    f = mtof(m); t = t_(dur)
    mod = 2.0 * np.exp(-t * 3) * np.sin(2 * np.pi * f * 3.5 * t)
    return np.sin(2 * np.pi * f * t + mod) * np.exp(-t * 2.6) * 0.25 * vel


def marimba(m, dur=0.5, vel=1.0):
    f = mtof(m); t = t_(dur)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 7) + 0.3 * np.sin(2 * np.pi * f * 4 * t) * np.exp(-t * 30)
    return y * env(len(t), 0.001, 0, 1, 0.02) * 0.4 * vel


def synth_bass(m, dur, vel=1.0):
    f = mtof(m); t = t_(dur)
    y = saw(f, t) * 0.6 + np.sin(2 * np.pi * f * t)
    cutoff = 300 + 1800 * np.exp(-t * 12)
    out = np.zeros_like(y); z = 0.0
    a = 1 - np.exp(-2 * np.pi * cutoff / SR)
    for i in range(len(y)):  # one-pole sweep
        z += a[i] * (y[i] - z); out[i] = z
    return out * env(len(t), 0.003, 0.08, 0.7, 0.03) * 0.33 * vel


def arp_synth(m, dur=0.2, vel=1.0):
    f = mtof(m); t = t_(dur)
    y = (np.sign(np.sin(2 * np.pi * f * t)) * 0.5 + saw(f, t, 0.005) * 0.5)
    return lp(y, 2600) * np.exp(-t * 9) * 0.14 * vel


def brass(ms, dur=0.6, vel=1.0):
    t = t_(dur); y = np.zeros_like(t)
    for m in ms:
        f = mtof(m); y += saw(f, t, 0.002) + saw(f, t, -0.003)
    cutoff = 700 + 3500 * np.exp(-t * 6)
    y = lp(y, 3500) * env(len(t), 0.015, 0.2, 0.55, 0.15)
    return y * 0.09 * vel / max(1, len(ms) ** 0.5)


def kick(vel=1.0):
    t = t_(0.35); f = 45 + 110 * np.exp(-t * 28)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 9) * 0.9 * vel


def timpani(m=41, vel=1.0):
    t = t_(1.4); f = mtof(m)
    y = np.sin(2 * np.pi * f * t) * np.exp(-t * 2.5) + 0.4 * np.sin(2 * np.pi * f * 1.5 * t) * np.exp(-t * 4)
    y += lp(noise(1.4), 600) * np.exp(-t * 25) * 0.3
    return y * 0.6 * vel


def hat(vel=1.0, open_=False):
    d = 0.25 if open_ else 0.05; t = t_(d)
    return hp(noise(d), 7000) * np.exp(-t * (14 if open_ else 70)) * 0.18 * vel


def snare(vel=1.0):
    t = t_(0.25)
    return (bp(noise(0.25), 1200, 6000) * np.exp(-t * 22) * 0.35 + np.sin(2 * np.pi * 190 * t) * np.exp(-t * 30) * 0.3) * vel


def clap(vel=1.0):
    t = t_(0.2); e = np.exp(-t * 30) + 0.6 * np.exp(-((t - 0.012) % 0.011) * 300) * (t < 0.035)
    return bp(noise(0.2), 900, 5000) * e * 0.3 * vel

# ───────────────────────────── score ─────────────────────────────
mus = buf()
BPM = 120; B = 60 / BPM  # beat = 0.5 s
F_MAJ = {"F": [53, 57, 60], "C": [48, 52, 55], "Dm": [50, 53, 57], "Bb": [46, 50, 53], "Am": [45, 48, 52], "Gm": [43, 46, 50]}


def pizz_comedy(t0, t1, chords, mel=None, vel=1.0):
    """Bouncy oom-pah pizzicato with optional bassoon melody."""
    t = t0; i = 0
    while t < t1 - 1e-6:
        ch = F_MAJ[chords[(i // 4) % len(chords)]]
        beat = i % 4
        if beat in (0, 2):
            put(mus, pluck_fast(ch[0] - 12, 0.4, 0.45), t, 0.55 * vel, -0.25)
        else:
            for k, m in enumerate(ch):
                put(mus, pluck_fast(m + 12, 0.25, 0.55), t + 0.004 * k, 0.22 * vel, 0.3)
        t += B; i += 1
    if mel:
        for (bt, m, d) in mel:
            tt = t0 + bt * B
            if tt < t1:
                put(mus, bassoon(m, d * B), tt, 0.7 * vel, 0.1)


# 0.0–1.7  playful opening while Kiko eats (light pizz + glockenspiel sparkle)
pizz_comedy(0.0, 1.7, ["F", "C"], [(0, 65, 0.5), (0.5, 67, 0.5), (1, 69, 0.5), (1.5, 72, 1), (2.5, 70, 0.5)], 0.9)
for k, m in enumerate([77, 81, 84]):
    put(mus, bell(m, 1.0, 0.6), 0.05 + k * 0.12, 0.5, 0.4)
# 1.70 impact: orchestral hit + timpani
put(mus, brass([53, 57, 60, 65], 0.9, 1.3), F(51), 1.0)
put(mus, timpani(41, 1.2), F(51), 0.9)
# 2.2–5.0  comedic panic (faster pizz, chromatic bassoon run under K2's lunge)
pizz_comedy(2.25, 5.0, ["Dm", "Bb", "C", "F"], [(0, 62, 0.5), (0.5, 63, 0.5), (1, 64, 0.5), (1.5, 65, 0.5), (2, 67, 1), (3.3, 69, 0.4), (3.7, 72, 0.6)], 0.8)
# 5.0–9.5 suspense: low tremolo strings, rising cluster
put(mus, strings_trem([38, 45, 50], 4.6, 0.9), 5.0, 1.0)
put(mus, strings_trem([62, 63], 2.4, 0.5), 7.1, 1.0)
for k in range(8):
    put(mus, pluck_fast(38 + (k % 2) * 1, 0.3, 0.3), 5.0 + k * 0.55, 0.45, -0.2)
# 9.5 record-scratch stop (SFX) → 10.6 mysterious micro world
put(mus, pad([50, 57, 60, 64, 69], 12.5, 700, 1.8), 10.5, 1.0)
for k, m in enumerate([74, 81, 77, 84, 76, 81, 79, 86, 77, 81, 74, 79, 72, 76, 81, 84]):
    put(mus, bell(m, 1.6, 0.55), 10.9 + k * 0.62 + 0.07 * (k % 3), 0.38, -0.5 + (k % 5) * 0.25)
for k in range(10):  # sub pulses
    put(mus, kick(0.35), 11.0 + k * 1.2, 0.5)
# 16.3–21.2 bacteria banter: sneaky pizz bass walk
for k, m in enumerate([38, 41, 43, 44, 45, 43, 41, 40, 38, 41]):
    put(mus, pluck_fast(m, 0.45, 0.35), 16.3 + k * 0.5, 0.6, -0.15)
# 21.3–23.3 montage build: snare roll crescendo + rising brass
for k in range(24):
    put(mus, snare(0.3 + 0.7 * k / 24), 21.3 + k * 0.083, 0.55)
put(mus, brass([50, 57, 62], 1.9, 0.8), 21.35, 0.8)
put(mus, brass([53, 60, 65, 69], 0.7, 1.2), 23.25, 1.0)
# 23.3–39.5 playful electronic science groove (F – Am – Bb – C), quieter under narration
prog = ["F", "Am", "Bb", "C"]
t = 23.3; i = 0
while t < 39.4:
    bar = i // 4; ch = F_MAJ[prog[bar % 4]]; beat = i % 4
    if 30.9 < t < 31.3:  # little drop for the lab whoosh
        t += B; i += 1; continue
    put(mus, kick(0.8), t, 0.55)
    if beat in (1, 3): put(mus, clap(0.8), t, 0.5, 0.05)
    put(mus, hat(0.8), t + B / 2, 0.5, 0.35)
    put(mus, hat(0.5), t, 0.4, -0.35)
    put(mus, synth_bass(ch[0] - 12, B * 0.45), t, 0.75)
    put(mus, synth_bass(ch[0] - 12, B * 0.3), t + B * 0.5, 0.5)
    for s in range(2):
        m = ch[(beat * 2 + s) % 3] + 24
        put(mus, arp_synth(m, 0.22), t + s * B / 2, 0.8, -0.4 if s else 0.4)
    if beat == 0:
        put(mus, marimba(ch[2] + 12, 0.6), t, 0.4, 0.2)
    t += B; i += 1
# 39.5–45.0 light comedy under Kiko/Migs
pizz_comedy(39.6, 45.0, ["Gm", "C", "F", "F"], [(1, 67, 0.5), (1.5, 65, 0.5), (2, 64, 1.5), (5, 62, 0.5), (5.5, 64, 0.5), (6, 65, 2)], 0.7)
# 45.1–46.4 drumroll → MYTH stamp (big hit)
MYTH_T = L["N4"]["start"] + L["N4"]["segs"][1][1]
for k in range(int((MYTH_T - 45.1) / 0.05)):
    put(mus, snare(0.25 + 0.6 * k / 26), 45.1 + k * 0.05, 0.5)
put(mus, brass([46, 53, 58, 62], 1.2, 1.5), MYTH_T, 1.0)
put(mus, timpani(34, 1.4), MYTH_T, 1.0)
put(mus, kick(1.2), MYTH_T, 0.9)
# 47.2–50.3 tiptoe walk to the bin
for k in range(12):
    m = [60, 64, 67, 64][k % 4] - (0 if k < 8 else 2)
    put(mus, pluck_fast(m, 0.2, 0.6), 47.2 + k * 0.25, 0.35, 0.3 if k % 2 else -0.3)
# 50–57 pauses & stings
put(mus, bassoon(41, 0.35), 52.2, 0.9); put(mus, bassoon(40, 0.6), 52.55 - 0.2, 0.0)
put(mus, bassoon(43, 0.25), 54.95, 0.8); put(mus, bassoon(38, 0.7), 55.15, 0.8)
put(mus, pad([62, 69, 72, 76], 1.8, 1200, 0.2), 55.4, 0.9)
for k, m in enumerate([81, 84, 88]):
    put(mus, bell(m, 1.0, 0.6), 55.45 + 0.15 * k, 0.5, 0.3)
# 57.1–58.7 cheeky pizz under K7
pizz_comedy(57.15, 58.7, ["F", "C"], [(0.5, 72, 0.5), (1, 70, 0.5), (1.5, 69, 0.5), (2, 67, 0.5)], 0.7)
# 58.73 series sting: "MYTH OR REAL?" 4-note motif + hit
TITLE_T = F(1762)
put(mus, brass([53, 60, 65], 0.25, 1.2), TITLE_T, 1.0)
for k, m in enumerate([65, 72, 70, 77]):
    put(mus, brass([m, m - 12], 0.22 if k < 3 else 0.7, 1.0), TITLE_T + 0.28 + k * 0.17, 0.9)
    put(mus, bell(m + 12, 0.8, 0.5), TITLE_T + 0.28 + k * 0.17, 0.4)
put(mus, timpani(41, 1.0), TITLE_T + 0.28 + 3 * 0.17, 0.8)
put(mus, kick(1.0), TITLE_T, 0.8)

# ───────────────────────────── SFX ─────────────────────────────
sfx = buf()


def crunch(dur=0.18, vel=1.0):
    t = t_(dur); y = np.zeros_like(t)
    for k in range(14):
        i = int(rng.uniform(0, 0.8) * len(t)); n = int(0.006 * SR)
        y[i:i + n] += bp(noise(n / SR), 1800, 9000) * np.exp(-np.arange(n) / (n / 4))
    return y * vel * 0.8


def whistle_down(dur, f0=1900, f1=500, vel=1.0):
    t = t_(dur); f = f0 * (f1 / f0) ** (t / dur)
    y = np.sin(2 * np.pi * np.cumsum(f * (1 + 0.01 * np.sin(2 * np.pi * 6 * t))) / SR)
    return y * env(len(t), 0.02, 0, 1, 0.08) * 0.22 * vel


def whistle_up(dur, f0=600, f1=2400, vel=1.0):
    return whistle_down(dur, f0, f1, vel)


def thud(vel=1.0, f0=90):
    t = t_(0.5); f = f0 + 80 * np.exp(-t * 30)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 10) + lp(noise(0.5), 900) * np.exp(-t * 35) * 0.6
    return y * vel * 0.8


def whoosh(dur=0.5, vel=1.0, up=True):
    t = t_(dur); x = noise(dur); fc = np.linspace(400, 4500, len(t)) if up else np.linspace(4500, 400, len(t))
    y = np.zeros_like(x); z1 = z2 = 0.0
    g = 1 - np.exp(-2 * np.pi * fc / SR)
    for i in range(len(x)):
        z1 += g[i] * (x[i] - z1); z2 += g[i] * (z1 - z2); y[i] = z1 - z2
    return y * np.sin(np.pi * t / dur) ** 2 * 0.9 * vel


def tick(vel=1.0, f=3200):
    t = t_(0.03)
    return (np.sin(2 * np.pi * f * t) * 0.6 + bp(noise(0.03), 2000, 8000) * 0.5) * np.exp(-t * 220) * 0.5 * vel


def scratch(vel=1.0):
    t = t_(0.45); sp = np.sin(2 * np.pi * 2.3 * t) * (1 - t / 0.45)
    f = 300 + 900 * np.abs(sp)
    y = bp(noise(0.45), 300, 3000) * 0.6 + np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3
    return y * env(len(t), 0.005, 0, 1, 0.05) * vel * 0.7


def rumble(dur=2.0, vel=1.0):
    t = t_(dur)
    return lp(noise(dur), 120, 4) * 3.0 * np.exp(-t * 1.5) * vel + np.sin(2 * np.pi * 38 * t) * np.exp(-t * 2.2) * 0.6 * vel


def bubble(vel=1.0):
    t = t_(0.08); f0 = rng.uniform(500, 1400)
    f = f0 * (1 + 2.5 * t / 0.08)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40) * 0.25 * vel


def pop(vel=1.0):
    t = t_(0.06); f = rng.uniform(700, 1200) * np.exp(-t * 25)
    return np.sin(2 * np.pi * np.cumsum(f + 200) / SR) * np.exp(-t * 60) * 0.5 * vel


def squish(vel=1.0):
    t = t_(0.35); x = lp(noise(0.35), 1200) * np.exp(-t * 9)
    w = 1 + 0.6 * np.sin(2 * np.pi * 14 * t)
    return x * w * 0.6 * vel + np.sin(2 * np.pi * (120 - 60 * t) * t) * np.exp(-t * 12) * 0.4 * vel


def sparkle(dur=1.0, vel=1.0):
    y = np.zeros(int(dur * SR))
    for k in range(18):
        s = bell(rng.choice([84, 88, 91, 93, 96]), 0.4, 0.4); i = int(rng.uniform(0, dur - 0.4) * SR)
        y[i:i + len(s)] += s
    return y * vel


def footstep(vel=1.0):
    t = t_(0.12)
    return (lp(noise(0.12), 2500) * np.exp(-t * 60) * 0.5 + np.sin(2 * np.pi * 110 * t) * np.exp(-t * 40) * 0.4) * vel


def lid(vel=1.0, close=False):
    t = t_(0.35)
    y = np.zeros_like(t)
    for fr in ([420, 1130, 2210] if close else [610, 1520, 2890]):
        y += np.sin(2 * np.pi * fr * t) * np.exp(-t * (14 + fr / 300))
    return (y * 0.25 + bp(noise(0.35), 500, 5000) * np.exp(-t * 50) * 0.5) * vel


def gulp(vel=1.0):
    t = t_(0.28); f = 180 + 520 * np.exp(-((t - 0.09) / 0.04) ** 2)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-((t - 0.1) / 0.08) ** 2) * 0.6 * vel


def cricket(dur=0.9, vel=1.0):
    t = t_(dur); chirp = (np.sin(2 * np.pi * 30 * t) > 0.3) * (np.sin(2 * np.pi * 2.6 * t) > 0)
    return np.sin(2 * np.pi * 4300 * t) * chirp * 0.09 * vel


def clink(vel=1.0):
    t = t_(0.4); y = sum(np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, d in [(3100, 18), (4700, 25), (6900, 35)])
    return y * 0.12 * vel


def room_tone(dur):
    x = lp(noise(dur), 400, 2) * 0.05 + hp(lp(noise(dur), 3000), 800) * 0.006
    t = t_(dur)
    car = lp(noise(dur), 300) * 0.04 * np.clip(np.sin(np.pi * np.clip((t - 3.0) / 5, 0, 1)), 0, 1)
    return x + car


def micro_amb(dur):
    t = t_(dur)
    return lp(noise(dur), 200, 3) * 0.18 + np.sin(2 * np.pi * 55 * t) * 0.03 * (1 + 0.5 * np.sin(2 * np.pi * 0.3 * t))


# ambiences (kitchen 0–11.2, 39.6–55.4, 56.9–60 ; micro 11.2–23.3, 55.45–56.9 ; lab 31–39.6)
amb = buf()
for a_, b_ in [(0, 11.25), (39.7, 55.45), (56.95, 60)]:
    x = room_tone(b_ - a_); x *= env(len(x), 0.15, 0, 1, 0.15); put(amb, np.vstack([x, np.roll(x, 900)]), a_, 1.0)
for a_, b_ in [(11.15, 31.0), (55.45, 56.95)]:
    x = micro_amb(b_ - a_); x *= env(len(x), 0.3, 0, 1, 0.3); put(amb, np.vstack([x, np.roll(x, 700)]), a_, 1.0)
x = lp(noise(8.6), 150) * 0.05 + np.sin(2 * np.pi * 60 * t_(8.6)) * 0.01
put(amb, np.vstack([x, np.roll(x, 400)]) * env(len(x), 0.2, 0, 1, 0.3), 31.0, 1.0)  # lab hum

# scene 1: crunchy bites, slip, whistle, impact
put(sfx, crunch(0.2, 0.9), 0.25, 0.8, -0.1); put(sfx, crunch(0.15, 0.6), 0.55, 0.6, -0.1)
put(sfx, whoosh(0.25, 0.5), F(21), 0.6, 0.2)
put(sfx, whistle_down(F(51) - F(23), 2200, 420), F(23), 0.8, 0.15)
put(sfx, thud(1.2, 80), F(51), 1.0, 0.1); put(sfx, crunch(0.25, 0.7), F(51) + 0.01, 0.6, 0.25)
for k in range(6): put(sfx, tick(0.4, 4800 + k * 300), F(52) + k * 0.05, 0.4, rng.uniform(-0.5, 0.5))  # crumbs
put(sfx, kick(1.0), F(54), 0.7)  # bass hit on Kiko's shock cut
put(sfx, whoosh(0.35, 0.8), F(98), 0.8, 0.3)  # lunge
for k in range(5): put(sfx, footstep(0.8), F(104) + k * 0.16, 0.6, 0.2 + 0.05 * k)
# scene 2: Migs footsteps in, pickup, wrist catch
for k in range(9): put(sfx, footstep(0.7), F(152) + k * 0.31, 0.55, 0.6 - 0.05 * k)
put(sfx, crunch(0.1, 0.4), F(163), 0.5)
put(sfx, whoosh(0.2, 0.6), F(198), 0.6, 0.2); put(sfx, thud(0.5, 160), F(204), 0.6, 0.1)  # wrist catch slap
put(sfx, clink(0.6), F(270), 0.5, 0.4)  # glasses glint
for k in range(10): put(sfx, tick(0.8), 5.0 + k * 0.5, 0.5, -0.4)  # suspense ticking (kitchen clock)
put(sfx, scratch(1.0), F(285) - 0.05, 0.9)
# scene 3: whoosh into the micro world, landing boom, rumble, bubbles
put(sfx, whoosh(1.0, 1.0), F(300) + 0.3, 0.8)
put(sfx, sparkle(0.8, 0.6), F(334), 0.5)
put(sfx, whoosh(1.2, 0.7, up=False), F(345), 0.6, -0.2)
put(sfx, thud(1.5, 50), F(432), 1.0); put(sfx, rumble(2.2, 1.0), F(432), 0.9)
for k in range(30): put(sfx, bubble(rng.uniform(0.4, 1)), rng.uniform(11.6, 22.5), 0.35, rng.uniform(-0.8, 0.8))
# scene 4: stopwatch, montage pops, thrown stopwatch
for k in range(6): put(sfx, tick(0.7, 2600), F(500) + 0.2 + k * 0.5, 0.45, -0.4)
put(sfx, whistle_up(0.25, 900, 2600, 0.6), F(628), 0.5, 0.1)  # boss point
for k in range(14): put(sfx, pop(0.9), F(640 + k * 1.3) + 0.15, 0.6, -0.7 + k * 0.1)
put(sfx, whoosh(0.4, 0.8), F(660), 0.7, -0.4)
# scene 5: slow contact squish + sparkle transfer, timer pulses, label pop
put(sfx, whoosh(1.0, 0.6, up=False), F(700), 0.5)
put(sfx, squish(1.0), F(742), 0.9); put(sfx, sparkle(1.4, 0.7), F(745), 0.5)
for k in range(14): put(sfx, tick(0.6, 2000 if k % 2 else 2600), F(712) + k * 0.5, 0.5, 0.0)
put(sfx, pop(1.2), F(838), 0.7); put(sfx, whistle_up(0.18, 1200, 2400, 0.5), F(838), 0.4)
# scene 6: lab labels + whip pan
n3 = L["N3"]; segF = [(round((n3["start"] + s[1]) * 30), round((n3["start"] + s[2]) * 30)) for s in n3["segs"]]
for fr in [segF[0][1] - 14, segF[1][0] + 6, segF[2][0] + 10]:
    put(sfx, pop(1.0), F(fr), 0.6); put(sfx, whoosh(0.25, 0.5), F(fr) - 0.1, 0.5)
put(sfx, whoosh(0.45, 1.0), F(segF[3][0]) - 0.05, 0.8)
put(sfx, whoosh(0.6, 0.8), F(930) - 0.2, 0.6)
# scene 7: back to kitchen, sweat, gulp
put(sfx, whoosh(0.8, 0.9, up=False), F(1190), 0.8)
put(sfx, gulp(1.0), 44.35, 0.9)
# scene 8: stamp, footsteps to bin, pedal, lid, drop, lid close
put(sfx, thud(1.4, 70), MYTH_T, 0.9)
for k in range(7): put(sfx, footstep(0.7), F(1418) + k * 0.2, 0.5, 0.3)
put(sfx, footstep(1.0), F(1455), 0.6, 0.4); put(sfx, lid(1.0), F(1458), 0.7, 0.4)
put(sfx, thud(0.8, 120), F(1474), 0.6, 0.4); put(sfx, lid(1.0, close=True), F(1485), 0.8, 0.4)
# scene 9: scratch-head rustle, thumbs-up ding, cricket pauses, Migs shock, lazy insert
put(sfx, crunch(0.3, 0.2), F(1506), 0.4)
put(sfx, bell(88, 0.6, 0.6), F(1630), 0.4)
put(sfx, cricket(0.4), L["K5"]["end"] + 0.05, 1.0, 0.5)
put(sfx, cricket(0.6), L["K6"]["end"] + 0.05, 1.0, -0.5)
put(sfx, whoosh(0.35, 0.8), F(1640) - 0.1, 0.6)
put(sfx, whoosh(0.4, 0.6, up=False), F(1664) - 0.15, 0.5)
for k in range(5): put(sfx, bubble(0.8), F(1666) + k * 0.25, 0.4, 0.3)
# scene 10: glasses off, carrot whoosh to camera, final hit
put(sfx, clink(1.0), F(1756), 0.5, 0.5)
put(sfx, whoosh(0.85, 1.0), F(1772), 0.9)
put(sfx, thud(1.0, 60), TITLE_T, 0.6)

# ───────────────────────────── dialogue ─────────────────────────────
dlg = buf()
PAN = {"kiko": -0.08, "migs": 0.1, "narrator": 0.0, "boss": 0.0, "small": -0.15, "lazy": 0.15}
for d in DLG:
    x, sr = sf.read(os.path.join(ROOT, "audio/lines", d["id"] + ".wav"))
    assert sr == SR
    put(dlg, x, d["start"], 1.0, PAN.get(d["speaker"], 0))
# narrator a touch of room for the "science" voice
dlg = np.vstack([dlg[0], dlg[1]])

# ───────────────────────────── mix ─────────────────────────────
# compute ducking at a decimated rate for speed
def duck(sig, depth_db):
    dec = 48
    lvl = np.abs(sig).max(axis=0)
    lv = lvl[: N // dec * dec].reshape(-1, dec).max(axis=1)
    on = np.convolve((lv > 0.02).astype(float), np.ones(int(0.15 * SR / dec)), mode="same") > 0
    g = np.ones(len(on)); cur = 1.0; lo = 10 ** (depth_db / 20)
    a_c = 1 - np.exp(-dec / (0.03 * SR)); r_c = 1 - np.exp(-dec / (0.35 * SR))
    for i in range(len(on)):
        tgt = lo if on[i] else 1.0
        cur += (a_c if tgt < cur else r_c) * (tgt - cur); g[i] = cur
    g = np.repeat(g, dec); g = np.concatenate([g, np.full(N - len(g), g[-1])])
    return g


gm = duck(dlg, -10.0)
ga = duck(dlg, -5.0)
music_bus = mus * gm * 0.55
amb_bus = amb * ga * 0.9
sfx_bus = sfx * 0.8
dlg_bus = dlg * 1.0
# simple glue: gentle saturation on music, room reverb-ish early reflections on dialogue
music_bus = np.tanh(music_bus * 1.2) / 1.2
mix = music_bus + amb_bus + sfx_bus + dlg_bus
mix = np.vstack([hp(mix[0], 25), hp(mix[1], 25)])
# fade the very last 120 ms so the file ends cleanly (no click), no black/silent tail
fade = int(0.12 * SR); mix[:, -fade:] *= np.linspace(1, 0, fade)

meter = pyln.Meter(SR)


def true_peak(x):
    up = signal.resample_poly(x, 4, 1, axis=1)
    return 20 * np.log10(np.abs(up).max() + 1e-12)


def limiter(x, ceiling_db=-1.2, look=0.003, rel=0.08):
    c = 10 ** (ceiling_db / 20)
    up = signal.resample_poly(x, 4, 1, axis=1)
    pk = np.abs(up).max(axis=0).reshape(-1, 4).max(axis=1)[:x.shape[1]]
    need = np.minimum(1.0, c / np.maximum(pk, 1e-9))
    w = int(look * SR)
    # min over lookahead window
    from scipy.ndimage import minimum_filter1d
    need = minimum_filter1d(need, size=2 * w + 1)
    need = np.convolve(need, np.ones(w) / w, mode="same")  # smooth attack, stays <= required gain
    g = np.empty_like(need); cur = 1.0; r_c = 1 - np.exp(-1 / (rel * SR))
    for i in range(len(need)):
        cur = need[i] if need[i] < cur else cur + r_c * (need[i] - cur); g[i] = cur
    return x * g


for it in range(4):
    lufs = meter.integrated_loudness(mix.T)
    mix *= 10 ** ((-14.0 - lufs) / 20)
    # keep ~0.7 dB headroom: AAC encoding adds inter-sample overshoot
    if true_peak(mix) > -1.75:
        mix = limiter(mix, -1.9)
lufs = meter.integrated_loudness(mix.T); tp = true_peak(mix)
print(f"integrated {lufs:.2f} LUFS, true peak {tp:.2f} dBTP")
os.makedirs(os.path.join(ROOT, "public"), exist_ok=True)
os.makedirs(os.path.join(ROOT, "audio/stems"), exist_ok=True)
sf.write(os.path.join(ROOT, "public/mix.wav"), mix.T.astype(np.float32), SR, subtype="FLOAT")
for name, b in [("music", music_bus), ("sfx", sfx_bus), ("ambience", amb_bus), ("dialogue", dlg_bus)]:
    sf.write(os.path.join(ROOT, f"audio/stems/{name}.wav"), (b.T * 0.9).astype(np.float32), SR, subtype="FLOAT")
json.dump({"integrated_lufs": round(lufs, 2), "true_peak_dbtp": round(tp, 2)}, open(os.path.join(ROOT, "audio/loudness.json"), "w"))

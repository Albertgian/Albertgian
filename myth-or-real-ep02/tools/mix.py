"""EP02 soundtrack: original synthesized music + synthesized SFX + dialogue, mixed to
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


def groove(t0, t1, prog=("F", "Am", "Bb", "C"), vel=1.0, skip=()):
    t = t0; i = 0
    while t < t1 - 1e-6:
        bar = i // 4; ch = F_MAJ[prog[bar % len(prog)]]; beat = i % 4
        if any(a < t < b for a, b in skip):
            t += B; i += 1; continue
        put(mus, kick(0.8), t, 0.5 * vel)
        if beat in (1, 3): put(mus, clap(0.8), t, 0.45 * vel, 0.05)
        put(mus, hat(0.8), t + B / 2, 0.45 * vel, 0.35)
        put(mus, synth_bass(ch[0] - 12, B * 0.45), t, 0.7 * vel)
        put(mus, synth_bass(ch[0] - 12, B * 0.3), t + B * 0.5, 0.45 * vel)
        for s_ in range(2):
            m = ch[(beat * 2 + s_) % 3] + 24
            put(mus, arp_synth(m, 0.22), t + s_ * B / 2, 0.75 * vel, -0.4 if s_ else 0.4)
        if beat == 0:
            put(mus, marimba(ch[2] + 12, 0.6), t, 0.4 * vel, 0.2)
        t += B; i += 1


fr = lambda frame: frame / 30.0
n2 = L["N2"]; n3 = L["N3"]; n4 = L["N4"]
seg = lambda d, k: (d["start"] + d["segs"][k][1], d["start"] + d["segs"][k][2])
MYTH_T = seg(n4, 1)[0]
JAM_A = round(seg(n4, 3)[0] * 30 - 2) / 30; JAM_B = round(seg(n4, 4)[0] * 30 - 2) / 30
G2_T = L["G2"]["start"]
TITLE_T = fr(1762)

# 0–1.4 chewing: light pizz + glock sparkle
pizz_comedy(0.0, 1.35, ["F", "C"], [(0, 65, 0.5), (0.5, 67, 0.5), (1, 69, 0.5), (1.5, 72, 0.6)], 0.85)
for k, m in enumerate([77, 81, 84]): put(mus, bell(m, 1.0, 0.6), 0.05 + k * 0.12, 0.45, 0.4)
# 1.4 POP + 1.83 GULP stings
put(mus, brass([53, 57, 60, 65], 0.5, 1.1), fr(42), 0.8)
put(mus, timpani(38, 1.1), fr(55), 0.9); put(mus, bassoon(41, 0.5), fr(55) + 0.05, 0.9)
# 2.1–5.0 comedic panic
pizz_comedy(2.2, 5.0, ["Dm", "Bb", "C", "F"], [(0, 62, 0.5), (0.5, 63, 0.5), (1, 64, 0.5), (1.5, 65, 0.5), (2, 67, 1), (3.3, 69, 0.4), (3.7, 72, 0.6)], 0.75)
# 5.0–8.5 Migs teases: sneaky pizz bass walk
for k, m in enumerate([38, 41, 43, 44, 45, 43, 41, 40]): put(mus, pluck_fast(m, 0.45, 0.35), 5.0 + k * 0.45, 0.6, -0.15)
put(mus, strings_trem([62, 63], 2.2, 0.5), 6.3, 1.0)
# 8.6 "SEVEN YEARS?!" hit
put(mus, brass([50, 57, 62, 65], 0.9, 1.4), L["K2"]["start"], 1.0); put(mus, timpani(38, 1.3), L["K2"]["start"], 1.0)
# 10.0–13.3 the dive: mysterious pad + falling bells
put(mus, pad([50, 57, 60, 64, 69], 13.0, 650, 1.2), 10.0, 1.0)
for k, m in enumerate([86, 84, 81, 79, 77, 76, 74, 72, 69, 67]): put(mus, bell(m, 1.0, 0.5), 11.0 + k * 0.2, 0.35, -0.5 + (k % 5) * 0.25)
# 13.2–16.0 stomach reveal: bells + sub pulses
for k, m in enumerate([74, 81, 77, 84, 76, 81]): put(mus, bell(m, 1.6, 0.5), 13.3 + k * 0.5, 0.35, -0.5 + (k % 5) * 0.25)
for k in range(6): put(mus, kick(0.35), 13.3 + k * 1.0, 0.45)
# 16.2–18.3 Gummy: playful marimba
for k, m in enumerate([72, 76, 79, 84, 79, 76, 77, 81]): put(mus, marimba(m, 0.4), 16.25 + k * 0.25, 0.7, 0.2)
# 18.3–20.3 Chief: march (snare + brass)
for k in range(8): put(mus, snare(0.6 if k % 2 else 0.9), 18.35 + k * 0.25, 0.5)
put(mus, brass([53, 60, 65], 0.35, 1.0), 18.35, 0.8); put(mus, brass([55, 62, 67], 0.6, 1.0), 19.1, 0.8)
# 20.3–22.3 tug-of-war: tension tremolo, 22.27 snap
put(mus, strings_trem([50, 51], 2.0, 0.8), 20.3, 1.0)
put(mus, brass([53, 57, 60, 65], 0.5, 1.2), fr(668), 0.9)
# 23.3–39.5 the science: electronic groove (quieter under narration), tiny drop at the tunnel whoosh
groove(23.3, 39.4, vel=0.95, skip=((30.85, 31.25),))
# 39.5–44.5 light comedy back in the kitchen
pizz_comedy(39.6, 44.5, ["Gm", "C", "F", "F"], [(1, 67, 0.5), (1.5, 65, 0.5), (2, 64, 1.5), (5, 62, 0.5), (5.5, 64, 0.5), (6, 65, 2)], 0.7)
# 44.6–MYTH drumroll → stamp
nroll = int((MYTH_T - 44.6) / 0.05)
for k in range(nroll): put(mus, snare(0.25 + 0.6 * k / max(1, nroll)), 44.6 + k * 0.05, 0.5)
put(mus, brass([46, 53, 58, 62], 1.2, 1.5), MYTH_T, 1.0); put(mus, timpani(34, 1.4), MYTH_T, 1.0); put(mus, kick(1.2), MYTH_T, 0.9)
# 46.3 finger wag: bassoon "uh-uh"
put(mus, bassoon(48, 0.25), 46.3, 0.8); put(mus, bassoon(45, 0.45), 46.6, 0.8)
# jam insert: sad trombone-ish bassoon slide down
for k, m in enumerate([50, 49, 48, 47]): put(mus, bassoon(m, 0.5 if k < 3 else 1.0, 0.9), JAM_A + 0.2 + k * 0.5, 0.8)
# up high, away from little kids: rising bells
for k, m in enumerate([72, 76, 79, 84]): put(mus, bell(m, 0.9, 0.5), JAM_B + 0.3 + k * 0.18, 0.4, 0.3)
# 52–55.8 pauses & stings
put(mus, bassoon(43, 0.25), L["M3"]["end"] + 0.05, 0.8); put(mus, bassoon(38, 0.7), L["K5"]["end"] + 0.05, 0.8)
# bye-bye: glowing pad + bells
put(mus, pad([65, 69, 72, 77], 1.6, 1400, 0.2), G2_T - 0.2, 0.9)
for k, m in enumerate([84, 88, 91]): put(mus, bell(m, 1.0, 0.6), G2_T + 0.15 * k, 0.5, 0.3)
# 57.2–58.7 cheeky pizz under K6
pizz_comedy(57.25, 58.7, ["F", "C"], [(0.5, 72, 0.5), (1, 70, 0.5), (1.5, 69, 0.5), (2, 67, 0.5)], 0.7)
# 58.73 series sting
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




def boing(vel=1.0, f0=180, dur=0.5):
    t = t_(dur); f = f0 * (1 + 0.6 * np.exp(-t * 6) * np.sin(2 * np.pi * 9 * t)) * (1 + 0.8 * t)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 5) * 0.55 * vel


def stretch_snd(dur=1.5, vel=1.0):
    t = t_(dur); f = 140 + 90 * np.sin(2 * np.pi * 0.7 * t) + 40 * np.sin(2 * np.pi * 5.5 * t)
    y = np.sin(2 * np.pi * np.cumsum(f) / SR) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / SR)
    return lp(y, 900) * env(len(t), 0.1, 0, 1, 0.2) * 0.25 * vel


def crack(vel=1.0):
    y = np.zeros(int(0.25 * SR))
    for k in range(4):
        i = int((0.012 + k * 0.018 + rng.uniform(0, 0.01)) * SR); n = int(0.004 * SR)
        y[i:i + n] += bp(noise(n / SR), 1500, 7000) * np.exp(-np.arange(n) / (n / 5)) * (1 - k * 0.15)
    return y * 1.4 * vel


def gurgle(dur=1.2, vel=1.0):
    y = np.zeros(int(dur * SR))
    for k in range(int(dur * 9)):
        s = bubble(rng.uniform(0.3, 0.9)); s = lp(s, 700); i = int(rng.uniform(0, dur - 0.1) * SR)
        y[i:i + len(s)] += s * 1.6
    return y * vel


def slurp(dur=1.6, vel=1.0):
    t = t_(dur); f = 900 * (0.25 ** (t / dur))
    y = bp(noise(dur), 200, 2200) * (0.5 + 0.5 * np.sin(2 * np.pi * np.cumsum(f) / SR * 0.02))
    return lp(y, 1800) * env(len(t), 0.05, 0, 1, 0.3) * 0.5 * vel

# ambiences: kitchen 0–10.1, 39–60 (except the gut inserts); gut 10.1–39.1 + inserts
amb = buf()
for a_, b_ in [(0, 10.15), (39.0, JAM_A), (JAM_B, G2_T - 0.15), (L["G2"]["end"] + 0.05, 60)]:
    x = room_tone(b_ - a_); x *= env(len(x), 0.15, 0, 1, 0.15); put(amb, np.vstack([x, np.roll(x, 900)]), a_, 1.0)
for a_, b_ in [(10.1, 39.1), (JAM_A, JAM_B), (G2_T - 0.15, L["G2"]["end"] + 0.1)]:
    x = micro_amb(b_ - a_) * 0.8 + lp(noise(b_ - a_), 300) * 0.05; x *= env(len(x), 0.3, 0, 1, 0.3); put(amb, np.vstack([x, np.roll(x, 700)]), a_, 1.0)
for k in range(10): put(amb, gurgle(1.0, 0.7), 13.5 + k * 2.6, 0.5, rng.uniform(-0.6, 0.6))

# scene 1: chewing, bubble inflates, POP, shards slap, GULP
for k in range(5): put(sfx, squish(0.3), 0.1 + k * 0.24, 0.25)
put(sfx, whistle_up(fr(42) - fr(12), 300, 900, 0.5), fr(12), 0.5)
put(sfx, pop(1.6), fr(42), 1.0); put(sfx, clap(1.2), fr(42), 0.7); put(sfx, thud(0.4, 200), fr(46), 0.5)
put(sfx, squish(0.9), fr(47), 0.7)
put(sfx, gulp(1.3), fr(53), 1.0); put(sfx, gulp(0.8), fr(53) + 0.12, 0.6)
put(sfx, kick(0.9), fr(55), 0.6)
# scene 2: Migs footsteps, pointing whoosh, panic hit, record scratch
for k in range(8): put(sfx, footstep(0.7), fr(152) + k * 0.31, 0.55, 0.6 - 0.05 * k)
put(sfx, whoosh(0.25, 0.5), fr(214), 0.5, 0.3); put(sfx, clink(0.6), fr(236), 0.5, 0.4)
put(sfx, whoosh(0.3, 0.8), L["K2"]["start"] - 0.1, 0.6)
put(sfx, scratch(1.0), fr(285) - 0.05, 0.9)
# scene 3: push into the mouth, slide down the food pipe, stomach, SPLAT
put(sfx, whoosh(1.0, 1.0), fr(300) + 0.1, 0.8)
put(sfx, slurp(2.0, 1.0), fr(330), 0.8)
put(sfx, whoosh(1.4, 0.7, up=False), fr(345), 0.6, -0.2)
put(sfx, whistle_down(fr(432) - fr(398), 1800, 350, 0.8), fr(398), 0.6)
put(sfx, squish(1.4), fr(432), 1.0); put(sfx, thud(1.2, 60), fr(432), 0.8); put(sfx, gurgle(1.0, 1.0), fr(434), 0.6)
# scene 4: Gummy bounce, crew marches in, tug-of-war stretch, SNAP back
for k in range(3): put(sfx, boing(0.5, 260 + 40 * k, 0.3), fr(498) + k * 0.42, 0.5)
put(sfx, squish(0.6), fr(546), 0.5)
for k in range(14): put(sfx, footstep(0.35), L["C1"]["start"] - 1.0 + k * 0.15, 0.35, -0.5)  # chief + crew march in
put(sfx, whistle_up(0.25, 900, 2600, 0.6), L["C1"]["start"] + 0.35, 0.5)
put(sfx, stretch_snd(2.2, 1.0), fr(600), 0.8)
put(sfx, boing(1.3, 120, 0.8), fr(668), 1.0)
for k in range(6): put(sfx, pop(0.8), fr(668) + 0.06 * k, 0.5, -0.7 + k * 0.28)
# scene 5: sweeteners + flavours sparkle away, chips pop, Nib trampoline boings
put(sfx, sparkle(2.0, 0.8), seg(n2, 0)[0] + 0.1, 0.55)
put(sfx, pop(1.1), seg(n2, 0)[0] + 0.2, 0.5); put(sfx, pop(1.1), seg(n2, 1)[0], 0.5)
for k in range(4): put(sfx, boing(0.9 - 0.15 * k, 200 + 30 * k, 0.4), seg(n2, 2)[0] - 0.2 + k * 0.45, 0.7)
put(sfx, whoosh(0.5, 0.9), fr(918), 0.7)
# scene 6: into the gut tunnel, rhythmic squeeze, calendar strike + ding
put(sfx, whoosh(0.8, 0.9, up=False), fr(928), 0.7)
for k in range(15): put(sfx, squish(0.45), 31.1 + k * 0.5, 0.35, (-0.3, 0.3)[k % 2])
put(sfx, whoosh(0.25, 0.6), seg(n3, 2)[0] + 0.33, 0.5); put(sfx, bell(91, 0.6, 0.6), seg(n3, 2)[0] + 1.4, 0.45)
put(sfx, whoosh(0.8, 0.9), fr(1158), 0.7)
# scene 7: whoosh back, relieved sigh
put(sfx, whoosh(0.6, 0.6, up=False), fr(1170), 0.5)
# scene 8: stamp, reach for gum, wag ticks, jam insert squish, lift whistle
put(sfx, thud(1.4, 70), MYTH_T, 0.9)
put(sfx, crunch(0.1, 0.3), fr(1396), 0.4)
for k in range(3): put(sfx, tick(0.7, 2400), fr(1400) + k * 0.2, 0.5, 0.4)
put(sfx, whoosh(0.4, 0.7, up=False), JAM_A - 0.1, 0.6); put(sfx, squish(1.0), JAM_A + 0.15, 0.7); put(sfx, gurgle(1.2, 0.8), JAM_A + 0.6, 0.6)
put(sfx, whoosh(0.4, 0.6), JAM_B - 0.1, 0.5); put(sfx, whistle_up(0.6, 500, 1600, 0.6), JAM_B + 0.3, 0.45)
# scene 9: scratch-head rustle, cricket pause, whoosh to the exit, bye-bye sparkle
put(sfx, crunch(0.3, 0.2), fr(1568), 0.4)
put(sfx, cricket(0.5), L["M3"]["end"] + 0.05, 1.0, 0.5)
put(sfx, whoosh(0.35, 0.7), G2_T - 0.2, 0.6); put(sfx, sparkle(1.0, 0.6), G2_T, 0.5)
# scene 10: knuckle cracks, glasses off, fists to camera, final hit
put(sfx, crack(1.0), fr(1724), 0.9, -0.1); put(sfx, crack(0.9), fr(1732), 0.85, 0.1)
put(sfx, clink(1.0), fr(1758), 0.5, 0.5)
put(sfx, whoosh(0.85, 1.0), fr(1772), 0.9)
put(sfx, thud(1.0, 60), TITLE_T, 0.6)

# ───────────────────────────── dialogue ─────────────────────────────
dlg = buf()
PAN = {"kiko": -0.08, "migs": 0.1, "narrator": 0.0, "gummy": 0.0, "chief": -0.12, "nib": 0.15}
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

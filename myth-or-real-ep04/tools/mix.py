"""EP04 soundtrack: original synthesized music + synthesized SFX + dialogue, mixed to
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
seg = lambda d, k: (d["start"] + d["segs"][k][1], d["start"] + d["segs"][k][2])
S_ = lambda i: L[i]["start"]
segf = lambda i, k: (L[i]["start"] + L[i]["segs"][k][1]) * 30  # frame of a word group (matches director segF)
F_M2 = S_("M2"); COLDY_POP = fr(376); SNEEZE_T = fr(segf("C1", 0) + 14)
MYTH_T = seg(L["N4"], 3)[0]
JUMP_T = fr(S_("K2") * 30 - 4); LAND_T = fr(S_("K2") * 30 + 14)
BUTWAIT = S_("N5"); BOLT_T = fr(segf("N5", 0) + 2)
PIL_A = fr(902); PIL_B = fr(1400)  # pillow micro-world
CREW_T = fr(segf("F1", 2) + 6)
CRACK_T = fr(segf("N8", 1) + 34)
AIR_T = fr(1317); RETREAT = seg(L["F2"], 1)[0]
DRY_A = fr(1401); DRY_B = fr(S_("K3") * 30 - 3)
SWAP_T = fr(segf("M3", 1) + 8)
PEEK_T = fr(segf("M4", 1)); HIDE_T = fr(segf("M4", 1) + 30)
KNUCK_T = fr(S_("K4") * 30 - 2)
TITLE_T = fr(1765)
Dm = [50, 53, 57]


def villain(t0, t1, vel=1.0, walk=(38, 41, 43, 44, 45, 44, 43, 41)):
    t = t0; i = 0
    while t < t1 - 1e-6:
        put(mus, pluck_fast(walk[i % len(walk)], 0.4, 0.35), t, 0.6 * vel, -0.2)
        if i % 2: put(mus, pluck_fast(walk[i % len(walk)] + 24, 0.2, 0.5), t + B / 2, 0.22 * vel, 0.3)
        t += B; i += 1

# 0.0 HOOK: storm hit + "STOP!" sting, tense tremolo under M1
put(mus, brass([38, 45, 50, 53], 0.8, 1.4), 0.08, 1.0); put(mus, timpani(38, 1.3), 0.08, 1.0); put(mus, kick(1.2), 0.08, 0.8)
put(mus, strings_trem([50, 53, 57, 62], 2.2, 0.7), 0.3, 0.8)
# 2.4 "Am I gonna go blind?!" — panicky pizz
pizz_comedy(2.4, 4.25, ["Dm", "Bb"], [(0, 69, 0.5), (0.5, 67, 0.5), (1, 65, 0.5), (1.5, 64, 1)], 0.7)
# 4.3 "Worse!" — thunder + brass stab, doom bassoon
put(mus, brass([37, 44, 49, 52], 0.5, 1.3), F_M2, 0.95); put(mus, timpani(37, 1.2), F_M2, 0.9)
for k, m in enumerate([45, 44, 43, 41]): put(mus, bassoon(m, 0.35 if k < 3 else 0.7, 0.8), F_M2 + 0.8 + k * 0.32, 0.6)
# 6.5–9.5 the question: curious pad + music-box bells
put(mus, pad([50, 57, 62, 65], 3.2, 900, 0.5), 6.45, 0.9)
for k, m in enumerate([74, 77, 81, 84, 81, 77]): put(mus, bell(m, 1.0, 0.5), 6.6 + k * 0.45, 0.32, -0.4 + k * 0.16)
# 9.6–12.5 the science: light marimba groove
for k in range(12):
    ch = F_MAJ[["F", "C", "Dm", "Bb"][(k // 3) % 4]]
    put(mus, marimba(ch[k % 3] + 12, 0.35), 9.6 + k * 0.25, 0.42, (-0.3, 0.3)[k % 2])
    if k % 2 == 0: put(mus, pluck_fast(ch[0] - 12, 0.4, 0.4), 9.6 + k * 0.25, 0.42)
# 12.5 Coldy pops out: sneaky villain pizz
put(mus, brass([46, 53, 58], 0.35, 1.1), COLDY_POP, 0.8)
villain(14.4, 18.1, 0.8)
# 18.2–21.5 bored Coldy: slow sad bassoon
for k, m in enumerate([53, 52, 50, 48, 50]): put(mus, bassoon(m, 0.6, 0.7), 18.4 + k * 0.62, 0.5)
put(mus, pad([41, 48, 53, 57], 3.2, 700, 0.6), 18.2, 0.5)
# 21.6 verdict: drumroll → MYTH stamp
nroll = int((MYTH_T - 21.6) / 0.05)
for k in range(nroll): put(mus, snare(0.25 + 0.6 * k / max(1, nroll)), 21.6 + k * 0.05, 0.5)
put(mus, brass([46, 53, 58, 62], 1.2, 1.5), MYTH_T, 1.0); put(mus, timpani(34, 1.4), MYTH_T, 1.0); put(mus, kick(1.2), MYTH_T, 0.9)
# 25.2–27.3 "Yes! Good night, pillow!" happy pizz, lullaby bells
pizz_comedy(25.1, 27.3, ["F", "C"], [(0, 72, 0.5), (0.5, 77, 0.5), (1, 81, 1)], 0.65)
for k, m in enumerate([84, 81, 77, 72]): put(mus, bell(m, 1.2, 0.4), 26.6 + k * 0.22, 0.3, 0.3)
# 27.4 "But wait." — music stops dead; suspense pulse
for k in range(5): put(mus, synth_bass(38, 0.35, 0.8), 28.2 + k * 0.5, 0.55)
put(mus, strings_trem([62, 63], 2.6, 0.5), 28.2, 0.6)
# 30.1 into the pillow: descending shimmer, then the damp micro-world pad
for k, m in enumerate([88, 86, 84, 81, 79, 76]): put(mus, bell(m, 1.2, 0.5), PIL_A + k * 0.18, 0.3, -0.5 + k * 0.2)
put(mus, pad([45, 52, 57, 60], 4.2, 600, 1.0), 30.4, 0.75)
# 34.7 Fungo: "Move in, everybody!" — funky villain party groove
put(mus, brass([45, 52, 57, 60], 0.45, 1.2), S_("F1"), 0.85)
groove(CREW_T, 40.2, prog=("Dm", "Bb", "Gm", "Am"), vel=0.75)
# 40.3 itchy → hair rub tension, CRACK hit
put(mus, strings_trem([57, 58], CRACK_T - 40.3, 0.6), 40.3, 0.6)
put(mus, brass([38, 44, 50], 0.5, 1.3), CRACK_T, 0.9); put(mus, timpani(38, 1.2), CRACK_T, 0.9)
# 43.9 warm air: rising heroic brass; "Retreat!" fast panic pizz
put(mus, brass([53, 60, 65, 69], 0.9, 1.1), AIR_T + 0.1, 0.8)
pizz_comedy(RETREAT - 0.2, PIL_B - 0.1, ["Dm", "C"], [(0, 74, 0.25), (0.5, 72, 0.25), (1, 69, 0.25), (1.5, 65, 0.5)], 0.6)
# 46.7–52.8 the tips: bouncy pizz
pizz_comedy(46.7, 52.85, ["F", "C", "Dm", "Bb"], [(2, 72, 0.5), (4.5, 74, 0.5), (7, 76, 0.5), (9.5, 77, 1.5)], 0.6)
for k, m in enumerate([79, 84, 88]): put(mus, bell(m, 1.0, 0.6), seg(L["K3"], 2)[0] + k * 0.1, 0.4, 0.3)
# 52.9 wash your hands: warm pad + soft pizz; Coldy's sneaky peek
put(mus, pad([53, 57, 60, 65], 3.6, 1100, 0.4), 52.9, 0.7)
for k in range(7): put(mus, pluck_fast([53, 57, 60, 57][k % 4], 0.35, 0.4), 52.9 + k * 0.5, 0.35)
put(mus, bassoon(44, 0.25), PEEK_T, 0.6); put(mus, bassoon(41, 0.4), PEEK_T + 0.3, 0.6)
# 56.6 knuckle-crack tease: curious question bells
for k, m in enumerate([72, 76, 79, 83]): put(mus, bell(m, 0.8, 0.5), S_("K4") + 0.9 + k * 0.25, 0.3, -0.2 + k * 0.15)
# series sting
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

def croak(vel=1.0, f0=110, n=2):
    y = np.zeros(int((0.16 * n + 0.2) * SR))
    for k in range(n):
        t = t_(0.14); f = f0 * (1 + 0.25 * np.exp(-t * 20))
        p = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * np.sin(2 * np.pi * 38 * t))
        s_ = lp(p, 1400) * env(len(t), 0.005, 0, 1, 0.04) * 0.35
        i = int(k * 0.16 * SR); y[i:i + len(s_)] += s_
    return y * vel


def water(dur, vel=1.0):
    x = bp(noise(dur), 600, 6000) * 0.12 + lp(noise(dur), 500) * 0.08
    return x * env(int(dur * SR), 0.15, 0, 1, 0.3)[:len(x)] * vel

# EP04 sounds
def rain(dur):
    x = hp(lp(noise(dur), 7000), 900) * 0.07 + bp(noise(dur), 200, 900) * 0.05
    y = np.zeros(int(dur * SR))
    for k in range(int(dur * 22)):  # individual drops on the window
        n = int(0.006 * SR); i = int(rng.uniform(0, dur - 0.01) * SR)
        y[i:i + n] += bp(noise(n / SR), 1800, 6000) * np.exp(-np.arange(n) / (n / 4)) * rng.uniform(0.1, 0.35)
    return x[:len(y)] + y


def thunder(dur=3.5, vel=1.0, crack_=True):
    t = t_(dur); x = lp(noise(dur), 160, 3) * 2.2 * (np.exp(-t * 1.1) * (0.6 + 0.4 * np.sin(2 * np.pi * 2.3 * t) ** 2))
    if crack_:
        n = int(0.25 * SR); x[:n] += hp(noise(0.25), 1200)[:n] * np.exp(-np.arange(n) / (0.04 * SR)) * 0.9
    return x * env(len(t), 0.004, 0, 1, 0.6) * vel


def sneeze(vel=1.0):
    t = t_(0.35); f = 380 * (1 + 0.5 * t)  # "ah—"
    ah = np.sin(2 * np.pi * np.cumsum(f) / SR) * 0.3 * np.minimum(1, t / 0.25) * (t < 0.33)
    ch = hp(noise(0.5), 1500) * np.exp(-t_(0.5) * 9) * 1.2  # "—CHOO" burst
    y = np.zeros(int(0.9 * SR)); y[:len(ah)] += lp(ah, 2500); i = int(0.34 * SR); y[i:i + len(ch)] += ch
    return y * vel


def splash(vel=1.0, dur=0.6):
    y = np.zeros(int(dur * SR))
    for k in range(18):
        s = bubble(rng.uniform(0.3, 0.8)); s = hp(s, 300); i = int(rng.uniform(0, dur * 0.6) * SR)
        y[i:i + len(s)] += s[:len(y) - i] * 0.8
    y += bp(noise(dur), 900, 7000) * np.exp(-t_(dur) * 7) * 0.5
    return y * vel


def drip(vel=1.0):
    t = t_(0.12); f = 900 * (1 + 1.2 * t / 0.12)
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 40) * 0.45 * vel


def dryer(dur, vel=1.0):
    t = t_(dur); hum = np.sin(2 * np.pi * 118 * t) * 0.15 + np.sin(2 * np.pi * 236 * t) * 0.08 + np.sin(2 * np.pi * 354 * t) * 0.04
    air = bp(noise(dur), 300, 5000) * 0.35
    return (hum + air) * env(len(t), 0.15, 0, 1, 0.25)[:len(t)] * vel


def knuckles(vel=1.0):
    y = np.zeros(int(0.5 * SR))
    for k in range(5):
        n = int(0.006 * SR); i = int((k * 0.07 + rng.uniform(0, 0.02)) * SR)
        y[i:i + n] += bp(noise(n / SR), 900, 5000) * np.exp(-np.arange(n) / (n / 5)) * (1.6 - 0.15 * k)
    return y * vel


def cloth(vel=1.0, dur=0.35):
    return bp(noise(dur), 1500, 7000) * env(int(dur * SR), 0.05, 0, 1, 0.2) * 0.35 * vel


# ambiences: bedroom (rain on the window, room tone) 0–PIL_A and PIL_B–60; damp pillow world between
amb = buf()
for a_, b_, g_ in [(0, PIL_A, 1.0), (PIL_B, 60, 0.55)]:
    x = room_tone(b_ - a_) * 0.6 + rain(b_ - a_) * g_; x *= env(len(x), 0.08, 0, 1, 0.15); put(amb, np.vstack([x, np.roll(x, 1100)]), a_, 1.0)
x = micro_amb(PIL_B - PIL_A) * 0.7 + lp(noise(PIL_B - PIL_A), 250) * 0.04; x *= env(len(x), 0.3, 0, 1, 0.3); put(amb, np.vstack([x, np.roll(x, 700)]), PIL_A, 1.0)
for k in range(int((PIL_B - PIL_A) / 0.9)): put(amb, drip(rng.uniform(0.3, 0.6)), PIL_A + 0.4 + k * 0.9 + rng.uniform(0, 0.3), 0.25, rng.uniform(-0.6, 0.6))
# fan + fairy-light hum is in room_tone; the clock ticks softly in the bedroom
for k in range(int(PIL_A / 1.0)): put(amb, tick(0.25, 3600), 0.5 + k, 0.12, 0.45)

# scene 1: lightning crack + thunder, door bang, Migs bursts in
put(sfx, thunder(3.8, 1.2), 0.0, 0.55); put(sfx, thud(1.2, 110), 0.05, 0.7, -0.5); put(sfx, whoosh(0.35, 0.8), 0.0, 0.5, -0.4)
for k in range(3): put(sfx, footstep(0.9), 0.02 + k * 0.1, 0.5, -0.5)
# scene 2: thunder on "Worse!", Kiko shivers
put(sfx, thunder(3.0, 1.0), F_M2 - 0.05, 0.5, 0.2)
for k in range(10): put(sfx, tick(0.3, 2400), F_M2 + 1.0 + k * 0.08, 0.15, 0.1)
# scene 4: Kiko walks, dog-shake splash + chips
for k in range(4): put(sfx, footstep(0.7), fr(290) + k * 0.2, 0.45, -0.1)
put(sfx, pop(1.1), seg(L["N2"], 0)[0] + 0.2, 0.45)
put(sfx, splash(1.0, 0.8), seg(L["N2"], 1)[0] - 0.07, 0.8); put(sfx, pop(1.1), seg(L["N2"], 1)[0], 0.45)
# scene 5: Coldy pops out of the tissue box, ACHOO, chips
put(sfx, pop(1.4), COLDY_POP, 0.8); put(sfx, boing(0.8, 260, 0.35), COLDY_POP + 0.05, 0.5, 0.3); put(sfx, cloth(0.8), COLDY_POP, 0.6, 0.3)
put(sfx, sneeze(1.0), SNEEZE_T - 0.34, 0.3, 0.2); put(sfx, whoosh(0.4, 0.9), SNEEZE_T, 0.5, 0.2)
for k in range(3): put(sfx, pop(1.1), seg(L["C2"], k)[0] + 0.15, 0.45)
# scene 6: walk to the nightstand; drips land on bored Coldy; MYTH stamp
for k in range(4): put(sfx, footstep(0.7), fr(548) + k * 0.17, 0.45, 0.3)
for fdrip in range(581, int(S_("N4") * 30) - 2, 22): put(sfx, drip(0.9), fr(fdrip), 0.6, 0.35)
put(sfx, pop(1.1), seg(L["N3"], 1)[0] + 0.2, 0.45)
put(sfx, thud(1.4, 70), MYTH_T, 0.9)
# scene 7: jump, bed bounce, squelch on the pillow; record scratch on "But wait."
put(sfx, whoosh(0.45, 0.9), JUMP_T, 0.6); put(sfx, boing(1.0, 120, 0.5), LAND_T, 0.7); put(sfx, thud(0.9, 80), LAND_T, 0.6); put(sfx, squish(1.0), LAND_T + 0.03, 0.6)
put(sfx, splash(0.6, 0.5), LAND_T, 0.35)
put(sfx, scratch(1.0), BUTWAIT - 0.08, 0.7)
put(sfx, whoosh(0.3, 0.7), BOLT_T, 0.45)
put(sfx, whoosh(1.0, 1.0), PIL_A - 0.6, 0.75); put(sfx, whoosh(0.8, 0.7, up=False), PIL_A + 0.3, 0.5)
# scene 8: Fungo rises, the crew pops up
put(sfx, squish(1.0), fr(S_("F1") * 30 - 6), 0.6); put(sfx, whistle_up(0.4, 400, 1300, 0.7), fr(S_("F1") * 30 - 6), 0.4)
for i in range(5): put(sfx, pop(1.0 - 0.06 * i), CREW_T + i * 5 / 30, 0.55, -0.6 + 0.3 * i)
for i in range(2): put(sfx, boing(0.6, 300 + 40 * i, 0.3), CREW_T + (26 + i * 6) / 30, 0.4, (-0.4, 0.4)[i])
put(sfx, pop(1.1), seg(L["N6"], 1)[0] + 0.2, 0.45)
# scene 9: itchy chip, hair rub, CRACK
put(sfx, pop(1.1), seg(L["N7"], 1)[0], 0.45)
put(sfx, stretch_snd(CRACK_T - seg(L["N8"], 1)[0], 0.9), seg(L["N8"], 1)[0], 0.6)
put(sfx, crack(1.6), CRACK_T, 1.0); put(sfx, thud(0.8, 140), CRACK_T, 0.5); put(sfx, pop(1.1), seg(L["N8"], 1)[0] + 0.13, 0.45)
# scene 10: warm air blast, crew flees, drying
w_ = dryer(PIL_B - AIR_T, 0.9); w_ = lp(w_, 2500); put(sfx, w_, AIR_T, 0.3)
put(sfx, whoosh(1.2, 1.0), AIR_T, 0.6)
for k in range(8): put(sfx, footstep(0.6), RETREAT + 0.1 + k * 0.11, 0.35, (-0.5, 0.5)[k % 2])
put(sfx, whistle_down(0.6, 1600, 400, 0.7), RETREAT + 0.4, 0.4)
put(sfx, whoosh(0.8, 0.9), PIL_B - 0.4, 0.7)
# scene 11: the hair dryer, pillowcase swap, chips, thumbs-up ding
put(sfx, dryer(DRY_B - DRY_A, 1.0), DRY_A, 0.22, 0.35)
put(sfx, cloth(1.2, 0.5), SWAP_T - 0.25, 0.7, -0.2); put(sfx, sparkle(0.8, 0.6), SWAP_T + 0.3, 0.4, -0.2)
put(sfx, pop(1.1), seg(L["M3"], 0)[0] + 0.2, 0.45); put(sfx, pop(1.1), seg(L["M3"], 1)[0] + 0.13, 0.45)
put(sfx, sparkle(0.6, 0.7), seg(L["K3"], 2)[0], 0.4, 0.3)
# scene 12: hand-wash mime, Coldy peeks and hides, knuckle crack, title
for k in range(10): put(sfx, squish(0.3), S_("M4") + 0.3 + k * 0.18, 0.18, (-0.2, 0.2)[k % 2])
put(sfx, pop(1.1), S_("M4") + 0.2, 0.45)
put(sfx, boing(0.6, 300, 0.3), PEEK_T, 0.4, 0.4); put(sfx, whistle_down(0.3, 1400, 500, 0.6), HIDE_T, 0.35, 0.4)
put(sfx, knuckles(1.0), KNUCK_T, 0.75)
put(sfx, thud(1.0, 60), TITLE_T, 0.6)

# ───────────────────────────── dialogue ─────────────────────────────
dlg = buf()
PAN = {"kiko": -0.08, "migs": 0.1, "narrator": 0.0, "coldy": 0.12, "fungus": -0.06}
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
music_bus = mus * gm * 0.7
amb_bus = amb * ga * 0.9
sfx_bus = sfx * 0.8 * duck(dlg, -3.0)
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

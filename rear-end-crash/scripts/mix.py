"""Build public/mix.wav: voice-over + code-synthesized music bed and sound effects.

No sample files are used: every sound is generated here with numpy/scipy.
Run:  python3 scripts/mix.py
"""
import json
import os
import re
import wave

import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOTAL = 1425 / 30  # seconds (matches TOTAL_FRAMES)
rng = np.random.default_rng(7)


def read_wav(p):
    w = wave.open(p)
    a = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float32) / 32768
    if w.getnchannels() == 2:
        a = a.reshape(-1, 2).mean(1)
    return a


def t_(d):
    return np.arange(int(d * SR)) / SR


def env(n, a=0.005, r=0.1):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] = np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


def bp(x, lo, hi, order=2):
    sos = signal.butter(order, [lo, hi], btype="band", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def lp(x, hi, order=2):
    sos = signal.butter(order, hi, btype="low", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


def hp(x, lo, order=2):
    sos = signal.butter(order, lo, btype="high", fs=SR, output="sos")
    return signal.sosfilt(sos, x)


N = int(TOTAL * SR)
music = np.zeros((N, 2))
sfx = np.zeros((N, 2))
amb = np.zeros((N, 2))


def place(buf, x, at, gain=1.0, pan=0.0):
    i = int(at * SR)
    if i >= N:
        return
    x = x[: N - i]
    l, r = np.cos((pan + 1) * np.pi / 4), np.sin((pan + 1) * np.pi / 4)
    buf[i : i + len(x), 0] += x * gain * l * 1.414
    buf[i : i + len(x), 1] += x * gain * r * 1.414


# ------------------------------------------------------------------ music (96 bpm, light mystery)
BPM = 96
beat = 60 / BPM
note = lambda m: 440 * 2 ** ((m - 69) / 12)
prog = [(57, [57, 60, 64]), (53, [53, 57, 60]), (48, [48, 52, 55]), (52, [52, 56, 59])]  # Am F C E


def pluck(f, d=0.45):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * f * k * t) / k ** 1.6 for k in range(1, 6))
    return x * np.exp(-t * 7) * env(len(t), 0.002, 0.05)


def pad(fs, d):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 1.003 * t) + 0.3 * np.sin(2 * np.pi * f * 2.001 * t) for f in fs)
    return lp(x, 1800) * env(len(t), 0.4, 0.6) / len(fs)


def bass(f, d):
    t = t_(d)
    return (np.sin(2 * np.pi * f * t) + 0.2 * np.sin(4 * np.pi * f * t)) * np.exp(-t * 2.5) * env(len(t), 0.004, 0.05)


def hat(d=0.06):
    x = hp(rng.standard_normal(int(d * SR)), 7000)
    return x * np.exp(-t_(d) * 60)


def kick():
    t = t_(0.25)
    f = 110 * np.exp(-t * 18) + 45
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 14)


bar = 4 * beat
t0 = 0.0
k = 0
while t0 < TOTAL:
    root, chord = prog[(k // 2) % 4] if False else prog[k % 4]
    place(music, pad([note(m) for m in chord], bar + 0.6), t0, 0.16)
    for b in range(4):
        place(music, bass(note(root - 12), beat * 0.9), t0 + b * beat, 0.34)
        if b in (0, 2):
            place(music, kick(), t0 + b * beat, 0.22)
        place(music, hat(), t0 + b * beat + beat / 2, 0.05, 0.3)
    arp = [chord[0] + 12, chord[1] + 12, chord[2] + 12, chord[1] + 12, chord[2] + 12, chord[0] + 24, chord[2] + 12, chord[1] + 12]
    for j, m in enumerate(arp):
        place(music, pluck(note(m)), t0 + j * beat / 2, 0.13, -0.35 if j % 2 else 0.35)
    t0 += bar
    k += 1

# music envelope: drop before the reveal, back in at contact
tt = np.arange(N) / SR
g = np.ones(N) * 0.55
g *= np.interp(tt, [0, 0.4, 35.2, 35.7, 41.25, 41.4, TOTAL - 1.2, TOTAL], [0.0, 1, 1, 0, 0, 1, 1, 0])
music *= g[:, None]

# reveal sting at contact
st = t_(2.4)
sting = sum(np.sin(2 * np.pi * note(m) * st) for m in [69, 72, 76, 81]) * np.exp(-st * 1.6) / 4
sting += hp(rng.standard_normal(len(st)), 5000) * np.exp(-st * 3) * 0.15
place(music, sting, 41.3, 0.3)
# riser before the reveal (tension while the music is out)
rt = t_(1.6)
riser = bp(rng.standard_normal(len(rt)), 900, 4000) * np.linspace(0, 1, len(rt)) ** 2 * 0.5
place(music, riser, 39.7, 0.12)

# ------------------------------------------------------------------ ambience (quiet street)
brown = np.cumsum(rng.standard_normal(N)) * 0.002
brown = hp(brown, 40)
amb[:, 0] += lp(brown, 500) * 0.25
amb[:, 1] += lp(np.roll(brown, 1000), 500) * 0.25
for i in range(26):
    at = rng.uniform(0, TOTAL - 1)
    d = 0.12
    t = t_(d)
    f0 = rng.uniform(2800, 4200)
    chirp = np.sin(2 * np.pi * np.cumsum(f0 + 900 * np.sin(t * 60)) / SR) * env(len(t), 0.01, 0.05)
    place(amb, chirp, at, 0.012, rng.uniform(-0.8, 0.8))
    place(amb, chirp, at + 0.16, 0.009, rng.uniform(-0.8, 0.8))

# ------------------------------------------------------------------ sound effects


def whoosh(d=0.35, lo=300, hi=3000):
    t = t_(d)
    x = rng.standard_normal(len(t))
    x = bp(x, lo, hi)
    e = np.sin(np.pi * t / d) ** 2
    return x * e


def tap():
    """small plastic bumper tap"""
    t = t_(0.18)
    thud = np.sin(2 * np.pi * 95 * t) * np.exp(-t * 35)
    click = bp(rng.standard_normal(len(t)), 1200, 5000) * np.exp(-t * 70)
    knock = np.sin(2 * np.pi * 420 * t) * np.exp(-t * 50) * 0.4
    return thud * 0.9 + click * 0.6 + knock


def jingle(d=0.9):
    t = t_(d)
    x = np.zeros(len(t))
    for i in range(9):
        o = int(rng.uniform(0, 0.55) * SR)
        f = rng.uniform(2600, 6200)
        n = len(t) - o
        tt_ = np.arange(n) / SR
        x[o:] += (np.sin(2 * np.pi * f * tt_) + 0.6 * np.sin(2 * np.pi * f * 2.76 * tt_)) * np.exp(-tt_ * rng.uniform(18, 30)) * rng.uniform(0.4, 1)
    return x * 0.35


def shutter():
    t = t_(0.14)
    c1 = bp(rng.standard_normal(len(t)), 1500, 8000) * np.exp(-t * 90)
    c2 = np.zeros(len(t))
    o = int(0.06 * SR)
    c2[o:] = c1[: len(t) - o] * 0.8
    return c1 + c2


def beep(f=1800, d=0.12):
    t = t_(d)
    return np.sin(2 * np.pi * f * t) * env(len(t), 0.005, 0.03)


def rewind():
    d = 0.7
    t = t_(d)
    f = 300 + 2400 * (t / d) ** 2
    x = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * 0.3 + bp(rng.standard_normal(len(t)), 800, 6000) * 0.4
    x *= np.abs(np.sin(2 * np.pi * 14 * t)) ** 0.5
    return lp(x, 5000) * env(len(t), 0.02, 0.12)


def engine(d):
    t = t_(d)
    rpm = np.interp(t, [0, d * 0.6, d], [1.0, 0.7, 0.45])
    f = 38 * rpm
    x = signal.sawtooth(2 * np.pi * np.cumsum(f) / SR) + 0.5 * signal.sawtooth(2 * np.pi * np.cumsum(f * 2.01) / SR)
    return lp(x, 400) * env(len(t), 0.3, 0.6)


def door(open_=True):
    t = t_(0.3)
    x = np.sin(2 * np.pi * 70 * t) * np.exp(-t * 20) + bp(rng.standard_normal(len(t)), 300, 2500) * np.exp(-t * 30) * 0.5
    if open_:
        x = np.concatenate([bp(rng.standard_normal(int(0.08 * SR)), 2000, 6000) * 0.2, x])
    return x


def creep(d):
    t = t_(d)
    return lp(rng.standard_normal(len(t)), 220) * env(len(t), 0.3, 0.3) * 3


def ring():
    t = t_(0.9)
    x = (np.sin(2 * np.pi * 440 * t) + np.sin(2 * np.pi * 480 * t)) * (np.sin(2 * np.pi * 20 * t) > 0)
    return x * env(len(t), 0.01, 0.1) * 0.3


# scene boundaries (frames) -> whoosh on whip cuts
bounds = [0, 115, 220, 345, 440, 547, 649, 761, 863, 956, 1098, 1258, 1425]
whips = [2, 3, 4, 5, 6, 7, 8, 11]
for b in whips:
    place(sfx, whoosh(0.32), bounds[b] / 30 - 0.18, 0.22, 0.2)
place(sfx, rewind(), 3.55, 0.28)
place(sfx, engine(3.3), 3.9, 0.35)
place(sfx, bp(rng.standard_normal(int(0.35 * SR)), 2500, 4000) * env(int(0.35 * SR), 0.05, 0.2), 6.85, 0.05)  # soft brake squeak
place(sfx, tap(), 13.0, 0.75)  # "Bump!"
place(sfx, jingle(), 13.04, 0.55)
place(sfx, door(True), 14.9, 0.35, -0.3)
place(sfx, door(False), 16.0, 0.3, -0.3)
place(sfx, shutter(), 22.74, 0.6)
place(sfx, ring(), 23.3, 0.18)
place(sfx, beep(1400, 0.08), 31.0, 0.25)  # dashcam button
place(sfx, beep(2000, 0.1), 31.9, 0.3)  # replay starts
place(sfx, creep(1.7), 34.75, 0.18)
place(sfx, creep(1.7), 39.64, 0.2)
place(sfx, tap(), 41.3, 0.7)  # the reveal contact
place(sfx, jingle(0.6), 41.34, 0.35)

# ------------------------------------------------------------------ mix
vo = read_wav(os.path.join(ROOT, "public", "voiceover.wav"))
mix = music * 0.5 + amb * 0.6 + sfx
# gentle ducking of the bed under the voice
venv = np.convolve(np.abs(np.pad(vo, (0, max(0, N - len(vo))))[:N]), np.ones(4410) / 4410, mode="same")
duck = 1 - np.clip(venv * 9, 0, 0.45)
mix *= duck[:, None]
mix[: len(vo), 0] += vo[:N]
mix[: len(vo), 1] += vo[:N]
peak = np.abs(mix).max()
if peak > 0.98:
    mix *= 0.98 / peak
out = (mix * 32767).astype(np.int16)
p = os.path.join(ROOT, "public", "mix.wav")
w = wave.open(p, "wb")
w.setnchannels(2)
w.setsampwidth(2)
w.setframerate(SR)
w.writeframes(out.tobytes())
w.close()
print("wrote", p, "%.2fs" % (len(out) / SR), "peak", peak)

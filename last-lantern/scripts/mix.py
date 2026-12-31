"""public/Story-mix.wav: voice-over + synthesized cinematic score, per-map ambience and SFX (no samples)."""
import json, os, wave
import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOTAL = 54.0
N = int(TOTAL * SR)
rng = np.random.default_rng(7)
t_ = lambda d: np.arange(int(d * SR)) / SR
note = lambda m: 440 * 2 ** ((m - 69) / 12)
noise = lambda n: rng.standard_normal(n)
L = {l['id']: l for l in json.load(open(f'{ROOT}/src/Story.json'))['lines']}
S = lambda i, f=0.0: L[i]['start'] + f * (L[i]['end'] - L[i]['start'])
END = max(l['end'] for l in L.values())


def filt(x, f, kind, order=2):
    return signal.sosfilt(signal.butter(order, f, btype=kind, fs=SR, output='sos'), x)


def env(n, a=0.01, r=0.1):
    e = np.ones(n)
    na, nr = min(n, max(1, int(a * SR))), min(n, max(1, int(r * SR)))
    e[:na] *= np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


music, sfx, amb = (np.zeros((N, 2)) for _ in range(3))


def place(buf, x, at, g=1.0, pan=0.0):
    i = max(0, int(at * SR))
    x = x[: max(0, N - i)]
    buf[i:i + len(x), 0] += x * g * (1 - max(0, pan))
    buf[i:i + len(x), 1] += x * g * (1 + min(0, pan))


def saw(f, t):
    return 2 * ((f * t) % 1) - 1


def strings(ms, d, cut=1400):
    t = t_(d)
    x = sum(saw(note(m) * r, t + 0.0015 * np.sin(2 * np.pi * 5 * t)) for m in ms for r in (0.997, 1.0, 1.004))
    return filt(x, cut, 'low') * env(len(t), 0.9, 1.2) / (3 * len(ms))


def piano(m, d=2.2):
    t = t_(d)
    f = note(m)
    x = sum(a * np.sin(2 * np.pi * f * k * t * (1 + 0.0004 * k * k)) * np.exp(-t * (1.6 + k)) for k, a in ((1, 1), (2, 0.45), (3, 0.2), (4, 0.1)))
    return x * env(len(t), 0.004, 0.3)


def choir(ms, d):
    t = t_(d)
    x = sum(saw(note(m) * r, t + 0.003 * np.sin(2 * np.pi * (4.6 + r) * t)) for m in ms for r in (0.995, 1.003))
    return (filt(x, [500, 1000], 'band') + 0.5 * filt(x, [2300, 3000], 'band')) * env(len(t), 1.2, 1.4) / len(ms)


def taiko():
    t = t_(0.9)
    return np.sin(2 * np.pi * np.cumsum(95 * np.exp(-t * 9) + 46) / SR) * np.exp(-t * 5) + filt(noise(len(t)), 900, 'low') * np.exp(-t * 22) * 0.6


def boom(d=2.2):
    t = t_(d)
    return np.sin(2 * np.pi * np.cumsum(80 * np.exp(-t * 5) + 30) / SR) * np.exp(-t * 2) + filt(noise(len(t)), 260, 'low') * np.exp(-t * 5)


def whoosh(d=0.6):
    t = t_(d)
    return filt(noise(len(t)), [300, 3200], 'band') * np.sin(np.pi * t / d) ** 3


def riser(d):
    t = t_(d)
    k = t / d
    return (filt(noise(len(t)), [1000, 7000], 'band') * 0.5 + np.sin(2 * np.pi * np.cumsum(90 + 600 * k ** 2) / SR) * 0.3) * k ** 2.4 * env(len(t), 0.05, 0.03)


def chime(m, d=2.0):
    t = t_(d)
    f = note(m)
    return (np.sin(2 * np.pi * f * t) + 0.35 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 4)) * np.exp(-t * 2.4) * env(len(t), 0.002, 0.2)


def step_(cut=900):
    t = t_(0.14)
    return filt(noise(len(t)), cut, 'low') * np.exp(-t * 34)


def slash():
    t = t_(0.5)
    return filt(noise(len(t)), [2500, 9000], 'band') * np.exp(-((t - 0.12) * 18) ** 2) + np.sin(2 * np.pi * 2600 * t) * np.exp(-t * 9) * 0.25


def bed(a, b, x_fn, g):
    """Ambience between a and b seconds with soft edges."""
    d = b - a + 0.6
    x = x_fn(t_(d))
    place(amb, x * env(len(x), 0.5, 0.6), a - 0.3, g)


def rain(t):
    x = filt(noise(len(t)), [1500, 9000], 'band') * 0.5
    for _ in range(int(len(t) / SR * 25)):
        i = rng.integers(0, len(t) - 500)
        x[i:i + 400] += np.sin(2 * np.pi * rng.uniform(1800, 4000) * np.arange(400) / SR) * np.exp(-np.arange(400) / 60) * rng.uniform(0.3, 1.4)
    return x


def wind(low, high, rate=0.23):
    def f(t):
        x = filt(noise(len(t)), [low, high], 'band')
        return x * (0.55 + 0.45 * np.sin(2 * np.pi * rate * t + 1) * np.sin(2 * np.pi * rate * 0.37 * t))
    return f


def crickets(t):
    x = np.zeros(len(t))
    for f, r in ((4200, 3.1), (5100, 2.3), (3600, 1.7)):
        x += np.sin(2 * np.pi * f * t) * (np.sin(2 * np.pi * 28 * t) > 0) * (np.sin(2 * np.pi * r * t) > 0.6)
    return x * 0.25 + filt(noise(len(t)), [200, 700], 'band') * 0.25


def shimmer(t):
    return sum(np.sin(2 * np.pi * note(m) * t + 3 * np.sin(2 * np.pi * 0.3 * t)) * (0.5 + 0.5 * np.sin(2 * np.pi * (0.4 + i * 0.17) * t)) for i, m in enumerate((88, 95, 100))) / 6


def room_tone(t):
    x = filt(noise(len(t)), 220, 'low') * 0.4
    for k in np.arange(0.4, len(t) / SR - 0.1, 1.0):  # clock
        i = int(k * SR)
        x[i:i + 300] += np.sin(2 * np.pi * 2200 * np.arange(300) / SR) * np.exp(-np.arange(300) / 45) * 0.5
    return x


def birds(t):
    x = filt(noise(len(t)), 300, 'low') * 0.15
    for k in np.arange(0.2, len(t) / SR - 0.4, 0.55):
        d = t_(0.12)
        y = np.sin(2 * np.pi * np.cumsum(2800 + 1600 * np.sin(np.pi * d / 0.12) + rng.uniform(-300, 600)) / SR) * np.sin(np.pi * d / 0.12) ** 2
        for j in range(rng.integers(1, 4)):
            i = int((k + j * 0.14) * SR)
            x[i:i + len(y)] += y[: max(0, len(x) - i)] * 0.35
    return x


# ---- ambience per map
city = lambda a, b: bed(a, b, rain, 0.09)
city(0.3, S('me', 0.55)); city(S('leave'), S('desert'))
bed(S('me', 0.55), S('leave'), room_tone, 0.14)
bed(S('desert'), S('ice'), wind(150, 900), 0.55)
bed(S('ice'), S('forest'), wind(700, 2600, 0.31), 0.2); bed(S('ice'), S('forest'), shimmer, 0.09)
bed(S('forest'), S('keeper'), crickets, 0.16)
bed(S('keeper'), S('me2'), wind(250, 1200, 0.15), 0.16); bed(S('keeper'), S('me2'), shimmer, 0.07)
bed(S('me2'), S('wake'), room_tone, 0.12)
bed(S('wake'), TOTAL - 0.4, birds, 0.13)

# ---- score: D minor, slow; lifts to F major at the end
bar = 3.2
prog = [[50, 57, 65], [46, 53, 62], [41, 57, 60], [48, 55, 64]]
i = 0
while i * bar < S('wake') - 1.6:
    at, c = i * bar, prog[i % 4]
    lvl = 0.55 if at < S('leave') - 1 else 0.85 if at < S('keeper') else 0.7
    place(music, strings(c, bar + 1.2), at, 0.3 * lvl)
    place(music, strings([c[0] - 12], bar + 1.0, 500), at, 0.42 * lvl)
    for k, m in enumerate((c[2] + 12, c[1] + 12, c[2] + 12, c[0] + 24)):
        place(music, piano(m), at + k * bar / 4, 0.11, -0.3 if k % 2 else 0.3)
    if S('leave') - 1 < at < S('keeper') - 1:
        for k, g in ((0, 1.0), (1.5, 0.5), (2, 0.8), (3, 0.6), (3.5, 0.45)):
            place(music, taiko(), at + k * bar / 4, 0.55 * g, rng.uniform(-0.2, 0.2))
    if S('keeper') - 1 < at < S('home'):
        place(music, choir([c[0] + 12, c[1] + 12, c[2] + 12], bar + 1.4), at, 0.16)
    i += 1
for k, c in enumerate(([53, 60, 69], [58, 65, 74], [53, 60, 69], [53, 60, 72])):
    at = S('wake') - 1.6 + k * 2.6
    place(music, strings(c, 3.8, 2200), at, 0.3)
    place(music, strings([c[0] - 12], 3.6, 500), at, 0.3)
    for j, m in enumerate((c[2] + 12, c[1] + 12, c[2] + 17, c[2] + 12)):
        place(music, piano(m), at + j * 0.65, 0.13)

# ---- effects
for l in L.values():
    place(sfx, whoosh(), l['start'] - 0.38, 0.13, rng.uniform(-0.5, 0.5))
place(sfx, boom(), 0.02, 0.5)
place(sfx, riser(1.2), S('hook', 0.64) - 1.1, 0.25)
for k, m in enumerate((81, 76, 72, 65)):
    place(sfx, chime(m), S('hook', 0.72) + k * 0.16, 0.14)  # a light goes out
place(sfx, boom(), S('me', 0.02), 0.45)
for x in (0, 0.22, 0.9, 1.12, 1.75, 1.97):
    place(sfx, taiko(), S('dying') + x, 0.3)  # heartbeat
for x in np.arange(S('leave'), S('leave', 0.5), 0.39):
    place(sfx, step_(2500), x, 0.35)
for x in np.arange(S('leave', 0.55), S('desert') - 0.1, 0.22):
    place(sfx, step_(3000), x, 0.45)
for x in np.arange(S('desert'), S('ice') - 0.1, 0.52):
    place(sfx, step_(600), x, 0.55)
for x in np.arange(S('ice'), S('ice', 0.55), 0.52):
    place(sfx, step_(3500), x, 0.3)
place(sfx, filt(noise(SR), 180, 'low') * np.exp(-t_(1) * 3), S('ice', 0.6), 1.4)  # ice groan
place(sfx, slash(), S('forest', 0.6), 0.8)
place(sfx, boom(), S('forest', 0.66), 0.55)
place(sfx, boom(3), S('keeper'), 0.6)
place(sfx, boom(), S('none', 0.6), 0.45)
place(sfx, riser(1.6), S('flame', 0.45) - 1.3, 0.3)
place(sfx, boom(3), S('flame', 0.45), 0.7)
for k, m in enumerate((74, 77, 81, 86, 89)):
    place(sfx, chime(m), S('flame', 0.5) + k * 0.12, 0.13)
place(sfx, riser(2.0), S('me2', 0.55), 0.3)
for k in range(14):
    place(sfx, chime(84 + int(rng.integers(0, 12)), 1.0), S('home', 0.6) + k * 0.11, 0.07, rng.uniform(-0.8, 0.8))
place(sfx, riser(1.4), S('home', 0.58) + 0.4, 0.35)
place(sfx, boom(3), S('wake') - 0.55, 0.75)  # the flame returns
for k, m in enumerate((77, 81, 84, 89)):
    place(sfx, chime(m, 2.6), S('wake') - 0.5 + k * 0.14, 0.2)
place(sfx, chime(93), END + 1.5, 0.18)

# ---- reverb, ducking, master
ir_t = t_(2.2)
ir = [filt(noise(len(ir_t)), 5000, 'low') * np.exp(-ir_t * 3.2) for _ in range(2)]
ir = [x / np.sqrt((x ** 2).sum()) for x in ir]
wet = lambda b, g: b + g * np.stack([signal.fftconvolve(b[:, c], ir[c])[:N] for c in range(2)], 1)
music, sfx = wet(music, 0.55), wet(sfx, 0.3)
tt = np.arange(N) / SR
fade = np.interp(tt, [0, 0.2, TOTAL - 1.5, TOTAL], [0, 1, 1, 0])[:, None]

w = wave.open(f'{ROOT}/public/Story-vo.wav')
vo = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
vo = filt(signal.resample_poly(vo, SR, w.getframerate()), 70, 'high')
vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
venv = np.convolve(np.abs(vo), np.ones(6615) / 6615, mode='same')
vo2 = vo + 0.1 * signal.fftconvolve(vo, ir[0])[:N]
mix = (music * 0.8 + sfx * 0.7 + amb) * (1 - np.clip(venv * 5, 0, 0.5))[:, None] * fade + vo2[:, None] * 1.1
mix = np.tanh(mix * 1.05) / np.tanh(1.05)
mix *= 0.95 / np.abs(mix).max()
o = wave.open(f'{ROOT}/public/Story-mix.wav', 'wb')
o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((mix * 32767).astype(np.int16).tobytes()); o.close()
print('ok')

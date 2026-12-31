"""public/mix.wav = voice-over + code-synthesized dark music bed and SFX (no samples)."""
import json, os, wave
import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOTAL = 50.0
N = int(TOTAL * SR)
rng = np.random.default_rng(11)
L = {l['id']: l for l in json.load(open(f'{ROOT}/src/timeline.json'))['lines']}
t_ = lambda d: np.arange(int(d * SR)) / SR
note = lambda m: 440 * 2 ** ((m - 69) / 12)


def filt(x, f, kind):
    return signal.sosfilt(signal.butter(2, f, btype=kind, fs=SR, output='sos'), x)


def env(n, a=0.01, r=0.1):
    e = np.ones(n)
    na, nr = max(1, int(a * SR)), max(1, int(r * SR))
    e[:na] *= np.linspace(0, 1, na)
    e[-nr:] *= np.linspace(1, 0, nr)
    return e


music, sfx = np.zeros((N, 2)), np.zeros((N, 2))


def place(buf, x, at, g=1.0, pan=0.0):
    i = max(0, int(at * SR))
    x = x[: max(0, N - i)]
    buf[i:i + len(x), 0] += x * g * (1 - max(0, pan))
    buf[i:i + len(x), 1] += x * g * (1 + min(0, pan))


def pad(ms, d):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * note(m) * t) + 0.5 * np.sin(2 * np.pi * note(m) * 1.004 * t) + 0.25 * np.sin(4 * np.pi * note(m) * t) for m in ms)
    return filt(x, 1500, 'low') * env(len(t), 0.5, 0.7) / len(ms)


def bell(m, d=1.2):
    t = t_(d)
    f = note(m)
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-t * 6)) * np.exp(-t * 4) * env(len(t), 0.002, 0.1)


def boom(d=1.6):
    t = t_(d)
    f = 90 * np.exp(-t * 6) + 34
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 2.6) + filt(rng.standard_normal(len(t)), 300, 'low') * np.exp(-t * 7) * 0.8


def whoosh(d=0.45):
    t = t_(d)
    return filt(rng.standard_normal(len(t)), [350, 3500], 'band') * np.sin(np.pi * t / d) ** 2


def riser(d):
    t = t_(d)
    k = t / d
    return (filt(rng.standard_normal(len(t)), [900, 6000], 'band') * 0.6 + np.sin(2 * np.pi * np.cumsum(120 + 700 * k ** 2) / SR) * 0.3) * k ** 2.2 * env(len(t), 0.05, 0.03)


def knock():
    t = t_(0.22)
    return np.sin(2 * np.pi * 130 * t) * np.exp(-t * 30) + filt(rng.standard_normal(len(t)), [600, 2500], 'band') * np.exp(-t * 60) * 0.7


def kick():
    t = t_(0.3)
    return np.sin(2 * np.pi * np.cumsum(110 * np.exp(-t * 20) + 42) / SR) * np.exp(-t * 12)


# music: D minor, 92 bpm, music-box arp; percussion builds in the action
beat = 60 / 92
chords = [[50, 57, 65], [46, 53, 62], [43, 50, 58], [45, 52, 61]]
arp = [74, 77, 81, 77, 74, 76, 81, 76]
bar = 4 * beat
i = 0
while i * bar < TOTAL:
    at = i * bar
    c = chords[i % 4]
    place(music, pad(c, bar + 0.7), at, 0.2)
    place(music, pad([c[0] - 12], bar + 0.5), at, 0.22)
    for j in range(8):
        place(music, bell(arp[(j + i * 2) % 8] - (2 if i % 4 == 1 else 0)), at + j * beat / 2, 0.055, -0.4 if j % 2 else 0.4)
    action = L['mika']['start'] - 1 < at < L['cheer']['start'] or L['face']['start'] - 2 < at < L['twist']['start']
    for b in range(4):
        if action:
            place(music, kick(), at + b * beat, 0.42)
            place(music, kick(), at + b * beat + beat * 0.3, 0.2)
        elif b == 0:
            place(music, kick(), at, 0.2)
    i += 1
tt = np.arange(N) / SR
# drop to near silence before "why is your shadow crying" and "i'm not Kai"
g = np.interp(tt, [0, 0.3, L['cry']['start'] - 0.6, L['cry']['start'], L['face']['start'] - 0.2, L['face']['start'], L['twist']['start'] - 0.4, L['twist']['start'], 44.6, 45.0, 49.0, TOTAL],
              [0, 1, 1, 0.25, 0.3, 1, 1, 0.2, 0.2, 1.1, 1, 0])
music *= g[:, None]

# sfx: one whoosh on every camera cut
for x in [1.25, 2.5, 3.85, 5.75, 7.55, 12.3, 15.2, 17.3, 22.0, 24.75, 26.2, 30.6, 32.4, 34.0, 37.6, 39.55]:
    place(sfx, whoosh(), x - 0.2, 0.2, rng.uniform(-0.4, 0.4))
for x in [0.02, 10.2, 19.7, 27.45, 35.85, 42.65, 46.9]:
    place(sfx, boom(), x, 0.5)
place(sfx, riser(1.1), 1.4, 0.25)
for x in [0, 0.14, 0.28]:  # clock ticks / chime at 3:07
    place(sfx, bell(86, 1.6), 16.1 + x * 4, 0.16)
for s0 in [17.9, 18.55, 19.05, 36.5, 36.85, 37.2, 38.0, 38.35, 38.7]:
    place(sfx, knock(), s0, 0.55)
place(sfx, riser(2.6), 22.0, 0.22)
place(sfx, riser(1.2), 26.2, 0.32)
t = t_(1.2)
beam = filt(rng.standard_normal(len(t)), 2000, 'high') * np.exp(-t * 2.5) + np.sin(2 * np.pi * np.cumsum(1400 - 900 * t / 1.2) / SR) * np.exp(-t * 3) * 0.5
place(sfx, beam, 27.45, 0.4)
crowd = filt(rng.standard_normal(int(1.8 * SR)), [500, 2600], 'band') * env(int(1.8 * SR), 0.15, 0.8)
crowd *= 0.7 + 0.3 * np.sin(2 * np.pi * 7 * t_(1.8))
place(sfx, crowd, 28.8, 0.16)
for x in [33.6, 34.45]:  # heartbeat
    for d in (0, 0.22):
        place(sfx, kick(), x + d, 0.55)
place(sfx, riser(1.8), 40.9, 0.3)
place(sfx, riser(1.4), 43.4, 0.35)
place(sfx, boom(2.4), 44.95, 0.7)

w = wave.open(f'{ROOT}/public/vo.wav')
vo = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
vo = signal.resample_poly(vo, SR, w.getframerate())
vo = filt(vo, 70, 'high')
vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
venv = np.convolve(np.abs(vo), np.ones(4410) / 4410, mode='same')
mix = (music * 0.75 + sfx * 0.75) * (1 - np.clip(venv * 6, 0, 0.55))[:, None]
mix += vo[:, None] * 1.05
mix = np.tanh(mix * 1.1) / np.tanh(1.1)
mix *= 0.95 / np.abs(mix).max()
o = wave.open(f'{ROOT}/public/mix.wav', 'wb')
o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((mix * 32767).astype(np.int16).tobytes()); o.close()
print('ok')

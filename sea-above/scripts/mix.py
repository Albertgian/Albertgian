"""public/PartN-mix.wav = voice-over + code-synthesized dark music bed and SFX (no samples)."""
import json, os, wave
import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOTAL = 50.0
N = int(TOTAL * SR)
rng = np.random.default_rng(11)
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




def bubble():
    t = t_(0.12)
    return np.sin(2 * np.pi * np.cumsum(400 + 5000 * t) / SR) * env(len(t), 0.005, 0.05)


def tone(f, d, decay):
    t = t_(d)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.4 * t) + 0.3 * np.sin(2 * np.pi * f * 5.95 * t)) * np.exp(-t * decay) * env(len(t), 0.003, 0.1)


def build(part):
    music[:] = 0
    sfx[:] = 0
    L = {l['id']: l for l in json.load(open(f'{ROOT}/src/{part}.json'))['lines']}
    S = lambda i, f=0.0: L[i]['start'] + f * (L[i]['end'] - L[i]['start'])
    end = max(l['end'] for l in L.values())
    # warm, wondering arpeggio in A minor / F / C / G, drums in the action
    beat = 60 / 96
    bar = 4 * beat
    chords = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]]
    action = (S('take') - 0.2, S('man')) if part == 'Part1' else (S('crack'), S('sun'))
    i = 0
    while i * bar < TOTAL:
        at, c = i * bar, chords[i % 4]
        place(music, pad(c, bar + 0.7), at, 0.2)
        place(music, pad([c[0] - 12], bar + 0.5), at, 0.22)
        for j in range(8):
            place(music, bell(c[[0, 1, 2, 1, 2, 0, 1, 2][j]] + (24 if j in (4, 5) else 12), 0.9), at + j * beat / 2, 0.06, -0.4 if j % 2 else 0.4)
        for b in range(4):
            if action[0] - 1 < at < action[1]:
                place(music, kick(), at + b * beat, 0.45)
                place(music, kick(), at + b * beat + beat / 2, 0.18)
            elif b == 0:
                place(music, kick(), at, 0.18)
        i += 1
    tt = np.arange(N) / SR
    quiet = S('cliff') if part == 'Part1' else S('chair', 0.5)
    g = np.interp(tt, [0, 0.3, quiet - 0.5, quiet, end - 0.2, end + 0.4, 49, TOTAL], [0, 1, 1, 0.3, 0.3, 1.2, 1, 0])
    music[:] *= g[:, None]

    for l in L.values():
        place(sfx, whoosh(), l['start'] - 0.3, 0.2, rng.uniform(-0.4, 0.4))
    for x in np.arange(0.6, TOTAL - 1, 1.7):  # water ambience
        for k in range(3):
            place(sfx, bubble(), x + k * 0.11 + rng.uniform(0, 0.5), 0.05, rng.uniform(-0.7, 0.7))
    for x in [0.02, S('end') if 'end' in L else end + 0.6]:
        place(sfx, boom(), x, 0.45)
    if part == 'Part1':
        place(sfx, tone(1500, 0.3, 14), S('hook', 0.62), 0.3)  # drip
        place(sfx, boom(), S('hook', 0.7), 0.45)
        for x in (0, 1.1):
            place(sfx, tone(72, 2.2, 1.2), S('whale') + 0.3 + x, 0.4)  # deep horn
        place(sfx, riser(2.4), S('take'), 0.3)
        place(sfx, riser(1.6), S('fly'), 0.45)
        place(sfx, boom(2.2), S('sub') - 0.15, 0.7)
        place(sfx, tone(180, 1.4, 3), S('man') + 0.2, 0.3)  # hatch clank
        place(sfx, riser(1.4), S('cliff', 0.5), 0.3)
        place(sfx, boom(2.4), end + 0.25, 0.7)
    else:
        place(sfx, boom(), S('window', 0.36), 0.4)
        for x in (0, 0.25, 0.7, 1.0, 1.5):
            place(sfx, knock() + 0.0, S('crack') + x, 0.6)
        place(sfx, riser(1.8), S('dive'), 0.35)
        for x in range(4):
            place(sfx, tone(520, 1.3, 3.2), S('dive', 0.4) + x * 0.36, 0.22)  # bells
        place(sfx, boom(2), S('smash', 0.45), 0.75)
        place(sfx, riser(1.4), S('sun') - 1.4, 0.4)
        place(sfx, boom(2.4), S('sun'), 0.55)
        for x in (0, 0.22, 0.9, 1.12):
            place(sfx, kick(), S('chair', 0.55) + x, 0.6)  # heartbeat
        place(sfx, riser(1.6), S('twist', 0.5), 0.3)
        place(sfx, boom(2.4), end + 0.1, 0.65)

    w = wave.open(f'{ROOT}/public/{part}-vo.wav')
    vo = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
    vo = filt(signal.resample_poly(vo, SR, w.getframerate()), 70, 'high')
    vo = np.pad(vo, (0, max(0, N - len(vo))))[:N]
    venv = np.convolve(np.abs(vo), np.ones(4410) / 4410, mode='same')
    mix = (music * 0.75 + sfx * 0.75) * (1 - np.clip(venv * 6, 0, 0.55))[:, None] + vo[:, None] * 1.05
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)
    mix *= 0.95 / np.abs(mix).max()
    o = wave.open(f'{ROOT}/public/{part}-mix.wav', 'wb')
    o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
    o.writeframes((mix * 32767).astype(np.int16).tobytes()); o.close()
    print(part, 'ok')


build('Part1')
build('Part2')

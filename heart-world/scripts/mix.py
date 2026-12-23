"""public/mix.wav = Kokoro voice-over + music bed and sound effects synthesized here (no samples)."""
import json, os
import numpy as np
import soundfile as sf
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, TOTAL = 48000, 60.0
N = int(SR * TOTAL)
rng = np.random.default_rng(3)
T = json.load(open(f"{ROOT}/src/timeline.json"))
at = [l["from"] / 30 for l in T]
music, sfx = np.zeros((N, 2)), np.zeros((N, 2))

def t_(d): return np.arange(int(d * SR)) / SR
def hz(m): return 440 * 2 ** ((m - 69) / 12)
def put(bus, start, x, gain=1.0, pan=0.0):
    i = max(0, int(start * SR)); x = x[:N - i]
    bus[i:i + len(x), 0] += x * gain * (1 - pan) ; bus[i:i + len(x), 1] += x * gain * (1 + pan)
def filt(x, f, kind): return signal.sosfilt(signal.butter(2, f, kind, fs=SR, output="sos"), x)

def pad(notes, d):
    t = t_(d)
    x = sum(np.sin(2 * np.pi * hz(n) * (1 + k * 0.003) * t) + 0.25 * np.sin(4 * np.pi * hz(n) * t)
            for n in notes for k in (-1, 0, 1))
    env = np.minimum(1, t / 0.9) * np.minimum(1, (d - t) / 0.9)
    return x * env / (len(notes) * 3)

def bell(n, d=1.6):
    t = t_(d); f = hz(n)
    return (np.sin(2 * np.pi * f * t) + 0.4 * np.sin(2 * np.pi * f * 2.76 * t) * np.exp(-6 * t)) * np.exp(-3.2 * t) * np.minimum(1, t / 0.004)

def whoosh(d=0.7):
    t = t_(d); x = filt(rng.standard_normal(len(t)), [300, 4000], "bandpass")
    return x * np.sin(np.pi * t / d) ** 3

def boom(d=1.8):
    t = t_(d)
    return np.sin(2 * np.pi * (38 * t + 40 * (1 - np.exp(-6 * t)) / 6)) * np.exp(-2.4 * t) + filt(rng.standard_normal(len(t)), 200, "lowpass") * np.exp(-8 * t)

def drip():
    t = t_(0.16); f = 700 + 1600 * t / 0.16
    return np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-28 * t)

# chords: (start, end, midi notes) — warm loss, wonder, mystery, truth, hope
parts = [
    (0, at[3], [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]]),
    (at[3], at[4], [[45, 52, 57], [44, 51, 56]]),
    (at[4], at[6], [[60, 64, 67, 71], [65, 69, 72], [62, 65, 69, 72]]),
    (at[6], at[10], [[57, 60, 64], [58, 62, 65]]),
    (at[10], at[14], [[50, 53, 57], [46, 50, 53], [48, 51, 55], [45, 49, 52]]),
    (at[14], TOTAL, [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]),
]
for a, b, chords in parts:
    n = max(1, round((b - a) / 3.2)); d = (b - a) / n
    for k in range(n):
        ch = chords[k % len(chords)]
        put(music, a + k * d - 0.3, pad(ch, d + 0.6), 0.16)
        put(music, a + k * d, pad([ch[0] - 12], d), 0.12)
        steps = 6
        for s in range(steps):  # soft music-box arpeggio
            put(music, a + k * d + s * d / steps, bell(ch[s % len(ch)] + 12, 1.1), 0.035, (s % 3 - 1) * 0.5)
# heartbeat under the twist
for x in np.arange(at[10], at[14] - 0.4, 0.95):
    put(sfx, x, boom(0.35), 0.22); put(sfx, x + 0.23, boom(0.3), 0.14)

wind = filt(rng.standard_normal(N), [150, 700], "bandpass") * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t_(TOTAL)))
waves = filt(rng.standard_normal(N), 900, "lowpass") * (0.55 + 0.45 * np.sin(2 * np.pi * 0.22 * t_(TOTAL))) ** 2
for bus_x, spans, g in [(wind, [(0, at[4]), (at[12], at[14]), (at[15], TOTAL)], 0.05), (waves, [(at[1], at[3]), (at[14], at[15])], 0.09)]:
    for a, b in spans:
        i, j = int(a * SR), int(b * SR); seg = bus_x[i:j].copy(); r = min(len(seg) // 2, SR // 3)
        seg[:r] *= np.linspace(0, 1, r); seg[-r:] *= np.linspace(1, 0, r)
        put(sfx, a, seg, g)

for k in range(1, 16):
    put(sfx, at[k] - 0.35, whoosh(), 0.07, (-1) ** k * 0.4)
for k in (4, 10, 13):
    put(sfx, at[k], boom(), 0.35)
for x in rng.uniform(0.2, at[3], 22): put(sfx, x, drip(), 0.06, rng.uniform(-0.7, 0.7))
drips = [w for w in T[10]["words"] if w["t"].lower().startswith("drip")]
for w in drips: put(sfx, w["s"], drip(), 0.5)
for i, n in enumerate([72, 76, 79, 83, 88]): put(sfx, at[4] + i * 0.12, bell(n, 2), 0.14, (i - 2) * 0.3)
for i, n in enumerate([84, 88, 91]): put(sfx, at[9] + 0.2 + i * 0.09, bell(n), 0.12)
for x in np.arange(at[13] + 0.1, at[14] - 0.2, 0.22): put(sfx, x, boom(0.25), 0.28)  # running feet
for i, n in enumerate([79, 84]): put(sfx, at[15] + 1.5 + i * 0.14, bell(n, 2), 0.16)

voice, vsr = sf.read(f"{ROOT}/public/voiceover.wav")
voice = signal.resample_poly(voice, SR, vsr)[:N]
voice = filt(voice, 70, "highpass")
voice *= 0.89 / np.abs(voice).max()
# duck the music while the voice speaks
env = filt(np.abs(voice), 4, "lowpass")
duck = 1 - 0.45 * np.clip(env / 0.08, 0, 1)
mix = music * duck[:, None] + sfx * (0.6 + 0.4 * duck[:, None]) + np.pad(voice, (0, N - len(voice)))[:, None]
mix[-SR // 2:] *= np.linspace(1, 0, SR // 2)[:, None]
mix = np.tanh(mix * 1.05) / np.tanh(1.05)
mix *= 0.93 / max(0.93, np.abs(mix).max())
sf.write(f"{ROOT}/public/mix.wav", mix, SR, subtype="PCM_16")
print("mix ok", np.abs(mix).max())

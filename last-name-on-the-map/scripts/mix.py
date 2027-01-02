"""Voiceover plus synthesized sound effects -> public/mix.wav. Pass a music file to lay it under the voice."""
import subprocess, sys, wave
from pathlib import Path
import numpy as np

SR = 48000
DUR = 49.3
ROOT = Path(__file__).resolve().parent.parent
rng = np.random.default_rng(7)

def load(p):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', str(p), '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()

out = np.zeros(int(DUR * SR), np.float32)
def add(x, at, g=1.0):
    i = int(at * SR)
    n = min(len(x), len(out) - i)
    out[i:i + n] += x[:n] * g

def t(d): return np.arange(int(d * SR)) / SR
def noise(d, lp):
    x = rng.standard_normal(int(d * SR))
    k = max(1, int(SR / lp / 2))
    x = np.convolve(x, np.ones(k) / k, 'same')
    return (x / np.abs(x).max()).astype(np.float32)
def whoosh(d=0.35): return noise(d, 1800) * np.sin(np.pi * t(d) / d) ** 2
def boom(d=1.4): return (np.sin(2 * np.pi * 52 * t(d) * (1 - 0.15 * t(d))) * np.exp(-t(d) * 3.5)).astype(np.float32)
def bell(d=1.6, f=392): return (sum(np.sin(2 * np.pi * f * r * t(d)) * a for r, a in [(1, 1), (2.02, .5), (2.76, .3), (5.4, .15)]) * np.exp(-t(d) * 2.6) / 2).astype(np.float32)

for at in [8.2, 12.7, 16.15, 24.75, 34.15, 36.98]:
    add(whoosh(), at - 0.18, 0.18)
for at, g in [(0.02, .35), (5.2, .22), (22.4, .2), (24.9, .3), (27.2, .2), (30.2, .18), (39.22, .55), (41.8, .25), (46.3, .5)]:
    add(boom(), at, g)
add(bell(), 22.4, 0.14)
add(bell(0.9), 23.05, 0.14)
add(bell(0.35), 23.6, 0.12)  # cut short: the bells stop
add(noise(9.33, 5000) * np.minimum(1, t(9.33) * 4) * np.minimum(1, (9.33 - t(9.33)) * 2), 36.98, 0.07)  # rain
add(noise(2.4, 250) * np.exp(-t(2.4) * 1.5), 37.0, 0.35)  # thunder
add(noise(1.6, 3000) * (rng.random(int(1.6 * SR)) > 0.995) * 3, 34.4, 0.2)  # fire crackle
add(noise(0.5, 9000) * np.exp(-t(0.5) * 9), 39.22, 0.3)  # mask shatter

vo = load(ROOT / 'public/vo.mp3')
add(vo * (0.89 / np.abs(vo).max()), 0.0)

if len(sys.argv) > 1:
    m = load(sys.argv[1])
    m = np.tile(m, int(np.ceil(len(out) / len(m))))[:len(out)]
    env = np.convolve(np.abs(out), np.ones(12000) / 12000, 'same')
    duck = 1 - 0.55 * np.clip(env / 0.08, 0, 1)
    fade = np.minimum(1, np.minimum(np.arange(len(out)) / SR, (len(out) - np.arange(len(out))) / SR / 2))
    out += m / np.abs(m).max() * 0.3 * duck * fade

out = np.tanh(out * 1.05) * 0.97
with wave.open(str(ROOT / 'public/mix.wav'), 'wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR)
    w.writeframes((out * 32767).astype(np.int16).tobytes())
print('mix ok')

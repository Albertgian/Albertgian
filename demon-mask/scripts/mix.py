"""public/Story-mix.wav: voice-over and synthesized impacts on top of the user's own music loop (assets/music.wav, not committed)."""
import os, wave, subprocess
import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOTAL = float(__import__('re').search(r'DURATION = ([\d.]+)', open(f'{ROOT}/src/lib.tsx').read()).group(1))
N = int(TOTAL * SR)


def filt(x, f, kind, order=2):
    return signal.sosfilt(signal.butter(order, f, btype=kind, fs=SR, output='sos'), x, axis=0)


w = wave.open(f'{ROOT}/public/Story-vo.wav')
vo = np.frombuffer(w.readframes(w.getnframes()), dtype=np.int16).astype(np.float64) / 32768
vo = signal.resample_poly(vo, SR, w.getframerate())
assert len(vo) <= N, 'voice-over is longer than the video'
vo = np.pad(vo, (0, N - len(vo)))
vo = filt(vo, 75, 'high')
vo += 0.22 * filt(vo, [120, 280], 'band') + 0.18 * filt(vo, [3000, 8000], 'band')  # warmth + presence
env = np.sqrt(np.convolve(vo ** 2, np.ones(882) / 882, mode='same'))
vo *= np.minimum(1, (0.16 / (env + 1e-9)) ** 0.4)  # gentle compression
vo *= 0.92 / np.abs(vo).max()

raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{ROOT}/assets/music.wav', '-f', 'f32le', '-ac', '2', '-ar', str(SR), '-'])
mu = np.frombuffer(raw, np.float32).reshape(-1, 2).astype(np.float64)
# loop point: where the clip sounds most like its own opening, so the join is inaudible
X = int(0.25 * SR)
mono = mu.mean(1)
head = mono[:X]
def like(L):
    seg = mono[L:L + X]
    return np.dot(head, seg) / np.sqrt(np.dot(head, head) * np.dot(seg, seg) + 1e-12)
L = max(range(int(6.0 * SR), len(mu) - X, 8), key=like)
print('loop', round(L / SR, 3), 'match', round(float(like(L)), 3))
fade = np.linspace(0, 1, X)[:, None]
bed = np.zeros((N + len(mu), 2))
for k, at in enumerate(range(0, N, L)):
    part = mu[:L + X].copy()
    if k: part[:X] *= np.sqrt(fade)
    part[-X:] *= np.sqrt(1 - fade)
    bed[at:at + len(part)] += part
bed = bed[:N]

# level the bed under the voice, duck it while words are spoken, lift it on the end card
talking = np.abs(vo) > 0.02
vrms = np.sqrt(np.mean(vo[talking] ** 2))
bed *= vrms / np.sqrt(np.mean(bed ** 2)) * 10 ** (-11 / 20)
env = np.sqrt(np.convolve(vo ** 2, np.ones(SR // 5) / (SR // 5), mode='same'))
duck = 1 - 0.4 * np.clip(env / (vrms * 0.6), 0, 1)
t = np.arange(N) / SR
end = np.max(np.nonzero(talking)) / SR
gain = duck * (1 + 0.6 * np.clip((t - end) / 0.8, 0, 1)) * np.clip(t / 0.25, 0, 1) * np.clip((TOTAL - t) / 1.4, 0, 1)
# epic accents, synthesized: deep booms on the big reveals, a rising sweep into each
import json
L_ = {x['id']: x for x in json.load(open(f'{ROOT}/src/Story.json'))['lines']}
rng = np.random.default_rng(7)
fx = np.zeros(N)
def add(at, x, g):
    i = max(0, int(at * SR)); x = x[:N - i]; fx[i:i + len(x)] += x * g / (np.abs(x).max() + 1e-9)
def boom(d=2.0):
    u = np.arange(int(d * SR)) / SR
    body = np.sin(2 * np.pi * np.cumsum(34 + 50 * np.exp(-u * 5)) / SR)
    dust = filt(rng.standard_normal(len(u)), 260, 'low')
    return (body + dust * 1.6) * np.exp(-u * 2.6) * np.clip(u / 0.006, 0, 1)
def riser(d=1.0):
    u = np.arange(int(d * SR)) / SR
    return filt(rng.standard_normal(len(u)), [300, 2400], 'band') * (u / d) ** 3 * np.clip((d - u) / 0.03, 0, 1)
for at, g in ((0.0, 0.34), (L_['bamboo']['start'] - 0.12, 0.2), (L_['bridge']['start'] - 0.12, 0.2), (L_['there']['start'] - 0.12, 0.3), (L_['fight']['start'] - 0.12, 0.35), (L_['crack']['start'] + 0.6, 0.5), (L_['under']['start'] + 0.5, 0.35), (L_['water']['start'] + 1.6, 0.42), (L_['end']['start'] - 0.12, 0.2)):
    add(at, boom(), g)
for at in (L_['crack']['start'] + 0.6, L_['water']['start'] + 1.6, L_['fight']['start'] - 0.12):
    add(at - 1.0, riser(), 0.13)
# steel on steel
def clang(d=0.7):
    u = np.arange(int(d * SR)) / SR
    ring = sum(np.sin(2 * np.pi * f * u) for f in (1870, 2793, 3951, 5273))
    return (ring + 2 * filt(rng.standard_normal(len(u)), 3000, 'high') * np.exp(-u * 60)) * np.exp(-u * 8)
for at in np.arange(L_['fight']['start'], L_['fight']['end'] + 0.4, 0.55):
    add(at, clang(), 0.07)
add(L_['crack']['start'] + 0.6, clang(1.2), 0.14)
add(L_['sword']['start'] + 0.5, clang(1.0), 0.07)
# the sword meets the stone
add(L_['down']['start'] + 1.9, clang(1.0), 0.08)
# fire in the burning home
for i in range(90):
    u = np.arange(int(0.02 * SR)) / SR
    add(rng.random() * L_['ren']['start'], filt(rng.standard_normal(len(u)), 1500, 'high') * np.exp(-u * 300), 0.03 + 0.04 * rng.random())
out = vo[:, None] + bed * gain[:, None] + fx[:, None]
out *= 0.95 / np.abs(out).max()
o = wave.open(f'{ROOT}/public/Story-mix.wav', 'wb')
o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((out * 32767).astype(np.int16).tobytes()); o.close()
print('ok')

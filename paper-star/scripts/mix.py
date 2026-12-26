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
for at, g in ((0.0, 0.34), (L_['mars']['start'] - 0.12, 0.24), (L_['moons']['start'] - 0.12, 0.22), (L_['worm']['start'] + 1.4, 0.3), (L_['statue']['start'] - 0.12, 0.42), (L_['me']['start'] + 0.1, 0.45), (L_['earth']['end'] - 0.5, 0.5), (L_['end']['start'] - 0.12, 0.2)):
    add(at, boom(), g)
for at in (L_['statue']['start'] - 0.12, L_['me']['start'] + 0.1, L_['worm']['start'] + 1.4):
    add(at - 1.0, riser(), 0.13)
# rocket rumble from lift-off to the wormhole
u = np.arange(int((L_['wake']['start'] - L_['mars']['start']) * SR)) / SR
add(L_['mars']['start'] - 0.12, filt(rng.standard_normal(len(u)), [30, 180], 'band') * np.clip(u / 0.3, 0, 1) * np.clip((u[-1] - u) / 0.6, 0, 1), 0.1)
# star chimes
for at in (L_['star']['start'] + 0.9, L_['feet']['start'] + 2.4, L_['end']['start'] + 0.5):
    u = np.arange(int(1.4 * SR)) / SR
    add(at, sum(np.sin(2 * np.pi * f * u) for f in (1318.5, 1975.5, 2637)) * np.exp(-u * 3.5) * np.clip(u / 0.005, 0, 1), 0.07)
out = vo[:, None] + bed * gain[:, None] + fx[:, None]
out *= 0.95 / np.abs(out).max()
o = wave.open(f'{ROOT}/public/Story-mix.wav', 'wb')
o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((out * 32767).astype(np.int16).tobytes()); o.close()
print('ok')

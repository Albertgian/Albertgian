"""public/Story-mix.wav: voice-over on top of the user's own music loop (assets/music.wav, not committed)."""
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
out = vo[:, None] + bed * gain[:, None]
out *= 0.95 / np.abs(out).max()
o = wave.open(f'{ROOT}/public/Story-mix.wav', 'wb')
o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((out * 32767).astype(np.int16).tobytes()); o.close()
print('ok')

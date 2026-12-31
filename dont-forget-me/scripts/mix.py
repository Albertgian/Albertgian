"""public/Story-mix.wav: the voice-over only (no music, ambience or SFX), cleaned and levelled."""
import os, wave
import numpy as np
from scipy import signal

SR = 44100
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TOTAL = 58.0
N = int(TOTAL * SR)


def filt(x, f, kind, order=2):
    return signal.sosfilt(signal.butter(order, f, btype=kind, fs=SR, output='sos'), x)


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
o = wave.open(f'{ROOT}/public/Story-mix.wav', 'wb')
o.setnchannels(2); o.setsampwidth(2); o.setframerate(SR)
o.writeframes((np.repeat(vo[:, None], 2, 1) * 32767).astype(np.int16).tobytes()); o.close()
print('ok')

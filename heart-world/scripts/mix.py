"""public/mix.wav = Kokoro voice-over + music bed and sound effects synthesized here (no samples)."""
import json, os, sys
import numpy as np
import soundfile as sf
from scipy import signal

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SR, TOTAL = 48000, 60.0
N = int(SR * TOTAL)
rng = np.random.default_rng(3)
EP = sys.argv[1] if len(sys.argv) > 1 else ""
T = json.load(open(f"{ROOT}/src/timeline{EP}.json"))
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

def chords_for(parts):
    for a, b, chords in parts:
        n = max(1, round((b - a) / 3.2)); d = (b - a) / n
        for k in range(n):
            ch = chords[k % len(chords)]
            put(music, a + k * d - 0.3, pad(ch, d + 0.6), 0.16)
            put(music, a + k * d, pad([ch[0] - 12], d), 0.12)
            for s in range(6):  # soft music-box arpeggio
                put(music, a + k * d + s * d / 6, bell(ch[s % len(ch)] + 12, 1.1), 0.035, (s % 3 - 1) * 0.5)

wind = filt(rng.standard_normal(N), [150, 700], "bandpass") * (0.6 + 0.4 * np.sin(2 * np.pi * 0.13 * t_(TOTAL)))
waves = filt(rng.standard_normal(N), 900, "lowpass") * (0.55 + 0.45 * np.sin(2 * np.pi * 0.22 * t_(TOTAL))) ** 2
def bed(x, spans, g):
    for a, b in spans:
        i, j = int(a * SR), int(b * SR); seg = x[i:j].copy(); r = min(len(seg) // 2, SR // 3)
        seg[:r] *= np.linspace(0, 1, r); seg[-r:] *= np.linspace(1, 0, r)
        put(sfx, a, seg, g)
def heartbeat(a, b):
    for x in np.arange(a, b - 0.4, 0.95):
        put(sfx, x, boom(0.35), 0.22); put(sfx, x + 0.23, boom(0.3), 0.14)
def chime(start, notes, g=0.14, gap=0.12):
    for i, n in enumerate(notes): put(sfx, start + i * gap, bell(n, 2), g, (i - 2) * 0.2)
def word(line, prefix):
    return [w["s"] for w in T[line]["words"] if w["t"].lower().startswith(prefix)]
def clang(d=2.2):
    t = t_(d)
    return sum(np.sin(2 * np.pi * 330 * r * t) * np.exp(-k * t) for r, k in [(1, 1.6), (2.02, 2.4), (2.74, 3), (3.9, 5)]) / 3
def scrape():
    t = t_(0.32)
    return filt(rng.standard_normal(len(t)), [1800, 6000], "bandpass") * np.sin(np.pi * t / 0.32) ** 2

for k in range(1, 16):
    put(sfx, at[k] - 0.35, whoosh(), 0.07, (-1) ** k * 0.4)

WARM = [[57, 60, 64], [53, 57, 60], [48, 55, 64], [55, 59, 62]]
DARK = [[45, 52, 57], [44, 51, 56]]
SAD = [[50, 53, 57], [46, 50, 53], [48, 51, 55], [45, 49, 52]]
HOPE = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]
FUN = [[60, 64, 67], [62, 65, 69], [59, 62, 67], [60, 64, 69]]

if EP == "":
    chords_for([(0, at[3], WARM), (at[3], at[4], DARK), (at[4], at[6], [[60, 64, 67, 71], [65, 69, 72], [62, 65, 69, 72]]),
                (at[6], at[10], [[57, 60, 64], [58, 62, 65]]), (at[10], at[14], SAD), (at[14], TOTAL, HOPE)])
    heartbeat(at[10], at[14])
    bed(wind, [(0, at[4]), (at[12], at[14]), (at[15], TOTAL)], 0.05)
    bed(waves, [(at[1], at[3]), (at[14], at[15])], 0.09)
    for k in (4, 10, 13): put(sfx, at[k], boom(), 0.35)
    for x in rng.uniform(0.2, at[3], 22): put(sfx, x, drip(), 0.06, rng.uniform(-0.7, 0.7))
    for x in word(10, "drip"): put(sfx, x, drip(), 0.5)
    chime(at[4], [72, 76, 79, 83, 88]); chime(at[9] + 0.2, [84, 88, 91], 0.12, 0.09); chime(at[15] + 1.5, [79, 84], 0.16, 0.14)
    for x in np.arange(at[13] + 0.1, at[14] - 0.2, 0.22): put(sfx, x, boom(0.25), 0.28)  # running feet
elif EP == "2":
    chords_for([(0, at[1], WARM), (at[1], at[7], DARK), (at[7], at[11], SAD), (at[11], at[12], DARK), (at[13], TOTAL, HOPE)])
    bed(wind, [(0, at[13])], 0.06)
    for x in np.arange(at[1] + 0.3, at[5], 1.1): put(sfx, x, boom(1.0), 0.3)  # her footsteps
    for x in np.arange(at[3] + 0.1, at[4] - 0.2, 0.55): put(sfx, x, clang(1.0), 0.16)
    heartbeat(at[4], at[7])
    for k in (2, 5, 12, 15): put(sfx, at[k], boom(), 0.35)
    chime(at[8] + 0.8, [84, 88, 91], 0.1, 0.09); chime(at[12] + 0.1, [72, 76, 79, 84, 88], 0.16)
    chime(word(15, "found")[0] if word(15, "found") else at[15] + 1.5, [79, 84, 88], 0.14)
    for x in rng.uniform(at[15] + 2, TOTAL - 0.5, 8): put(sfx, x, drip(), 0.12)
elif EP == "3":
    chords_for([(0, at[3], DARK), (at[3], at[6], FUN), (at[6], at[9], DARK), (at[9], at[14], FUN), (at[14], at[15], SAD), (at[15], TOTAL, HOPE)])
    bed(wind, [(0, at[7]), (at[14], TOTAL)], 0.05)
    put(sfx, 0.1, boom(), 0.35)
    for x in np.arange(at[1] + 0.2, at[2], 0.7): put(sfx, x, scrape(), 0.2)
    for x in (at[3] + 0.1, at[3] + 0.8, at[3] + 1.5): put(sfx, x, clang(), 0.22)
    for x in word(6, "scrape"): put(sfx, x - 0.05, scrape(), 0.55)
    for x in np.arange(at[8] + 0.2, at[9], 0.6): put(sfx, x, scrape(), 0.3)
    heartbeat(at[6], at[9])
    for k in (9, 14): put(sfx, at[k], boom(), 0.4)
    chime(at[5] + 1.0, [76, 71], 0.14, 0.18); chime(at[11] + 0.3, [72, 76, 79, 84], 0.14); chime(at[15] + 2.4, [84, 91], 0.14)
elif EP == "4":
    chords_for([(0, at[2], SAD), (at[2], at[5], FUN), (at[5], at[8], DARK), (at[8], at[11], WARM), (at[11], at[14], SAD), (at[14], TOTAL, HOPE)])
    bed(wind, [(0, at[2]), (at[5], at[9]), (at[12], TOTAL)], 0.06)
    for x in np.arange(0.2, 1.8, 0.55): put(sfx, x, boom(1.0), 0.35 - x * 0.1)  # last footsteps
    for x in (at[2] + 0.1, at[2] + 0.7, at[2] + 1.3): put(sfx, x, clang(), 0.22)
    heartbeat(at[6], at[8])
    for x in np.arange(at[11] + 0.2, at[12], 1.0): put(sfx, x, boom(1.0), 0.05)  # tiny snores
    for x in (9, 10, 14, 15): put(sfx, at[x], boom(), 0.4 if x > 10 else 0.25)
    chime(at[8] + 0.8, [84, 88, 91], 0.1, 0.09); chime(at[9] + 0.3, [72, 76, 79, 84, 88], 0.16); chime(at[14] + 1.6, [60, 67, 72, 76, 79], 0.18, 0.1)
elif EP == "5":
    end = T[15]["e"] + 0.1
    chords_for([(0, at[2], WARM), (at[2], at[8], DARK), (at[8], at[10], SAD), (at[10], at[12], WARM), (at[12], end, DARK)])
    bed(wind, [(0, at[9]), (at[15], end)], 0.05)
    put(sfx, 0.1, boom(), 0.35)
    for x in (word(7, "knock") or [at[7] + 0.2]) + [at[6] + 1.6, at[6] + 2.0]: put(sfx, x, boom(0.25), 0.7)
    for x in np.arange(at[5] + 0.2, at[6] - 0.2, 0.32): put(sfx, x, clang(0.25), 0.2); put(sfx, x, boom(0.2), 0.3)  # hammer
    for x in np.arange(at[8] + 0.8, at[9] - 0.2, 0.34): put(sfx, x, scrape(), 0.4)
    for x in np.arange(at[9] + 0.2, at[10], 0.45): put(sfx, x, boom(0.2), 0.2)  # steps down
    heartbeat(at[6], at[8]); heartbeat(at[11], at[13]); heartbeat(at[15], end)
    for k in (2, 12, 13): put(sfx, at[k], boom(), 0.45)
    chime(at[2] + 0.2, [84, 88, 91], 0.1, 0.09); chime(at[13] + 0.6, [72, 75, 79, 84], 0.14)
    put(sfx, end, clang(2.4), 0.6); put(sfx, end, boom(), 0.5)  # the bell
    music[int(end * SR):] = 0
elif EP == "6":
    chords_for([(0, at[1], DARK), (at[1], at[7], FUN), (at[7], at[10], DARK), (at[10], at[14], FUN), (at[14], at[19], SAD), (at[19], TOTAL, DARK)])
    for a, b in ((at[1], at[7]), (at[10], at[14])):  # bouncy bass
        for k, x in enumerate(np.arange(a, b - 0.3, 0.4)): put(music, x, bell([36, 43, 41, 43][k % 4], 0.5), 0.22)
    bed(wind, [(0, at[1]), (at[18], TOTAL)], 0.06)
    bed(waves, [(at[7], at[10]), (at[18], at[19])], 0.12)
    for x in (at[1] + 1.0, at[2] + 0.5, at[5] + 0.3): put(sfx, x, whoosh(0.35), 0.3)  # match strikes
    for x in np.arange(at[3] + 0.1, at[4], 0.3): put(sfx, x, bell(91, 0.4), 0.1)  # coins
    put(sfx, at[7] + 0.1, scrape(), 0.6); put(sfx, at[7] + 0.1, boom(), 0.6)
    for x in np.arange(at[9] + 0.6, at[9] + 1.4, 0.2): put(sfx, x, bell(96, 0.3), 0.18)  # whistle
    put(sfx, at[11] + 0.1, clang(1.2), 0.3)
    for x in (at[19] + 0.1, at[19] + 0.35, at[19] + 0.6): put(sfx, x, boom(0.25), 0.7)
    heartbeat(at[14], at[17]); heartbeat(at[19], TOTAL)
    for k in (15, 18, 21): put(sfx, at[k], boom(), 0.45)
    chime(at[11] + 1.2, [72, 76, 79, 84], 0.14)
elif EP == "7":
    NIGHT = [[45, 57, 60, 64], [41, 53, 57, 60], [48, 55, 60, 64], [43, 55, 59, 62]]
    chords_for([(0, at[9], NIGHT), (at[9], at[13], HOPE), (at[13], at[18], SAD), (at[18], TOTAL, HOPE)])
    def synth(n, d=0.28):
        t = t_(d); f = hz(n)
        return (signal.sawtooth(2 * np.pi * f * t) * 0.5 + np.sin(np.pi * f * t)) * np.exp(-9 * t) * np.minimum(1, t / 0.005)
    for a, b in ((0, at[13]), (at[18], at[20])):  # synth pulse and soft kick
        for k, x in enumerate(np.arange(a + 0.1, b - 0.3, 0.3)):
            put(music, x, filt(synth([33, 33, 45, 33, 36, 33, 43, 40][k % 8]), 900, "lowpass"), 0.2)
            if k % 2 == 0: put(music, x, boom(0.22), 0.16)
    rain = filt(rng.standard_normal(N), [1200, 7000], "bandpass")
    bed(rain, [(0, at[9]), (at[17], TOTAL)], 0.05)
    for x in (at[9] + 0.1, at[9] + 0.5): put(sfx, x, whoosh(0.5), 0.2)
    chime(at[9] + 1.0, [76, 79, 83, 88, 91], 0.15, 0.08); chime(at[18] + 0.2, [72, 76, 79, 84, 88, 91], 0.16, 0.12)
    heartbeat(at[13], at[17])
    for x in np.arange(at[17] + 0.1, at[18], 0.22): put(sfx, x, boom(0.2), 0.25)  # running
    for k in (4, 11, 15, 16, 22): put(sfx, at[k], boom(), 0.4)
    chime(at[20] + 1.0, [96], 0.15)

voice, vsr = sf.read(f"{ROOT}/public/voiceover{EP}.wav")
voice = signal.resample_poly(voice, SR, vsr)[:N]
voice = filt(voice, 70, "highpass")
voice *= 0.89 / np.abs(voice).max()
if EP in ("8", "9", "10"):  # narrator only: no music, no effects
    music[:] = 0
    sfx[:] = 0
if EP in ("11", "12", "13", "14", "15", "16", "17", "18", "19", "20", "21"):
    # the user's own background music (public/music11.wav, not in git)
    sfx[:] = 0
    bed, bsr = sf.read(f"{ROOT}/public/music11.wav")
    bed = signal.resample_poly(bed, SR, bsr, axis=0)[:N]
    music[:len(bed)] = bed * (0.055 / np.sqrt((bed ** 2).mean()))
    music[:] *= 1.9
    music[:SR // 4] *= np.linspace(0, 1, SR // 4)[:, None]
if EP == "15":  # superhero impacts on top of the background track
    for k, g in ((4, .5), (5, .55), (7, .45), (13, .3), (16, .6)):
        put(sfx, at[k], boom(), g)
    for k in (6, 12, 17):
        put(sfx, at[k] - 0.3, whoosh(), 0.16)
    for x in (at[1], at[8], at[8] + 0.7):
        put(sfx, x, whoosh(0.45), 0.12)
    for x in np.arange(at[5] + 0.3, at[5] + 1.9, 0.55):  # titan footsteps
        put(sfx, x, boom(0.7), 0.3)
if EP == "16":  # wingbeats, roars and impacts on top of the background track
    for k, g in ((5, .6), (6, .4), (7, .5), (9, .65), (24, .7)):
        put(sfx, at[k], boom(), g)
    for k in (6, 8, 12, 24):
        put(sfx, at[k] - 0.3, whoosh(), 0.16)
    for x in np.arange(at[6] + 0.3, at[7], 0.55):  # wingbeats
        put(sfx, x, whoosh(0.5), 0.14)
    for x in np.arange(at[7] + 0.5, at[8] - 0.2, 0.7):
        put(sfx, x, boom(0.8), 0.3)
    chime(at[15] + 0.6, [76, 83, 88], 0.11, 0.12); chime(at[24] + 0.1, [72, 76, 79, 84, 88], 0.14)
if EP == "17":  # waves, drums and quakes on top of the background track
    for a, b in ((0, at[2]), (at[9], at[13]), (at[19], TOTAL - 0.1)):  # sea
        i, j = int(a * SR), int(b * SR); seg = waves[i:j].copy(); r = min(len(seg) // 2, SR // 3)
        seg[:r] *= np.linspace(0, 1, r); seg[-r:] *= np.linspace(1, 0, r)
        put(sfx, a, seg, 0.07)
    for x in np.arange(at[2] + 0.1, at[5], 0.75):  # lullaby drums
        put(sfx, x, boom(0.3), 0.13)
    for x in np.arange(at[8], at[9] - 0.2, 0.36):
        put(sfx, x, boom(0.3), 0.18)
    for k, g in ((5, .7), (6, .55), (13, .7), (21, .6), (24, .85)):
        put(sfx, at[k], boom(), g)
    for k in (9, 13, 15, 19, 21, 24):
        put(sfx, at[k] - 0.3, whoosh(), 0.16)
    chime(at[4] + 0.2, [84, 88, 91], 0.12, 0.12); chime(at[21] + 0.2, [72, 76, 79, 84, 88], 0.14)
if EP == "18":  # rails, brakes and giant steps on top of the background track
    def clack(a, b, step, g):
        for x in np.arange(a, b, step):
            put(sfx, x, boom(0.14), g); put(sfx, x + 0.12, boom(0.14), g * 0.7)
    clack(at[0] + 0.1, at[5], 0.62, 0.11); clack(at[11], at[14], 0.4, 0.15)
    for k, g in ((14, .5), (16, .85), (20, .6), (24, .9)):
        put(sfx, at[k], boom(), g)
    for k in (7, 11, 17, 20, 24):
        put(sfx, at[k] - 0.3, whoosh(), 0.16)
    put(sfx, at[17] + 0.1, clang(2.2), 0.22)
    for x in np.arange(at[23] + 0.1, at[24] - 0.1, 0.5):
        put(sfx, x, boom(0.7), 0.6)
    chime(at[5] + 0.7, [84, 88, 91], 0.12, 0.12); chime(at[20] + 0.3, [72, 76, 79, 84, 88], 0.14)
if EP == "19":  # stone, magic and heartbeats on top of the background track
    for k, g in ((0, .5), (15, .7), (20, .6), (23, .7), (24, .85)):
        put(sfx, at[k] + 0.05, boom(), g)
    for k in (5, 16, 18, 21, 23):
        put(sfx, at[k] - 0.3, whoosh(), 0.16)
    for k in (0, 20, 22):  # stone creeping
        for x in np.arange(at[k] + 0.8, at[k + 1] - 0.3, 0.42):
            put(sfx, x, scrape(), 0.16)
    for x in np.arange(at[14] + 0.2, at[15], 0.3):  # cracks
        put(sfx, x, boom(0.16), 0.3)
    heartbeat(at[19], at[21])
    chime(at[13] + 1.2, [76, 83, 88], 0.12, 0.12); chime(at[15] + 0.3, [72, 76, 79, 84, 88], 0.14); chime(at[11] + 0.4, [84, 88, 91], 0.1, 0.1)
if EP == "20":  # footsteps, sand and the falling tower on top of the background track
    def steps(a, b, gap, g):
        for n, x in enumerate(np.arange(a, b - 0.1, gap)):
            put(sfx, x, filt(boom(0.12), 900, "lowpass"), g * (1 if n % 2 else 0.8), 0.15 if n % 2 else -0.15)
    steps(0.1, 1.0, 0.45, 0.2); steps(at[1], at[2], 0.22, 0.1); steps(at[5], at[6], 0.26, 0.22); steps(at[6], at[7], 0.26, 0.18)
    steps(at[7], at[8], 0.62, 0.16); steps(at[12], at[12] + 1.0, 0.42, 0.2)
    for a, b in ((at[0] + 1.7, at[1]), (at[10], at[11]), (at[13] + 0.9, at[14] + 1.0)):  # sand
        for x in np.arange(a, b, 0.2):
            put(sfx, x, scrape(), 0.14)
    for k, g in ((14, .5), (21, .6), (26, .85)):
        put(sfx, at[k], boom(), g)
    put(sfx, at[15] + 0.55, boom(0.8), 0.6)
    for k in (5, 10, 14, 21, 24, 26):
        put(sfx, at[k] - 0.3, whoosh(), 0.16)
    heartbeat(at[13], at[14] + 1.0)
    for x in np.arange(at[21], at[23], 0.42):  # cogs
        put(sfx, x, boom(0.18), 0.22)
    for x in np.arange(at[26] + 0.4, TOTAL - 0.4, 0.3):  # rumble
        put(sfx, x, boom(0.5), 0.3)
    chime(at[18] + 0.5, [72, 76, 79, 84, 88], 0.12, 0.12)
if EP == "21":  # hammer on chisel, storm and the breakthrough
    def tink():
        t = t_(0.5)
        ring = sum(np.sin(2 * np.pi * f * t) * np.exp(-d * t) for f, d in ((1870, 14), (3150, 20), (4420, 30)))
        return ring / 3 + filt(rng.standard_normal(len(t)), [500, 3000], "bandpass") * np.exp(-40 * t)
    T0 = [l["from"] / 30 for l in T] + [TOTAL]
    # must match HIT in src/ep21.tsx: None = global time, else offset into the shot
    for k, off in ((12, .3), (13, None), (14, .45), (15, None), (16, None), (17, None), (19, .2), (20, -.33)):
        a, b = T0[k], T0[k + 1]
        for n in range(200):
            x = (0.86 + n) / 1.5 - (0 if off is None else off - a)
            if a <= x < min(b, a + 0.95 if k == 20 else b):
                put(sfx, x, tink(), 0.2 if k == 13 else 0.3)
    d = T0[17] - T0[16]
    put(sfx, T0[16], filt(rng.standard_normal(int(d * SR)), [1200, 7000], "bandpass") * np.sin(np.pi * t_(d)[:int(d * SR)] / d) ** 0.3, 0.07)
    put(sfx, at[7] + 1.3, whoosh(), 0.2); put(sfx, at[7] + 1.9, boom(0.9), 0.45)
    heartbeat(at[8], at[10])
    put(sfx, at[20] + 0.9, boom(), 0.9)
    chime(at[20] + 1.0, [72, 76, 79, 84, 88], 0.14)
    chime(at[26] + 0.4, [76, 79, 84], 0.12, 0.2)
    for k in (4, 17, 21):
        put(sfx, at[k] - 0.3, whoosh(), 0.14)
# duck the music while the voice speaks
env = filt(np.abs(voice), 4, "lowpass")
duck = 1 - 0.45 * np.clip(env / 0.08, 0, 1)
mix = music * duck[:, None] + sfx * (0.6 + 0.4 * duck[:, None]) + np.pad(voice, (0, N - len(voice)))[:, None]
mix[-SR // 2:] *= np.linspace(1, 0, SR // 2)[:, None]
mix = np.tanh(mix * 1.05) / np.tanh(1.05)
mix *= 0.93 / max(0.93, np.abs(mix).max())
sf.write(f"{ROOT}/public/mix{EP}.wav", mix, SR, subtype="PCM_16")
print("mix ok", np.abs(mix).max())

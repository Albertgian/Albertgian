"""Cut the ElevenLabs narration (assets/el/T1.mp3) into lines, set the pauses, and time the words."""
import json, os, re, difflib, subprocess, numpy as np, soundfile as sf
from faster_whisper import WhisperModel

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ns = {}
exec(open(f'{root}/scripts/voice.py').read(), ns)
rows = ns['LINES']
SR = 44100
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
a = np.frombuffer(subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{root}/assets/el/T1.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-']), np.float32).astype(np.float64)
a *= 0.9 / np.abs(a).max()
a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
asr = WhisperModel('small.en', device='cpu', compute_type='int8')
ws = [w for s in asr.transcribe(a16, word_timestamps=True, initial_prompt=' '.join(r[1] for r in rows))[0] for w in s.words]
cap = [(i, w) for i, r in enumerate(rows) for w in r[1].split()]
m = difflib.SequenceMatcher(None, [norm(w) for _, w in cap], [norm(w.word) for w in ws], autojunk=False)
st, en = {}, {}
for b in m.get_matching_blocks():
    for j in range(b.size):
        st[b.a + j], en[b.a + j] = ws[b.b + j].start, ws[b.b + j].end
print(f'matched {len(st)}/{len(cap)} words')
st.setdefault(0, ws[0].start)
xs = sorted(st)
s = np.maximum.accumulate(np.interp(np.arange(len(cap)), xs + [len(cap)], [st[x] for x in xs] + [ws[-1].end]))
first = [next(k for k, (i, _) in enumerate(cap) if i == n) for n in range(len(rows))]
hop = int(.02 * SR)
rms = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a), hop)])
cuts = [0]
for n in range(1, len(rows)):
    k = first[n]
    lo, hi = sorted((int((min(en.get(k - 1, s[k] - .2), s[k]) - .05) / .02), int((s[k] + .08) / .02)))
    lo, hi = max(lo, 0), max(hi, lo + 2)
    cuts.append((lo + int(np.argmin(rms[lo:hi]))) * hop)
cuts.append(len(a))
t, out, lines = .12, [np.zeros(int(.12 * SR))], []
for n, (i, text, pause) in enumerate(rows):
    seg = a[cuts[n]:cuts[n + 1]]
    loud = np.nonzero(np.abs(seg) > 0.012)[0]
    i0, i1 = max(loud[0] - int(.06 * SR), 0), min(loud[-1] + int(.14 * SR), len(seg))
    seg = seg[i0:i1].copy()
    f = int(.015 * SR)
    seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
    d, off = len(seg) / SR, (cuts[n] + i0) / SR
    words = [dict(w=cap[k][1], s=round(t + float(np.clip(s[k] - off, 0, d - .05)), 3)) for k, (j, _) in enumerate(cap) if j == n]
    lines.append(dict(id=i, text=text, start=round(t, 3), end=round(t + d, 3), words=words))
    out += [seg, np.zeros(int(pause * SR))]
    t += d + pause
a = np.concatenate(out)
sf.write(f'{root}/public/Togo-vo.wav', a, SR, subtype='PCM_16')
json.dump(dict(duration=round(len(a) / SR, 3), lines=lines), open(f'{root}/src/Togo.json', 'w'), indent=1)
for L in lines:
    print(f"{L['start']:6.2f} {L['end']:6.2f} {L['id']}")
print('total', len(a) / SR)

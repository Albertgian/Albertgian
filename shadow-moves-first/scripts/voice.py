"""Voice-over with Kokoro-82M (free, offline). Writes public/vo.wav and src/timeline.json.
usage: python voice.py <model_dir>"""
import json, sys, os, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
md = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
voice = np.fromfile(f'{md}/voices/am_michael.bin', dtype=np.float32).reshape(-1, 1, 256)
np.savez('/tmp/voices.npz', v=voice)
k = Kokoro(f'{md}/onnx/model.onnx', '/tmp/voices.npz')

# (id, caption text, spoken text, speed, pause after)
LINES = [
 ('hook',   "In this town, if your shadow moves first... you run.", None, 1.02, .35),
 ('lamps',  "Nobody stands in the dark. The mayor wears a floodlight. My teacher sleeps inside a ring of lamps.", None, 1.1, .2),
 ('me',     "I'm Kai. I keep my hood up. Light kind of stings. I never really thought about it.", None, 1.1, .25),
 ('knock',  "But every night at 3:07, something knocks. From under my feet.", "But every night at three oh seven, something knocks. From under my feet.", 1.05, .3),
 ('mika',   "Tonight, Mika's shadow stood up. It grabbed her ankle and started pulling her down.", "Tonight, Meeka's shadow stood up. It grabbed her ankle and started pulling her down.", 1.1, .2),
 ('blast',  "Everyone froze. So I grabbed the floodlight and burned it off her.", None, 1.1, .2),
 ('cheer',  "Everybody cheered. But Mika was staring at my feet.", "Everybody cheered. But Meeka was staring at my feet.", 1.05, .25),
 ('cry',    "She whispered, Kai... why is your shadow crying?", None, .98, .35),
 ('face',   "I looked down. It was knocking. And it had my face.", None, 1.0, .35),
 ('seven',  "It said, \"You've had my life for seven years.\"", None, .98, .4),
 ('twist',  "That's when I remembered. I'm not Kai. I'm the thing that stood up.", None, .98, .6),
]
SR = 24000
out = [np.zeros(int(.12 * SR))]; lines = []; t = .12
for i, cap, say, sp, pause in LINES:
    a, sr = k.create(say or cap, voice=voice, speed=sp, lang='en-us', trim=True)
    assert sr == SR
    d = len(a) / SR
    lines.append(dict(id=i, text=cap, start=round(t, 3), end=round(t + d, 3)))
    out += [a, np.zeros(int(pause * SR))]; t += d + pause
a = np.concatenate(out); a = a / np.abs(a).max() * .9
sf.write(f'{root}/public/vo.wav', a, SR)
from faster_whisper import WhisperModel
import difflib, re
m = WhisperModel('small.en', device='cpu', compute_type='int8')
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
for L in lines:
    seg = a[int(L['start'] * SR):int(L['end'] * SR)].astype(np.float32)
    seg16 = np.interp(np.arange(0, len(seg), 1.5), np.arange(len(seg)), seg).astype(np.float32)
    ws = [w for s in m.transcribe(seg16, word_timestamps=True, initial_prompt=L['text'])[0] for w in s.words]
    cap = L['text'].split()
    sm = difflib.SequenceMatcher(None, [norm(c) for c in cap], [norm(w.word) for w in ws], autojunk=False)
    st = [None] * len(cap)
    for b in sm.get_matching_blocks():
        for j in range(b.size): st[b.a + j] = ws[b.b + j].start
    st[0] = 0.0
    known = [j for j in range(len(cap)) if st[j] is not None]
    xs = known + [len(cap)]; ys = [st[j] for j in known] + [L['end'] - L['start']]
    st = np.maximum.accumulate(np.interp(np.arange(len(cap)), xs, ys))
    L['words'] = [dict(w=c, s=round(L['start'] + float(s), 3)) for c, s in zip(cap, st)]
    print(f"{L['start']:6.2f} {L['end']:6.2f} {L['id']}: heard: {' '.join(w.word.strip() for w in ws)}")
dur = len(a) / SR
json.dump(dict(duration=round(dur, 3), lines=lines), open(f'{root}/src/timeline.json', 'w'), indent=1)
print('total', dur)

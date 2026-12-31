"""Voice-over (Kokoro-82M) + word timings.  usage: python voice.py <model_dir>"""
import json, sys, os, re, difflib, numpy as np, soundfile as sf
from kokoro_onnx import Kokoro
from faster_whisper import WhisperModel

md = sys.argv[1]
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
voice = np.fromfile(f'{md}/voices/af_heart.bin', dtype=np.float32).reshape(-1, 1, 256)
np.savez('/tmp/voices.npz', v=voice)
k = Kokoro(f'{md}/onnx/model.onnx', '/tmp/voices.npz')
asr = WhisperModel('small.en', device='cpu', compute_type='int8')
SR = 24000
SPEED = 1.05
LINES = [
  ('hook', "In this world, everyone gets a power at ten. Mine said, nothing.", .5),
  ('floors', "While my class learned to fly, I learned to sweep their floors.", .45),
  ('me', "I'm Jax. And only one person never laughed at me. A masked hero.", .45),
  ('saved', "He pulled me from a fire when I was five. Then he vanished.", .45),
  ('islands', "So I hunted him. Across the floating islands, where the sky splits.", .4),
  ('desert', "Through the desert of giant swords, where old heroes sleep.", .4),
  ('sunken', "Down to the sunken city, where I found his mask. Empty.", .55),
  ('volcano', "Then the mountain woke up, and fire swallowed our street.", .45),
  ('scream', "A little boy was screaming inside. I had no power. I ran in anyway.", .55),
  ('stop', "And the world stopped. The flames crawled backwards.", .6),
  ('face', "I wiped the ash off the boy's face. It was mine. I was five.", .8),
  ('time', "My power was never nothing. It was time.", .55),
  ('wakes', "It only wakes for someone who runs in without it.", .55),
  ('him', "The masked hero who saved me... was me.", .7),
  ('end', "So if they call you nothing, wait. Your story isn't finished.", .4),
]
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
for name, rows in (('Story', LINES),):
    out, lines, t = [np.zeros(int(.12 * SR))], [], .12
    for i, cap, pause in rows:
        say = cap.replace('Riko', 'Reeko').replace('"', '')
        a, _ = k.create(say, voice=voice, speed=SPEED, lang='en-us', trim=True)
        d = len(a) / SR
        lines.append(dict(id=i, text=cap, start=round(t, 3), end=round(t + d, 3)))
        out += [a, np.zeros(int(pause * SR))]; t += d + pause
    a = np.concatenate(out); a = a / np.abs(a).max() * .9
    sf.write(f'{root}/public/{name}-vo.wav', a, SR)
    for L in lines:
        seg = a[int(L['start'] * SR):int(L['end'] * SR)]
        seg = np.interp(np.arange(0, len(seg), 1.5), np.arange(len(seg)), seg).astype(np.float32)
        ws = [w for s in asr.transcribe(seg, word_timestamps=True, initial_prompt=L['text'])[0] for w in s.words]
        cap = L['text'].split()
        sm = difflib.SequenceMatcher(None, [norm(c) for c in cap], [norm(w.word) for w in ws], autojunk=False)
        st = {0: 0.0}
        for b in sm.get_matching_blocks():
            for j in range(b.size):
                if b.a + j: st[b.a + j] = ws[b.b + j].start
        xs = sorted(st) + [len(cap)]; ys = [st[j] for j in sorted(st)] + [L['end'] - L['start']]
        s = np.maximum.accumulate(np.interp(np.arange(len(cap)), xs, ys))
        L['words'] = [dict(w=c, s=round(L['start'] + float(v), 3)) for c, v in zip(cap, s)]
        print(f"{name} {L['start']:6.2f} {L['end']:6.2f} {L['id']}: {' '.join(w.word.strip() for w in ws)}")
    json.dump(dict(duration=round(len(a) / SR, 3), lines=lines), open(f'{root}/src/{name}.json', 'w'), indent=1)
    print(name, 'total', len(a) / SR)

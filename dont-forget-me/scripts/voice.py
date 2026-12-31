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
  ('hook', "In this world, when everyone forgets you, you turn to glass.", .45),
  ('window', "So when I saw glass in our window, I knew my little brother was fading.", .45),
  ('me', "I'm Nyx. I steal memories. And I'd steal a thousand to keep him.", .4),
  ('market', "I robbed the neon market, where they sell first kisses in jars.", .4),
  ('carnival', "I broke into the dead carnival, where lost birthdays still spin.", .4),
  ('library', "I climbed the endless library, where every name is written down.", .4),
  ('name', "His name was still there, in black ink. That made no sense.", .5),
  ('lake', "I ran home across the frozen lake, under a burning sky.", .45),
  ('old', "There he sat. Not a boy. An old man, holding my picture.", .5),
  ('please', "He didn't see me. He just whispered, please don't go.", .6),
  ('reflect', "The glass in the window was never him. It was my reflection.", .8),
  ('gone', "I disappeared seventy years ago.", .7),
  ('last', "He is the last person alive who remembers me.", .55),
  ('tonight', "So tonight, he's telling my story. To you.", .55),
  ('end', "My name is Nyx. Please. Don't forget it.", .4),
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

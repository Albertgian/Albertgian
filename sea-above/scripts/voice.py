"""Voice-over (Kokoro-82M) + word timings for both parts.  usage: python voice.py <model_dir>"""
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
EXTRA = {'Part1': .2, 'Part2': 0}

# (id, caption, pause after)
PARTS = {
 'Part1': [
  ('hook', "In this city, the ocean floats above us. And today, it started to drip.", .3),
  ('rule', "We have one rule. If the sea calls your name, don't look up.", .25),
  ('me', "I'm Riko. I deliver packages on a busted hoverboard. I never look up. I'm too busy.", .2),
  ('bo', "My little brother Bo is five. He looks at everything.", .25),
  ('whale', "Today, a giant shadow passed over the market. And it said his name.", .25),
  ('take', "Bo floated off the ground. I grabbed his foot. I only got the shoe.", .25),
  ('mayor', "The mayor said, let him go. Nobody comes back.", .2),
  ('fly', "So I kicked my board to max and flew straight into the sea.", .25),
  ('sub', "The shadow wasn't a whale. It was a rusty submarine.", .25),
  ('man', "The hatch opened. An old man stood there, holding Bo's other shoe.", .3),
  ('cliff', "He started crying, and said, \"Hi, big sister. You're late.\"", .5),
 ],
 'Part2': [
  ('hook', "My five year old brother is now eighty five.", .3),
  ('window', "He showed me a window. Our city isn't under the sky. It's inside a glass dome, at the bottom of the ocean.", .25),
  ('time', "Down there, time barely moves. Five minutes for me was eighty years for him.", .25),
  ('crack', "And those drips? The dome is breaking. He spent his whole life building a way to save us.", .25),
  ('dive', "So I dove back down and rang every bell. The mayor locked the gates.", .2),
  ('smash', "I rode my board right through them.", .2),
  ('load', "Three hundred people. One rusty submarine.", .2),
  ('sun', "We broke the surface. Real sun. Real sky.", .3),
  ('chair', "I ran to tell Bo we made it. His chair was empty. Just two tiny shoes.", .35),
  ('kid', "Then a little boy tugged my jacket. He had Bo's eyes.", .3),
  ('twist', "He said, \"Are you Auntie Riko? You're ten minutes late. We waited a hundred and sixty years.\"", .5),
 ],
}
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
for name, rows in PARTS.items():
    out, lines, t = [np.zeros(int(.12 * SR))], [], .12
    for i, cap, pause in rows:
        say = cap.replace('Riko', 'Reeko').replace('"', '')
        a, _ = k.create(say, voice=voice, speed=1.0, lang='en-us', trim=True)
        d = len(a) / SR
        lines.append(dict(id=i, text=cap, start=round(t, 3), end=round(t + d, 3)))
        out += [a, np.zeros(int((pause + EXTRA[name]) * SR))]; t += d + pause + EXTRA[name]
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

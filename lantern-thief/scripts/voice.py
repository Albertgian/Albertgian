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
  ('hook', "In this world, your life is a lantern in the sky.", .4),
  ('out', "When it goes out, so do you.", .8),
  ('kai', "I'm Kai. I am the only thief who has ever climbed up there.", .5),
  ('lia', "And tonight, my little sister's lantern started to flicker.", .5),
  ('doctor', "The doctor said she had seven days.", .8),
  ('sick', "When I was little, I was sick too. Very sick.", .4),
  ('better', "Then one morning, I just got better. Nobody knew why.", .6),
  ('tired', "Since then, Lia has always been tired. She sleeps until noon. Her slippers are always dusty with gold.", .7),
  ('legend', "They say an old Keeper hides one lantern that has burned far too long.", .4),
  ('plan', "So I made a plan. Steal its oil, and pour it into hers.", .6),
  ('sleeve', "Before I left, she grabbed my sleeve. Please don't go, she whispered. You don't have to.", .5),
  ('climbed', "I told her to sleep. And I climbed.", .8),
  ('boat', "First, I stole a boat, and sailed across the sea of clouds.", .7),
  ('grave', "Then came the graveyard, where the burned out lanterns fall.", .4),
  ('each', "Thousands of them. Each one, somebody's last day.", .8),
  ('ice', "On the third night, I climbed the frozen falls with bleeding hands.", .7),
  ('storm', "On the fifth, a storm tore my boat in half.", .5),
  ('spark', "I wanted to turn back. Then I saw her lantern below me. It was barely a spark.", .8),
  ('tower', "On the sixth night, I reached the Keeper's tower.", .6),
  ('old', "He was old, and small, and he did not even try to stop me.", .4),
  ('which', "Which one did you come to steal? he asked.", .5),
  ('gold', "I pointed at the golden one, burning brighter than all the rest.", .7),
  ('long', "The Keeper looked at me for a very long time.", .5),
  ('read', "Then he said, read the name.", 1.2),
  ('mine', "The name on the lantern... was mine.", 1.2),
  ('no', "No. That's not possible. I'm the one who was sick.", .5),
  ('were', "You were, said the Keeper. You were meant to go out ten years ago.", .7),
  ('girl', "Then a little girl climbed up here, with a tiny brass cup.", .5),
  ('pour', "And every night, she poured her own light into yours.", 1.0),
  ('slippers', "The gold on her slippers. The sleeping until noon.", .7),
  ('stranger', "I came to steal from a selfish stranger. The stranger was me.", .7),
  ('thief', "And the real thief... was my sister.", 1.1),
  ('back', "Can I give it back? I asked.", .5),
  ('half', "You can give half, he said. But you will never be the brightest again.", .5),
  ('fast', "I have never poured anything so fast.", .7),
  ('two', "Two lanterns. Smaller now. Burning exactly the same.", .9),
  ('home', "When I got home, she was waiting by the window.", .5),
  ('idiot', "You idiot, she cried. Now you get less.", .6),
  ('same', "No, I said. Now we get the same.", 1.0),
  ('end', "So look up tonight. Someone may be pouring their light into yours.", .4),
]
SHORT = [
  ('hook', "In this world, your life is a lantern in the sky.", .3),
  ('out', "When it goes out, so do you.", .5),
  ('kai', "I'm Kai, the only thief who ever climbed up there.", .4),
  ('lia', "Tonight, my little sister's lantern started to flicker.", .3),
  ('doctor', "She had seven days.", .5),
  ('legend', "They say an old Keeper hides one lantern that has burned far too long.", .3),
  ('plan', "So I went to steal its oil.", .5),
  ('boat', "I sailed the sea of clouds.", .3),
  ('grave', "I crossed the graveyard of dead lanterns.", .3),
  ('ice', "I climbed the frozen falls.", .3),
  ('storm', "The storm tore my boat in half.", .4),
  ('tower', "But I reached the tower.", .4),
  ('gold', "And I found it. Golden. Brighter than all the rest.", .6),
  ('read', "Then the Keeper said, read the name.", .9),
  ('cliff', "And when I read it... my whole life turned into a lie.", .8),
  ('more', "Whose name was it? Watch the full story on my YouTube channel.", .4),
]
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
for name, rows in (('Story', LINES), ('Short', SHORT)):
    out, lines, t = [np.zeros(int(.12 * SR))], [], .12
    for i, cap, pause in rows:
        say = cap.replace("I'm Juno.", "I am Juno.").replace('"', '')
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

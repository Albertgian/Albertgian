"""Cut the ElevenLabs narration (assets/el/*.mp3) into lines, set the pauses, and time the words.
Run voice.py's LINES / SHORT stay the script of record. usage: python voice_el.py"""
import json, os, re, difflib, subprocess, numpy as np, soundfile as sf
from faster_whisper import WhisperModel

root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
src = open(f'{root}/scripts/voice.py').read()
ns = {}
exec(src[src.index('LINES = ['):src.index('norm = lambda')], ns)
asr = WhisperModel('small.en', device='cpu', compute_type='int8')
SR = 44100
norm = lambda s: re.sub(r'[^a-z0-9]', '', s.lower())
# which lines each clip holds (first line id of each clip)
CLIPS = {'Story': [('L1', 'hook'), ('L2', 'sick'), ('L3', 'boat'), ('L4', 'tower'), ('L5', 'no'), ('L6', 'back')], 'Short': [('S1', 'hook')]}


def load(n):
    raw = subprocess.check_output(['ffmpeg', '-v', 'error', '-i', f'{root}/assets/el/{n}.mp3', '-f', 'f32le', '-ac', '1', '-ar', str(SR), '-'])
    return np.frombuffer(raw, np.float32).astype(np.float64)


for name, rows in (('Story', ns['LINES']), ('Short', ns['SHORT'])):
    ids = [r[0] for r in rows]
    out, lines, t = [np.zeros(int(.12 * SR))], [], .12
    clips = CLIPS[name]
    for c, (clip, first) in enumerate(clips):
        part = rows[ids.index(first): ids.index(clips[c + 1][1]) if c + 1 < len(clips) else len(rows)]
        a = load(clip)
        a *= 0.9 / np.abs(a).max()
        a16 = np.interp(np.arange(0, len(a), SR / 16000), np.arange(len(a)), a).astype(np.float32)
        ws = [w for s in asr.transcribe(a16, word_timestamps=True, initial_prompt=' '.join(r[1] for r in part))[0] for w in s.words]
        cap = [(i, w) for i, r in enumerate(part) for w in r[1].split()]
        m = difflib.SequenceMatcher(None, [norm(w) for _, w in cap], [norm(w.word) for w in ws], autojunk=False)
        st, en = {}, {}
        for b in m.get_matching_blocks():
            for j in range(b.size):
                st[b.a + j] = ws[b.b + j].start
                en[b.a + j] = ws[b.b + j].end
        print(clip, f'matched {len(st)}/{len(cap)} words')
        st.setdefault(0, ws[0].start)
        xs = sorted(st)
        s = np.maximum.accumulate(np.interp(np.arange(len(cap)), xs + [len(cap)], [st[x] for x in xs] + [ws[-1].end]))
        first_w = [next(k for k, (i, _) in enumerate(cap) if i == n) for n in range(len(part))]
        # cut between lines at the quietest moment before the next line's first word
        hop = int(.02 * SR)
        rms = np.array([np.sqrt(np.mean(a[i:i + hop] ** 2)) for i in range(0, len(a), hop)])
        cuts = [0]
        for n in range(1, len(part)):
            k = first_w[n]
            prev_end = en.get(k - 1, s[k] - .2)
            lo, hi = sorted((int((min(prev_end, s[k]) - .05) / .02), int((s[k] + .08) / .02)))
            lo, hi = max(lo, 0), max(hi, lo + 2)
            cuts.append((lo + int(np.argmin(rms[lo:hi]))) * hop)
        cuts.append(len(a))
        for n, (i, text, pause) in enumerate(part):
            seg = a[cuts[n]:cuts[n + 1]]
            loud = np.nonzero(np.abs(seg) > 0.012)[0]
            i0, i1 = max(loud[0] - int(.06 * SR), 0), min(loud[-1] + int(.14 * SR), len(seg))
            seg = seg[i0:i1].copy()
            f = int(.015 * SR)
            seg[:f] *= np.linspace(0, 1, f); seg[-f:] *= np.linspace(1, 0, f)
            d = len(seg) / SR
            off = (cuts[n] + i0) / SR
            ks = [k for k, (j, _) in enumerate(cap) if j == n]
            words = [dict(w=cap[k][1], s=round(t + float(np.clip(s[k] - off, 0, d - .05)), 3)) for k in ks]
            lines.append(dict(id=i, text=text, start=round(t, 3), end=round(t + d, 3), words=words))
            out += [seg, np.zeros(int(pause * SR))]
            t += d + pause
    a = np.concatenate(out)
    sf.write(f'{root}/public/{name}-vo.wav', a, SR, subtype='PCM_16')
    json.dump(dict(duration=round(len(a) / SR, 3), lines=lines), open(f'{root}/src/{name}.json', 'w'), indent=1)
    for L in lines:
        print(f"{name} {L['start']:6.2f} {L['end']:6.2f} {L['id']}")
    print(name, 'total', len(a) / SR)

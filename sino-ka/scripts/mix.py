"""Splice the narrator and Nanay takes, write word timings (src/words.json) and the sound mix (public/mix.wav)."""
import json, subprocess, array, os, wave, math
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
os.makedirs('public', exist_ok=True)
SR = 44100
def load(p):
    raw = subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout
    a = array.array('h'); a.frombytes(raw); return a
narr, nanay, trike = (load(f'audio/{n}.mp3') for n in ('narr','nanay','trike'))
# Word start times in each take (ElevenLabs)
NW = """Sa,.18 mundong,.34 ito,,.76 may,1.7 inang,1.92 kayang,2.24 kalimutan,2.66 ang,3.24 lahat.,3.38 Pero,4.76 may,4.96 isang,5.12 bagay,5.42 na,5.84 hindi,5.98 niya,6.36 binitawan.,6.54
Ako,8.38 si,8.6 Jen.,8.76 Siyam,9.64 na,9.84 taon,9.96 akong,10.2 caregiver,10.48 sa,11.04 Taiwan.,11.16
Araw-araw,,12.28 inaalagaan,13.18 ko,13.98 ang,14.08 matanda,14.2 ng,14.68 ibang,14.84 pamilya.,15.1 Pinapakain.,16.06 Pinapaliguan.,17.3 Kinakantahan.,18.68
Habang,20.02 ang,20.36 sarili,20.52 kong,20.94 nanay,,21.16 tumatanda,22.16 nang,22.86 wala,23.04 ako.,23.34
Tuwing,24.12 tatawag,24.36 siya,,24.9 iisa,25.54 ang,25.88 tanong.,26.06 “Inday,,26.76 kailan,27.64 ka,27.96 uuwi?”,28.12
Lagi,29.02 kong,29.32 sagot,,29.52 “Next,30.2 year,,30.58 ’Nay.”,30.82
Hanggang,31.82 sa,32.16 tumigil,32.3 ang,32.8 mga,32.9 tawag,33.1 niya.,33.48
Sabi,34.22 ng,34.48 kapatid,34.6 ko,,35.06 “Ate,,35.68 lumalala,36.5 na,37.04 si,37.18 Nanay.,37.32 May,38.22 dementia,38.38 siya.”,38.92
Kaya,39.58 umuwi,39.86 ako.,40.24 Pandemya,40.86 pa,41.36 noon.,41.48 Ilang,42.22 linggong,42.48 quarantine,,42.84 bago,43.84 ko,44.12 nakita,44.24 ang,44.68 gate,44.84 namin.,45.08
Parang,46.82 gumuho,47.2 ang,47.72 mundo,47.9 ko.,48.28
“’Nay…,49.4 si,50.6 Inday,50.76 po.,51.18 Nandito,51.82 na,52.3 ako.”,52.5
Umiling,53.36 lang,53.78 siya.,54.02 Tapos,,54.82 lumapit,55.66 siya,56.18 at,56.36 bumulong.,56.52
Nasa,57.82 harap,58.18 na,58.5 niya,58.64 ako…,58.86 pero,59.86 hinihintay,60.12 pa,60.86 rin,60.98 niya,61.14 ako.,61.34
Hindi,62.14 na,62.46 ako,62.62 umalis.,62.78 Gabi-gabi,,63.84 dalawang,64.76 plato,65.16 ang,65.5 hinahain,65.62 namin.,66.16
Isa,66.94 para,67.3 kay,67.52 Nanay.,67.7 Isa,68.7 para,69.26 sa,69.52 anak,69.66 na,70.0 hinihintay,70.14 pa,70.76 niya.,70.9
Kung,71.74 kilala,71.96 ka,72.28 pa,72.42 ng,72.54 nanay,72.7 mo…,73.14 tawagan,73.94 mo,74.38 na,74.5 siya.,74.64""".split()
narr_words = [(w.rsplit(',',1)[0], float(w.rsplit(',',1)[1])) for w in NW]
nan_words = [('“Sino',.16),('ka?”',.72),('“Miss…',2.32),('galing',3.12),('ka',3.44),('bang',3.6),('Taiwan?',3.76),('Baka',4.56),('kilala',4.92),('mo',5.28),('ang',5.44),('anak',5.6),('ko.',5.96),('Si',6.48),('Inday.',6.64),
  ('Pakisabi',7.44),('sa',8.04),('kanya…',8.12),('umuwi',8.88),('na',9.36),('siya.',9.52),('Araw-araw',10.08),('ko',10.96),('siyang',11.08),('ipinagtatabi',11.28),('ng',12.08),('ulam.”',12.32)]
# (source, start, end, gap after)
PLAN = [('n',0,46.2,.2), ('e',0,1.2,.7), ('n',46.65,48.75,.1), ('n',48.75,57.3,.2), ('e',2.2,13.0,.6), ('n',57.55,75.1,0)]
SRC = {'n':(narr,narr_words),'e':(nanay,nan_words)}
voice = array.array('h'); words = []; marks = []; pos = 0.0
for s,a,b,gap in PLAN:
    au, ws = SRC[s]
    seg = au[int(a*SR):int(b*SR)]
    n = int(.008*SR)
    for i in range(min(n,len(seg))):
        seg[i] = int(seg[i]*i/n); seg[-1-i] = int(seg[-1-i]*i/n)
    marks.append((s, round(pos,3), round(pos+len(seg)/SR,3)))
    words += [{'t':t,'s':round(pos+x-a,3),'who':s} for t,x in ws if a-.02 <= x < b]
    voice.extend(seg); voice.extend(array.array('h',[0]*int(gap*SR)))
    pos = len(voice)/SR
END = pos + 3.4
voice.extend(array.array('h',[0]*(int(END*SR)-len(voice))))
for i,w in enumerate(words):
    nx = words[i+1]['s'] if i+1 < len(words) else END
    w['e'] = round(min(nx, w['s']+1.0),3)
json.dump({'words':words,'duration':round(END,3),'marks':marks}, open('src/words.json','w'), ensure_ascii=False)
N = len(voice)
peak = lambda a: max(1, max(abs(x) for x in a))
vg = 28000/peak(voice); tg = 6000/peak(trike)
mix = array.array('h', bytes(2*N))
# background music (not committed): audio/music.wav, looped on its 6.85 s phrase, ducked under the voice
m = load('audio/music.wav')
A, B, F = int(4.156*SR), int(11.006*SR), int(.5*SR)
bed = array.array('h', m[:B])
while len(bed) < N:
    for i in range(F):
        x = i/F*math.pi/2
        k = len(bed)-F+i
        bed[k] = max(-32768, min(32767, int(bed[k]*math.cos(x) + m[A-F+i]*math.sin(x))))
    bed.extend(m[A:B])
hop = SR//100
talk = [max(abs(x) for x in voice[i:i+hop])*vg > 1200 for i in range(0, N, hop)]
g = .34
for i in range(N):
    t = i/SR
    if i % hop == 0:
        h = i//hop
        target = .17 if any(talk[max(0,h-25):h+35]) else .34
        g += (target-g) * (.10 if target < g else .025)
    env = min(1, t/.3, max(0, (N/SR-t)/2.5))
    v = voice[i]*vg + bed[i]*g*env
    mix[i] = max(-32768, min(32767, int(v)))
def add(start, dur, lvl):
    for k in range(int(dur*SR)):
        i = int(start*SR)+k
        if k < len(trike) and i < N:
            env = min(1, k/(.25*SR), (dur*SR-k)/(.8*SR))
            mix[i] = max(-32768, min(32767, int(mix[i] + trike[k]*tg*lvl*env)))
add(next(w['s'] for w in words if w['t']=='Kaya'), 3.0, .5)
with wave.open('public/mix.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(mix.tobytes())
print(marks, END)
print(' | '.join(f"{w['t']}@{w['s']}" for w in words))

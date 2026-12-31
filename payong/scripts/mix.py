"""Splice the three ElevenLabs voices, write word timings (src/words.json) and the sound mix (public/mix.wav)."""
import json, subprocess, array, os, wave, math
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
SR = 44100
def load(p):
    raw = subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout
    a = array.array('h'); a.frombytes(raw); return a
narr, tatay, nena, rain, trike = (load(f'audio/{n}.mp3') for n in ('narr','tatay','nena','rain','trike'))
# Narrator word times (ElevenLabs Scribe), audio tags removed
NW = """Sa,.081 mundong,.241 ito,,.641 may,1.521 amang,1.681 araw-araw,2.081 naghintay,2.801 sa,3.321 ulan,,3.441 para,4.321 sa,4.641 anak,4.841 na,5.201 ayaw,5.361 siyang,5.641 tawaging,5.841 Tatay.,6.321
Ako,7.969 ang,8.401 anak,8.561 na,8.881 'yon.,9.068
Tricycle,10.449 driver,10.881 si,11.361 Tatay,11.481 Ben.,11.841 Luma,12.641 ang,12.961 tsinelas.,13.081 Butas,14.161 ang,14.641 payong.,14.801
Tuwing,15.905 uwian,,16.201 naghihintay,16.881 siya,17.481 sa,17.601 kanto.,17.761 Ako,,18.721 sa,19.281 kabilang,19.441 daan,19.761 dumadaan.,20.001
Minsan,,21.414 tinanong,22.001 ako,22.401 ng,22.561 kaklase,22.694 ko,,23.121 “Maya,,23.841 tatay,24.561 mo,24.881 ba,25.041 'yon?”,25.201
Sabi,25.905 ko,,26.321 “Hindi.,26.721 Driver,27.521 lang,27.921 namin.”,28.081
Narinig,29.041 niya.,29.481 Ngumiti,30.161 lang,30.641 siya.,30.801
Tuwing,31.585 Hunyo,31.801 dose,,32.161 may,32.881 uwi,33.041 siyang,33.281 pansit.,33.521
Nakapagtapos,34.508 ako.,35.121 Lumipat,35.841 sa,36.281 Maynila.,36.401 Sampung,37.441 taon,38.001 akong,38.281 hindi,38.521 umuwi.,39.041
Hanggang,40.033 sa,40.281 tumawag,40.401 si,40.921 Aling,41.041 Nena.,41.321
Pag-uwi,42.289 ko,,42.761 nakita,43.201 ko,43.601 ang,43.721 lumang,43.841 payong.,44.281 Sa,45.121 hawakan,,45.241 may,46.081 nakaukit.,46.241 Hunyo,47.441 dose.,47.881
Hindi,48.865 'yon,49.161 ang,49.361 birthday,49.641 ko.,49.921
Hindi,50.705 niya,51.001 ako,51.241 tunay,51.401 na,51.721 anak.,51.841
Pero,52.828 kahit,52.961 kailan,,53.401 hindi,54.161 niya,54.561 ako,54.721 iniwan,54.881 sa,55.321 ulan.,55.441
Kaya,56.321 ngayon,,56.441 ako,57.201 naman,57.441 ang,57.801 may,57.921 hawak,58.081 ng,58.401 payong.,58.681
“Tay,,59.505 uwi,60.161 na,60.401 tayo.”,60.521
Ikaw,,61.553 sino,62.321 ang,62.601 naghintay,62.681 sa'yo?,63.201""".split()
narr_words = [(w.rsplit(',',1)[0], float(w.rsplit(',',1)[1])) for w in NW]
tat_words = [('“Opo,',.164),("ma'am.",.591),('Driver',1.444),('lang',1.844),('po.”',2.084),('“Sumweldo',3.684),('lang,',4.164),("’nak.",4.484),('Kain',5.044),('na.”',5.404)]
nena_words = [('“Maya,',.16),('umulan',.96),('kahapon.',1.48),('Naghintay',2.32),('na',2.84),('naman',2.96),('ang',3.2),('Tatay',3.32),('mo',3.68),('sa',3.84),('kanto.”',3.96),
  ('“Anak,',6.218),("’yan",6.8),('ang',7.12),('araw',7.28),('na',7.64),('natagpuan',7.76),('ka',8.4),('niya.',8.56),('Sanggol',9.12),('ka',9.6),('pa,',9.88),('iniwan',10.24),('sa',10.72),('waiting',11.0),('shed.',11.28),('Umuulan.”',11.84)]
# (source, words, start, end, gap after)
PLAN = [('n',0,31.35,.05),('t',0,2.55,.25),('n',31.35,34.32,0),('t',3.55,5.8,.3),('n',34.32,42.0,0),('e',0,4.75,.25),
        ('n',42.0,50.45,0),('e',6.05,12.85,.35),('n',50.45,63.85,0)]
SRC = {'n':(narr,narr_words),'t':(tatay,tat_words),'e':(nena,nena_words)}
voice = array.array('h'); words = []; marks = []; pos = 0.0
for s,a,b,gap in PLAN:
    au, ws = SRC[s]
    seg = au[int(a*SR):int(b*SR)]
    n = int(.008*SR)
    for i in range(min(n,len(seg))):
        seg[i] = int(seg[i]*i/n); seg[-1-i] = int(seg[-1-i]*i/n)
    marks.append((s, round(pos,3), round(pos+len(seg)/SR,3)))
    sel = [(t,x) for t,x in ws if a-.02 <= x < b]
    for t,x in sel: words.append({'t':t,'s':round(pos+x-a,3),'who':s})
    voice.extend(seg); voice.extend(array.array('h',[0]*int(gap*SR)))
    pos = len(voice)/SR
END = pos + 2.6
voice.extend(array.array('h',[0]*(int(END*SR)-len(voice))))
for i,w in enumerate(words):
    nx = words[i+1]['s'] if i+1 < len(words) else END
    w['e'] = round(min(nx, w['s']+1.0),3)
json.dump({'words':words,'duration':round(END,3),'marks':marks}, open('src/words.json','w'), ensure_ascii=False)
print(marks, END)
for w in words:
    if w['t'] in ('Ako','Tricycle','Tuwing','Minsan,','Sabi','Narinig','“Opo,','“Sumweldo','Nakapagtapos','Lumipat','Sampung','Hanggang','“Maya,','Pag-uwi','Sa','Hunyo','Hindi','“Anak,','Pero','Kaya','“Tay,','Ikaw,'): print(w['t'], w['s'])
open('audio/voice.raw','wb').write(voice.tobytes())

# ---- sound bed: ElevenLabs rain (looped) + tricycle, ducked under the voice
os.remove('audio/voice.raw')
N = len(voice)
def smooth(points, t):
    for (a, va), (b, vb) in zip(points, points[1:]):
        if a <= t <= b: return va + (vb - va) * (t - a) / (b - a)
    return points[-1][1]
# rain level per story section (seconds, gain)
RAIN = [(0,.9),(9.8,.8),(10.6,0),(44.9,0),(46,.35),(47.4,.7),(52.2,.6),(52.8,.18),(60.5,.18),(62,.65),(67.6,.55),(68.2,.2),(70,.65),(76.5,.7),(78.6,.45),(83.6,.08)]
XF = int(1.5*SR); L = len(rain) - XF
peak = lambda a: max(1, max(abs(x) for x in a))
vg = 29000/peak(voice); rg = 9000/peak(rain); tg = 7000/peak(trike)
mix = array.array('h', bytes(2*N))
g = 0
for i in range(N):
    if i % 441 == 0: g = smooth(RAIN, i/SR)
    j = i % L
    r = rain[j]
    if j < XF and i >= L: r = rain[j]*(j/XF) + rain[L+j]*(1-j/XF)
    v = voice[i]*vg + r*rg*g
    for start, dur, lvl in ((10.3, 3.2, .7), (31.0, 2.4, .35), (52.2, 2.0, .3)):
        k = i - int(start*SR)
        if 0 <= k < int(dur*SR) and k < len(trike):
            env = min(1, k/(.25*SR), (dur*SR-k)/(.8*SR))
            v += trike[k]*tg*lvl*env
    mix[i] = max(-32768, min(32767, int(v)))
# ---- background music (not committed): audio/music.wav, looped on its 6.85 s phrase, ducked under the voice
if os.path.exists('audio/music.wav'):
    m = load('audio/music.wav')
    A, B, F = int(4.969*SR), int(11.819*SR), int(.5*SR)
    bed = array.array('h', m[:B])
    while len(bed) < N:
        for i in range(F):
            x = i/F*math.pi/2
            k = len(bed)-F+i
            bed[k] = max(-32768, min(32767, int(bed[k]*math.cos(x) + m[A-F+i]*math.sin(x))))
        bed.extend(m[A:B])
    hop = SR//100
    talk = [max(abs(x) for x in voice[i:i+hop])*vg > 1200 for i in range(0, N, hop)]
    g = .9
    for i in range(N):
        t = i/SR
        if i % hop == 0:
            h = i//hop
            target = .48 if any(talk[max(0,h-25):h+35]) else .9
            g += (target-g) * (.10 if target < g else .025)
        env = min(1, t/.4, max(0, (N/SR-t)/2.5))
        mix[i] = max(-32768, min(32767, int(mix[i] + bed[i]*g*env)))

with wave.open('public/mix.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(mix.tobytes())
print('mix ok', N/SR)

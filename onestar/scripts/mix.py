"""Splice the narrator and rider takes, write word timings (src/words.json) and the sound mix (public/mix.wav)."""
import json, subprocess, array, os, wave, math
os.chdir(os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
os.makedirs('public', exist_ok=True)
SR = 44100
def load(p):
    raw = subprocess.run(['ffmpeg','-v','error','-i',p,'-ac','1','-ar',str(SR),'-f','s16le','-'],capture_output=True,check=True).stdout
    a = array.array('h'); a.frombytes(raw); return a
narr, rider, rain = (load(f'audio/{n}.mp3') for n in ('narr','rider','rain'))
# word start times of each take (ElevenLabs), kept in scripts/*.txt
words_of = lambda n: [(w.rsplit('|',1)[0], float(w.rsplit('|',1)[1])) for w in open(f'scripts/{n}.txt').read().split('\n') if w]
# level the rider's take to the narrator's loudness
rms = lambda a: math.sqrt(sum(x*x for x in a if abs(x) > 300)/max(1, sum(1 for x in a if abs(x) > 300)))
k = rms(narr)/rms(rider)
rider = array.array('h', (max(-32768, min(32767, int(x*k))) for x in rider))
# the rider answers inside the two pauses the narrator left for him
PLAN = [('n',0,18.7,0), ('t',0.1,4.5,.25), ('n',18.95,71.55,0), ('t',5.65,8.88,.45), ('n',71.85,80.88,0)]
SRC = {'n':(narr,words_of('words')), 't':(rider,words_of('rider'))}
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
vg = 28000/peak(voice); 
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
# rain bed (ElevenLabs sound effect), looped, only where the story is in the rain
rg = 7000/peak(rain); XF = int(1.5*SR); L = len(rain)-XF
def rain_over(a, b, lvl):
    for i in range(int(a*SR), min(N, int(b*SR))):
        k = i - int(a*SR); j = k % L
        r = rain[j]
        if j < XF and k >= L: r = rain[j]*(j/XF) + rain[L+j]*(1-j/XF)
        env = min(1, k/(.3*SR), (b*SR-i)/(.3*SR))
        mix[i] = max(-32768, min(32767, int(mix[i] + r*rg*lvl*env)))
at = lambda t, n=1: [w['s'] for w in words if w['t'].strip('.,“”"…’?!:').lower().replace('-','').replace('’','') == t.lower()][n-1]
rain_over(at('Pagdating'), at('Emergency', 2), .55)
rain_over(at('Nahilo'), at('Tiningnan'), 1.0)
rain_over(at('Fortyseven', 2), at('binayaran'), .5)
with wave.open('public/mix.wav','wb') as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(SR); w.writeframes(mix.tobytes())
print(marks, END)
print(' | '.join(f"{w['t']}@{w['s']}" for w in words))

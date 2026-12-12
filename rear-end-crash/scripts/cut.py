import subprocess,re,sys,numpy as np,wave
src,out=sys.argv[1],sys.argv[2]
log=subprocess.run(['ffmpeg','-hide_banner','-i',src,'-af','silencedetect=noise=-40dB:d=0.25','-f','null','-'],capture_output=True,text=True).stderr
st=[float(x) for x in re.findall(r'silence_start: ([\d.]+)',log)]
en=[float(x) for x in re.findall(r'silence_end: ([\d.]+)',log)]
pcm=subprocess.run(['ffmpeg','-v','error','-i',src,'-f','s16le','-ac','1','-ar','44100','-'],capture_output=True).stdout
a=np.frombuffer(pcm,dtype=np.int16); sr=44100; dur=len(a)/sr
KEEP=0.06  # keep 60 ms of room tone on each side of a cut (120 ms gap total)
cuts=[]
for s,e in zip(st,en):
    cuts.append((s+KEEP,e-KEEP))
if len(st)>len(en): cuts.append((st[-1]+KEEP,dur))
keep=[];t=0
for s,e in cuts: keep.append((t,s)); t=e
keep.append((t,dur))
# short 5 ms fades at each join to avoid clicks
segs=[]
for s,e in keep:
    seg=a[int(s*sr):int(e*sr)].astype(np.float32); n=int(0.005*sr)
    if len(seg)>2*n: seg[:n]*=np.linspace(0,1,n); seg[-n:]*=np.linspace(1,0,n)
    segs.append(seg)
o=np.concatenate(segs).clip(-32768,32767).astype(np.int16)
w=wave.open(out,'wb');w.setnchannels(1);w.setsampwidth(2);w.setframerate(sr);w.writeframes(o.tobytes());w.close()
print('in %.3f out %.3f removed %.3f, cuts %d'%(dur,len(o)/sr,dur-len(o)/sr,len(cuts)))

import json,sys
from faster_whisper import WhisperModel
m=WhisperModel('small.en',device='cpu',compute_type='int8')
import subprocess,numpy as np
aud=np.frombuffer(subprocess.run(['ffmpeg','-v','error','-i',sys.argv[1],'-f','f32le','-ac','1','-ar','16000','-'],capture_output=True).stdout,dtype=np.float32)
segs,_=m.transcribe(aud,word_timestamps=True,beam_size=5)
words=[]
for s in segs:
    for w in s.words: words.append(dict(w=w.word.strip(),s=round(w.start,3),e=round(w.end,3)))
json.dump(words,open(sys.argv[2],'w'),indent=0)
print(' '.join(f"{w['w']}[{w['s']}-{w['e']}]" for w in words))

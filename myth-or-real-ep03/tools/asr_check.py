"""Round-trip check: transcribe each generated line with Whisper (English) to confirm intelligibility."""
import json, os, soundfile as sf, numpy as np
from scipy.signal import resample_poly
from transformers import pipeline
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
asr = pipeline("automatic-speech-recognition", model="openai/whisper-small")
for l in json.load(open(os.path.join(ROOT, "src/data/dialogue.json"))):
    w, sr = sf.read(os.path.join(ROOT, "audio/lines", l["id"] + ".wav"))
    w = resample_poly(w, 1, 3).astype(np.float32)
    r = asr({"raw": w, "sampling_rate": 16000}, generate_kwargs={"language": "english", "task": "transcribe"})
    print(f'{l["id"]}: {l["text"]}\n     -> {r["text"].strip()}')

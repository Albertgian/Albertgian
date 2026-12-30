"""Align the known script to the Whisper word timings -> src/timeline.json."""
import difflib, json, re, wave
LINES = [
 "In this world, a dead man still orders bread.",
 "Every night at nine, Mira's little bakery gets one order. One bag. For Andres.",
 "Andres was her father. The sea took him ten years ago.",
 "Tonight, Kiko, the delivery rider, shows her the map. The pin is the old lighthouse.",
 "So they ride through the rain.",
 "The door is open. Inside are hundreds of bread bags, each folded into a paper boat.",
 "Only her father folded them that way.",
 "Then, a voice behind her. “You're late, Mira.”",
 "An old woman. “Your father pulled my grandson out of the sea. He never made it back.”",
 "“His last words were: don't let her shop close.”",
 "Mira remembers. On the worst nights, that bag was her only sale.",
 "But Lola has no phone. So who sends the order?",
 "Buzz. Kiko's screen lights up. Order placed.",
 "He was the boy her father saved.",
 "Would you forgive him for hiding it?",
]
norm = lambda s: re.sub(r"[^a-z0-9]", "", s.lower())
heard = json.load(open("src/words.json"))
toks = [(i, w) for i, l in enumerate(LINES) for w in l.split()]
sm = difflib.SequenceMatcher(a=[norm(w) for _, w in toks], b=[norm(x["w"]) for x in heard], autojunk=False)
t = [None] * len(toks)
for a, b, n in sm.get_matching_blocks():
    for k in range(n):
        t[a + k] = (heard[b + k]["s"], heard[b + k]["e"])
print("unmatched:", [toks[i][1] for i in range(len(t)) if t[i] is None])
i = 0
while i < len(t):
    if t[i] is None:
        j = i
        while j < len(t) and t[j] is None:
            j += 1
        a = t[i - 1][1] if i else 0.0
        b = t[j][0] if j < len(t) else heard[-1]["e"]
        step = max(b - a, 0.1) / (j - i)
        for k in range(i, j):
            t[k] = (a + step * (k - i), a + step * (k - i + 1))
        i = j
    i += 1
w = wave.open("public/voiceover.wav")
dur = w.getnframes() / w.getframerate()
words = [dict(t=x, l=li, s=round(s, 3), e=round(e, 3)) for (li, x), (s, e) in zip(toks, t)]
starts = [0 if n == 0 else round((next(q["s"] for q in words if q["l"] == n) - 0.1) * 30) for n in range(len(LINES))]
total = round((dur + 2.2) * 30)
json.dump(dict(words=words, starts=starts, total=total), open("src/timeline.json", "w"), indent=0)
print(starts, total, dur)

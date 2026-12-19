"""EP01 dialogue. `say` is what is shown in captions; `tts` is a phonetic respelling fed to
the Tagalog TTS model (English loan words are respelled the way Filipinos say them).
`at` = earliest start time in seconds (the scheduler keeps lines in order and never overlaps)."""
LINES_TL = [
 # id,  speaker, at,   say,                                   tts
 ("K1", "kiko",   1.80, "AY! YUNG MANOK KO!",                   "ay! yung manok ko!"),
 ("K2", "kiko",   3.30, "FIVE SECONDS RULE!",                   "payb sekonds rul!"),
 ("M1", "migs",   5.20, "Hoy! Kakainin mo pa 'yan?!",           "hoy! kakainin mo pa yan?"),
 ("K3", "kiko",   6.75, "Oo! Tatlong segundo pa lang!",         "oo! tatlong segundo pa lang!"),
 ("M2", "migs",   8.25, "Akala mo may timer ang bacteria?",     "akala mo may taymer ang bakterya?"),
 ("N1", "narrator",10.65,"Akala mo ba naghihintay muna ng limang segundo ang bacteria bago kumapit sa pagkain?",
                         "akala mo ba, naghihintay muna ng limang segundo ang bakterya, bago kumapit sa pagkain?"),
 ("S1", "small",  16.25, "Boss! Hintayin ba natin ang five seconds?", "bos! hintayin ba natin ang payb sekonds?"),
 ("B1", "boss",   18.75, "Ha? May appointment ba tayo?!",        "ha? may apoyntment ba tayo?"),
 ("B2", "boss",   21.0, "Kapit agad!",                          "kapit agad!"),
 ("N2", "narrator",23.6,"Sa totoong buhay, puwedeng lumipat ang bacteria sa pagkain sa loob ng wala pang isang segundo.",
                         "sa totoong buhay, puwedeng lumipat ang bakterya sa pagkain, sa loob ng wala pang isang segundo."),
 ("N3", "narrator",31.2,"Depende rin sa pagkain, sa ibabaw na binagsakan, at sa tagal ng pagkakadikit. Mas madaling kapitan ang ilang basang pagkain.",
                         "depende rin sa pagkain, sa ibabaw na binagsakan, at sa tagal ng pagkakadikit. mas madaling kapitan ang ilang basang pagkain."),
 ("K4", "kiko",   40.0, "So... kahit isang segundo lang?",      "so, kahit isang segundo lang?"),
 ("M3", "migs",   42.2, "Oo. Walang garantiyang safe 'yan.",    "oo. walang garantiyang seyf yan."),
 ("N4", "narrator",45.1,"Ang five-second rule? MYTH! Kapag nahulog sa maruming sahig, mas ligtas na itapon.",
                         "ang payb sekond rul? mit! kapag nahulog sa maruming sahig, mas ligtas na itapon."),
 ("K5", "kiko",   50.5, "Pre... paano kung nakain ko na?",      "pre, paano kung nakain ko na?"),
 ("M4", "migs",   52.5, "Eh tinapon mo na, ah?",                "eh tinapon mo na ah?"),
 ("K6", "kiko",   53.9, "Yung pangalawa 'yon.",                 "yung pangalawa yon."),
 ("L1", "lazy",   55.45,"May nauna na pala sa amin!",           "may nauna na pala sa amin!"),
 ("K7", "kiko",   57.15,"Eh 'yung carrots, nakakalinaw ba ng mata?", "eh yung karots, nakakalinaw ba ng mata?"),
]
# Voice design on top of the one open Tagalog voice (MMS-TTS tgl, male ~120 Hz):
# semitones = pitch shift, formant = keep natural formants (human) or shift them (cartoon),
# rate = VITS speaking_rate, gain in dB.
VOICES = {
 "narrator": dict(semitones=-0.8, formant=True,  rate=1.12, noise=0.55, gain=0.0),
 "kiko":     dict(semitones=+3.2, formant=True,  rate=1.22, noise=0.70, gain=0.0),
 "migs":     dict(semitones=-2.2, formant=True,  rate=1.12, noise=0.50, gain=0.0),
 "boss":     dict(semitones=-5.5, formant=False, rate=1.00, noise=0.66, gain=1.0),
 "small":    dict(semitones=+8.0, formant=False, rate=1.22, noise=0.70, gain=-1.0),
 "lazy":     dict(semitones=+2.5, formant=False, rate=0.92, noise=0.45, gain=0.0),
}


# ── ENGLISH VERSION (current) ──────────────────────────────────────────────────────────────
# Same ids, speakers and start times as the Tagalog lines, so the animation stays in sync.
# The punctuation is kept the same where the animation follows phrases: N3 has four phrases
# (food / surface / time / wet food) and N4's second phrase is "MYTH!" (the stamp hits there).
LINES_EN = [
 # id,  speaker,   at,    say (captions),                                   tts (sent to the voice)
 ("K1", "kiko",     1.80, "OH NO! MY CHICKEN!",                             "Oh no! My chicken!"),
 ("K2", "kiko",     3.30, "FIVE-SECOND RULE!",                              "Five second rule!"),
 ("M1", "migs",     5.20, "Hey! You're eating that?!",                    "Hey! You're eating that?"),
 ("K3", "kiko",     6.75, "Yeah! Only three seconds!",                    "Yeah! Only three seconds!"),
 ("M2", "migs",     8.40, "You think bacteria have a timer?",              "You think bacteria have a timer?"),
 ("N1", "narrator",10.65, "Do you really think bacteria wait five seconds before grabbing your food?",
                          "Do you really think bacteria wait five seconds before grabbing your food?"),
 ("S1", "small",   16.25, "Boss! Should we wait five seconds?",            "Boss! Should we wait five seconds?"),
 ("B1", "boss",    18.75, "What? Do we have an appointment?!",             "What? Do we have an appointment?"),
 ("B2", "boss",    21.0,  "Grab on now!",                                  "Grab on now!"),
 ("N2", "narrator",23.6,  "In real life, bacteria can move onto food in less than one second.",
                          "In real life, bacteria can move onto food in less than one second."),
 ("N3", "narrator",31.2,  "It depends on the food, the surface it lands on, and how long it stays there. Some wet foods pick up bacteria more easily.",
                          "It depends on the food, the surface it lands on, and how long it stays there. Some wet foods pick up bacteria more easily."),
 ("K4", "kiko",    40.0,  "So... even just one second?",                   "So, even just one second?"),
 ("M3", "migs",    42.2,  "Yep. There's no guarantee it's safe.",          "Yep. There's no guarantee it's safe."),
 ("N4", "narrator",45.1,  "The five-second rule? MYTH! If it falls on a dirty floor, it's safer to throw it away.",
                          "The five second rule? Myth! If it falls on a dirty floor, it's safer to throw it away."),
 ("K5", "kiko",    50.5,  "Bro... what if I already ate it?",              "Bro, what if I already ate it?"),
 ("M4", "migs",    52.5,  "But you tossed it?",                           "But you tossed it?"),
 ("K6", "kiko",    53.9,  "That was the second one.",                      "That was the second one."),
 ("L1", "lazy",    55.45, "Someone beat us to it!",                        "Someone beat us to it!"),
 ("K7", "kiko",    57.15, "Wait, do carrots really make your eyesight better?", "Wait, do carrots really make your eyesight better?"),
]
LINES = LINES_EN

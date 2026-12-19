"""EP04 dialogue: "Does sleeping with wet hair make you sick?"

`say` is shown in the captions; `tts` is what the voice model reads (spelled for clear speech).
`at` = earliest start time in seconds (the voice tool keeps lines in order and never overlaps).

Science (see README "Science"): colds are caused by viruses, which spread through sneezes, coughs
and unwashed hands; wet hair cannot create a cold virus (Cleveland Clinic). Going to bed with wet
hair can leave the pillow damp, and warm damp bedding favours fungi and bacteria, which can mean
scalp irritation or a fungal scalp infection (Sleep Foundation, Healthline). Hair is weakest when
wet, so rubbing it on a pillow can cause breakage. The belief that wet hair makes you blind has no
evidence behind it (Inquirer Lifestyle, citing doctors).
"""
LINES_EN = [
 # id,  speaker,   at,    say (captions),                                              tts
 ("M1", "migs",     0.10, "STOP! Don't sleep with wet hair!",                          "Stop! Don't sleep with wet hair!"),
 ("K1", "kiko",     2.40, "Why?! Am I gonna go blind?!",                              "Why? Am I going to go blind?"),
 ("M2", "migs",     4.30, "Worse! You'll catch a cold!",                               "Worse! You'll catch a cold!"),
 ("N1", "narrator", 6.55, "Does sleeping with wet hair really make you sick?",         "Does sleeping with wet hair really make you sick?"),
 ("N2", "narrator", 9.60, "A cold is caused by a virus, not by wet hair.",             "A cold is caused by a virus, not by wet hair."),
 ("C1", "coldy",   12.60, "Ah-choo! That's me!",                                       "Ah choo! That's me!"),
 ("C2", "coldy",   14.60, "I travel on sneezes, coughs, and unwashed hands!",         "I travel on sneezes, coughs, and unwashed hands!"),
 ("N3", "narrator",18.20, "No virus, no cold. Water can't make one appear.",           "No virus, no cold. Water can't make one appear."),
 ("N4", "narrator",21.60, "Wet hair makes you sick or blind? MYTH!",                   "Wet hair, makes you sick, or blind? Myth!"),
 ("K2", "kiko",    25.40, "Yes! Good night, pillow!",                                  "Yes! Good night, pillow!"),
 ("N5", "narrator",27.40, "But wait. Wet hair soaks your pillow.",                     "But wait. Wet hair soaks your pillow."),
 ("N6", "narrator",30.40, "And a warm, damp pillow is a perfect home for fungus and bacteria.",
                          "And a warm, damp pillow is a perfect home for fungus and bacteria."),
 ("F1", "fungus",  34.70, "Ooh, it's wet! Move in, everybody!",                       "Ooh, it's wet! Move in, everybody!"),
 ("N7", "narrator",37.90, "That can mean an itchy, flaky scalp.",                      "That can mean an itchy, flaky scalp."),
 ("N8", "narrator",40.30, "And wet hair is weaker, so rubbing on the pillow can make it break.",
                          "And wet hair is weaker, so rubbing on the pillow can make it break."),
 ("F2", "fungus",  43.95, "Hot air?! Retreat! Retreat!",                               "Hot air? Retreat! Retreat!"),
 ("M3", "migs",    46.70, "So dry your hair before bed, and change your pillowcase often.",
                          "So dry your hair before bed, and change your pillowcase often."),
 ("K3", "kiko",    50.60, "Dry hair, fresh pillow. Got it!",                           "Dry hair, fresh pillow. Got it!"),
 ("M4", "migs",    52.90, "And wash your hands, so cold viruses stay away.",           "And wash your hands, so cold viruses stay away."),
 ("K4", "kiko",    56.60, "Wait, does cracking your knuckles cause arthritis?",        "Wait... does cracking your knuckles cause arthritis?"),
]
LINES = LINES_EN

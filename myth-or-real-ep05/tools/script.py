"""EP05 dialogue: "Does cracking your knuckles cause arthritis?"

`say` is shown in the captions; `tts` is what the voice model reads (spelled for clear speech).
`at` = earliest start time in seconds (the voice tool keeps lines in order and never overlaps).

Science (see README "Science"): your finger joints sit in a capsule of slippery synovial fluid with
gases dissolved in it. Pulling the joint apart drops the pressure and a gas cavity (bubble) forms
fast: that is the "crack" (MRI video, Kawchuk et al. 2015, PLOS ONE). It is not bones breaking or
rubbing. A joint can't be cracked again right away (the gas takes a while to go back into the fluid).
Dr. Donald Unger cracked the knuckles of only one hand for decades and found no arthritis in either
hand; larger studies comparing crackers and non-crackers also found no link (Harvard Health). But
pain or swelling is a reason to see a doctor, and very forceful cracking has rarely caused injuries
(Harvard Health).
"""
LINES_EN = [
 # id,  speaker,   at,    say (captions),                                              tts
 ("M1", "migs",     0.55, "STOP! Don't crack your knuckles!",                          "Stop! Don't crack your knuckles!"),
 ("K1", "kiko",     2.75, "Why?! Will my fingers fall off?!",                          "Why? Will my fingers fall off?"),
 ("M2", "migs",     4.70, "Worse! You'll get arthritis!",                              "Worse! You'll get arthritis!"),
 ("N1", "narrator", 6.80, "Does cracking your knuckles really cause arthritis?",       "Does cracking your knuckles really cause arthritis?"),
 ("N2", "narrator", 9.90, "Let's go inside a knuckle and find out.",                   "Let's go inside a knuckle, and find out."),
 ("N3", "narrator",12.60, "Your joint floats in slippery fluid, full of tiny dissolved gas.",
                          "Your joint floats in slippery fluid, full of tiny dissolved gas."),
 ("B1", "bubbles", 16.90, "Pull the joint apart and... POP! That's me!",              "Pull the joint apart, and... Pop! That's me!"),
 ("N4", "narrator",20.70, "That crack is a gas bubble forming. No bones are breaking.", "That crack is a gas bubble forming. No bones are breaking."),
 ("B2", "bubbles", 24.60, "And I need a break before I can pop again!",               "And I need a break, before I can pop again!"),
 ("N5", "narrator",28.00, "One doctor cracked the knuckles of only one hand, for decades.",
                          "One doctor cracked the knuckles of only one hand, for decades."),
 ("N6", "narrator",32.10, "Neither hand got arthritis. Bigger studies agree.",        "Neither hand got arthritis. Bigger studies agree."),
 ("N7", "narrator",35.40, "Cracking knuckles causes arthritis? MYTH!",                "Cracking knuckles, causes arthritis? Myth!"),
 ("K2", "kiko",    38.70, "Yes! Crack party!",                                         "Yes! Crack party!"),
 ("N8", "narrator",40.30, "But wait. If it hurts, or your joint swells, see a doctor.", "But wait. If it hurts, or your joint swells, see a doctor."),
 ("M3", "migs",    44.60, "And don't yank your fingers hard. You could hurt them.",   "And don't yank your fingers hard. You could hurt them."),
 ("K3", "kiko",    48.40, "Gentle hands. Got it!",                                     "Gentle hands. Got it!"),
 ("M4", "migs",    50.30, "Now, are we playing or what?",                              "Now, are we playing, or what?"),
 ("K5", "kiko",    53.70, "Nothing but net!",                                          "Nothing but net!"),
 ("K4", "kiko",    56.30, "Wait, does sugar make kids hyper?",                         "Wait... does sugar make kids hyper?"),
]
LINES = LINES_EN

"""EP02 dialogue: "Does swallowed gum stay in your stomach for 7 years?"

`say` is shown in the captions; `tts` is what the voice model reads (spelled for clear speech).
`at` = earliest start time in seconds (the voice tool keeps lines in order and never overlaps).

Sync points the animation depends on (src/scenes/director.ts):
  N2 has three phrases (sweeteners and flavors / gum base / rubbery part) and N3 has three phrases
  (squeeze / can't digest / a few days); N4's second phrase is "MYTH!" (the stamp hits there).

Science (see README "Science"): the body can't digest the gum base, but it is moved along and
passes out of the body, usually within days. Swallowing a lot of gum, especially for children,
has caused blockages, so it shouldn't become a habit.
"""
LINES_EN = [
 # id,  speaker,   at,    say (captions),                                              tts
 ("K1", "kiko",     2.10, "Oops! I swallowed my gum!",                                 "Oops! I swallowed my gum!"),
 ("M1", "migs",     5.30, "Ooh. Now it stays in your stomach for seven years!",        "Ooh. Now it stays in your stomach for seven years!"),
 ("K2", "kiko",     8.60, "SEVEN YEARS?!",                                             "Seven years?!"),
 ("N1", "narrator",10.40, "Does swallowed gum really stay inside you for seven years?",
                          "Does swallowed gum really stay inside you for seven years?"),
 ("G1", "gummy",   16.20, "Seven years? I'm moving in!",                               "Seven years? I'm moving in!"),
 ("C1", "chief",   18.40, "Team! Break it down!",                                      "Team! Break it down!"),
 ("E1", "nib",     20.50, "Chief, it won't break!",                                    "Chief, it won't break!"),
 ("N2", "narrator",23.40, "Your body can break down the sweeteners and flavors, but not the gum base, the rubbery part.",
                          "Your body can break down the sweeteners and flavors, but not the gum base, the rubbery part."),
 ("N3", "narrator",31.00, "So your gut muscles squeeze it along, like other things you can't digest, and it usually leaves your body in a few days.",
                          "So your gut muscles squeeze it along, like other things you can't digest, and it usually leaves your body in a few days."),
 ("K3", "kiko",    40.00, "So it's not stuck in there for seven years?",               "So it's not stuck in there for seven years?"),
 ("M2", "migs",    42.50, "Nope. Just a few days.",                                    "Nope. Just a few days."),
 ("N4", "narrator",44.60, "Seven years? MYTH! But don't make it a habit. Swallowing a lot of gum can cause a blockage, especially in kids.",
                          "Seven years? Myth! But don't make it a habit. Swallowing a lot of gum can cause a blockage, especially in kids."),
 ("K4", "kiko",    52.30, "Then where does it all go?",                                "Then where does it all go?"),
 ("M3", "migs",    53.90, "You really wanna know?",                                    "You really wanna know?"),
 ("K5", "kiko",    55.10, "...Nope.",                                                  "Nope."),
 ("G2", "gummy",   55.90, "Bye-bye, Kiko!",                                            "Bye bye, Kiko!"),
 ("K6", "kiko",    57.20, "Wait, does cracking your knuckles cause arthritis?",        "Wait, does cracking your knuckles cause arthritis?"),
]
LINES = LINES_EN

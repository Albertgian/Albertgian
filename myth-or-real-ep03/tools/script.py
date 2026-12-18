"""EP03 dialogue: "Does touching a frog give you warts?"

`say` is shown in the captions; `tts` is what the voice model reads (spelled for clear speech).
`at` = earliest start time in seconds (the voice tool keeps lines in order and never overlaps).

Sync points the animation depends on (src/scenes/director.ts):
  N4 has three phrases (sneaks in / cuts and scrapes / grow too fast); N6's second phrase is
  "MYTH!" (the stamp hits there); N7 has the three prevention phrases (pick / towels / slippers).

Science (see README "Science"): warts are caused by human papillomavirus (HPV), a human virus.
Frogs and toads don't cause warts; the bumps on toads are skin glands. The virus usually gets in
through small breaks in the skin and spreads by skin contact or shared items such as towels,
and on wet surfaces like public shower floors. Amphibians can carry Salmonella, so wash your
hands after touching them.
"""
LINES_EN = [
 # id,  speaker,   at,    say (captions),                                              tts
 ("K1", "kiko",     1.40, "HELP! A FROG!",                                             "Help! A frog!"),
 ("M1", "migs",     3.40, "Don't touch it! You'll get warts!",                         "Don't touch it! You'll get warts!"),
 ("F1", "frog",     6.10, "Excuse me?! I don't do warts!",                             "Excuse me?! I don't do warts!"),
 ("N1", "narrator", 8.90, "Does touching a frog really give you warts?",               "Does touching a frog really give you warts?"),
 ("N2", "narrator",12.40, "Those bumps on toads aren't warts. They're glands, part of their skin.",
                          "Those bumps on toads aren't warts. They're glands, part of their skin."),
 ("F2", "frog",    17.00, "Thank you!",                                                "Thank you!"),
 ("N3", "narrator",18.40, "The real cause of warts is a human virus.",                 "The real cause of warts is a human virus."),
 ("V1", "virus",   21.00, "Did somebody say... warts?",                                "Did somebody say... warts?"),
 ("N4", "narrator",24.20, "It sneaks in through tiny cuts and scrapes, and makes skin cells grow too fast.",
                          "It sneaks in through tiny cuts and scrapes, and makes skin cells grow too fast."),
 ("V2", "virus",   28.55, "Multiply, my pretties! Multiply!",                         "Multiply, my pretties! Multiply!"),
 ("N5", "narrator",32.30, "That rough bump is a wart. It spreads between people, not from frogs.",
                          "That rough bump is a wart. It spreads between people, not from frogs."),
 ("N6", "narrator",36.80, "Frogs give you warts? MYTH!",                               "Frogs give you warts? Myth!"),
 ("F3", "frog",    39.30, "Told you!",                                                 "Told you!"),
 ("N7", "narrator",40.40, "To avoid warts, don't pick at them, don't share towels, and wear slippers in public showers.",
                          "To avoid warts, don't pick at them, don't share towels, and wear slippers in public showers."),
 ("M2", "migs",    46.80, "But still wash your hands after touching a frog. They can carry germs like salmonella.",
                          "But still wash your hands after touching a frog. They can carry germs like salmonella."),
 ("F4", "frog",    52.60, "...Yeah. That part's true.",                                "Yeah. That part's true."),
 ("K2", "kiko",    57.00, "Wait, does sleeping with wet hair make you sick?",          "Wait, does sleeping with wet hair make you sick?"),
]
LINES = LINES_EN

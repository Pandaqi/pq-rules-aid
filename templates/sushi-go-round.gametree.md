---
title: "Sushi Go: one round"
slug: sushi-go-round
format: headings
start: turn
theme: pandaqi
direction: right
players: 2-5
time: 20
complexity: light
tags: drafting, family, cards
source: https://www.gamewright.com/sushi-go/
---

# turn: Pass and pick
## pick: Pick one card
### [keep] keep: Keep it
#### Place it face up --> @pass
## pass: Pass the hand
### round: Was that the last card?
#### [yes] Score the round --> @score
#### [no] Pick from the new hand --> @pick
## score: Score the round
note => Every card scores now. Nigiri, maki, tempura, sashimi and dumplings all count.
### sets: Count your sets
#### Add up nigiri, maki, tempura, sashimi and dumplings --> @ending
### ending: Is this the third round?
#### [yes] Also count the pudding --> @end
#### [no] Deal a new round --> @pick
## end: Game over

---
title: "Sushi Go"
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
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: Pick one card
## keep: Keep it
### Place it face up --> @pass
## pass: Pass the hand
### round: Was that the last card?
#### [yes] Score the round --> @score
#### [no] Pick from the new hand --> @turn
## score: Score the round
note => Count every card except pudding. Pudding scores at the very end.
### sets: Count your sets
#### Add up nigiri, maki, tempura, sashimi and dumplings --> @ending
### ending: Is this the third round?
#### [yes] Also count the pudding --> @end
#### [no] Deal a new round --> @turn
## end: Game over

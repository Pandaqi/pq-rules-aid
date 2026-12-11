---
title: "Love Letter: one round"
slug: love-letter-round
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 20
complexity: light
tags: bluff, deduction, cards
source: https://www.zmangames.com/en/games/love-letter/
---

# turn: Take your turn
## draw: Draw one card
### hand: You hold two cards
#### Choose one to play --> @play
## play: Play one card
### [guard] guard: Guess a character
#### [correct] That player is out --> @end
#### [wrong] Nothing happens --> @end
### [other] other: Resolve the card
#### Apply its effect --> @end
## end: Check the round
### over: One player left, or the deck is empty?
#### [yes] The last player or highest card wins the round --> @next
#### [no] Next player --> @turn
## next: Next round
[Deal again] --> @turn

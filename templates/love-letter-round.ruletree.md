---
title: "Love Letter"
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
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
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

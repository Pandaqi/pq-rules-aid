---
title: "Splendor: one turn"
slug: splendor-turn
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 30
complexity: light
tags: engine, gems, set-collection
source: https://www.spacecowboys.fr/splendor
---

# turn: Take your turn
## action: Choose one action
### [take] take: Take three gems
#### Three different colours, or two of one --> @refill
### [buy] buy: Buy a development card
#### [can pay] Pay and place it --> @refill
#### [cannot pay] Take tokens instead --> @refill
### [reserve] reserve: Reserve a card
#### Take one gold token too --> @refill
## refill: Refill the board
### ending: Do you have 15 points?
#### [yes] Play until the end of the round --> @final
#### [no] Next player --> @turn
### final: Final round
[Next player] --> @turn

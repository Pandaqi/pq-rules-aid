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
### [take] take: Take tokens
#### Three different colours, or two of one from a pile of four --> @check
### [buy] buy: Buy a development card
#### [can pay] Pay its cost and place it --> @check
#### [cannot pay] Choose another action --> @turn
### [reserve] reserve: Reserve a card
#### Take one gold token too --> @check
## check: End your turn
### limit: More than ten tokens?
#### [yes] Return the extra tokens --> @points
#### [no] Keep your tokens --> @points
### points: Do you have 15 points?
#### [yes] Finish the round, then highest score wins --> @final
#### [no] The next player takes a turn --> @turn
## final: Game over

---
title: "Catan: one turn in Markdown"
slug: catan-turn-markdown
format: headings
start: turn
theme: pandaqi
direction: down
players: 3-4
time: 60-90
complexity: medium
tags: trade, dice, build
source: https://www.catan.com/board-games
---

# turn: What do you want to do on your turn?
## roll: Roll the dice
### seven: Rolled a 7?
#### [yes] Discard, move the robber, steal --> @actions
#### [no] Produce resources --> @actions
## actions: What do you want to do now?
note => Any number of actions, in any order. One development card per turn.
### build: Build
#### Pay the cost and place --> @actions
### trade: Trade
#### Swap cards with players or the bank --> @actions
### card: Play a development card
#### Resolve the card --> @actions
### stop: Stop acting
[Done] --> @end
## end: End the turn
[Next player] --> @turn

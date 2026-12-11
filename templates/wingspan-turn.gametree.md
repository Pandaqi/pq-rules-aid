---
title: "Wingspan: one turn in Markdown"
slug: wingspan-turn-markdown
format: headings
start: turn
theme: pandaqi
direction: down
players: 1-5
time: 40-70
complexity: medium
tags: birds, engine, dice
source: https://stonemaiergames.com/games/wingspan/
---

# turn: Your turn begins
## choose: What do you do?
### play: Play a bird
#### Pay its cost and place it in a habitat --> @resolve
### food: Gain food
#### Take the dice from one habitat row --> @resolve
### eggs: Lay eggs
#### Take eggs from one habitat row --> @resolve
### draw: Draw cards
#### Take one of three face-up cards, or two from the deck --> @resolve
## resolve: Resolve brown powers
note => Every brown power in the chosen row may trigger, in order.
### end: End your turn
[Next player] --> @turn

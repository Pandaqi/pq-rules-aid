---
title: "Wingspan (Markdown)"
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
cover: "https://cf.geekdo-images.com/yLZJCVLlIx4c7eJEWUNJ7w__itemrep@2x/img/veohwKEtFpERbDq7xGMggHqLKX8=/fit-in/492x600/filters:strip_icc()/pic4458123.jpg"
---

# turn: What do you want to do this turn?
## played: Play a bird
note => Pay its cost and place it in a habitat.
### Resolve its brown power --> @end
## food: Gain food
note => Take a die from the birdfeeder.
### Resolve the brown powers in that habitat row --> @end
## eggs: Lay eggs
note => Take eggs from one habitat row.
### Resolve the brown powers in that row --> @end
## draw: Draw cards
note => Take one of three face-up cards, or two from the deck.
### Resolve the brown powers in that row --> @end
## end: End your turn
[Next player] --> @turn

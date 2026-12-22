---
title: "Splendor"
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
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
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
## check: End your turn. A matching noble visits you
### limit: More than ten tokens?
#### [yes] Return the extra tokens --> @points
#### [no] Keep your tokens --> @points
### points: Do you have 15 points?
#### [yes] Finish the round, then highest score wins --> @final
#### [no] The next player takes a turn --> @turn
## final: Game over

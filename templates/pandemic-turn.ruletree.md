---
title: "Pandemic"
slug: pandemic-turn
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 45
complexity: medium
tags: co-op, disease, actions
source: https://www.zmangames.com/en/games/pandemic/
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: Take your turn
## actions: Do four actions
--> @draw
### [move] move: Move
#### Move to an adjacent city or play a card --> @actions
### [treat] treat: Treat disease
#### Remove one cube from the city --> @actions
### [share] share: Share knowledge
#### Give or take a matching card --> @actions
### [build] build: Build a research station
#### Spend the card of the city you are in --> @actions
### [cure] cure: Discover a cure
#### Spend five cards of one colour at a research station. Four cures wins --> @actions
## draw: Draw two player cards
### epidemic: Draw an epidemic?
#### [yes] Resolve the epidemic --> @infect
#### [no] Continue --> @infect
## infect: Infect cities
note => Flip cards from the top of the infection deck, as many as the infection rate.
### ending: Eighth outbreak, or out of cards or cubes?
#### [yes] The game ends --> @end
#### [no] Next player --> @turn
## end: Game over

---
title: "Ticket to Ride"
slug: ticket-to-ride-turn
format: headings
start: turn
theme: pandaqi
direction: right
players: 2-5
time: 30-60
complexity: light
tags: trains, set-collection, routes
source: https://www.daysofwonder.com/tickettoride/
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: Take your turn
## choose: Choose one action
### [draw] draw: Draw train cards
#### Take two cards. A face-up locomotive counts as both --> @turn
### [claim] claim: Claim a route
#### [can pay] Play the matching cards --> @scored
#### [cannot pay] Not enough cards --> @turn
### [tickets] tickets: Draw destination tickets
#### Keep at least one --> @turn
## scored: Score the route
note => Score its points now and discard the cards.
### ending: Two or fewer trains left?
#### [yes] Finish the round --> @final
#### [no] Next player --> @turn
#### final: Everyone gets one last turn
[Last turn] --> @turn

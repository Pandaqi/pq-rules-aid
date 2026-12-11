---
title: "Ticket to Ride: one turn"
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
---

# turn: Take your turn
## choose: Choose one action
### [draw] draw: Draw train cards
#### Take two cards, or one face-up --> @turn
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

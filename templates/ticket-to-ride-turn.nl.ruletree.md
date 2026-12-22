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
tags: treinen, set verzamelen, routes
source: https://www.daysofwonder.com/tickettoride/
---

# turn: Neem je beurt
## choose: Kies één actie
### [pak] draw: Pak treinkaarten
#### Pak twee kaarten. Een open locomotief telt voor beide --> @turn
### [claim] claim: Claim een route
#### [kan betalen] Speel de passende kaarten --> @scored
#### [kan niet betalen] Niet genoeg kaarten --> @turn
### [doelen] tickets: Pak bestemmingskaarten
#### Houd er minstens één --> @turn
## scored: Tel de route
note => Tel de punten meteen en leg de kaarten weg.
### ending: Nog twee of minder treinen?
#### [ja] Maak de ronde af --> @final
#### [nee] Volgende speler --> @turn
#### final: Iedereen krijgt nog één beurt
[Laatste beurt] --> @turn

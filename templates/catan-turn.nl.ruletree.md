---
title: "Catan (Markdown)"
slug: catan-turn-markdown
format: headings
start: turn
theme: pandaqi
direction: down
players: 3-4
time: 60-90
complexity: medium
tags: handel, dobbelstenen, bouwen
source: https://www.catan.com/board-games
---

# turn: Wat wil je op je beurt doen?
## roll: Gooi de dobbelstenen
### seven: Een 7 gegooid?
#### [ja] Leg af, verplaats de rover, steel --> @actions
#### [nee] Produceer grondstoffen --> @actions
## actions: Wat wil je nu doen?
note => Zoveel acties als je wilt, in elke volgorde. Eén ontwikkelingskaart per beurt.
### build: Bouwen
#### Betaal de kosten en plaats de kaart --> @actions
### trade: Ruilen
#### Ruil kaarten met spelers of de bank --> @actions
### card: Speel een ontwikkelingskaart
#### Voer de kaart uit --> @actions
### stop: Stop met acties
[Klaar] --> @end
## end: Beëindig de beurt
[Volgende speler] --> @turn

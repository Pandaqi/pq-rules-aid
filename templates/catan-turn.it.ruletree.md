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
tags: scambio, dadi, costruzione
source: https://www.catan.com/board-games
---

# turn: Cosa vuoi fare nel tuo turno?
## roll: Tira i dadi
### seven: Hai tirato un 7?
#### [sì] Scarta, muovi il ladro, ruba --> @actions
#### [no] Produci risorse --> @actions
## actions: Cosa vuoi fare ora?
note => Qualsiasi numero di azioni, in qualsiasi ordine. Una carta sviluppo per turno.
### build: Costruisci
#### Paga il costo e colloca --> @actions
### trade: Scambia
#### Scambia carte con i giocatori o la banca --> @actions
### card: Gioca una carta sviluppo
#### Risolvi la carta --> @actions
### stop: Smetti di agire
[Fatto] --> @end
## end: Termina il turno
[Giocatore successivo] --> @turn

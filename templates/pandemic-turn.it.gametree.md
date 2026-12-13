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
tags: cooperativo, malattia, azioni
source: https://www.zmangames.com/en/games/pandemic/
---

# turn: Fai il tuo turno
## actions: Fai quattro azioni
--> @draw
### [muovi] move: Muoviti
#### Muoviti in una città adiacente o gioca una carta --> @actions
### [cura] treat: Cura la malattia
#### Rimuovi un cubetto dalla città --> @actions
### [condividi] share: Condividi conoscenze
#### Dai o prendi una carta corrispondente --> @actions
### [costruisci] build: Costruisci una stazione di ricerca
#### Spendi la carta corrispondente --> @actions
### [scopri] cure: Scopri la cura
#### Spendi cinque carte di un colore in una stazione di ricerca --> @actions
## draw: Pesca due carte giocatore
### epidemic: Hai pescato un'epidemia?
#### [sì] Risolvi l'epidemia --> @infect
#### [no] Continua --> @infect
## infect: Infetta le città
note => Gira la carta in fondo al mazzo infezione e aggiungi cubetti.
### ending: Scoppio o carte esaurite?
#### [sì] La partita finisce --> @end
#### [no] Prossimo giocatore --> @turn
## end: Fine della partita

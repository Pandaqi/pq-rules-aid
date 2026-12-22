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
tags: uccelli, motore, dadi
source: https://stonemaiergames.com/games/wingspan/
---

# turn: Cosa vuoi fare in questo turno?
## played: Gioca un uccello
note => Paga il costo e mettilo in un habitat.
### Risolvi il suo potere marrone --> @end
## food: Ottieni cibo
note => Prendi un dado dalla mangiatoia.
### Risolvi i poteri marroni in quella riga di habitat --> @end
## eggs: Deponi uova
note => Prendi uova da una riga di habitat.
### Risolvi i poteri marroni in quella riga --> @end
## draw: Pesca carte
note => Prendi una delle tre carte scoperte, o due dal mazzo.
### Risolvi i poteri marroni in quella riga --> @end
## end: Termina il tuo turno
[Prossimo giocatore] --> @turn

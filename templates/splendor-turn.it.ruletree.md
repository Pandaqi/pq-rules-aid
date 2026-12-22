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
tags: motore, gemme, collezione
source: https://www.spacecowboys.fr/splendor
---

# turn: Fai il tuo turno
## action: Scegli un'azione
### [prendi] take: Prendi gettoni
#### Tre colori diversi, o due dello stesso da una pila di quattro --> @check
### [compra] buy: Compra una carta sviluppo
#### [puoi pagare] Paga il costo e mettila --> @check
#### [non puoi pagare] Scegli un'altra azione --> @turn
### [riserva] reserve: Riserva una carta
#### Prendi anche un gettone oro --> @check
## check: Fine turno. Un nobile soddisfatto ti fa visita
### limit: Più di dieci gettoni?
#### [sì] Restituisci i gettoni in eccesso --> @points
#### [no] Tieni i tuoi gettoni --> @points
### points: Hai 15 punti?
#### [sì] Finisci il round, poi vince il punteggio più alto --> @final
#### [no] Il prossimo giocatore fa il suo turno --> @turn
## final: Fine della partita

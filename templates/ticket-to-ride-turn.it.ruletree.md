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
tags: treni, collezione, percorsi
source: https://www.daysofwonder.com/tickettoride/
---

# turn: Fai il tuo turno
## choose: Scegli un'azione
### [pesca] draw: Pesca carte treno
#### Prendi due carte. Una locomotiva scoperta vale per due --> @turn
### [rivendica] claim: Rivendica un percorso
#### [puoi pagare] Gioca le carte corrispondenti --> @scored
#### [non puoi pagare] Carte insufficienti --> @turn
### [biglietti] tickets: Pesca biglietti destinazione
#### Tienine almeno uno --> @turn
## scored: Punteggia il percorso
note => Segna subito i suoi punti e scarta le carte.
### ending: Restano due o meno treni?
#### [sì] Finisci il round --> @final
#### [no] Prossimo giocatore --> @turn
#### final: Ognuno fa un ultimo turno
[Ultimo turno] --> @turn

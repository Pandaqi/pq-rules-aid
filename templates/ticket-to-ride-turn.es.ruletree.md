---
title: "Aventureros al tren"
slug: ticket-to-ride-turn
format: headings
start: turn
theme: pandaqi
direction: right
players: 2-5
time: 30-60
complexity: light
tags: trenes, colección, rutas
source: https://www.daysofwonder.com/tickettoride/
---

# turn: Juega tu turno
## choose: Elige una acción
### [robar] draw: Roba cartas de tren
#### Toma dos cartas. Una locomotora visible vale por las dos --> @turn
### [reclamar] claim: Reclama una ruta
#### [puedes pagar] Juega las cartas que coincidan --> @scored
#### [no puedes pagar] No tienes suficientes cartas --> @turn
### [billetes] tickets: Roba billetes de destino
#### Quédate al menos uno --> @turn
## scored: Puntúa la ruta
note => Puntúa sus puntos ahora y descarta las cartas.
### ending: ¿Quedan dos trenes o menos?
#### [sí] Termina la ronda --> @final
#### [no] Siguiente jugador --> @turn
#### final: Todos juegan un último turno
[Último turno] --> @turn

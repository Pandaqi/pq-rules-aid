---
title: "Love Letter"
slug: love-letter-round
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 20
complexity: light
tags: engaño, deducción, cartas
source: https://www.zmangames.com/en/games/love-letter/
---

# turn: Toma tu turno
## draw: Roba una carta
### hand: Tienes dos cartas
#### Elige una para jugar --> @play
## play: Juega una carta
### [guard] guard: Adivina un personaje
#### [correcto] Ese jugador queda fuera --> @end
#### [incorrecto] No pasa nada --> @end
### [other] other: Resuelve la carta
#### Aplica su efecto --> @end
## end: Comprueba la ronda
### over: ¿Queda un jugador o el mazo está vacío?
#### [sí] El último jugador o la carta más alta gana la ronda --> @next
#### [no] Siguiente jugador --> @turn
## next: Siguiente ronda
[Reparte otra vez] --> @turn

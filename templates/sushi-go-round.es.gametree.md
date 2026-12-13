---
title: "Sushi Go"
slug: sushi-go-round
format: headings
start: turn
theme: pandaqi
direction: right
players: 2-5
time: 20
complexity: light
tags: draft, familia, cartas
source: https://www.gamewright.com/sushi-go/
---

# turn: Coge una carta
## keep: Quédatela
### Colócala bocarriba --> @pass
## pass: Pasa la mano
### round: ¿Era la última carta?
#### [sí] Puntúa la ronda --> @score
#### [no] Coge una carta de la nueva mano --> @turn
## score: Puntúa la ronda
note => Todas las cartas puntúan ahora. Nigiri, maki, tempura, sashimi y gyozas cuentan.
### sets: Cuenta tus conjuntos
#### Suma nigiri, maki, tempura, sashimi y gyozas --> @ending
### ending: ¿Es la tercera ronda?
#### [sí] Cuenta también el pudín --> @end
#### [no] Reparte una nueva ronda --> @turn
## end: Fin de la partida

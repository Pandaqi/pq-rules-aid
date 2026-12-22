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
tags: comercio, dados, construcción
source: https://www.catan.com/board-games
---

# turn: ¿Qué quieres hacer en tu turno?
## roll: Tira los dados
### seven: ¿Ha salido un 7?
#### [sí] Descarta, mueve al ladrón, roba --> @actions
#### [no] Produce recursos --> @actions
## actions: ¿Qué quieres hacer ahora?
note => Todas las acciones que quieras, en cualquier orden. Una carta de desarrollo por turno.
### build: Construir
#### Paga el coste y coloca --> @actions
### trade: Comerciar
#### Cambia cartas con jugadores o con el banco --> @actions
### card: Juega una carta de desarrollo
#### Resuelve la carta --> @actions
### stop: Deja de actuar
[Fin] --> @end
## end: Termina el turno
[Siguiente jugador] --> @turn

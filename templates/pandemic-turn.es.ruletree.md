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
tags: cooperativo, enfermedad, acciones
source: https://www.zmangames.com/en/games/pandemic/
---

# turn: Juega tu turno
## actions: Haz cuatro acciones
--> @draw
### [mover] move: Muévete
#### Muévete a una ciudad adyacente o juega una carta --> @actions
### [tratar] treat: Trata la enfermedad
#### Retira un cubo de la ciudad --> @actions
### [compartir] share: Comparte conocimiento
#### Da o coge una carta que coincida --> @actions
### [construir] build: Construye una estación de investigación
#### Gasta la carta que coincida --> @actions
### [curar] cure: Descubre una cura
#### Gasta cinco cartas de un color en una estación de investigación --> @actions
## draw: Roba dos cartas de jugador
### epidemic: ¿Robas una epidemia?
#### [sí] Resuelve la epidemia --> @infect
#### [no] Continúa --> @infect
## infect: Infecta ciudades
note => Voltéa la carta inferior del mazo de infección y añade cubos.
### ending: ¿Brote o no quedan cartas?
#### [sí] La partida termina --> @end
#### [no] Siguiente jugador --> @turn
## end: Fin de la partida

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
tags: pájaros, motor, dados
source: https://stonemaiergames.com/games/wingspan/
---

# turn: ¿Qué quieres hacer este turno?
## played: Juega un ave
note => Paga su coste y colócala en un hábitat.
### Resuelve su poder marrón --> @end
## food: Consigue comida
note => Coge un dado del comedero.
### Resuelve los poderes marrones de esa fila de hábitat --> @end
## eggs: Pon huevos
note => Coge huevos de una fila de hábitat.
### Resuelve los poderes marrones de esa fila --> @end
## draw: Roba cartas
note => Coge una de las tres cartas bocarriba, o dos del mazo.
### Resuelve los poderes marrones de esa fila --> @end
## end: Termina tu turno
[Siguiente jugador] --> @turn

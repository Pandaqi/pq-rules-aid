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
tags: motor, gemas, colección
source: https://www.spacecowboys.fr/splendor
---

# turn: Juega tu turno
## action: Elige una acción
### [coger] take: Coge fichas
#### Tres colores distintos, o dos del mismo de un montón de cuatro --> @check
### [comprar] buy: Compra una carta de desarrollo
#### [puedes pagar] Paga su coste y colócala --> @check
#### [no puedes pagar] Elige otra acción --> @turn
### [reservar] reserve: Reserva una carta
#### Coge también una ficha de oro --> @check
## check: Fin del turno. Un noble que cumplas te visita
### limit: ¿Más de diez fichas?
#### [sí] Devuelve las fichas extra --> @points
#### [no] Quédate tus fichas --> @points
### points: ¿Tienes 15 puntos?
#### [sí] Termina la ronda; luego gana la puntuación más alta --> @final
#### [no] El siguiente jugador juega su turno --> @turn
## final: Fin de la partida

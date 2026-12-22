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
tags: trens, coleção, rotas
source: https://www.daysofwonder.com/tickettoride/
---

# turn: Faça seu turno
## choose: Escolha uma ação
### [draw] draw: Compre cartas de trem
#### Tire duas cartas. Uma locomotiva virada conta por duas --> @turn
### [claim] claim: Reivindique uma rota
#### [pode pagar] Jogue as cartas correspondentes --> @scored
#### [não pode pagar] Cartas insuficientes --> @turn
### [tickets] tickets: Compre bilhetes de destino
#### Fique com pelo menos um --> @turn
## scored: Pontue a rota
note => Marque os pontos agora e descarte as cartas.
### ending: Duas ou menos peças de trem?
#### [sim] Termine a rodada --> @final
#### [não] Próximo jogador --> @turn
#### final: Todos jogam uma última vez
[Última jogada] --> @turn

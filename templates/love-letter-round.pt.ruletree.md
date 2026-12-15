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
tags: blefe, dedução, cartas
source: https://www.zmangames.com/en/games/love-letter/
---

# turn: Faça seu turno
## draw: Compre uma carta
### hand: Você tem duas cartas
#### Escolha uma para jogar --> @play
## play: Jogue uma carta
### [guard] guard: Adivinhe um personagem
#### [correto] Esse jogador está fora --> @end
#### [errado] Nada acontece --> @end
### [other] other: Resolva a carta
#### Aplique o efeito --> @end
## end: Verifique a rodada
### over: Resta um jogador, ou o baralho está vazio?
#### [sim] O último jogador ou a carta mais alta vence a rodada --> @next
#### [não] Próximo jogador --> @turn
## next: Próxima rodada
[Trocar novamente] --> @turn

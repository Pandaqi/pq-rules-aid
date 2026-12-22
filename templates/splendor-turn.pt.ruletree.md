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
tags: motor, gemas, coleção
source: https://www.spacecowboys.fr/splendor
---

# turn: Faça seu turno
## action: Escolha uma ação
### [take] take: Pegue fichas
#### Três cores diferentes, ou duas de uma pilha com quatro --> @check
### [buy] buy: Compre uma carta de desenvolvimento
#### [pode pagar] Pague seu custo e coloque-a --> @check
#### [não pode pagar] Escolha outra ação --> @turn
### [reserve] reserve: Reserve uma carta
#### Pegue também uma ficha de ouro --> @check
## check: Fim da vez. Um nobre satisfeito visita-o
### limit: Mais de dez fichas?
#### [sim] Devolva as fichas extras --> @points
#### [não] Mantenha suas fichas --> @points
### points: Você tem 15 pontos?
#### [sim] Termine a rodada; quem tiver mais pontos vence --> @final
#### [não] O próximo jogador joga --> @turn
## final: Fim de jogo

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
tags: negociação, dados, construção
source: https://www.catan.com/board-games
---

# turn: O que você quer fazer no seu turno?
## roll: Role os dados
### seven: Tirou 7?
#### [sim] Descarte, mova o ladrão, roube --> @actions
#### [não] Produza recursos --> @actions
## actions: O que você quer fazer agora?
note => Quantas ações quiser, em qualquer ordem. Uma carta de desenvolvimento por turno.
### build: Construir
#### Pague o custo e coloque --> @actions
### trade: Negociar
#### Troque cartas com jogadores ou com o banco --> @actions
### card: Jogar uma carta de desenvolvimento
#### Resolva a carta --> @actions
### stop: Pare de agir
[Pronto] --> @end
## end: Encerre o turno
[Próximo jogador] --> @turn

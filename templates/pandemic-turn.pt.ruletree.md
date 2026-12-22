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
tags: cooperativo, doença, ações
source: https://www.zmangames.com/en/games/pandemic/
---

# turn: Faça seu turno
## actions: Faça quatro ações
--> @draw
### [move] move: Mover
#### Mova para uma cidade adjacente ou jogue uma carta --> @actions
### [treat] treat: Tratar doença
#### Remova um cubo da cidade --> @actions
### [share] share: Compartilhar conhecimento
#### Dê ou receba uma carta correspondente --> @actions
### [build] build: Construir uma estação de pesquisa
#### Gaste a carta da cidade onde está --> @actions
### [cure] cure: Descobrir uma cura
#### Gaste cinco cartas de uma cor num centro. Quatro curas vencem --> @actions
## draw: Compre duas cartas de jogador
### epidemic: Comprou uma epidemia?
#### [sim] Resolva a epidemia --> @infect
#### [não] Continue --> @infect
## infect: Infecte cidades
note => Vire do topo do baralho de infeção tantas cartas quantas a taxa de infeção.
### ending: Oitavo surto, ou sem cartas ou cubos?
#### [sim] O jogo termina --> @end
#### [não] Próximo jogador --> @turn
## end: Fim de jogo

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
tags: draft, família, cartas
source: https://www.gamewright.com/sushi-go/
---

# turn: Escolha uma carta
## keep: Fique com ela
### Coloque-a virada para cima --> @pass
## pass: Passe a mão
### round: Essa foi a última carta?
#### [sim] Pontue a rodada --> @score
#### [não] Escolha da nova mão --> @turn
## score: Pontue a rodada
note => Toda carta pontua agora. Nigiri, maki, tempura, sashimi e bolinhos contam.
### sets: Conte seus conjuntos
#### Some nigiri, maki, tempura, sashimi e bolinhos --> @ending
### ending: Esta é a terceira rodada?
#### [sim] Conte também o pudim --> @end
#### [não] Distribua uma nova rodada --> @turn
## end: Fim de jogo

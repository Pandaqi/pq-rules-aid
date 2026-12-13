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
tags: draft, famiglia, carte
source: https://www.gamewright.com/sushi-go/
---

# turn: Scegli una carta
## keep: Tienila
### Mettila a faccia in su --> @pass
## pass: Passa la mano
### round: Era l'ultima carta?
#### [sì] Punteggia il round --> @score
#### [no] Scegli dalla nuova mano --> @turn
## score: Punteggia il round
note => Ogni carta segna ora. Nigiri, maki, tempura, sashimi e gnocchi contano tutti.
### sets: Conta le tue combinazioni
#### Somma nigiri, maki, tempura, sashimi e gnocchi --> @ending
### ending: È il terzo round?
#### [sì] Conta anche il pudding --> @end
#### [no] Distribuisci un nuovo round --> @turn
## end: Fine della partita

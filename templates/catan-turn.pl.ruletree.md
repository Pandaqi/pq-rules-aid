---
title: Catan
format: headings
start: turn
theme: pandaqi
direction: down
slug: catan-turn-markdown
players: 3-4
time: 60-90
complexity: medium
tags: handel, kości, budowanie
source: "https://www.catan.com/board-games"
cover: "https://cf.geekdo-images.com/0XODRpReiZBFUffEcqT5-Q__itemrep@2x/img/81lS9PRn2JwyE4br1l7Z5fgSyFo=/fit-in/492x600/filters:strip_icc()/pic9156909.png"
---

# turn: Co chcesz zrobić w swojej turze?
## roll: Rzuć kostką
### seven: Wyrzuciłeś 7?
#### [Tak] discard-move-the-robber-steal: Wyrzuć, przesuń złodzieja, kradnij --> @actions
#### [NIE] produce-resources: Wytwarzaj zasoby --> @actions
## actions: Co chcesz teraz zrobić?
note => Dowolna liczba działań, w dowolnej kolejności. Jedna karta rozwoju na turę.
### build: Zbudować
#### pay-the-cost-and-place: Zapłać koszt i miejsce --> @actions
### trade: Handel
#### swap-cards-with-players-or-the-b: Zamień karty z graczami lub bankiem --> @actions
### card: Zagraj kartę rozwoju
#### resolve-the-card: Rozpatrz kartę --> @actions
### stop: Przestań działać
[Zrobione] --> @end
## end: Zakończ turę
[Następny gracz] --> @turn

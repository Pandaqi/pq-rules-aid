---
title: Pandemic
format: headings
start: turn
theme: pandaqi
direction: down
slug: pandemic-turn
players: 2-4
time: 45
complexity: medium
tags: kooperacja, choroba, akcje
source: "https://www.zmangames.com/en/games/pandemic/"
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: Weź swoją kolej
## actions: Wykonaj cztery akcje
--> @draw
### [przenosić] move: Przenosić
#### move-to-an-adjacent-city-or-play: Przesuń się do sąsiedniego miasta lub zagraj kartę --> @actions
### [traktować] treat: Leczyć choroby
#### remove-one-cube-from-the-city: Usuń jedną kostkę z miasta --> @actions
### [udział] share: Podziel się wiedzą
#### give-or-take-a-matching-card: Podaruj lub weź pasującą kartę --> @actions
### [zbudować] build: Zbuduj stację badawczą
#### spend-the-matching-card: Wydaj kartę miasta, w którym jesteś --> @actions
### [wyleczyć ] cure: Odkryj lekarstwo
#### spend-five-cards-of-one-colour-a: Wydaj pięć kart jednego koloru w stacji badawczej. Cztery leki to wygrana --> @actions
## draw: Dobierz dwie karty graczy
### epidemic: Narysować epidemię?
#### [Tak] resolve-the-epidemic: Rozwiązać epidemię --> @infect
#### [NIE] continue: Kontynuować --> @infect
## infect: Infekować miasta
note => Odkryj z wierzchu talii infekcji tyle kart, ile wynosi tempo zakażeń.
### ending: Ósme ognisko albo brak kart lub kostek?
#### [Tak] the-game-ends: Gra się kończy --> @end
#### [NIE] next-player: Następny gracz --> @turn
## end: Koniec gry

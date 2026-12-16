---
title: Love Letter
format: headings
start: turn
theme: pandaqi
direction: down
slug: love-letter-round
players: 2-4
time: 20
complexity: light
tags: blef, dedukcja, karty
source: "https://www.zmangames.com/en/games/love-letter/"
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
---

# turn: Weź swoją kolej
## draw: Dobierz jedną kartę
### hand: Trzymasz dwie karty
#### choose-one-to-play: Wybierz jedną, w którą chcesz zagrać --> @play
## play: Zagraj jedną kartę
### [strażnik] guard: Zgadnij postać
#### [prawidłowy] that-player-is-out: Ten gracz odpada --> @end
#### [zło] nothing-happens: Nic się nie dzieje --> @end
### [Inny] other: Rozpatrz kartę
#### apply-its-effect: Zastosuj jego działanie --> @end
## end: Sprawdź rundę
### over: Został jeden gracz, czy talia jest pusta?
#### [Tak] the-last-player-or-highest-card: Rundę wygrywa ostatni gracz lub najwyższa karta --> @next
#### [NIE] next-player: Następny gracz --> @turn
## next: Następna runda
[Zajmij się ponownie] --> @turn

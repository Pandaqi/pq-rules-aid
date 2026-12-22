---
title: Splendor
format: headings
start: turn
theme: pandaqi
direction: down
slug: splendor-turn
players: 2-4
time: 30
complexity: light
tags: silnik, klejnoty, kolekcjonowanie zestawów
source: "https://www.spacecowboys.fr/splendor"
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
---

# turn: Weź swoją kolej
## action: Wybierz jedną akcję
### [Brać] take: Weź żetony
#### three-different-colours-or-two-o: Trzy różne kolory lub dwa z jednego ze stosu czterech --> @check
### [kupić] buy: Kup kartę rozwoju
#### [mogę zapłacić] pay-its-cost-and-place-it: Zapłać jego koszt i umieść go --> @check
#### [nie mogę zapłacić] choose-another-action: Wybierz inną akcję --> @turn
### [zarezerwować] reserve: Zarezerwuj kartę
#### take-one-gold-token-too: Weź też jeden złoty żeton --> @check
## check: Koniec tury. Odwiedza cię pasujący arystokrata
### limit: Więcej niż dziesięć tokenów?
#### [Tak] return-the-extra-tokens: Zwróć dodatkowe żetony --> @points
#### [NIE] keep-your-tokens: Zachowaj swoje tokeny --> @points
### points: Masz 15 punktów?
#### [Tak] finish-the-round-then-highest-sc: Zakończ rundę, a najwyższy wynik wygrywa --> @final
#### [NIE] the-next-player-takes-a-turn: Następny gracz wykonuje turę --> @turn
## final: Koniec gry

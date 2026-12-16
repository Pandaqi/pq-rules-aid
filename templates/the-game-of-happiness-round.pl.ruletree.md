---
title: The Game of Happiness
format: headings
start: turn
theme: pandaqi
direction: down
slug: the-game-of-happiness-round
players: 2-8
time: 45
complexity: light
tags: kooperacja, ranking, imprezowa
source: "https://pandaqi.com/the-game-of-happiness/"
cover: "https://pandaqi.com/the-game-of-happiness/assets/the-game-of-happiness-header.webp"
---

# turn: Weź swoją kolej
## rank: Oceń pięć wydarzeń
### hand: Otrzymujesz pięć kart wydarzeń
#### order-them-from-least-to-most-ha: Ułóż je od najmniej do najbardziej szczęśliwego --> @guess
## guess: Zgadnij ranking
### [cała piątka] allfive: Cała piątka na miejscu
#### score-10-points: Zdobądź 10 punktów --> @end
### [cztery] four: Cztery na miejscu
#### score-4-points: Zdobądź 4 punkty --> @end
### [trzy lub mniej] rest: Trzy lub mniej na miejscu
#### score-1-point-per-correct-card: Zdobądź 1 punkt za każdą poprawną kartę --> @end
## end: Koniec tury
### more: Zostało więcej graczy?
#### [Tak] pass-the-deck: Przejdź przez pokład --> @turn
#### [NIE] add-the-table-s-points: Dodaj punkty tabeli --> @finish
## finish: Dodaj punkty tabeli

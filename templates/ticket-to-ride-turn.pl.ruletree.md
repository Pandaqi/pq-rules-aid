---
title: Ticket to Ride
format: headings
start: turn
theme: pandaqi
direction: right
slug: ticket-to-ride-turn
players: 2-5
time: 30-60
complexity: light
tags: pociągi, kolekcjonowanie zestawów, trasy
source: "https://www.daysofwonder.com/tickettoride/"
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: Weź swoją kolej
## choose: Wybierz jedną akcję
### [rysować] draw: Losuj karty pociągów
#### take-two-cards-or-one-face-up: Weź dwie karty. Odkryta lokomotywa liczy się za obie --> @turn
### [prawo] claim: Zajmij trasę
#### [mogę zapłacić] play-the-matching-cards: Zagraj w pasujące karty --> @scored
#### [nie mogę zapłacić] not-enough-cards: Za mało kart --> @turn
### [bilety] tickets: Losuj bilety docelowe
#### keep-at-least-one: Zachowaj chociaż jeden --> @turn
## scored: Oceń trasę
note => Zdobądź teraz jego punkty i odrzuć karty.
### ending: Zostały dwa lub mniej pociągów?
#### [Tak] finish-the-round: Zakończ rundę --> @final
#### [NIE] next-player: Następny gracz --> @turn
#### final: Każdy ma ostatnią turę
[Ostatni zakręt] --> @turn

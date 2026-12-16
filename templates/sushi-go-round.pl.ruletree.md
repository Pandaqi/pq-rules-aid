---
title: Sushi Go
format: headings
start: turn
theme: pandaqi
direction: right
slug: sushi-go-round
players: 2-5
time: 20
complexity: light
tags: draftowanie, rodzinna, karty
source: "https://www.gamewright.com/sushi-go/"
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: Wybierz jedną kartę
## keep: Zachowaj to
### place-it-face-up: Połóż go twarzą do góry --> @pass
## pass: Podaj rękę
### round: Czy to była ostatnia karta?
#### [Tak] score-the-round: Punktuj rundę --> @score
#### [NIE] pick-from-the-new-hand: Wybierz z nowej ręki --> @turn
## score: Punktuj rundę
note => Każda karta jest teraz punktowana. Liczą się nigiri, maki, tempura, sashimi i kluski.
### sets: Licz swoje zestawy
#### add-up-nigiri-maki-tempura-sashi: Dodaj nigiri, maki, tempurę, sashimi i kluski --> @ending
### ending: Czy to już trzecia runda?
#### [Tak] also-count-the-pudding: Licz też budyń --> @end
#### [NIE] deal-a-new-round: Rozdaj nową rundę --> @turn
## end: Koniec gry

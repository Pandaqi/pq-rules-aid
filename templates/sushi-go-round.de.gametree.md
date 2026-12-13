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
tags: drafting, familie, karten
source: https://www.gamewright.com/sushi-go/
---

# turn: Wähle eine Karte
## keep: Behalte sie
### Lege sie offen aus --> @pass
## pass: Gib die Hand weiter
### round: War das die letzte Karte?
#### [ja] Werte die Runde --> @score
#### [nein] Wähle aus der neuen Hand --> @turn
## score: Werte die Runde
note => Jede Karte zählt jetzt. Nigiri, Maki, Tempura, Sashimi und Teigtaschen zählen alle.
### sets: Zähle deine Sätze
#### Addiere Nigiri, Maki, Tempura, Sashimi und Teigtaschen --> @ending
### ending: Ist das die dritte Runde?
#### [ja] Zähle auch den Pudding --> @end
#### [nein] Teile eine neue Runde aus --> @turn
## end: Spiel vorbei

---
title: "Das Spiel des Glücks"
slug: the-game-of-happiness-round
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-8
time: 45
complexity: light
tags: kooperativ, rangliste, partyspiel
source: https://pandaqi.com/the-game-of-happiness/
---

# turn: Du bist am Zug
## rank: Ordne fünf Ereignisse
### hand: Du erhältst fünf Ereigniskarten
#### Bringe sie vom traurigsten zum glücklichsten Ereignis in eine Reihenfolge --> @guess
## guess: Rate die Reihenfolge
### [alle fünf] allfive: Alle fünf richtig
#### Erhalte 10 Punkte --> @end
### [vier] four: Vier richtig
#### Erhalte 4 Punkte --> @end
### [drei oder weniger] rest: Drei oder weniger richtig
#### Erhalte 1 Punkt pro richtiger Karte --> @end
## end: Ende des Zuges
### more: Weitere Spieler übrig?
#### [ja] Gib den Stapel weiter --> @turn
#### [nein] Addiere die Punkte des Tisches --> @finish
## finish: Addiere die Punkte des Tisches

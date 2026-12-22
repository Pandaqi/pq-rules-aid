---
title: "Splendor"
slug: splendor-turn
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 30
complexity: light
tags: engine, edelsteine, sammlung
source: https://www.spacecowboys.fr/splendor
---

# turn: Du bist am Zug
## action: Wähle eine Aktion
### [nehmen] take: Edelsteine nehmen
#### Drei verschiedene Farben oder zwei einer Farbe aus einem Stapel mit vier --> @check
### [kaufen] buy: Entwicklungskarte kaufen
#### [kann zahlen] Bezahle ihre Kosten und lege sie aus --> @check
#### [kann nicht zahlen] Wähle eine andere Aktion --> @turn
### [reservieren] reserve: Eine Karte reservieren
#### Nimm auch eine Goldmünze --> @check
## check: Zugende. Ein passender Adliger besucht dich
### limit: Mehr als zehn Edelsteine?
#### [ja] Gib die überzähligen Edelsteine zurück --> @points
#### [nein] Behalte deine Edelsteine --> @points
### points: Hast du 15 Punkte?
#### [ja] Beende die Runde; die höchste Punktzahl gewinnt --> @final
#### [nein] Der nächste Spieler ist am Zug --> @turn
## final: Spiel vorbei

---
title: "Love Letter"
slug: love-letter-round
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 20
complexity: light
tags: bluffen, deduktion, karten
source: https://www.zmangames.com/en/games/love-letter/
---

# turn: Du bist am Zug
## draw: Ziehe eine Karte
### hand: Du hältst zwei Karten
#### Wähle eine zum Ausspielen --> @play
## play: Spiele eine Karte
### [Wächter] guard: Errate einen Charakter
#### [richtig] Dieser Spieler scheidet aus --> @end
#### [falsch] Nichts passiert --> @end
### [Sonstiges] other: Führe die Karte aus
#### Wende ihren Effekt an --> @end
## end: Prüfe die Runde
### over: Ein Spieler übrig oder der Stapel leer?
#### [ja] Der letzte Spieler oder die höchste Karte gewinnt die Runde --> @next
#### [nein] Nächster Spieler --> @turn
## next: Nächste Runde
[Neu austeilen] --> @turn

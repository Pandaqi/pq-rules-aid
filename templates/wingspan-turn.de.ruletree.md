---
title: "Wingspan (Markdown)"
slug: wingspan-turn-markdown
format: headings
start: turn
theme: pandaqi
direction: down
players: 1-5
time: 40-70
complexity: medium
tags: vögel, engine, würfel
source: https://stonemaiergames.com/games/wingspan/
---

# turn: Was willst du in diesem Zug tun?
## played: Spiele einen Vogel
note => Bezahle seine Kosten und lege ihn in einen Lebensraum.
### Führe seine braune Kraft aus --> @end
## food: Nimm Nahrung
note => Nimm einen Würfel aus der Vogelfutterstation.
### Führe die braunen Kräfte in dieser Lebensraumreihe aus --> @end
## eggs: Lege Eier
note => Nimm Eier aus einer Lebensraumreihe.
### Führe die braunen Kräfte in dieser Reihe aus --> @end
## draw: Ziehe Karten
note => Nimm eine von drei offenen Karten oder zwei vom Stapel.
### Führe die braunen Kräfte in dieser Reihe aus --> @end
## end: Beende deinen Zug
[Nächster Spieler] --> @turn

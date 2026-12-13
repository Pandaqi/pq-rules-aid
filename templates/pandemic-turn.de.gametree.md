---
title: "Pandemic"
slug: pandemic-turn
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 45
complexity: medium
tags: kooperativ, krankheit, aktionen
source: https://www.zmangames.com/en/games/pandemic/
---

# turn: Du bist am Zug
## actions: Führe vier Aktionen aus
--> @draw
### [bewegen] move: Bewegen
#### Gehe in eine benachbarte Stadt oder spiele eine Karte --> @actions
### [behandeln] treat: Krankheit behandeln
#### Entferne einen Würfel aus der Stadt --> @actions
### [teilen] share: Wissen teilen
#### Gib oder nimm eine passende Karte --> @actions
### [bauen] build: Forschungslabor bauen
#### Bezahle die passende Karte --> @actions
### [heilen] cure: Heilmittel entdecken
#### Gib fünf Karten einer Farbe in einem Forschungslabor aus --> @actions
## draw: Ziehe zwei Spielerkarten
### epidemic: Eine Epidemie gezogen?
#### [ja] Löse die Epidemie aus --> @infect
#### [nein] Weiter --> @infect
## infect: Städte infizieren
note => Decke die unterste Karte des Infektionsstapels auf und lege Würfel dazu.
### ending: Ausbruch oder keine Karten mehr?
#### [ja] Das Spiel endet --> @end
#### [nein] Der nächste Spieler ist dran --> @turn
## end: Spiel vorbei

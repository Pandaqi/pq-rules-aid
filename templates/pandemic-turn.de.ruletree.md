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
#### Die Karte deiner aktuellen Stadt ausgeben --> @actions
### [heilen] cure: Heilmittel entdecken
#### Fünf Karten einer Farbe im Forschungszentrum ausgeben. Vier Heilmittel siegen --> @actions
## draw: Ziehe zwei Spielerkarten
### epidemic: Eine Epidemie gezogen?
#### [ja] Löse die Epidemie aus --> @infect
#### [nein] Weiter --> @infect
## infect: Städte infizieren
note => Vom Infektionsstapel oben so viele Karten aufdecken wie die Infektionsrate.
### ending: Achter Ausbruch oder keine Karten oder Würfel mehr?
#### [ja] Das Spiel endet --> @end
#### [nein] Der nächste Spieler ist dran --> @turn
## end: Spiel vorbei

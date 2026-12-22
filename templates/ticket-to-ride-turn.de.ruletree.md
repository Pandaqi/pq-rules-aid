---
title: "Zug um Zug"
slug: ticket-to-ride-turn
format: headings
start: turn
theme: pandaqi
direction: right
players: 2-5
time: 30-60
complexity: light
tags: züge, sammlung, routen
source: https://www.daysofwonder.com/tickettoride/
---

# turn: Du bist am Zug
## choose: Wähle eine Aktion
### [ziehen] draw: Zugkarten ziehen
#### Zwei Karten nehmen. Eine offene Lokomotive zählt als beide --> @turn
### [beanspruchen] claim: Eine Strecke beanspruchen
#### [kann zahlen] Spiele die passenden Karten --> @scored
#### [kann nicht zahlen] Nicht genug Karten --> @turn
### [ziele] tickets: Zielkarten ziehen
#### Behalte mindestens eine --> @turn
## scored: Werte die Strecke
note => Werte ihre Punkte jetzt und wirf die Karten ab.
### ending: Zwei oder weniger Züge übrig?
#### [ja] Beende die Runde --> @final
#### [nein] Nächster Spieler --> @turn
#### final: Alle spielen noch einen letzten Zug
[Letzter Zug] --> @turn

---
title: "Catan (Markdown)"
slug: catan-turn-markdown
format: headings
start: turn
theme: pandaqi
direction: down
players: 3-4
time: 60-90
complexity: medium
tags: handeln, würfel, bauen
source: https://www.catan.com/board-games
---

# turn: Was möchtest du in deinem Zug tun?
## roll: Würfle die Würfel
### seven: Eine 7 gewürfelt?
#### [ja] Abwerfen, Räuber versetzen, stehlen --> @actions
#### [nein] Rohstoffe produzieren --> @actions
## actions: Was möchtest du jetzt tun?
note => Beliebig viele Aktionen, in beliebiger Reihenfolge. Eine Entwicklungskarte pro Zug.
### build: Bauen
#### Zahle die Kosten und platziere --> @actions
### trade: Handeln
#### Tausche Karten mit Spielern oder der Bank --> @actions
### card: Spiele eine Entwicklungskarte
#### Führe die Karte aus --> @actions
### stop: Höre auf zu handeln
[Fertig] --> @end
## end: Beende den Zug
[Nächster Spieler] --> @turn

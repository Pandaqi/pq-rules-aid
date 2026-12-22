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
tags: engine, edelstenen, set verzamelen
source: https://www.spacecowboys.fr/splendor
---

# turn: Neem je beurt
## action: Kies één actie
### [pak] take: Pak fiches
#### Drie verschillende kleuren, of twee van één uit een stapel van vier --> @check
### [koop] buy: Koop een ontwikkelingskaart
#### [kan betalen] Betaal de kosten en leg de kaart neer --> @check
#### [kan niet betalen] Kies een andere actie --> @turn
### [reserveer] reserve: Reserveer een kaart
#### Pak ook één goudfiche --> @check
## check: Einde beurt. Een passende edele bezoekt je
### limit: Meer dan tien fiches?
#### [ja] Leg de extra fiches terug --> @points
#### [nee] Houd je fiches --> @points
### points: Heb je 15 punten?
#### [ja] Maak de ronde af; de hoogste score wint --> @final
#### [nee] De volgende speler is aan de beurt --> @turn
## final: Spel voorbij

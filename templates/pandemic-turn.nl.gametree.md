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
tags: coöperatief, ziekte, acties
source: https://www.zmangames.com/en/games/pandemic/
---

# turn: Neem je beurt
## actions: Doe vier acties
--> @draw
### [verplaats] move: Verplaats
#### Ga naar een aangrenzende stad of speel een kaart --> @actions
### [behandel] treat: Behandel een ziekte
#### Haal één blokje uit de stad --> @actions
### [deel] share: Deel kennis
#### Geef of neem een passende kaart --> @actions
### [bouw] build: Bouw een onderzoeksstation
#### Geef de passende kaart uit --> @actions
### [genees] cure: Ontdek een geneesmiddel
#### Geef vijf kaarten van één kleur uit bij een onderzoeksstation --> @actions
## draw: Trek twee spelerskaarten
### epidemic: Trek je een epidemie?
#### [ja] Los de epidemie op --> @infect
#### [nee] Ga verder --> @infect
## infect: Besmet steden
note => Draai de onderste kaart van de infectiestapel om en voeg blokjes toe.
### ending: Uitbraak of geen kaarten meer?
#### [ja] Het spel eindigt --> @end
#### [nee] Volgende speler --> @turn
## end: Spel voorbij

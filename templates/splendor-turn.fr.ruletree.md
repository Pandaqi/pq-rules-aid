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
tags: moteur, gemmes, collection
source: https://www.spacecowboys.fr/splendor
---

# turn: À ton tour
## action: Choisis une action
### [prendre] take: Prendre des jetons
#### Trois couleurs différentes, ou deux d'une même couleur depuis une pile de quatre --> @check
### [acheter] buy: Acheter une carte de développement
#### [peut payer] Paie son coût et pose-la --> @check
#### [ne peut pas payer] Choisis une autre action --> @turn
### [réserver] reserve: Réserver une carte
#### Prends aussi un jeton or --> @check
## check: Fin du tour. Un noble satisfait vous rend visite
### limit: Plus de dix jetons ?
#### [oui] Rends les jetons en trop --> @points
#### [non] Garde tes jetons --> @points
### points: As-tu 15 points ?
#### [oui] Terminez la manche, puis le meilleur score gagne --> @final
#### [non] Le joueur suivant joue --> @turn
## final: Fin de partie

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
tags: échange, dés, construction
source: https://www.catan.com/board-games
---

# turn: Que veux-tu faire pendant ton tour ?
## roll: Lance les dés
### seven: Un 7 ?
#### [oui] Défausse, déplace le voleur, vole --> @actions
#### [non] Produis des ressources --> @actions
## actions: Que veux-tu faire maintenant ?
note => Autant d'actions que tu veux, dans n'importe quel ordre. Une carte de développement par tour.
### build: Construire
#### Paie le coût et pose --> @actions
### trade: Échanger
#### Échange des cartes avec les joueurs ou la banque --> @actions
### card: Jouer une carte de développement
#### Résous la carte --> @actions
### stop: Arrêter d'agir
[Terminé] --> @end
## end: Terminer le tour
[Joueur suivant] --> @turn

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
tags: coopératif, maladie, actions
source: https://www.zmangames.com/en/games/pandemic/
---

# turn: À ton tour
## actions: Fais quatre actions
--> @draw
### [se déplacer] move: Se déplacer
#### Va dans une ville adjacente ou joue une carte --> @actions
### [soigner] treat: Soigner la maladie
#### Retire un cube de la ville --> @actions
### [partager] share: Partager une connaissance
#### Donne ou prends une carte identique --> @actions
### [construire] build: Construire une station de recherche
#### Dépense la carte identique --> @actions
### [remède] cure: Découvrir un remède
#### Dépense cinq cartes d'une même couleur dans une station de recherche --> @actions
## draw: Pioche deux cartes joueur
### epidemic: Pioche une épidémie ?
#### [oui] Résous l'épidémie --> @infect
#### [non] Continue --> @infect
## infect: Infecte les villes
note => Révèle la carte du dessous de la pioche infection et ajoute des cubes.
### ending: Une éclosion, ou plus aucune carte ?
#### [oui] La partie se termine --> @end
#### [non] Joueur suivant --> @turn
## end: Fin de partie

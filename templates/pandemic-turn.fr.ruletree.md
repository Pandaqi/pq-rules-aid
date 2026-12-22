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
#### Défaussez la carte de la ville où vous êtes --> @actions
### [remède] cure: Découvrir un remède
#### Défaussez cinq cartes d'une couleur dans un centre. Quatre remèdes gagnent --> @actions
## draw: Pioche deux cartes joueur
### epidemic: Pioche une épidémie ?
#### [oui] Résous l'épidémie --> @infect
#### [non] Continue --> @infect
## infect: Infecte les villes
note => Révélez du dessus de la pile d'infection autant de cartes que le taux d'infection.
### ending: Huitième éclosion, ou plus de cartes ou de cubes ?
#### [oui] La partie se termine --> @end
#### [non] Joueur suivant --> @turn
## end: Fin de partie

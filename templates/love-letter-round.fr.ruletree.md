---
title: "Love Letter"
slug: love-letter-round
format: headings
start: turn
theme: pandaqi
direction: down
players: 2-4
time: 20
complexity: light
tags: bluff, déduction, cartes
source: https://www.zmangames.com/en/games/love-letter/
---

# turn: Joue ton tour
## draw: Pioche une carte
### hand: Tu as deux cartes en main
#### Choisis-en une à jouer --> @play
## play: Joue une carte
### [garde] guard: Devine un personnage
#### [correct] Ce joueur est éliminé --> @end
#### [faux] Rien ne se passe --> @end
### [autre] other: Résous la carte
#### Applique son effet --> @end
## end: Vérifie la manche
### over: Un seul joueur reste, ou la pioche est vide ?
#### [oui] Le dernier joueur ou la carte la plus haute gagne la manche --> @next
#### [non] Joueur suivant --> @turn
## next: Manche suivante
[Redistribue] --> @turn

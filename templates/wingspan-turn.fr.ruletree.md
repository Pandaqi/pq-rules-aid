---
title: "Wingspan (Markdown)"
slug: wingspan-turn-markdown
format: headings
start: turn
theme: pandaqi
direction: down
players: 1-5
time: 40-70
complexity: medium
tags: oiseaux, moteur, dés
source: https://stonemaiergames.com/games/wingspan/
---

# turn: Que veux-tu faire ce tour ?
## played: Joue un oiseau
note => Paie son coût et place-le dans un habitat.
### Résous son pouvoir brun --> @end
## food: Gagne de la nourriture
note => Prends un dé dans la mangeoire.
### Résous les pouvoirs bruns de cette rangée d'habitat --> @end
## eggs: Ponds des œufs
note => Prends des œufs dans une rangée d'habitat.
### Résous les pouvoirs bruns de cette rangée --> @end
## draw: Pioche des cartes
note => Prends une des trois cartes visibles, ou deux dans la pioche.
### Résous les pouvoirs bruns de cette rangée --> @end
## end: Termine ton tour
[Joueur suivant] --> @turn

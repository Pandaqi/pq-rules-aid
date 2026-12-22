---
title: "Les Aventuriers du Rail"
slug: ticket-to-ride-turn
format: headings
start: turn
theme: pandaqi
direction: right
players: 2-5
time: 30-60
complexity: light
tags: trains, collection, itinéraires
source: https://www.daysofwonder.com/tickettoride/
---

# turn: À ton tour
## choose: Choisis une action
### [piocher] draw: Piocher des cartes train
#### Prenez deux cartes. Une locomotive visible compte pour deux --> @turn
### [revendiquer] claim: Revendiquer une route
#### [peut payer] Joue les cartes correspondantes --> @scored
#### [ne peut pas payer] Pas assez de cartes --> @turn
### [billets] tickets: Piocher des billets de destination
#### Garde au moins un billet --> @turn
## scored: Compte la route
note => Compte ses points maintenant et défausse les cartes.
### ending: Il reste deux trains ou moins ?
#### [oui] Termine la manche --> @final
#### [non] Joueur suivant --> @turn
#### final: Chacun joue un dernier tour
[Dernier tour] --> @turn

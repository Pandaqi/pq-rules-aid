---
title: "Sushi Go"
slug: sushi-go-round
format: headings
start: turn
theme: pandaqi
direction: right
players: 2-5
time: 20
complexity: light
tags: draft, famille, cartes
source: https://www.gamewright.com/sushi-go/
---

# turn: Choisis une carte
## keep: Garde-la
### Place-la face visible --> @pass
## pass: Passe la main
### round: Était-ce la dernière carte ?
#### [oui] Compte la manche --> @score
#### [non] Choisis dans la nouvelle main --> @turn
## score: Compte la manche
note => Chaque carte compte maintenant. Nigiri, maki, tempura, sashimi et raviolis comptent tous.
### sets: Compte tes ensembles
#### Additionne nigiri, maki, tempura, sashimi et raviolis --> @ending
### ending: Est-ce la troisième manche ?
#### [oui] Compte aussi le pudding --> @end
#### [non] Distribue une nouvelle manche --> @turn
## end: Fin de partie

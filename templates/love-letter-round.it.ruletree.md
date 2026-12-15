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
tags: bluff, deduzione, carte
source: https://www.zmangames.com/en/games/love-letter/
---

# turn: Fai il tuo turno
## draw: Pesca una carta
### hand: Hai due carte in mano
#### Scegli una da giocare --> @play
## play: Gioca una carta
### [guardia] guard: Indovina un personaggio
#### [giusto] Quel giocatore è fuori --> @end
#### [sbagliato] Non succede nulla --> @end
### [altro] other: Risolvi la carta
#### Applica il suo effetto --> @end
## end: Controlla il round
### over: Resta un giocatore o il mazzo è vuoto?
#### [sì] L'ultimo giocatore o la carta più alta vince il round --> @next
#### [no] Giocatore successivo --> @turn
## next: Round successivo
[Distribuisci di nuovo] --> @turn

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
tags: bluffen, deductie, kaarten
source: https://www.zmangames.com/en/games/love-letter/
---

# turn: Neem je beurt
## draw: Trek één kaart
### hand: Je hebt twee kaarten
#### Kies er één om te spelen --> @play
## play: Speel één kaart
### [gardist] guard: Raad een personage
#### [goed] Die speler ligt eruit --> @end
#### [fout] Er gebeurt niets --> @end
### [anders] other: Los de kaart op
#### Pas het effect toe --> @end
## end: Controleer de ronde
### over: Eén speler over, of is het deck leeg?
#### [ja] De laatste speler of hoogste kaart wint de ronde --> @next
#### [nee] Volgende speler --> @turn
## next: Volgende ronde
[Opnieuw delen] --> @turn

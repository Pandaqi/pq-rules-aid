---
title: The Game of Happiness
format: headings
start: turn
theme: pandaqi
direction: down
slug: the-game-of-happiness-round
players: 2-8
time: 45
complexity: light
tags: kooperatif, peringkat, pesta
source: "https://pandaqi.com/the-game-of-happiness/"
cover: "https://pandaqi.com/the-game-of-happiness/assets/the-game-of-happiness-header.webp"
---

# turn: Ambil giliranmu
## rank: Peringkat lima acara
### hand: Anda mendapatkan lima kartu acara
#### order-them-from-least-to-most-ha: Urutkan dari yang paling tidak bahagia hingga yang paling bahagia --> @guess
## guess: Tebak peringkatnya
### [semuanya berlima] allfive: Kelimanya ada di tempatnya
#### score-10-points: Skor 10 poin --> @end
### [empat] four: Empat di tempat
#### score-4-points: Skor 4 poin --> @end
### [tiga atau kurang] rest: Tiga atau kurang di tempatnya
#### score-1-point-per-correct-card: Skor 1 poin per kartu yang benar --> @end
## end: Akhir giliran
### more: Lebih banyak pemain tersisa?
#### [Ya] pass-the-deck: Lewati dek --> @turn
#### [TIDAK] add-the-table-s-points: Tambahkan poin tabel --> @finish
## finish: Tambahkan poin tabel

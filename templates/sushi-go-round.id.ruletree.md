---
title: Sushi Go
format: headings
start: turn
theme: pandaqi
direction: right
slug: sushi-go-round
players: 2-5
time: 20
complexity: light
tags: draf, keluarga, kartu
source: "https://www.gamewright.com/sushi-go/"
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: Pilih satu kartu
## keep: Simpan itu
### place-it-face-up: Letakkan menghadap ke atas --> @pass
## pass: Berikan tangan
### round: Apakah itu kartu terakhir?
#### [Ya] score-the-round: Skor putarannya --> @score
#### [TIDAK] pick-from-the-new-hand: Pilih dari tangan baru --> @turn
## score: Skor putarannya
note => Setiap kartu mendapat skor sekarang. Nigiri, maki, tempura, sashimi, dan pangsit semuanya dihitung.
### sets: Hitung set Anda
#### add-up-nigiri-maki-tempura-sashi: Tambahkan nigiri, maki, tempura, sashimi, dan pangsit --> @ending
### ending: Apakah ini putaran ketiga?
#### [Ya] also-count-the-pudding: Hitung juga pudingnya --> @end
#### [TIDAK] deal-a-new-round: Hadapi babak baru --> @turn
## end: Permainan selesai

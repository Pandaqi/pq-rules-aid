---
title: Ticket to Ride
format: headings
start: turn
theme: pandaqi
direction: right
slug: ticket-to-ride-turn
players: 2-5
time: 30-60
complexity: light
tags: kereta, kumpulkan set, rute
source: "https://www.daysofwonder.com/tickettoride/"
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: Ambil giliranmu
## choose: Pilih satu tindakan
### [menggambar] draw: Gambarlah kartu kereta
#### take-two-cards-or-one-face-up: Ambil dua kartu. Lokomotif terbuka dihitung dua --> @turn
### [mengeklaim] claim: Klaim rute
#### [bisa membayar] play-the-matching-cards: Mainkan kartu yang cocok --> @scored
#### [tidak bisa membayar] not-enough-cards: Kartu tidak cukup --> @turn
### [tiket] tickets: Menarik tiket tujuan
#### keep-at-least-one: Simpan setidaknya satu --> @turn
## scored: Skor rutenya
note => Raih poinnya sekarang dan buang kartunya.
### ending: Tinggal dua kereta lagi atau kurang?
#### [Ya] finish-the-round: Selesaikan putarannya --> @final
#### [TIDAK] next-player: Pemain berikutnya --> @turn
#### final: Setiap orang mendapat satu giliran terakhir
[Giliran terakhir] --> @turn

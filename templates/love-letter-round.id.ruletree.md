---
title: Love Letter
format: headings
start: turn
theme: pandaqi
direction: down
slug: love-letter-round
players: 2-4
time: 20
complexity: light
tags: gertak, deduksi, kartu
source: "https://www.zmangames.com/en/games/love-letter/"
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
---

# turn: Ambil giliranmu
## draw: Gambar satu kartu
### hand: Anda memegang dua kartu
#### choose-one-to-play: Pilih satu untuk dimainkan --> @play
## play: Mainkan satu kartu
### [penjaga] guard: Tebak karakter
#### [benar] that-player-is-out: Pemain itu keluar --> @end
#### [salah] nothing-happens: Tidak ada yang terjadi --> @end
### [lainnya] other: Selesaikan kartunya
#### apply-its-effect: Terapkan efeknya --> @end
## end: Periksa putarannya
### over: Satu pemain tersisa, atau deknya kosong?
#### [Ya] the-last-player-or-highest-card: Pemain terakhir atau kartu tertinggi memenangkan putaran tersebut --> @next
#### [TIDAK] next-player: Pemain berikutnya --> @turn
## next: Putaran selanjutnya
[Kesepakatan lagi] --> @turn

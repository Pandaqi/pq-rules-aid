---
title: Splendor
format: headings
start: turn
theme: pandaqi
direction: down
slug: splendor-turn
players: 2-4
time: 30
complexity: light
tags: mesin, permata, kumpulkan set
source: "https://www.spacecowboys.fr/splendor"
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
---

# turn: Ambil giliranmu
## action: Pilih satu tindakan
### [mengambil] take: Ambil token
#### three-different-colours-or-two-o: Tiga warna berbeda, atau dua warna dari tumpukan empat --> @check
### [membeli] buy: Beli kartu pengembangan
#### [bisa membayar] pay-its-cost-and-place-it: Bayar biayanya dan tempatkan --> @check
#### [tidak bisa membayar] choose-another-action: Pilih tindakan lain --> @turn
### [menyimpan] reserve: Pesan kartu
#### take-one-gold-token-too: Ambil satu token emas juga --> @check
## check: Akhiri giliran. Bangsawan yang syaratnya terpenuhi datang
### limit: Lebih dari sepuluh token?
#### [Ya] return-the-extra-tokens: Kembalikan token tambahan --> @points
#### [TIDAK] keep-your-tokens: Simpan token Anda --> @points
### points: Apakah Anda memiliki 15 poin?
#### [Ya] finish-the-round-then-highest-sc: Selesaikan putarannya, maka skor tertinggi menang --> @final
#### [TIDAK] the-next-player-takes-a-turn: Pemain berikutnya mendapat giliran --> @turn
## final: Permainan selesai

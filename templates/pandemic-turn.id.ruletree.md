---
title: Pandemic
format: headings
start: turn
theme: pandaqi
direction: down
slug: pandemic-turn
players: 2-4
time: 45
complexity: medium
tags: kooperatif, penyakit, aksi
source: "https://www.zmangames.com/en/games/pandemic/"
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: Ambil giliranmu
## actions: Lakukan empat tindakan
--> @draw
### [bergerak] move: Bergerak
#### move-to-an-adjacent-city-or-play: Pindah ke kota terdekat atau mainkan kartu --> @actions
### [merawat] treat: Mengobati penyakit
#### remove-one-cube-from-the-city: Hapus satu kubus dari kota --> @actions
### [membagikan] share: Berbagi pengetahuan
#### give-or-take-a-matching-card: Memberi atau menerima kartu yang cocok --> @actions
### [membangun] build: Membangun stasiun penelitian
#### spend-the-matching-card: Pakai kartu kota tempatmu berada --> @actions
### [menyembuhkan] cure: Temukan obatnya
#### spend-five-cards-of-one-colour-a: Pakai lima kartu sewarna di pusat riset. Empat obat berarti menang --> @actions
## draw: Gambarlah dua kartu pemain
### epidemic: Menggambar epidemi?
#### [Ya] resolve-the-epidemic: Atasi epidemi ini --> @infect
#### [TIDAK] continue: Melanjutkan --> @infect
## infect: Menginfeksi kota
note => Buka kartu dari atas tumpukan infeksi sebanyak tingkat infeksi.
### ending: Wabah kedelapan, atau kartu atau kubus habis?
#### [Ya] the-game-ends: Permainan berakhir --> @end
#### [TIDAK] next-player: Pemain berikutnya --> @turn
## end: Permainan selesai

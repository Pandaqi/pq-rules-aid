---
title: Catan
format: headings
start: turn
theme: pandaqi
direction: down
slug: catan-turn-markdown
players: 3-4
time: 60-90
complexity: medium
tags: dagang, dadu, bangun
source: "https://www.catan.com/board-games"
cover: "https://cf.geekdo-images.com/0XODRpReiZBFUffEcqT5-Q__itemrep@2x/img/81lS9PRn2JwyE4br1l7Z5fgSyFo=/fit-in/492x600/filters:strip_icc()/pic9156909.png"
---

# turn: Apa yang ingin kamu lakukan pada giliranmu?
## roll: Gulung dadu
### seven: Meluncurkan angka 7?
#### [Ya] discard-move-the-robber-steal: Buang, pindahkan perampok, curi --> @actions
#### [TIDAK] produce-resources: Menghasilkan sumber daya --> @actions
## actions: Apa yang ingin kamu lakukan sekarang?
note => Sejumlah tindakan apa pun, dalam urutan apa pun. Satu kartu pengembangan per giliran.
### build: Membangun
#### pay-the-cost-and-place: Bayar biaya dan tempatnya --> @actions
### trade: Berdagang
#### swap-cards-with-players-or-the-b: Tukar kartu dengan pemain atau bank --> @actions
### card: Mainkan kartu pengembangan
#### resolve-the-card: Selesaikan kartunya --> @actions
### stop: Berhenti bertindak
[Selesai] --> @end
## end: Akhiri giliran
[Pemain berikutnya] --> @turn

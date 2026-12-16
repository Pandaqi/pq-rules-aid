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
tags: ticaret, zar, inşa
source: "https://www.catan.com/board-games"
cover: "https://cf.geekdo-images.com/0XODRpReiZBFUffEcqT5-Q__itemrep@2x/img/81lS9PRn2JwyE4br1l7Z5fgSyFo=/fit-in/492x600/filters:strip_icc()/pic9156909.png"
---

# turn: Sıra sana geldiğinde ne yapmak istiyorsun?
## roll: Zarları yuvarla
### seven: 7 mi attın?
#### [Evet] discard-move-the-robber-steal: Atın, soyguncuyu hareket ettirin, çalın --> @actions
#### [HAYIR] produce-resources: Kaynak üretin --> @actions
## actions: Şimdi ne yapmak istiyorsun?
note => Herhangi bir sayıda, herhangi bir sırada eylem. Tur başına bir geliştirme kartı.
### build: İnşa etmek
#### pay-the-cost-and-place: Maliyeti ve yeri ödeyin --> @actions
### trade: Ticaret
#### swap-cards-with-players-or-the-b: Kartları oyuncularla veya bankayla değiştirin --> @actions
### card: Geliştirme kartı oyna
#### resolve-the-card: Kartı çöz --> @actions
### stop: Oyunculuğu bırak
[Tamamlamak] --> @end
## end: end
[Sonraki oyuncu] --> @turn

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
tags: iş birlikçi, hastalık, eylemler
source: "https://www.zmangames.com/en/games/pandemic/"
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: Sıranı al
## actions: Dört eylem gerçekleştirin
--> @draw
### [taşınmak] move: Taşınmak
#### move-to-an-adjacent-city-or-play: Bitişik bir şehre gidin veya bir kart oynayın --> @actions
### [davranmak] treat: Hastalığı tedavi et
#### remove-one-cube-from-the-city: Şehirden bir küpü çıkarın --> @actions
### [paylaşmak] share: Bilgiyi paylaşın
#### give-or-take-a-matching-card: Eşleşen bir kart verin veya alın --> @actions
### [inşa etmek] build: Bir araştırma istasyonu inşa edin
#### spend-the-matching-card: Bulunduğun şehrin kartını harca --> @actions
### [tedavi] cure: Bir tedavi keşfedin
#### spend-five-cards-of-one-colour-a: Araştırma merkezinde aynı renkten beş kart harca. Dört tedavi kazandırır --> @actions
## draw: İki oyuncu kartı çizin
### epidemic: Bir salgın mı çizeceksiniz?
#### [Evet] resolve-the-epidemic: Salgını çözmek --> @infect
#### [HAYIR] continue: Devam etmek --> @infect
## infect: Şehirleri enfekte et
note => Enfeksiyon destesinin üstünden enfeksiyon oranı kadar kart aç.
### ending: Sekizinci salgın mı, kart ya da küp bitti mi?
#### [Evet] the-game-ends: Oyun biter --> @end
#### [HAYIR] next-player: Sonraki oyuncu --> @turn
## end: Oyun bitti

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
tags: motor, mücevherler, set toplama
source: "https://www.spacecowboys.fr/splendor"
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
---

# turn: Sıranı al
## action: Bir eylem seçin
### [almak] take: Jeton al
#### three-different-colours-or-two-o: Üç farklı renk veya dört renkten birinden ikisi --> @check
### [satın almak] buy: Geliştirme kartı satın alın
#### [ödeyebilirim] pay-its-cost-and-place-it: Bedelini öde ve yerleştir --> @check
#### [ödeyemiyorum] choose-another-action: Başka bir eylem seçin --> @turn
### [rezerv] reserve: Kart rezerve et
#### take-one-gold-token-too: Bir de altın jeton al --> @check
## check: Sıra biter. Koşulu tutan soylu seni ziyaret eder
### limit: Ondan fazla jeton mu?
#### [Evet] return-the-extra-tokens: Ekstra jetonları iade edin --> @points
#### [HAYIR] keep-your-tokens: Jetonlarınızı saklayın --> @points
### points: 15 puanın var mı?
#### [Evet] finish-the-round-then-highest-sc: Turu tamamlayın, ardından en yüksek puana sahip olan kazanır --> @final
#### [HAYIR] the-next-player-takes-a-turn: Bir sonraki oyuncu bir sıra alır --> @turn
## final: Oyun bitti

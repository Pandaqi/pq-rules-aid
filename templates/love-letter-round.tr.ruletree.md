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
tags: blöf, çıkarım, kartlar
source: "https://www.zmangames.com/en/games/love-letter/"
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
---

# turn: Sıranı al
## draw: Bir kart çek
### hand: İki kart tutuyorsun
#### choose-one-to-play: Oynamak için birini seçin --> @play
## play: Bir kart oyna
### [koruma] guard: Bir karakter tahmin et
#### [doğru] that-player-is-out --> @end
#### [yanlış] nothing-happens: Hiçbir şey olmuyor --> @end
### [diğer] other: Kartı çöz
#### apply-its-effect: Etkisini uygula --> @end
## end: Turu kontrol edin
### over: Bir oyuncu kaldı mı yoksa deste boş mu?
#### [Evet] the-last-player-or-highest-card: Son oyuncu veya en yüksek kart turu kazanır --> @next
#### [HAYIR] next-player: Sonraki oyuncu --> @turn
## next: Sonraki tur
[Tekrar anlaşma] --> @turn

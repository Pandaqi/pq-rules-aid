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
tags: trenler, set toplama, rotalar
source: "https://www.daysofwonder.com/tickettoride/"
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: Sıranı al
## choose: Bir eylem seçin
### [çizmek] draw: Tren kartlarını çizin
#### take-two-cards-or-one-face-up: İki kart çek. Açık lokomotif ikisi yerine geçer --> @turn
### [iddia] claim: Bir rota talep edin
#### [ödeyebilirim] play-the-matching-cards: Eşleşen kartları oynayın --> @scored
#### [ödeyemiyorum] not-enough-cards: Yeterli kart yok --> @turn
### [biletler] tickets: Hedef biletlerini çizin
#### keep-at-least-one: En az birini saklayın --> @turn
## scored: Rotayı puanlayın
note => Şimdi puanlarını toplayın ve kartları atın.
### ending: İki ya da daha az tren mi kaldı?
#### [Evet] finish-the-round: Turu bitir --> @final
#### [HAYIR] next-player: Sonraki oyuncu --> @turn
#### final: Herkes son bir dönüş hakkına sahiptir
[Son dönüş] --> @turn

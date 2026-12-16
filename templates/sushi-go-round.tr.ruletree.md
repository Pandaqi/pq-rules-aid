---
title: Sushi Go
format: headings
start: turn
theme: pandaqi
direction: right
slug: sushi-go-round
players: 2-5
time: 20
complexity: light
tags: seçim, aile, kartlar
source: "https://www.gamewright.com/sushi-go/"
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: Bir kart seç
## keep: Sakla
### place-it-face-up: Yüzü yukarı bakacak şekilde yerleştirin --> @pass
## pass: Elini geç
### round: Bu son kart mıydı?
#### [Evet] score-the-round: Turu puanla --> @score
#### [HAYIR] pick-from-the-new-hand: Yeni elden seçim yapın --> @turn
## score: Turu puanla
note => Artık her kart puan kazanıyor. Nigiri, maki, tempura, sashimi ve köftelerin hepsi sayılır.
### sets: Setlerinizi sayın
#### add-up-nigiri-maki-tempura-sashi: Nigiri, maki, tempura, sashimi ve köfteleri ekleyin --> @ending
### ending: Bu üçüncü tur mu?
#### [Evet] also-count-the-pudding: Ayrıca pudingi de say --> @end
#### [HAYIR] deal-a-new-round: Yeni bir tur dağıt --> @turn
## end: Oyun bitti

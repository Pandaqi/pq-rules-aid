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
tags: chọn bài, gia đình, thẻ bài
source: "https://www.gamewright.com/sushi-go/"
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: Chọn một thẻ
## keep: Giữ nó
### place-it-face-up: Đặt nó ngửa lên --> @pass
## pass: Đưa tay
### round: Đó có phải là tấm thẻ cuối cùng?
#### [Đúng] score-the-round: Ghi điểm vòng đấu --> @score
#### [KHÔNG] pick-from-the-new-hand: Chọn từ bàn tay mới --> @turn
## score: Ghi điểm vòng đấu
note => Bây giờ mọi thẻ đều ghi điểm. Nigiri, maki, tempura, sashimi và bánh bao đều được tính.
### sets: Đếm bộ của bạn
#### add-up-nigiri-maki-tempura-sashi: Thêm nigiri, maki, tempura, sashimi và bánh bao --> @ending
### ending: Đây có phải là vòng thứ ba?
#### [Đúng] also-count-the-pudding: Cũng đếm bánh pudding --> @end
#### [KHÔNG] deal-a-new-round: Giải quyết một vòng mới --> @turn
## end: Trò chơi kết thúc

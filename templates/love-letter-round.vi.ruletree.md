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
tags: đánh lừa, suy luận, thẻ bài
source: "https://www.zmangames.com/en/games/love-letter/"
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
---

# turn: Đến lượt bạn
## draw: Rút một thẻ
### hand: Bạn cầm hai tấm thẻ
#### choose-one-to-play: Chọn một để chơi --> @play
## play: Chơi một thẻ
### [canh gác] guard: Đoán một nhân vật
#### [Chính xác] that-player-is-out: Cầu thủ đó đã ra ngoài --> @end
#### [sai] nothing-happens: Không có gì xảy ra --> @end
### [khác] other: Giải quyết thẻ
#### apply-its-effect: Áp dụng hiệu ứng của nó --> @end
## end: Kiểm tra vòng
### over: Một người chơi còn lại, hay bộ bài trống?
#### [Đúng] the-last-player-or-highest-card: Người chơi cuối cùng hoặc lá bài cao nhất sẽ thắng vòng đấu --> @next
#### [KHÔNG] next-player: Người chơi tiếp theo --> @turn
## next: Vòng tiếp theo
[Giao dịch lại] --> @turn

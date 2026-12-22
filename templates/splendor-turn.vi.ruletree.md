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
tags: động cơ, đá quý, thu thập bộ
source: "https://www.spacecowboys.fr/splendor"
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
---

# turn: Đến lượt bạn
## action: Chọn một hành động
### [lấy] take: Lấy token
#### three-different-colours-or-two-o: Ba màu khác nhau, hoặc hai màu trong một chồng bốn màu --> @check
### [mua] buy: Mua thẻ phát triển
#### [có thể trả tiền] pay-its-cost-and-place-it: Trả giá và đặt nó --> @check
#### [không thể trả tiền] choose-another-action: Chọn hành động khác --> @turn
### [dự trữ] reserve: Đặt trước một thẻ
#### take-one-gold-token-too: Lấy luôn một token vàng --> @check
## check: Hết lượt. Quý tộc phù hợp sẽ ghé thăm
### limit: Hơn mười mã thông báo?
#### [Đúng] return-the-extra-tokens: Trả lại token bổ sung --> @points
#### [KHÔNG] keep-your-tokens: Giữ token của bạn --> @points
### points: Bạn có 15 điểm không?
#### [Đúng] finish-the-round-then-highest-sc: Kết thúc vòng đấu, điểm cao nhất sẽ thắng --> @final
#### [KHÔNG] the-next-player-takes-a-turn: Người chơi tiếp theo sẽ lần lượt --> @turn
## final: Trò chơi kết thúc

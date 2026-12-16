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
tags: giao thương, xúc xắc, xây dựng
source: "https://www.catan.com/board-games"
cover: "https://cf.geekdo-images.com/0XODRpReiZBFUffEcqT5-Q__itemrep@2x/img/81lS9PRn2JwyE4br1l7Z5fgSyFo=/fit-in/492x600/filters:strip_icc()/pic9156909.png"
---

# turn: Bạn muốn làm gì trong lượt của mình?
## roll: Đổ xúc xắc
### seven: Cán được số 7?
#### [Đúng] discard-move-the-robber-steal: Vứt bỏ, di chuyển kẻ cướp, ăn trộm --> @actions
#### [KHÔNG] produce-resources: Sản xuất tài nguyên --> @actions
## actions: Bạn muốn làm gì bây giờ?
note => Bất kỳ số lượng hành động, theo bất kỳ thứ tự nào. Một thẻ phát triển mỗi lượt.
### build: Xây dựng
#### pay-the-cost-and-place: Thanh toán chi phí và địa điểm --> @actions
### trade: Buôn bán
#### swap-cards-with-players-or-the-b: Trao đổi thẻ với người chơi hoặc ngân hàng --> @actions
### card: Chơi thẻ phát triển
#### resolve-the-card: Giải quyết thẻ --> @actions
### stop: Dừng hành động
[Xong] --> @end
## end: Kết thúc lượt
[Người chơi tiếp theo] --> @turn

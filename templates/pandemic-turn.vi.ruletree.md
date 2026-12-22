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
tags: hợp tác, dịch bệnh, hành động
source: "https://www.zmangames.com/en/games/pandemic/"
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: Đến lượt bạn
## actions: Thực hiện bốn hành động
--> @draw
### [di chuyển] move: Di chuyển
#### move-to-an-adjacent-city-or-play: Di chuyển đến thành phố lân cận hoặc chơi bài --> @actions
### [đối xử] treat: Điều trị bệnh
#### remove-one-cube-from-the-city: Loại bỏ một khối khỏi thành phố --> @actions
### [chia sẻ] share: Chia sẻ kiến ​​thức
#### give-or-take-a-matching-card: Đưa hoặc nhận thẻ phù hợp --> @actions
### [xây dựng] build: Xây dựng trạm nghiên cứu
#### spend-the-matching-card: Bỏ lá bài của thành phố bạn đang đứng --> @actions
### [sự chữa bệnh] cure: Khám phá cách chữa trị
#### spend-five-cards-of-one-colour-a: Bỏ năm lá cùng màu tại trạm nghiên cứu. Đủ bốn thuốc là thắng --> @actions
## draw: Rút hai thẻ người chơi
### epidemic: Vẽ một bệnh dịch?
#### [Đúng] resolve-the-epidemic: Giải quyết dịch bệnh --> @infect
#### [KHÔNG] continue: Tiếp tục --> @infect
## infect: Lây nhiễm các thành phố
note => Lật từ đỉnh chồng lây nhiễm số lá bằng tốc độ lây nhiễm.
### ending: Bùng phát lần tám, hoặc hết bài hay khối?
#### [Đúng] the-game-ends: Trò chơi kết thúc --> @end
#### [KHÔNG] next-player: Người chơi tiếp theo --> @turn
## end: Trò chơi kết thúc

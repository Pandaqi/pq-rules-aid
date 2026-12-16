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
#### spend-the-matching-card: Chi tiêu thẻ phù hợp --> @actions
### [sự chữa bệnh] cure: Khám phá cách chữa trị
#### spend-five-cards-of-one-colour-a: Dành năm thẻ cùng màu tại trạm nghiên cứu --> @actions
## draw: Rút hai thẻ người chơi
### epidemic: Vẽ một bệnh dịch?
#### [Đúng] resolve-the-epidemic: Giải quyết dịch bệnh --> @infect
#### [KHÔNG] continue: Tiếp tục --> @infect
## infect: Lây nhiễm các thành phố
note => Lật thẻ dưới cùng của bộ bài lây nhiễm và thêm các hình khối.
### ending: Bùng phát hay không còn quân bài?
#### [Đúng] the-game-ends: Trò chơi kết thúc --> @end
#### [KHÔNG] next-player: Người chơi tiếp theo --> @turn
## end: Trò chơi kết thúc

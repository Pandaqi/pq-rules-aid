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
tags: tàu hỏa, thu thập bộ, tuyến đường
source: "https://www.daysofwonder.com/tickettoride/"
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: Đến lượt bạn
## choose: Chọn một hành động
### [vẽ tranh] draw: Vẽ thẻ tàu hỏa
#### take-two-cards-or-one-face-up: Lấy hai lá. Đầu máy lật ngửa tính là cả hai --> @turn
### [khẳng định] claim: Yêu cầu một tuyến đường
#### [có thể trả tiền] play-the-matching-cards: Chơi các thẻ phù hợp --> @scored
#### [không thể trả tiền] not-enough-cards: Không đủ thẻ --> @turn
### [vé] tickets: Rút vé điểm đến
#### keep-at-least-one: Giữ ít nhất một --> @turn
## scored: Điểm lộ trình
note => Ghi điểm ngay bây giờ và loại bỏ các thẻ.
### ending: Còn hai chuyến tàu trở xuống?
#### [Đúng] finish-the-round: Kết thúc vòng đấu --> @final
#### [KHÔNG] next-player: Người chơi tiếp theo --> @turn
#### final: Mọi người đều có một lượt cuối cùng
[Lượt cuối cùng] --> @turn

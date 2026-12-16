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
tags: 火车, 收集套组, 路线
source: "https://www.daysofwonder.com/tickettoride/"
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: 轮到你了
## choose: 选择一项行动
### [画] draw: 绘制火车卡
#### take-two-cards-or-one-face-up: 拿两张牌，或者一张面朝上的牌 --> @turn
### [宣称] claim: 声明路线
#### [可以支付] play-the-matching-cards: 玩匹配的牌 --> @scored
#### [无法付款] not-enough-cards: 卡牌不够 --> @turn
### [门票] tickets: 抽取目的地门票
#### keep-at-least-one: 至少保留一个 --> @turn
## scored: 为路线评分
note => 现在得分并丢弃卡片。
### ending: 还剩下两趟或更少的火车？
kind => decision
#### [是的] finish-the-round: 完成回合 --> @final
#### [不] next-player: 下一位玩家 --> @turn
#### final: 每个人都有最后一次机会
[最后一回合] --> @turn

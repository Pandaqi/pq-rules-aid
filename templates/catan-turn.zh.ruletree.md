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
tags: 交易, 骰子, 建造
source: "https://www.catan.com/board-games"
cover: "https://cf.geekdo-images.com/0XODRpReiZBFUffEcqT5-Q__itemrep@2x/img/81lS9PRn2JwyE4br1l7Z5fgSyFo=/fit-in/492x600/filters:strip_icc()/pic9156909.png"
---

# turn: 轮到你想做什么？
kind => decision
## roll: 掷骰子
### seven: 掷出 7 分？
kind => decision
#### [是的] discard-move-the-robber-steal: 丢弃、移动强盗、偷窃 --> @actions
#### [不] produce-resources: 生产资源 --> @actions
## actions: 你现在想做什么？
note => 任意数量、任意顺序的操作。每回合一张发展卡。
kind => decision
### build: 建造
#### pay-the-cost-and-place: 支付费用和地点 --> @actions
### trade: 贸易
#### swap-cards-with-players-or-the-b: 与玩家或银行交换卡 --> @actions
### card: 打一张发展牌
#### resolve-the-card: 解决卡 --> @actions
### stop: 停止表演
[完毕] --> @end
## end: 结束回合
[下一位玩家] --> @turn

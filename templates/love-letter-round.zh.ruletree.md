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
tags: 虚张声势, 推理, 卡牌
source: "https://www.zmangames.com/en/games/love-letter/"
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
---

# turn: 轮到你了
## draw: 抽一张牌
### hand: 你持有两张卡
#### choose-one-to-play: 选择一个来玩 --> @play
## play: 玩一张牌
### [警卫] guard: 猜一个人物
#### [正确的] that-player-is-out: 那个球员已经出局了 --> @end
#### [错误的] nothing-happens: 什么也没发生 --> @end
### [其他] other: 解决卡
#### apply-its-effect: 应用它的效果 --> @end
## end: 检查回合
### over: 只剩下一名玩家，或者牌组已空？
kind => decision
#### [是的] the-last-player-or-highest-card: 最后一名玩家或最大的牌赢得该轮 --> @next
#### [不] next-player: 下一位玩家 --> @turn
## next: 下一轮
[再次成交] --> @turn

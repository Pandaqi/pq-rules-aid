---
title: Wingspan
format: headings
start: turn
theme: pandaqi
direction: down
slug: wingspan-turn-markdown
players: 1-5
time: 40-70
complexity: medium
tags: 鸟类, 引擎, 骰子
source: "https://stonemaiergames.com/games/wingspan/"
cover: "https://cf.geekdo-images.com/yLZJCVLlIx4c7eJEWUNJ7w__itemrep@2x/img/veohwKEtFpERbDq7xGMggHqLKX8=/fit-in/492x600/filters:strip_icc()/pic4458123.jpg"
---

# turn: 这个回合你想做什么？
kind => decision
## played: 玩一只鸟
note => 支付其费用并将其放置在栖息地中。
### resolve-its-brown-power: 解析其棕色力量 --> @end
## food: 获得食物
note => 从喂鸟器上拿一个模具。
### resolve-the-brown-powers-in-that: 解决该栖息地行中的棕色力量 --> @end
## eggs: 产卵
note => 从一排栖息地取出鸡蛋。
### resolve-the-brown-powers-in-th-2: 解决该行中的棕色幂 --> @end
## draw: 抽卡
note => 取出三张面朝上的牌中的一张，或从牌堆中取出两张。
### resolve-the-brown-powers-in-th-3: 解决该行中的棕色幂 --> @end
## end: 结束你的回合
[下一位玩家] --> @turn

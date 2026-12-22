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
tags: 合作, 疾病, 行动
source: "https://www.zmangames.com/en/games/pandemic/"
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: 轮到你了
## actions: 做四个动作
--> @draw
### [移动] move: 移动
#### move-to-an-adjacent-city-or-play: 移动到邻近城市或打牌 --> @actions
### [对待] treat: 治疗疾病
#### remove-one-cube-from-the-city: 从城市中移除一个立方体 --> @actions
### [分享] share: 分享知识
#### give-or-take-a-matching-card: 给予或拿走一张匹配的卡片 --> @actions
### [建造] build: 建立研究站
#### spend-the-matching-card: 弃掉你所在城市的牌 --> @actions
### [治愈] cure: 发现治疗方法
#### spend-five-cards-of-one-colour-a: 在研究所弃五张同色牌。研出四种解药即胜利 --> @actions
## draw: 抽两张玩家卡
### epidemic: 画流行病？
kind => decision
#### [是的] resolve-the-epidemic: 解决疫情 --> @infect
#### [不] continue: 继续 --> @infect
## infect: 感染城市
note => 从感染牌堆顶翻开等于感染率的牌。
### ending: 第八次爆发，或牌或方块用尽？
kind => decision
#### [是的] the-game-ends: 比赛结束 --> @end
#### [不] next-player: 下一位玩家 --> @turn
## end: 游戏结束

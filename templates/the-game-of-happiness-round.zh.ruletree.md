---
title: The Game of Happiness
format: headings
start: turn
theme: pandaqi
direction: down
slug: the-game-of-happiness-round
players: 2-8
time: 45
complexity: light
tags: 合作, 排名, 派对
source: "https://pandaqi.com/the-game-of-happiness/"
cover: "https://pandaqi.com/the-game-of-happiness/assets/the-game-of-happiness-header.webp"
---

# turn: 轮到你了
## rank: 五级赛事
### hand: 您将获得五张活动卡
#### order-them-from-least-to-most-ha: 从最不开心到最开心的顺序排列 --> @guess
## guess: 猜一下排名
### [所有五个] allfive: 五人全部就位
#### score-10-points: 得分10分 --> @end
### [四] four: 四人就位
#### score-4-points: 得分4分 --> @end
### [三个或更少] rest: 三个或更少到位
#### score-1-point-per-correct-card: 每张正确的卡片得 1 分 --> @end
## end: 回合结束
### more: 剩下的球员还多吗？
kind => decision
#### [是的] pass-the-deck: 通过甲板 --> @turn
#### [不] add-the-table-s-points: 添加表的点 --> @finish
## finish: 添加表的点

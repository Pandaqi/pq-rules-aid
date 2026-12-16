---
title: Sushi Go
format: headings
start: turn
theme: pandaqi
direction: right
slug: sushi-go-round
players: 2-5
time: 20
complexity: light
tags: 轮抽, 家庭, 卡牌
source: "https://www.gamewright.com/sushi-go/"
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: 选择一张卡
## keep: 保留它
### place-it-face-up: 将其正面朝上放置 --> @pass
## pass: 递过手
### round: 那是最后一张牌吗？
kind => decision
#### [是的] score-the-round: 本轮得分 --> @score
#### [不] pick-from-the-new-hand: 从新手手上挑选 --> @turn
## score: 本轮得分
note => 现在每张牌都会得分。握寿司、卷寿司、天妇罗、生鱼片和饺子都算在内。
### sets: 数一下你的组数
#### add-up-nigiri-maki-tempura-sashi: 添加握寿司、寿司卷、天妇罗、生鱼片和饺子 --> @ending
### ending: 这是第三轮吗？
kind => decision
#### [是的] also-count-the-pudding: 还算布丁 --> @end
#### [不] deal-a-new-round: 进行新一轮交易 --> @turn
## end: 游戏结束

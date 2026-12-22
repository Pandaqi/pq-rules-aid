---
title: Splendor
format: headings
start: turn
theme: pandaqi
direction: down
slug: splendor-turn
players: 2-4
time: 30
complexity: light
tags: 引擎, 宝石, 收集套组
source: "https://www.spacecowboys.fr/splendor"
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
---

# turn: 轮到你了
## action: 选择一项行动
### [拿] take: 拿走代币
#### three-different-colours-or-two-o: 三种不同颜色，或一堆四种颜色中的两种 --> @check
### [买] buy: 购买开发卡
#### [可以支付] pay-its-cost-and-place-it: 支付其成本并放置它 --> @check
#### [无法付款] choose-another-action: 选择另一个动作 --> @turn
### [预订] reserve: 预约卡
#### take-one-gold-token-too: 也拿走一枚金币 --> @check
## check: 结束回合。满足条件的贵族来访
### limit: 十多个令牌？
kind => decision
#### [是的] return-the-extra-tokens: 返回额外的令牌 --> @points
#### [不] keep-your-tokens: 保留您的代币 --> @points
### points: 你有15分吗？
kind => decision
#### [是的] finish-the-round-then-highest-sc: 完成回合，得分最高者获胜 --> @final
#### [不] the-next-player-takes-a-turn: 下一位玩家轮流进行 --> @turn
## final: 游戏结束

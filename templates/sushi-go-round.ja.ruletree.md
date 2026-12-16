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
tags: ドラフト, 家族, カード
source: "https://www.gamewright.com/sushi-go/"
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: カードを1枚選ぶ
## keep: そのままにしておいてください
### place-it-face-up: 表向きに置きます --> @pass
## pass: 手を渡す
### round: あれが最後のカードだったのか？
kind => decision
#### [はい] score-the-round: ラウンドを得点する --> @score
#### [いいえ] pick-from-the-new-hand: 新しい手から選ぶ --> @turn
## score: ラウンドを得点する
note => すべてのカードが得点するようになりました。にぎり、巻き、天ぷら、刺身、餃子などすべてが重要です。
### sets: セットを数える
#### add-up-nigiri-maki-tempura-sashi: にぎり、巻き、天ぷら、刺身、餃子を追加 --> @ending
### ending: これで3回戦目かな？
kind => decision
#### [はい] also-count-the-pudding: プリンも数えてください --> @end
#### [いいえ] deal-a-new-round: 新しいラウンドを扱う --> @turn
## end: ゲームオーバー

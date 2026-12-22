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
tags: エンジン, 宝石, セット集め
source: "https://www.spacecowboys.fr/splendor"
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
---

# turn: 順番を決めてください
## action: アクションを 1 つ選択してください
### [取る] take: トークンを取得する
#### three-different-colours-or-two-o: 3 つの異なる色、または 4 つの色の山から 1 つのうち 2 つ --> @check
### [買う] buy: 開発カードを購入する
#### [支払うことができます] pay-its-cost-and-place-it: コストを支払って配置する --> @check
#### [支払えない] choose-another-action: 別のアクションを選択してください --> @turn
### [予約する] reserve: カードを予約する
#### take-one-gold-token-too: ゴールドトークンも1つ受け取ります --> @check
## check: 手番終了。条件を満たした貴族が訪れる
### limit: トークンは 10 個以上ですか?
#### [はい] return-the-extra-tokens: 余分なトークンを返却する --> @points
#### [いいえ] keep-your-tokens: トークンを保管しておいてください --> @points
### points: 15点ありますか？
kind => decision
#### [はい] finish-the-round-then-highest-sc: ラウンドを終了すると、最も高いスコアが勝ちとなります --> @final
#### [いいえ] the-next-player-takes-a-turn: 次のプレイヤーが順番を引きます --> @turn
## final: ゲームオーバー

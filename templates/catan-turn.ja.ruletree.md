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
tags: 交易, ダイス, 建設
source: "https://www.catan.com/board-games"
cover: "https://cf.geekdo-images.com/0XODRpReiZBFUffEcqT5-Q__itemrep@2x/img/81lS9PRn2JwyE4br1l7Z5fgSyFo=/fit-in/492x600/filters:strip_icc()/pic9156909.png"
---

# turn: 自分の番になったら何をしたいですか？
kind => decision
## roll: サイコロを転がす
### seven: 7が出ましたか?
#### [はい] discard-move-the-robber-steal: 捨てる、強盗を動かす、盗む --> @actions
#### [いいえ] produce-resources: 資源を生産する --> @actions
## actions: 今何をしたいですか？
note => 任意の数のアクションを任意の順序で実行できます。開発カードはターンごとに 1 枚ずつ。
kind => decision
### build: 建てる
#### pay-the-cost-and-place: 費用と場所を支払う --> @actions
### trade: 貿易
#### swap-cards-with-players-or-the-b: プレイヤーまたは銀行とカードを交換する --> @actions
### card: 開発カードをプレイする
#### resolve-the-card: カードを解決する --> @actions
### stop: 演技をやめる
[終わり] --> @end
## end: ターンを終了する
[次のプレイヤー] --> @turn

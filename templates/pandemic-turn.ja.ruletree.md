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
tags: 協力, 病気, アクション
source: "https://www.zmangames.com/en/games/pandemic/"
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: 順番を決めてください
## actions: 4つのアクションを実行します
--> @draw
### [動く] move: 動く
#### move-to-an-adjacent-city-or-play: 隣接する都市に移動するか、カードをプレイします --> @actions
### [扱う] treat: 病気を治療する
#### remove-one-cube-from-the-city: 街からキューブを 1 つ取り除く --> @actions
### [共有] share: 知識を共有する
#### give-or-take-a-matching-card: 同じカードを渡すか受け取る --> @actions
### [建てる] build: 研究ステーションを建設する
#### spend-the-matching-card: 一致するカードを使う --> @actions
### [治す] cure: 治療法を発見する
#### spend-five-cards-of-one-colour-a: 研究ステーションで 1 色のカードを 5 枚使う --> @actions
## draw: 選手カードを2枚引く
### epidemic: 疫病を描く？
kind => decision
#### [はい] resolve-the-epidemic: 疫病を解決する --> @infect
#### [いいえ] continue: 続く --> @infect
## infect: 都市に感染する
note => 感染デッキの一番下のカードを裏返し、キューブを追加します。
### ending: アウトブレイクかカードが残っていないのか？
kind => decision
#### [はい] the-game-ends: ゲームが終了します --> @end
#### [いいえ] next-player: 次のプレイヤー --> @turn
## end: ゲームオーバー

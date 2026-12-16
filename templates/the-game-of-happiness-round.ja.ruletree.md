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
tags: 協力, 順位, パーティー
source: "https://pandaqi.com/the-game-of-happiness/"
cover: "https://pandaqi.com/the-game-of-happiness/assets/the-game-of-happiness-header.webp"
---

# turn: 順番を決めてください
## rank: ランク5のイベント
### hand: イベントカードが5枚もらえる
#### order-them-from-least-to-most-ha: 満足度が低いものから順に並べる --> @guess
## guess: ランキングを予想してみよう
### [5つすべて] allfive: 5つすべてが所定の位置にあります
#### score-10-points: 10 ポイントを獲得する --> @end
### [4] four: 所定の位置に 4 つ
#### score-4-points: 4 ポイント獲得 --> @end
### [3つ以下] rest: 設置されているのは 3 つ以下
#### score-1-point-per-correct-card: 正しいカードごとに 1 ポイントを獲得します --> @end
## end: ターンの終了
### more: さらにプレイヤーが残っていますか？
kind => decision
#### [はい] pass-the-deck: デッキを通過 --> @turn
#### [いいえ] add-the-table-s-points: テーブルのポイントを追加します --> @finish
## finish: テーブルのポイントを追加します

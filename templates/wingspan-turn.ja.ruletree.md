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
tags: 鳥, エンジン, ダイス
source: "https://stonemaiergames.com/games/wingspan/"
cover: "https://cf.geekdo-images.com/yLZJCVLlIx4c7eJEWUNJ7w__itemrep@2x/img/veohwKEtFpERbDq7xGMggHqLKX8=/fit-in/492x600/filters:strip_icc()/pic4458123.jpg"
---

# turn: このターンで何をしたいですか？
kind => decision
## played: 鳥を演じる
note => コストを支払って生息地に置きます。
### resolve-its-brown-power: 茶色のパワーを解決する --> @end
## food: 食べ物を得る
note => 鳥の餌箱からサイコロを取り出します。
### resolve-the-brown-powers-in-that: その生息地の列の茶色のパワーを解決する --> @end
## eggs: 卵を産む
note => 1つの生息地の列から卵を取り出します。
### resolve-the-brown-powers-in-th-2: その列の茶色のパワーを解決する --> @end
## draw: カードを引く
note => 表向きの 3 枚のカードのうち 1 枚、または山札から 2 枚を取り出します。
### resolve-the-brown-powers-in-th-3: その列の茶色のパワーを解決する --> @end
## end: ターンを終了する
[次のプレイヤー] --> @turn

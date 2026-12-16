---
title: Love Letter
format: headings
start: turn
theme: pandaqi
direction: down
slug: love-letter-round
players: 2-4
time: 20
complexity: light
tags: ブラフ, 推理, カード
source: "https://www.zmangames.com/en/games/love-letter/"
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
---

# turn: 順番を決めてください
## draw: カードを1枚引く
### hand: あなたは2枚のカードを持っています
#### choose-one-to-play: プレイするものを選択してください --> @play
## play: カードを 1 枚プレイする
### [ガード] guard: キャラクターを推測する
#### [正しい] that-player-is-out: あの選手はアウトだ --> @end
#### [間違っている] nothing-happens: 何も起こらない --> @end
### [他の] other: カードを解決する
#### apply-its-effect: その効果を適用する --> @end
## end: ラウンドを確認する
### over: プレイヤーが 1 人残っていますか、それともデッキが空ですか?
#### [はい] the-last-player-or-highest-card: 最後のプレイヤーまたは最も高いカードがラウンドに勝ちます --> @next
#### [いいえ] next-player: 次のプレイヤー --> @turn
## next: 次のラウンド
[もう一度取引する] --> @turn

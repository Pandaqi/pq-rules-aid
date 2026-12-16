---
title: Ticket to Ride
format: headings
start: turn
theme: pandaqi
direction: right
slug: ticket-to-ride-turn
players: 2-5
time: 30-60
complexity: light
tags: 列車, セット集め, ルート
source: "https://www.daysofwonder.com/tickettoride/"
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: 順番を決めてください
## choose: アクションを 1 つ選択してください
### [描く] draw: 電車カードを引く
#### take-two-cards-or-one-face-up: カードを 2 枚、または 1 枚を表向きに取ります --> @turn
### [請求] claim: ルートを主張する
#### [支払うことができます] play-the-matching-cards: 一致するカードをプレイします --> @scored
#### [支払えない] not-enough-cards: カードが足りません --> @turn
### [チケット] tickets: 行き先の切符を引く
#### keep-at-least-one: 少なくとも 1 つは保持してください --> @turn
## scored: ルートを採点する
note => 今すぐポイントを獲得し、カードを捨てます。
### ending: 残りの列車は 2 本以下ですか?
#### [はい] finish-the-round: ラウンドを終了する --> @final
#### [いいえ] next-player: 次のプレイヤー --> @turn
#### final: 全員に最後のターンが与えられます
[最後のターン] --> @turn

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
tags: 거래, 주사위, 건설
source: "https://www.catan.com/board-games"
cover: "https://cf.geekdo-images.com/0XODRpReiZBFUffEcqT5-Q__itemrep@2x/img/81lS9PRn2JwyE4br1l7Z5fgSyFo=/fit-in/492x600/filters:strip_icc()/pic9156909.png"
---

# turn: 당신 차례에 무엇을 하고 싶나요?
## roll: 주사위를 굴려
### seven: 7을 굴렸나요?
#### [예] discard-move-the-robber-steal: 버리고, 강도를 옮기고, 훔치고 --> @actions
#### [아니요] produce-resources: 자원 생산 --> @actions
## actions: 지금 무엇을 하고 싶나요?
note => 순서에 관계없이 원하는 수의 작업을 수행할 수 있습니다. 턴당 개발 카드 1장.
### build: 짓다
#### pay-the-cost-and-place: 비용과 장소를 지불하세요 --> @actions
### trade: 거래
#### swap-cards-with-players-or-the-b: 플레이어나 은행과 카드를 교환하세요 --> @actions
### card: 개발 카드 플레이
#### resolve-the-card: 카드 문제 해결 --> @actions
### stop: 행동을 멈추세요
[완료] --> @end
## end: 턴을 종료한다
[다음 플레이어] --> @turn

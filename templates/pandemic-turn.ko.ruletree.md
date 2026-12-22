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
tags: 협동, 질병, 행동
source: "https://www.zmangames.com/en/games/pandemic/"
cover: "https://cf.geekdo-images.com/S3ybV1LAp-8SnHIXLLjVqA__itemrep@2x/img/qnS9n-lo85ht2reXk7MsdbgeQfM=/fit-in/492x600/filters:strip_icc()/pic1534148.jpg"
---

# turn: 차례를 가져라
## actions: 네 가지 작업을 수행합니다.
--> @draw
### [이동하다] move: 이동하다
#### move-to-an-adjacent-city-or-play: 인접한 도시로 이동하거나 카드를 사용하세요 --> @actions
### [대하다] treat: 질병을 치료하다
#### remove-one-cube-from-the-city: 도시에서 큐브 하나 제거 --> @actions
### [공유하다] share: 지식 공유
#### give-or-take-a-matching-card: 어울리는 카드를 주거나 가져가세요 --> @actions
### [짓다] build: 연구 기지를 건설하세요
#### spend-the-matching-card: 현재 있는 도시의 카드를 사용 --> @actions
### [치유법] cure: 치료법을 발견하세요
#### spend-five-cards-of-one-colour-a: 연구소에서 같은 색 5장을 사용. 치료제 4개면 승리 --> @actions
## draw: 플레이어 카드 2장을 뽑습니다.
### epidemic: 전염병을 그리시겠습니까?
#### [예] resolve-the-epidemic: 전염병을 해결하다 --> @infect
#### [아니요] continue: 계속하다 --> @infect
## infect: 도시를 감염시키다
note => 감염 덱 위에서 감염률만큼 카드를 공개한다.
### ending: 8번째 확산이거나 카드나 큐브가 바닥났는가?
#### [예] the-game-ends: 게임이 종료됩니다 --> @end
#### [아니요] next-player: 다음 플레이어 --> @turn
## end: 게임 종료

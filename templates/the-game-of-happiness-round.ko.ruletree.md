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
tags: 협동, 순위, 파티
source: "https://pandaqi.com/the-game-of-happiness/"
cover: "https://pandaqi.com/the-game-of-happiness/assets/the-game-of-happiness-header.webp"
---

# turn: 차례를 가져라
## rank: 랭크 5 이벤트
### hand: 5개의 이벤트 카드를 얻습니다.
#### order-them-from-least-to-most-ha: 가장 행복한 것부터 순서대로 주문하세요 --> @guess
## guess: 순위를 맞춰보세요
### [다섯 개 모두] allfive: 5개 모두 제자리에 있음
#### score-10-points: 10점 획득 --> @end
### [네] four: 4개가 제자리에 있음
#### score-4-points: 4점 획득 --> @end
### [3개 이하] rest: 3개 이하 설치
#### score-1-point-per-correct-card: 올바른 카드당 1점을 얻습니다. --> @end
## end: 턴 종료
### more: 더 많은 플레이어가 남았나요?
#### [예] pass-the-deck: 데크를 통과하세요 --> @turn
#### [아니요] add-the-table-s-points: 테이블의 포인트 추가 --> @finish
## finish: 테이블의 포인트 추가

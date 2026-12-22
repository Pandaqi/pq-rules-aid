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
tags: 엔진, 보석, 세트 수집
source: "https://www.spacecowboys.fr/splendor"
cover: "https://cf.geekdo-images.com/vNFe4JkhKAERzi4T0Ntwpw__itemrep@2x/img/qDjpnPQ6u7oROPU9dS3c_opVIFc=/fit-in/492x600/filters:strip_icc()/pic8234167.png"
---

# turn: 차례를 가져라
## action: 하나의 작업을 선택하세요
### [가져가다] take: 토큰을 가져가세요
#### three-different-colours-or-two-o: 세 가지 색상 또는 4개 묶음에서 2개 색상 --> @check
### [구입하다] buy: 개발 카드 구매
#### [지불할 수 있다] pay-its-cost-and-place-it: 비용을 지불하고 배치하세요. --> @check
#### [지불할 수 없다] choose-another-action: 다른 작업을 선택하세요 --> @turn
### [예약하다] reserve: 카드 예약
#### take-one-gold-token-too: 금토큰도 하나 가져가세요 --> @check
## check: 차례 종료. 조건을 채운 귀족이 방문한다
### limit: 토큰이 10개 이상인가요?
#### [예] return-the-extra-tokens: 추가 토큰을 반환하세요. --> @points
#### [아니요] keep-your-tokens: 토큰을 보관하세요 --> @points
### points: 15점 있어요?
#### [예] finish-the-round-then-highest-sc: 라운드를 완료하고 가장 높은 점수가 승리합니다. --> @final
#### [아니요] the-next-player-takes-a-turn: 다음 플레이어가 차례를 맡습니다. --> @turn
## final: 게임 종료

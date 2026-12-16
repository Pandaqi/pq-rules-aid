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
tags: 기차, 세트 수집, 경로
source: "https://www.daysofwonder.com/tickettoride/"
cover: "https://cf.geekdo-images.com/kdWYkW-7AqG63HhqPL6ekA__itemrep@2x/img/nAI08lHzxwXX2mVrNcBms4FEO_o=/fit-in/492x600/filters:strip_icc()/pic8937637.jpg"
---

# turn: 차례를 가져라
## choose: 하나의 작업을 선택하세요
### [그리다] draw: 기차 카드 뽑기
#### take-two-cards-or-one-face-up: 두 장의 카드를 가져오거나 한 장을 앞면으로 가져옵니다. --> @turn
### [주장하다] claim: 경로 신청
#### [지불할 수 있다] play-the-matching-cards: 일치하는 카드를 재생 --> @scored
#### [지불할 수 없다] not-enough-cards: 카드가 충분하지 않습니다. --> @turn
### [티켓] tickets: 목적지 티켓 추첨
#### keep-at-least-one: 하나 이상 유지 --> @turn
## scored: 경로 점수 매기기
note => 지금 점수를 매기고 카드를 버리세요.
### ending: 열차가 두 개 이하로 남았나요?
#### [예] finish-the-round: 라운드를 마무리하세요 --> @final
#### [아니요] next-player: 다음 플레이어 --> @turn
#### final: 모두가 마지막 차례를 가져요
[마지막 턴] --> @turn

---
title: Sushi Go
format: headings
start: turn
theme: pandaqi
direction: right
slug: sushi-go-round
players: 2-5
time: 20
complexity: light
tags: 드래프트, 가족, 카드
source: "https://www.gamewright.com/sushi-go/"
cover: "https://cf.geekdo-images.com/Fn3PSPZVxa3YurlorITQ1Q__itemrep@2x/img/_-D1tAyUWTc7vRaezai6r2ddn4Q=/fit-in/492x600/filters:strip_icc()/pic1900075.jpg"
---

# turn: 카드 한 장을 골라보세요
## keep: 유지하세요
### place-it-face-up: 앞면이 보이도록 놓으세요. --> @pass
## pass: 손을 넘겨라
### round: 그게 마지막 카드였나요?
#### [예] score-the-round: 라운드 득점 --> @score
#### [아니요] pick-from-the-new-hand: 새로운 손에서 선택 --> @turn
## score: 라운드 득점
note => 이제 모든 카드가 점수를 얻습니다. 니기리, 마키, 튀김, 사시미, 만두가 모두 포함됩니다.
### sets: 세트 수 계산
#### add-up-nigiri-maki-tempura-sashi: 니기리, 마키, 튀김, 사시미, 만두를 추가하세요 --> @ending
### ending: 이번이 세 번째 라운드인가요?
#### [예] also-count-the-pudding: 푸딩도 세어보세요 --> @end
#### [아니요] deal-a-new-round: 새로운 라운드를 진행하세요 --> @turn
## end: 게임 종료

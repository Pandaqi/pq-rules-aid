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
tags: 블러핑, 추리, 카드
source: "https://www.zmangames.com/en/games/love-letter/"
cover: "https://cf.geekdo-images.com/T1ltXwapFUtghS9A7_tf4g__itemrep@2x/img/RuIYzxY90UFXkgth8B5Gq-rP1bo=/fit-in/492x600/filters:strip_icc()/pic1401448.jpg"
---

# turn: 차례를 가져라
## draw: 카드 한 장 뽑기
### hand: 당신은 두 장의 카드를 가지고 있습니다
#### choose-one-to-play: 재생할 항목을 선택하세요. --> @play
## play: 카드 한 장을 사용하세요
### [경비원] guard: 캐릭터 추측하기
#### [옳은] that-player-is-out: 그 선수는 나갔어 --> @end
#### [잘못된] nothing-happens: 아무 일도 일어나지 않는다 --> @end
### [다른] other: 카드 문제 해결
#### apply-its-effect: 효과 적용 --> @end
## end: 라운드를 확인하세요
### over: 플레이어가 한 명 남았나요? 아니면 덱이 비어 있나요?
#### [예] the-last-player-or-highest-card: 마지막 플레이어 또는 가장 높은 카드가 라운드에서 승리합니다. --> @next
#### [아니요] next-player: 다음 플레이어 --> @turn
## next: 다음 라운드
[다시 거래] --> @turn

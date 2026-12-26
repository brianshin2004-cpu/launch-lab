# Launch Lab

혼자 하는 글로벌 창업을 24개월 동안 먼저 돌려 보는 웹 시뮬레이터입니다. 브랜드, 제품, 가격, 시장, 유통, 매달의 시간과 돈을 직접 정합니다.
[GenRank.com](https://www.genrank.com)의 한국·북미·일본 데이터가 경쟁과 난이도를 정합니다.

## 실행

맥에서는 `start.command`를 두 번 누르거나 다음을 실행합니다. Python 3만 있으면 됩니다.

```bash
python3 server/server.py
```

http://localhost:4747 이 열리면 오른쪽 위 **키 연결**에 젠랭크 키를 넣습니다. 키는 맥 키체인에 저장됩니다. 키가 없으면 지어낸 예시 데이터로 돌아갑니다.

## 젠랭크 데이터를 쓰는 곳

| API | 시뮬레이션에서 하는 일 |
|---|---|
| `/categories` | 창업할 분야 고르기 |
| `/categories/{key}/matrix` | 경쟁 브랜드의 언급률, 진입 난이도, 내 AI 추천의 상한 |
| `/categories/{key}/citations` | 글을 어디에 쓰면 AI 추천이 빨리 오르는지 |
| `/categories/{key}/questions` | 고객 질문과 검색량으로 본 수요 크기 |
| `/questions/{slug}/results` | AI 답변에 적힌 가격에서 비슷한 제품의 보통 가격 찾기 |
| `/entities/search` | 브랜드명이 이미 있는 이름과 겹치는지 |

한국·북미·일본을 한 번에 비교하느라 분야 하나에 9번, 가격 찾기에 4번, 이름 확인에 3번 요청합니다. 무료 키는 1분에 10번까지라 처음 조사하는 분야는 1분쯤 기다릴 수 있습니다. 받은 답은 하루 동안 다시 씁니다.

## 판단을 돕는 계산

- **추천값**: 제품 종류마다 정해 둔 가격, 원가, 수량, 자본금의 낮음·보통·높음. 시세 통계가 아닌 가정입니다.
- **진출 순서**: 나라를 하나씩 더해 24개월을 100번씩 돌리고, 생존 확률을 5%p 넘게 깎지 않으면서 남는 돈이 늘어나는 나라와 시기를 고릅니다.
- **이달의 과제, 시간 배분, 지금 진출해도 되나**: 지금 상태에서 하는 경우와 하지 않는 경우를 같은 운으로 돌려 차이를 보여 줍니다.

## 숫자 읽는 법

- **젠랭크**: 받은 수치 그대로, 또는 언급 수 ÷ 측정 수.
- **계산**: Launch Lab이 계산한 값. GenRank.com의 견해가 아닙니다.
- **가정**: 통계가 아닌 기본값. 화면 아래 "가정값 보기"에서 시장별 값을 바꿀 수 있습니다.
- **예시**: 지어낸 값.

구매율, 광고 단가, 수요 크기는 실제 매출로 검증하지 않았습니다. 전략끼리 비교하는 데 쓰고, 매출 예측으로 쓰지 마세요.

## 팀원에게 보여 주기

두 가지 주소를 쓸 수 있습니다.

- **체험판 (GitHub Pages):** `main`에 올리면 `web/` 화면이 자동으로 공개됩니다. 서버가 없어서 예시 데이터로만 돌아갑니다.
- **실제 데이터판 (Render 등):** `render.yaml`로 서버를 만들고 `GENRANK_API_KEY`를 그 서비스의 비밀 환경변수에 넣습니다. 방문자는 키를 볼 수 없습니다. 새 조사는 하루 `DAILY_LIMIT`번, 한 사람당 `VISITOR_LIMIT`번까지입니다.

## 공개 서버를 직접 켤 때

```bash
PUBLIC=1 GENRANK_API_KEY=... PORT=8080 python3 server/server.py
```

`PUBLIC=1`이면 화면에서 키를 바꿀 수 없습니다. 키는 저장소에 넣지 말고 서버의 환경변수로만 넣습니다.

## 시험

```bash
python3 tests/test_server.py
/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc -m tests/engine.test.js
```

지도 윤곽: Natural Earth (public domain). 데이터 출처: GenRank.com

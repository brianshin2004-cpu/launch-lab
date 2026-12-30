# Launch Lab: 내일 첫 재고, 몇 개 주문할까?

**많이 주문하면, 안 팔린 재고가 이 사이트를 덮어 버립니다.** 직접 확인하는 순서:

1. [첫 화면](https://launch-lab-x0og.onrender.com/)에서 수량을 크게 넣기 (예: 300개)
2. **이대로 답장하기** 누르기: 석 달 뒤 안 팔린 수만큼 물건들이 쏟아져 제목과 단추를 덮습니다
3. **친구에게 떠넘기기** 누르기: 링크를 받은 친구의 화면에 그 재고가 쏟아집니다

첫 재고를 주문하는 **1인 판매자**가 주문 전날 밤, 공급처에 "몇 개요"라고 답하기 직전에 여는 계산서입니다. 답장을 보내려는 순간 **2년 뒤의 내가 말리며** 석 달 뒤 창고에 몇 개가 남았는지 보여 주고, 고친 수량과 공급처에 물을 조건을 답장 한 통으로 만들어 줍니다. 같은 주문으로 24개월 창업 생존 게임도 할 수 있습니다. 경쟁과 난이도는 [GenRank.com](https://www.genrank.com)이 잰 AI 추천 데이터가 정합니다.

**바로 쓰기: https://launch-lab-x0og.onrender.com/** (가입 없음, 휴대폰 가능)

## 실행 방법

Python 3.9 이상만 있으면 됩니다. 따로 설치할 것이 없습니다.

```bash
git clone https://github.com/brianshin2004-cpu/launch-lab.git
cd launch-lab
python3 server/server.py
```

브라우저에서 http://localhost:4747 을 엽니다. 맥에서는 `start.command`를 두 번 눌러도 됩니다.

- **키 없이**: 저장해 둔 실제 측정값(`shared/market.json`)으로 계산서, 편지, 시장 분석이 열립니다. 게임 속 경쟁 브랜드는 지어낸 예시로 나오고, 화면에 예시라고 적습니다.
- **키 연결**: 오른쪽 위 **키 연결**에 GenRank 키를 넣으면 새로 조사합니다. 키는 맥 키체인에만 저장되고 브라우저로 내려가지 않습니다.
- **공개 서버**: `PUBLIC=1 GENRANK_API_KEY=... PORT=8080 python3 server/server.py`

## 쓴 GenRank.com API 경로

기본 주소는 `https://www.genrank.com/api/v2`이고, 모든 요청은 서버(`server/server.py`)가 보냅니다.

| 경로 | 화면에서 하는 일 | 부르는 코드 |
|---|---|---|
| `GET /questions/{slug}/results` | 물건별 1위와 나온 횟수, **지난 3주에 안 부르던 이름**, AI들이 함께 말한 조건, 비슷한 물건의 가격 | `server/market.py` `collect`, `again`, `needs` / `web/js/api.js` `answerPrices` |
| `GET /categories/{key}/questions` | 물건 고르기 목록과 월 검색 수 | `server/market.py` `collect` / `web/js/api.js` |
| `GET /categories/{key}/matrix` | 분야 상위 브랜드, 경쟁의 세기, 게임 속 경쟁자 | `server/market.py` `collect` / `web/js/api.js` |
| `GET /categories/{key}/rankings` | 지난 측정과 달라진 순위 | `server/market.py` |
| `GET /categories/{key}/citations` | AI가 많이 인용한 출처 | `server/market.py` `collect` / `web/js/api.js` |
| `GET /categories` | 창업할 분야 찾기 | `web/js/api.js` `categories` |
| `GET /entities/search` | 가게 이름이 이미 있는 이름인지 | `web/js/api.js` `findBrand` |

읽는 응답 필드와 계산식은 [자세한 설명](docs/guide.md#젠랭크-데이터를-쓰는-곳)에 있습니다.

## 첫 화면: 답장 한 통이 결과물입니다

순위표나 AI 비교표가 아니라, 공장장에게 보낼 **답장**이 나옵니다. 설명을 읽지 않아도 메시지에 답하듯 쓰면 됩니다.

| 장면 | 화면에 나오는 말 | 바탕색 |
|---|---|---|
| 밤 11:40 | 박 공장장 "사장님, 내일 첫 물건 몇 개 보낼까요?" 수량과 값을 고치면 "석 달 뒤 창고에 64개 남음"이 바로 바뀜 | 남색 |
| 답장을 누른 순간 | 석 달 뒤 안 팔린 64개가 쏟아져 사이트를 덮음. 잡아서 던지거나 눌러서 말을 걸 수 있고, 친구에게 떠넘길 수 있음. 다 팔릴 수량이면 쏟아지지 않음. 개수는 게임이 계산한 값 | 남색 |
| 재고를 치우면 | 2년 뒤의 나 "잠깐, 아직 보내지 마." 100개를 받으면 64개 남고 28만원이 비고, 20개면 다 나가고 16만원이 남는다는 것을 물건 수만큼의 네모로 보여 줌 | 노랑 |
| 밤 11:42 | "20개요. 그 전에 세 가지만 확인할게요." AI 여섯 곳이 함께 말한 조건을 물음으로 바꿔 복사 | 남색 |

![답장을 누르자 석 달 뒤 안 팔린 침실 무드등 64개가 쏟아져 제목과 수량 칸과 단추를 덮은 화면](docs/screens/6-buried.jpg)

다음 장면은 단추를 눌러야 나옵니다. 장면을 건너뛰고 싶으면 **계산서부터 보기**를 누르세요. 움직임을 줄인 기기에서는 떨어지는 움직임 없이 이미 쌓인 모습이 나옵니다.

![휴대폰 화면 네 장: 밤 11시 40분의 질문, 2년 뒤의 내가 말리는 장면, 고친 답장, 물건마다 찾은 조건](docs/screens/4-phone.jpg)

**첫 화면의 "64개"가 나오는 길.** 적어 둔 숫자가 아니라 API 응답에서 계산합니다.

| API 응답의 필드 | 계산에서 하는 일 |
|---|---|
| `questions[].signals` (월 검색 226번) | 이 물건을 찾는 손님의 수 |
| `matrix` 상위 브랜드의 `mentions / trials` | 분야의 난이도. 상위 이름에 몰려 있을수록 새 가게가 덜 팔림 |
| `results.cells_4w` (1위가 24번 중 6번) | 일곱째 달부터 경쟁이 깎는 몫. 24개월 편지와 게임에 쓰고, 석 달 뒤 64개에는 들어가지 않음 |

이 값과 내가 적은 원가, 파는 값으로 가게를 100번 열어 가운데 값을 씁니다(`web/js/order.js` `signalOf`, `curves`, `answer`). 처음 적힌 9,000원과 27,000원은 Launch Lab이 정한 출발값(가정)입니다. 내 값으로 바꾸면 수량도 바뀝니다.

**디자인 규칙** (`web/css/home.css` 첫머리에 그대로 적혀 있습니다)

- 색은 시각을 뜻합니다. 남색은 오늘 밤, 노랑은 2년 뒤, 초록은 GenRank가 잰 것, 흰 종이는 계산서. 주황으로 채운 단추는 다음에 누를 곳입니다.
- 글씨는 13, 16, 20px 세 가지. 픽셀 글꼴은 장면 제목과 큰 숫자에만 씁니다.
- 구역은 테두리, 그림자, 둥근 카드가 아니라 화면 끝까지 닿는 바탕색으로 나눕니다. 그라데이션과 이모지는 쓰지 않습니다.
- 한 장면에 색을 채운 단추는 하나, 누르는 자리는 44px 이상, 간격은 4의 배수입니다.
- 375×812 휴대폰에서 물건, 수량, 답, 단추가 스크롤 없이 보입니다. 넓은 화면에서도 장면마다 화면 하나를 씁니다([1-order.jpg](docs/screens/1-order.jpg)). 가게와 달밤, 고양이는 코드로 직접 그린 그림입니다(`web/js/night.js`).

## 젠랭크 화면에 없던 사실

**물건 24개 중 22개에서 공급처에 먼저 물을 조건을 찾았습니다. 반면 AI가 이번 주에 부른 이름은 절반쯤이 지난 3주에 안 부르던 이름입니다.** 침실 무드등이라면 답한 AI가 빠짐없이 말한 조건은 밝기 조절, 무선 충전식, 따뜻한 빛입니다. 첫 화면은 이 조건을 답장의 질문으로 바꾸고, 물건 이름을 누르면 그 물건으로 답장을 다시 씁니다.

| 직접 센 것 (물건 24개, 2026년 12월 27일 주까지) | 결과 |
|---|---|
| 답한 AI 여섯 곳이 **모두 말한 조건**이 있는 물건 | 24개 중 **22개** |
| 이번 주에 부른 이름 가운데 그 AI가 지난 3주에 안 부르던 이름 | 888번 중 **436번 (49%)** |
| 4주 내내 부른 이름 | 888번 중 126번 (14%) |
| 여섯 곳이 모두 부른 이름이 있는 물건 | 24개 중 5개 |
| 나온 이름 가운데 한 곳만 부른 이름 | 561가지 중 429가지 (76%) |

향수 3개는 12월 20일 주, 나머지 21개는 12월 27일 주에 잰 값입니다.

- **주문 전에 뜻하는 것**: AI 한 곳에 물어보고 그 이름을 따라 주문하면, 다른 AI를 쓰는 손님은 못 들어 본 이름일 수 있고 도착할 때는 그 AI도 부르지 않을 수 있습니다. 그래서 답장에는 이름 대신 함께 말한 조건을 묻습니다.
- **세는 방법**: 답변 원문(`responses`)과 4주 합계(`cells_4w`)를 AI와 이름마다 잇습니다(`server/market.py`의 `needs`, `agree`, `again`).
- **넉넉하게 다시 세면**: 비슷한 이름을 모두 같은 것으로 쳐도 29%가 안 부르던 이름입니다. 조건은 이름보다 넓은 말이라 겹치기 쉬워서 같은 낱말을 다른 분야 답변에도 대 보았습니다. 제 질문에서는 여섯 곳 중 평균 4.8곳, 다른 분야에서는 0.3곳에 나왔습니다.
- **말하지 않는 것**: 판매량이 아니고, 조건을 갖추면 추천된다는 뜻도 아닙니다. 물건 24개 밖으로 넓혀 말하지 않습니다. [조건표](https://launch-lab-x0og.onrender.com/supplier-questions), [이름 기록](https://launch-lab-x0og.onrender.com/ask-again)

## 빈 결과, 느린 응답, 오류

네 가지 화면이 [`web/js/states.js`](web/js/states.js) 한 파일에 있고 [`tests/states.test.js`](tests/states.test.js)가 확인합니다. 지어낸 숫자를 실제 값처럼 보이지 않습니다.

```js
// 늦을 때: 5초가 지나면 기다리는 화면 아래에 까닭을 덧붙인다
export const LATE = 5000;
export const late = () => h`<p class="late sub" role="status">응답이 늦습니다. 서버가 깨어나거나 젠랭크의 1분 제한을 기다리는 중일 수 있습니다. ...</p>`;
// API 오류: 받지 못한 까닭과 다시 시도. 한도를 다 썼으면 저장해 둔 분야를 권한다
export const failed = (msg, code, editable) => h`<div class="load" role="alert"><h2>실제 데이터를 받지 못했습니다</h2><p>${msg}</p> ... <button data-act="research">다시 시도</button>`;
// 빈 결과: 수량을 계산하지 않는다고 말한다
export const empty = () => h`<div role="status"><b>지금은 AI 추천 측정값이 비어 있어 수량을 계산하지 못합니다.</b> ... <button data-act="reload">다시 불러오기</button>`;
```

| 상황 | 화면에 나오는 것 | 부르는 곳 |
|---|---|---|
| 응답이 늦음 | 진행 막대, 5초가 지나면 늦어지는 까닭 | `web/js/main.js` `job` |
| 젠랭크 오류(끊김, 503, 429) | 까닭과 **다시 시도**. 계산서에서 게임을 열 때는 저장해 둔 실제 값으로 잇고 어느 주의 값인지 알림 | `web/js/main.js` `openShop`, `web/js/api.js` `TEXT` |
| 하루 한도가 끝남 | "젠랭크 저장본" 표시와 측정 주, 다시 받을 수 있는 때 | `server/server.py`, `web/js/api.js` |
| 빈 결과 | 비어 있어 계산하지 못한다는 말과 **다시 불러오기** | `web/js/sheet.js` `order` |
| 화면 파일을 못 받음 | 까닭과 **새로 고침**. 하던 판은 남음 | `web/js/boot.js` |

![세 가지 상황의 실제 화면: 응답이 늦을 때, 젠랭크가 답하지 않을 때, 측정값이 비어 있을 때](docs/screens/5-states.jpg)

## 물건, 분야, 브랜드마다 따로 열리는 주소

| 주소 | 예 | 내용 |
|---|---|---|
| `/questions/{질문}` | [침실 무드등](https://launch-lab-x0og.onrender.com/questions/home-lighting-best-mood-light) | AI가 말한 이름, 함께 말한 조건, 다시 물었을 때 |
| `/market/{분야}` | [조명](https://launch-lab-x0og.onrender.com/market/home-lighting) | 상위 브랜드, 난이도, 질문별 차이 |
| `/brands/{브랜드}` | [Byredo Blanche](https://launch-lab-x0og.onrender.com/brands/byredo-blanche) | 순위, AI마다 나온 횟수, 가까운 경쟁자 |

모두 서버가 HTML로 그리고 제목과 설명이 따로 있고 공유 그림을 답니다. 주소는 [사이트맵](https://launch-lab-x0og.onrender.com/sitemap.xml)에 실립니다. 첫 화면 아래 **물건 24개와 분야 8개를 따로 보기**에서도 갑니다.

## 다시 오는 이유

답장을 복사하면 다음에 열 때 세 가지가 그 자리에 나옵니다.

1. **공장 답이 오면**: 받은 설명을 붙여 넣어 빠진 조건을 찾고 다시 물을 글을 만듭니다.
2. **일요일마다**: 젠랭크가 새로 잽니다. 지난번에 본 물건의 1위 이름, 새 이름의 수, 권하는 수량이 달라졌으면 맨 위에 적어 둡니다.
3. **한 달 뒤**: 팔린 수를 적으면 재고가 떨어질 날과 다시 주문할 날을 계산합니다. 두 날짜는 달력에 넣을 수 있습니다.

## 시험

```bash
python3 tests/test_server.py && python3 tests/test_pages.py
node tests/run.mjs    # 화면과 계산 시험 전부
```

## 더 읽기

- [자세한 설명](docs/guide.md): 게임 규칙, 찾은 것 네 가지, 화면을 정한 이유, 주소, 서버가 버티는 방법
- [화면 설계](docs/design.md), [계획](docs/plan.md), [시연 순서](docs/demo.md)

데이터 출처: GenRank.com. 수량, 매출, 난이도는 Launch Lab이 계산한 값이며 GenRank.com의 견해가 아닙니다. 지도 윤곽: Natural Earth. 제목 글꼴: 갈무리11 Bold(이민서, SIL OFL 1.1).

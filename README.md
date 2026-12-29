# Launch Lab: 내일 첫 재고, 몇 개 주문할까?

첫 재고를 주문하는 **1인 판매자**가 주문 전날 밤, 공급처에 "몇 개요"라고 답하기 직전에 여는 계산서입니다. 물건을 고르면 석 달 안에 다 나갈 수량이 바로 나오고, 그 주문으로 24개월을 살아 본 **2년 뒤의 내가 편지**를 보냅니다. 같은 주문으로 24개월 창업 생존 게임도 할 수 있습니다. 경쟁과 난이도는 [GenRank.com](https://www.genrank.com)이 잰 AI 추천 데이터가 정합니다.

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

## 물건, 분야, 브랜드마다 따로 열리는 주소

| 주소 | 예 | 내용 |
|---|---|---|
| `/questions/{질문}` | [침실 무드등](https://launch-lab-x0og.onrender.com/questions/home-lighting-best-mood-light) | AI가 말한 이름, 함께 말한 조건, 다시 물었을 때 |
| `/market/{분야}` | [조명](https://launch-lab-x0og.onrender.com/market/home-lighting) | 상위 브랜드, 난이도, 질문별 차이 |
| `/brands/{브랜드}` | [Byredo Blanche](https://launch-lab-x0og.onrender.com/brands/byredo-blanche) | 순위, AI마다 나온 횟수, 가까운 경쟁자 |

모두 서버가 HTML로 그리고 제목, 설명, 공유 그림이 따로 있으며 [사이트맵](https://launch-lab-x0og.onrender.com/sitemap.xml)에 실립니다. 첫 화면 아래 **물건 24개와 분야 8개를 따로 보기**에서도 갑니다.

## 젠랭크 화면에 없던 사실

**AI가 이번 주에 부른 이름은 절반쯤이 지난 3주에 안 부르던 이름인데, 말하는 조건은 AI끼리 겹칩니다.** 답변 원문을 이름과 조건마다 다시 세어야 나오는 값입니다.

| 직접 센 것 (질문 24개, 2026년 12월 27일 주까지) | 결과 |
|---|---|
| 이번 주에 부른 이름 가운데 그 AI가 지난 3주에 안 부르던 이름 | 888번 중 **436번 (49%)** |
| 4주 내내 부른 이름 | 888번 중 126번 (14%) |
| AI 여섯 곳이 **모두 부른 이름**이 있는 질문 | 24개 중 **5개** |
| AI 여섯 곳이 **모두 말한 조건**이 있는 질문 | 24개 중 **22개** |

- **세는 방법**: 질문 페이지에 따로 있는 4주 합계(`cells_4w`)와 이번 주 답변(`responses`)을 AI와 이름마다 잇습니다(`server/market.py`의 `again`, `needs`, `agree`).
- **넉넉하게 다시 세면**: 비슷한 이름을 모두 같은 것으로 쳐도 29%가 안 부르던 이름입니다. 조건은 이름보다 넓은 말이라 겹치기 쉬워서 같은 낱말을 다른 분야 답변에도 대 보았습니다. 제 질문에서는 여섯 곳 중 평균 4.8곳, 다른 분야에서는 0.3곳에 나왔습니다.
- **그래서**: 첫 화면은 따라 주문할 이름 대신 **공급처에 물어볼 조건**을 줍니다. 공급처 설명을 붙여 넣으면 빠진 조건을 찾아 다시 물을 글도 만듭니다. [이름 기록](https://launch-lab-x0og.onrender.com/ask-again), [조건표](https://launch-lab-x0og.onrender.com/supplier-questions)
- **말하지 않는 것**: 판매량이 아니고, 조건을 갖추면 추천된다는 뜻도 아닙니다. 질문 24개 밖으로 넓혀 말하지 않습니다.

## 휴대폰 화면

![휴대폰 화면 네 장: 답이 첫 화면에, 이름은 바뀌고, 조건은 겹치고, 2년 뒤에서 온 편지](docs/screens/4-phone.jpg)

375×812에서 스크롤 없이 물건, 수량, 답, 근거, 다음 단추가 보입니다. 바로 아래에 이름과 조건을 견준 결과가 이어지고, 긴 표와 목록은 눌러야 펼쳐집니다. 넓은 화면은 [1-order.jpg](docs/screens/1-order.jpg)입니다.

## 빈 결과, 느린 응답, 오류

![세 가지 상황의 실제 화면: 응답이 늦을 때, 젠랭크가 답하지 않을 때, 측정값이 비어 있을 때](docs/screens/5-states.jpg)

응답을 일부러 늦추고, 끊고, 비워서 찍은 실제 화면입니다. 어느 때에도 숫자를 지어내서 채우지 않습니다.

| 상황 | 화면에 나오는 것 | 코드 |
|---|---|---|
| 응답이 늦음 | 진행 표시, 5초가 지나면 늦어지는 까닭 | `web/js/main.js` `job` |
| 젠랭크 오류 | 받지 못한 까닭과 **다시 시도**. 계산서에서 게임을 열 때는 실제 저장값으로 잇고 어느 주의 값인지 알림 | `web/js/screens.js` `failed`, `web/js/main.js` `openShop` |
| 하루 한도가 끝남 | "젠랭크 저장본" 표시와 측정 주 | `server/server.py`, `web/js/api.js` |
| 빈 결과 | 비어 있어 계산하지 못한다는 말과 **다시 불러오기**. 견줄 것이 없는 분석은 "분석 불가" | `web/js/sheet.js` `order`, `server/market.py` |
| 화면 파일을 못 받음 | 까닭과 **새로 고침**. 하던 판은 남음 | `web/js/boot.js` |

## 다시 오는 이유

젠랭크는 일요일마다 새로 잽니다. 지난번에 본 물건에 새 측정이 나오면 맨 위에 **달라진 것**(1위 이름, 새 이름의 수, 권하는 수량)이 나옵니다. 저장한 계산서에 팔린 수를 적으면 재고가 떨어질 날과 다시 주문할 때를 알려 주고, 그날을 달력에 넣을 수 있습니다.

## 시험

```bash
python3 tests/test_server.py && python3 tests/test_pages.py
node tests/run.mjs    # 화면과 계산 시험 전부
```

## 더 읽기

- [자세한 설명](docs/guide.md): 게임 규칙, 찾은 것 네 가지, 화면을 정한 이유, 주소, 서버가 버티는 방법
- [화면 설계](docs/design.md), [계획](docs/plan.md), [시연 순서](docs/demo.md)

데이터 출처: GenRank.com. 수량, 매출, 난이도는 Launch Lab이 계산한 값이며 GenRank.com의 견해가 아닙니다. 지도 윤곽: Natural Earth. 제목 글꼴: 갈무리11 Bold(이민서, SIL OFL 1.1).

# Launch Lab: 내일 첫 재고, 몇 개 주문할까?

**주문하기 전에, 안 팔릴 재고에 먼저 파묻혀 봅니다.** 많이 주문하면 석 달 뒤 안 팔릴 재고가 이 사이트를 덮습니다. 첫 재고를 주문하는 **1인 판매자**가 공장에 "100개요"라고 답하기 직전에 엽니다. 열면 내 가게가 이미 재고에 묻혀 있습니다. 100개면 64개가 쌓여 있고, 수량을 20개로 줄이면 모두 사라져 가게가 드러납니다. **일요일마다 새로 재고, 지난번에 본 물건에서 달라진 것을 맨 위에 알려 줍니다.**

**처음 보는 것.** 100개인 채로 답장을 누르면 64개가 쏟아져 보내기 단추까지 덮습니다. 휴대폰을 기울이면 재고가 쏠립니다. 재고를 링크로 떠넘기면 친구 화면에 쏟아지고, 친구가 줄이거나 더 얹은 수량이 내 주문으로 돌아옵니다. 물건을 누르면 "저 충전식이에요? 공장에 안 물어보셨죠"라고 묻습니다. [GenRank.com](https://www.genrank.com)이 잰 답에서 AI 여섯 곳이 모두 말한 조건입니다.

**내 방에 쌓아 보기.** 내 방 사진을 고르고 노란 막대를 방문 높이에 맞추면, 도착할 상자가 실제 크기로 내 방에 쌓입니다. 노트북 가방 100개는 1인용 침대 0.6개 자리이고 높이가 1.6m입니다. 상자 크기는 저희 가정이라 내 물건에 맞게 고칠 수 있습니다. 사진은 브라우저 안에서만 쓰고 보내거나 저장하지 않습니다(`web/js/room.js`).

**바로 쓰기: https://launch-lab-x0og.onrender.com/** (가입 없음, 휴대폰 가능). 64개는 판매 기록이 아니라 측정값과 내가 적은 값으로 계산한 가상 값입니다.

![휴대폰 화면 네 장. 열자마자 안 팔린 무드등 64개가 가게를 파묻고 있고, 20개로 줄이면 모두 사라져 불 켜진 가게와 고양이가 드러나고, 100개로 답장을 누르면 무드등이 화면을 덮은 채 밝기 조절이 되냐고 묻고, 친구가 100개를 20개로 바꿔 돌려준 카드가 맨 위에 온다](docs/screens/4-phone.jpg)

왼쪽부터 열자마자, 20개로 줄였을 때, 100개로 답장했을 때, 친구가 돌려줬을 때입니다.

![내 방에 쌓아 보기 화면 세 장. 노트북 가방 100개는 문 옆을 1.6m 높이로 막고 1인용 침대 0.6개 자리가 없어지고, 10개로 줄이면 A4 종이 4장 자리면 되고, 고체 향수는 100개도 A4 종이 1장 자리에 들어간다](docs/screens/6-room.jpg)

물건마다 답이 다릅니다. 노트북 가방 100개, 10개로 줄였을 때, 고체 향수 100개입니다. 사진을 고르기 전에 나오는 그려 둔 방입니다.

## 젠랭크 화면에 없던 사실

**AI가 이번 주에 부른 이름의 49%는 그 AI가 지난 3주에 한 번도 안 부르던 이름입니다(888번 중 436번). 그런데 말하는 조건은 AI끼리 겹칩니다.** 이번 주에 AI가 부른 이름을 따라 주문하면, 물건이 도착할 때는 그 AI도 부르지 않는 이름일 수 있습니다. 답변 원문을 이름과 조건마다 다시 세어야 나오는 값입니다.

```
GET /api/v2/questions/home-lighting-best-mood-light/results   AI 6곳의 답변 원문
shared/market.json   "said": [["밝기 조절", 6], ["무선 충전식", 6], ["따뜻한 빛", 6]]   server/market.py needs 가 셈
첫 화면의 답장        "밝기를 몇 단계로 조절할 수 있나요?"
```

| 직접 센 것 (물건 24개, 2026년 12월 27일 주까지) | 결과 |
|---|---|
| 이번 주에 부른 이름 가운데 그 AI가 지난 3주에 안 부르던 이름 | 888번 중 **436번 (49%)** |
| AI 여섯 곳이 **모두 부른 이름**이 있는 물건 | 24개 중 **5개** |
| 그 이름이 없는 19개 가운데, 여섯 곳이 **모두 말한 조건**이 있는 물건 | 19개 중 **19개** |

- **그래서**: 답장은 유명한 이름 대신 조건을 묻습니다. 침실 무드등이라면 밝기 조절, 무선 충전식, 따뜻한 빛입니다. [조건표](https://launch-lab-x0og.onrender.com/supplier-questions), [이름 기록](https://launch-lab-x0og.onrender.com/ask-again)
- **넉넉하게 다시 세면**: 비슷한 이름을 모두 같은 것으로 쳐도 29%가 안 부르던 이름입니다. 조건 낱말은 저희가 답변을 읽고 골랐고(`shared/needs.json`), 숫자만으로도 걸리는 낱말을 빼면 19개 중 17개입니다.
- **말하지 않는 것**: 판매량이 아니고, 조건을 갖추면 추천된다는 뜻도 아닙니다. 세는 방법과 나머지 값은 [자세한 설명](docs/guide.md#직접-센-값-모두)에 있습니다.
- **계산 결과 옆에 둔 것**: 첫 화면은 고른 물건의 석 달 검색과 내 재고를 나란히 보여 줍니다. 노트북 들어가는 출근용 가방이라면 "석 달 검색 12번, 내 재고 100개"입니다. `GET /categories/{key}/questions`의 월 검색 수에 3을 곱한 값이고 판매량이 아닙니다(`web/js/reply.js` `seek`).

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
| `/questions/{질문}` 24개 | [침실 무드등](https://launch-lab-x0og.onrender.com/questions/home-lighting-best-mood-light) | AI가 말한 이름, 함께 말한 조건, 다시 물었을 때 |
| `/market/{분야}` 8개 | [조명](https://launch-lab-x0og.onrender.com/market/home-lighting) | 상위 브랜드, 난이도, 질문별 차이 |
| `/brands/{브랜드}` | [Byredo Blanche](https://launch-lab-x0og.onrender.com/brands/byredo-blanche) | 순위, AI마다 나온 횟수, 가까운 경쟁자 |

모두 서버가 HTML로 그리고 제목과 설명이 따로 있으며(`server/pages.py`) [사이트맵](https://launch-lab-x0og.onrender.com/sitemap.xml)에 실립니다. 첫 화면 아래 **물건 24개와 분야 8개를 따로 보기**에서도 갑니다.

## 첫 화면 규칙과 휴대폰에서 잰 값

- **그림**: 밤의 가게, 노을, 고양이, 쌓이는 물건은 모두 코드로 직접 그린 도트 그림입니다(`web/js/night.js`, `web/js/pile.js`). 남은 재고를 막대나 숫자 상자 대신 물건 그대로 쌓아 보여 줍니다.
- **색은 뜻이 하나씩**: 남색은 오늘 밤, 노랑은 석 달 뒤와 2년 뒤, 초록은 GenRank가 잰 것, 붉은색은 다음에 누를 단추, 흰 종이는 계산서와 보낼 글.
- **글씨**: 본문은 13, 16, 20px 세 가지. 픽셀 글꼴은 제목과 큰 숫자에만 24, 36, 48px로 씁니다.
- **첫 화면에서 안 쓰는 것**: 그라데이션, 둥근 모서리, 그림자, 이모지. 한 장면에 색을 채운 큰 단추는 하나입니다.

휴대폰(390×664)에서 위부터 보이는 순서입니다. 단추까지 한 화면에 들어갑니다.

| 위에서 | 보이는 것 | 까닭 |
|---|---|---|
| 58px | 제목 "내일 첫 재고, 몇 개 주문할까?" | 오늘 밤 답할 질문 하나 |
| 148px | 누가 언제 여는 곳인지 두 문장 | 내 이야기인지 바로 알게 |
| 215px | 가게를 파묻은 재고 | 숫자보다 먼저 읽히는 답 |
| 281px | 박 공장장의 물음 | 답해야 할 상대 |
| 335px | 물건 고르기 | 내 물건으로 바꾸기 |
| 383px | 수량과 48px 단추 두 개 | 엄지로 누르는 곳 |
| 495px | 석 달 검색과 내 재고 | 찾는 사람과 쌓일 물건을 견줌 |
| 522px | 석 달 뒤 남는 수 (48px 글씨) | 가장 큰 숫자가 답 |
| 607px | **이대로 답장하기** (높이 52px, 끝 659px) | 색을 채운 단추는 이것 하나 |

```css
/* web/css/home.css 에서. 재고 더미가 남는 높이만큼만 자라서 단추가 늘 화면 안에 있다 */
@media(max-width:700px){
  .n1{--low:max(60px,15vw);--heap:clamp(var(--low),calc(100dvh - 668px),230px)}
  .n1>.n1-h{padding:8px 20px calc(var(--heap) + 8px)}
  .quick .cta{margin-top:4px;min-height:52px}
}
@media(max-width:700px) and (max-height:720px){
  .n1{--low:max(54px,14vw);--heap:clamp(var(--low),calc(100dvh - 610px),130px)}
}
```

| 휴대폰에서 잰 값 (폭 390) | 값 |
|---|---|
| 390×664 첫 화면에서 답과 단추 | 스크롤 없이 보임 (답 522~570px, 단추 607~659px) |
| 가로 넘침 (폭 320, 360, 390, 412) | 0px |
| 가장 작은 글자, 가장 낮은 단추, 가장 낮은 명암비 | 13px, 44px, 4.81:1 |

규칙은 `web/css/home.css` 첫머리에 적혀 있고 `tests/test_pages.py`가 확인합니다. 색, 글씨, 단추, 휴대폰 배치는 꾸밈 파일이 늦게 와도 보이게 첫 HTML의 `<style>`에도 넣었습니다. 넓은 화면은 [1-order.jpg](docs/screens/1-order.jpg)입니다.

## 빈 결과, 느린 응답, 오류

| 상황 | 화면에 나오는 것 | 코드 |
|---|---|---|
| 응답이 늦음 | 진행 막대, 5초가 지나면 늦어지는 까닭 | `web/js/main.js` `job` |
| 젠랭크 오류(끊김, 503, 429) | 까닭과 **다시 시도**. 게임은 저장해 둔 실제 값으로 잇고 어느 주의 값인지 알림 | `web/js/main.js` `openShop`, `web/js/api.js` `TEXT` |
| 하루 한도가 끝남 | "젠랭크 저장본" 표시와 측정 주, 다시 받을 수 있는 때 | `server/server.py`, `web/js/api.js` |
| 빈 결과 | 비어 있어 계산하지 못한다는 말과 **다시 불러오기** | `web/js/sheet.js` `order` |

![세 가지 상황의 실제 화면: 응답이 늦을 때, 젠랭크가 답하지 않을 때, 측정값이 비어 있을 때](docs/screens/5-states.jpg)

```js
// web/js/states.js
export const late = () => h`<p class="late sub" role="status">응답이 늦습니다. 서버가 깨어나거나 젠랭크의 1분 제한을 기다리는 중일 수 있습니다. 이 화면을 그대로 두면 이어집니다.</p>`;
// failed
<h2>${spent ? '오늘은 이 분야를 새로 조사할 수 없습니다' : '실제 데이터를 받지 못했습니다'}</h2>
// empty
<p><b>지금은 AI 추천 측정값이 비어 있어 수량을 계산하지 못합니다.</b></p>
```

어느 때에도 지어낸 숫자를 실제 값처럼 보이지 않습니다. 알리는 말은 [`web/js/states.js`](web/js/states.js)에 있고 [`tests/states.test.js`](tests/states.test.js)가 확인합니다.

## 다시 여는 때

- **공장 답이 온 날**: 받은 글을 붙여 넣으면 빠진 조건을 찾습니다.
- **물건이 팔릴 때마다**: 주문한 뒤에는 첫 화면의 더미가 **내 창고**가 됩니다. 팔린 수를 적은 만큼 사라지고 다시 주문할 날이 나옵니다.
- **일요일**: 젠랭크가 새로 잽니다. 지난번에 본 물건에서 달라진 것을 맨 위에 적어 둡니다.

다시 주문할 날과 일요일은 달력에 넣을 수 있습니다.

## 시험

```bash
python3 tests/test_server.py && python3 tests/test_pages.py
node tests/run.mjs    # 화면과 계산 시험 전부
```

## 더 읽기

- [자세한 설명](docs/guide.md): 첫 화면의 장면, 64개가 나오는 길, 센 값 모두, 게임 규칙, 주소, 서버가 버티는 방법
- [시연 순서](docs/demo.md), 처음 만들 때의 기록 [설계](docs/design.md), [계획](docs/plan.md)

## 쓴 AI 도구와 맡긴 범위

- **Claude Code**: 화면과 서버의 코드, 시험, 이 문서의 초안을 썼습니다. 무엇을 만들지, 어떤 문장과 규칙을 지킬지는 팀이 작업 지시서로 정하고 결과를 보고 고쳤습니다.
- **사이트가 돌아갈 때**는 AI를 부르지 않습니다. AI 답변은 GenRank.com이 잰 것만 읽고, 편지와 답장은 정해 둔 틀에 계산한 값을 넣어 씁니다.

데이터 출처: GenRank.com. 수량, 매출, 난이도는 Launch Lab이 계산한 값이며 GenRank.com의 견해가 아닙니다. 지도 윤곽: Natural Earth. 제목 글꼴: 갈무리11 Bold(이민서, SIL OFL 1.1).

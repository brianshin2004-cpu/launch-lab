# Launch Lab 구현 계획

> 처음 만들 때의 계획 기록입니다. 지금 모습은 [README](../README.md)에 있습니다.

**Goal:** 웹에서 도는 1인 글로벌 창업 시뮬레이터. **Spec:** docs/design.md
**Tech:** 의존성 없는 HTML/CSS/ES modules, Python 표준 라이브러리 서버.

## Global Constraints
- 외부 패키지 0개. 키는 JS·로그·파일에 남기지 않는다. 예시 데이터는 가상 이름만 쓴다.
- 화면 글은 쉬운 한국어. 모든 데이터 표시에 젠랭크/계산/가정 구분.

## Review Focus
- 가격이 원가보다 낮을 때: 막지 않고 경고, 계산은 유한한 수.
- 빈 matrix/인용이 없는 분야: 난이도·적합도가 기본값, NaN 없음.
- 429/401/오프라인: 한국어 안내, 예시로 조용히 바꾸지 않음.
- 브랜드명에 `<script>`: 글자로만 표시.
- 현금이 0 아래로 갈 때: 그 달에 끝나고 결과 화면으로 감.

## Tasks
1. `web/js/engine.js` 순수 계산: `newGame(cfg, markets, seed)`, `step(state, plan)`, `applyEvent(state, choice)`, `autoRun`, `monteCarlo`. 시험 `tests/engine.test.js` (jsc -m).
2. `web/js/genrank.js` 응답 → 시장 신호: `signals(matrix, citations, questions)`. 시험 포함.
3. `shared/routes.json` 허용 경로, `server/server.py`. 시험 `tests/test_server.py` (가짜 상류 서버).
4. 화면: 시작·설정·시장 조사·운영·결과·가정값.
5. `start.command`(이 맥에서 두 번 눌러 실행), README.
6. 직접 실행: 처음부터 결과까지, 키 없음/잘못된 키 경로.

import * as E from '../web/js/engine.js';
import { signals, sourceFit, difficultyOf, assumedSignals, peerOf } from '../web/js/genrank.js';
import { PRESETS, sampleSignals } from '../web/js/sample.js';
import { EVENTS } from '../web/js/events.js';
import { MARKETS } from '../web/js/markets.js';
let bad = 0, n = 0;
const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const finite = (o, path = '') => { for (const k in o) { const v = o[k]; if (typeof v === 'number' && !Number.isFinite(v)) return path + k; if (v && typeof v === 'object') { const r = finite(v, path + k + '.'); if (r) return r; } } return null; };
const G = { KR: sampleSignals('ko'), US: sampleSignals('en'), JP: sampleSignals('ja') };
const cfg = () => JSON.parse(JSON.stringify(PRESETS[0].cfg));
const ST = c => E.strategies(c);

for (const p of PRESETS) for (const st of ST(p.cfg)) for (let sd = 1; sd < 25; sd++) {
  const r = E.autoRun(E.newGame(p.cfg, G, sd), st, sd);
  ok('유한한 수', !finite(r), [p.id, st.id, sd, finite(r)]);
  ok('재고는 음수가 아님', r.stock >= 0, r.stock);
  ok('고객은 음수가 아님', r.ledger.every(x => x.customers >= 0 && x.orders >= 0));
  ok('끝남', r.over && r.month <= 24);
}
{ // 돈이 맞는지: 시작 자본 + 이익 + 받을 돈 변화 = 현금
  for (let sd = 1; sd < 40; sd++) { const c = cfg(), s0 = E.newGame(c, G, sd), r = E.autoRun(s0, ST(c)[1], sd);
    const p = r.ledger.reduce((a, x) => a + x.profit, 0);
    ok('현금 합계', Math.abs(s0.cash + p - r.cash) < 1, [sd, s0.cash + p - r.cash]); }
}
{ const c = cfg(), a = E.autoRun(E.newGame(c, G, 9), ST(c)[0]), b = E.autoRun(E.newGame(c, G, 9), ST(c)[0]); ok('같은 씨앗이면 같은 결과', JSON.stringify(a) === JSON.stringify(b)); }
for (const sd of [1, 2, 3, 4, 5]) { const c = cfg(), r = E.autoRun(E.newGame(c, G, sd), ST(c)[1], sd); ok('새 브랜드가 1위를 넘지 못함', Object.entries(r.markets).every(([id, m]) => m.ai <= E.topRate(r.signals[id]) * 0.6)); }
{ const c = cfg(), s = E.newGame(c, G, 3), before = JSON.stringify(s); E.step(s, E.defaultPlan(c)); ok('원래 상태를 바꾸지 않음', JSON.stringify(s) === before); }
{ // 전략이 뜻대로 움직이는가 (여러 씨앗 평균)
  const mean = (c, plan, f, g = G) => { let t = 0; for (let i = 1; i <= 30; i++) t += f(E.autoRun(E.newGame(c, g, i), { plan }, i)); return t / 30; };
  const c = cfg(), pl = E.defaultPlan(c), ai = r => r.ledger.at(-1).markets.KR.ai;
  ok('많이 인용되는 출처에 쓰면 AI 추천이 더 오름', mean(c, { ...pl, focus: ['community', 'portal'] }, ai) > mean(c, { ...pl, focus: ['public', 'reference'] }, ai) * 1.3);
  const hard = { ...G, KR: { ...G.KR, difficulty: 0.9 } }; ok('어려운 분야일수록 AI 추천이 느림', mean(c, pl, ai) > mean(c, pl, ai, hard));
  ok('비싸면 덜 팔림', E.priceFit(c, 'KR', MARKETS, 1.4) < E.priceFit(c, 'KR', MARKETS, 1));
  const first = r => r.ledger[0].visits; ok('광고를 늘리면 방문이 늘어남', mean(c, { ...pl, ads: { ...pl.ads, KR: 2e6 } }, first) > mean(c, pl, first));
}
{ const c = cfg(); c.product.cost = 60000; const s = E.newGame({ ...c, product: { ...c.product, firstBatch: 10 } }, G, 1); ok('원가가 더 비싸면 남는 돈이 음수', E.unitEconomics(c, 'KR').margin < 0); ok('그래도 계산됨', !finite(E.step(s, E.defaultPlan(c)))); }
{ const c = cfg(); c.product.price = 0; c.product.refPrice = 0; c.founder.hours = 0; const r = E.autoRun(E.newGame(c, G, 1), ST(c)[0], 1); ok('0원·0시간도 계산됨', !finite(r), finite(r)); }
{ const c = cfg(); c.founder.capital = 100000; const s = E.newGame(c, G, 1); ok('첫 물건 값도 없으면 시작부터 끝', s.over?.kind === 'bankrupt'); }
{ const c = cfg(); c.founder.capital = 2000000; const r = E.autoRun(E.newGame(c, G, 1), ST(c).find(x => x.id === 'ads'), 1); ok('돈이 떨어지면 끝남', r.over.kind === 'bankrupt' && r.cash < 0 && E.step(r, E.defaultPlan(c)).month === r.month); const m = E.monteCarlo(E.newGame(c, G, 1), ST(c)[2], 50); ok('파산이 생존율에 반영됨', m.survive < 0.5 && !finite(m), m.survive); }
for (const e of EVENTS) for (let i = 0; i < e.choices.length; i++) for (const p of PRESETS) {
  let s = E.newGame(p.cfg, G, 5); const pl = E.defaultPlan(p.cfg); pl.open = ['US']; s.cash = 5e7; s = E.step(s, pl); s.pending = e.id;
  const r = E.applyEvent(s, i); ok('사건 ' + e.id + i, !r.pending && !finite(r) && r.ledger.at(-1).event.result.length > 3 && r.energy >= 0 && r.energy <= 100);
  ok('사건 중에는 다음 달로 못 감', E.step(s, pl).month === s.month);
}
{ const z = signals({}, {}, {}); ok('빈 응답', z.comp.length === 0 && z.difficulty === 0.4 && z.demandMult === 1 && sourceFit(z, ['media']) === 0.5);
  const y = signals({ rows: [{ rank: null, name: 'x', total: { trials: 0, mentions: 0 } }, { rank: 1, name: 'y', total: { trials: 0, mentions: 0 } }] }, { types: [{ type: 'media', by_model: [] }] }, { questions: [{ text: 'a', signals: null }] }); ok('0으로 나누지 않음', !finite(y) && y.comp.length === 1); ok('빈 신호로도 끝까지 감', !finite(E.autoRun(E.newGame(cfg(), { KR: z, US: y }, 1), ST(cfg())[3], 1))); }
{ const z = signals({ rows: [{ rank: 1, name: 'A', total: { trials: 200, mentions: 80 } }, { rank: 2, name: 'B', total: { trials: 200, mentions: 10 } }] }, { types: [{ type: 'media', by_model: [{ answers: 100, responses: 60 }, { answers: 100, responses: 20 }] }, { type: 'public', by_model: [{ answers: 200, responses: 4 }] }] }, { questions: [] });
  ok('언급률', z.comp[0].rate === 0.4); ok('인용 비중', z.types[0].type === 'media' && z.types[0].share === 0.4); ok('적합도', sourceFit(z, ['media']) === 1 && sourceFit(z, ['public']) < 0.1); ok('비슷한 실제 브랜드', peerOf(z, 0.1).name === 'B' && peerOf(z, 0.01) === null); ok('난이도 범위', difficultyOf(z.comp) > 0.1 && difficultyOf(z.comp) <= 0.95); ok('가정 시장', assumedSignals().source === 'assume'); }
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

import * as E from '../web/js/engine.js';
import { signals, sourceFit, difficultyOf, assumedSignals, peerOf, pricesIn, priceSummary } from '../web/js/genrank.js';
import { PRESETS, sampleSignals } from '../web/js/sample.js';
import { EVENTS } from '../web/js/events.js';
import { MARKETS } from '../web/js/markets.js';
import { TYPES, CHANNEL_TEXT, switchKind, defaultsFor, rangeOf, stepOf, qualitySteps } from '../web/js/guide.js';
import { CHANNELS, KINDS } from '../web/js/markets.js';
import { PROJECTS, suggest, available } from '../web/js/projects.js';
import * as A from '../web/js/advice.js';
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
    const p = r.ledger.reduce((a, x) => a + x.profit + x.funds, 0); // funds: 투자, 대출, 밀린 정산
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
  const r = E.applyEvent(s, i); ok('사건 ' + e.id + i, !r.pending && !finite(r) && r.ledger.at(-1)[r.ledger.at(-1).now].result.length > 3 && r.energy >= 0 && r.energy <= 100);
  ok('사건 중에는 다음 달로 못 감', E.step(s, pl).month === s.month);
}
{ const z = signals({}, {}, {}); ok('빈 응답', z.comp.length === 0 && z.difficulty === 0.4 && z.demandMult === 1 && sourceFit(z, ['media']) === 0.5);
  const y = signals({ rows: [{ rank: null, name: 'x', total: { trials: 0, mentions: 0 } }, { rank: 1, name: 'y', total: { trials: 0, mentions: 0 } }] }, { types: [{ type: 'media', by_model: [] }] }, { questions: [{ text: 'a', signals: null }] }); ok('0으로 나누지 않음', !finite(y) && y.comp.length === 1); ok('빈 신호로도 끝까지 감', !finite(E.autoRun(E.newGame(cfg(), { KR: z, US: y }, 1), ST(cfg())[3], 1))); }
{ const z = signals({ rows: [{ rank: 1, name: 'A', total: { trials: 200, mentions: 80 } }, { rank: 2, name: 'B', total: { trials: 200, mentions: 10 } }] }, { types: [{ type: 'media', by_model: [{ answers: 100, responses: 60 }, { answers: 100, responses: 20 }] }, { type: 'public', by_model: [{ answers: 200, responses: 4 }] }] }, { questions: [] });
  ok('언급률', z.comp[0].rate === 0.4); ok('인용 비중', z.types[0].type === 'media' && z.types[0].share === 0.4); ok('적합도', sourceFit(z, ['media']) === 1 && sourceFit(z, ['public']) < 0.1); ok('비슷한 실제 브랜드', peerOf(z, 0.1).name === 'B' && peerOf(z, 0.01) === null); ok('난이도 범위', difficultyOf(z.comp) > 0.1 && difficultyOf(z.comp) <= 0.95); ok('가정 시장', assumedSignals().source === 'assume'); }
// 팀 의견 반영분
{ const c = cfg(); switchKind(c, 'digital'); ok('디지털로 바꾸면 원가 9,000원이 남지 않음', c.product.cost === 0 && c.product.price === 29000 && c.product.firstBatch === 0, c.product); c.product.price = 33000; switchKind(c, 'goods', 'scent'); ok('돌아오면 전에 적은 값', c.product.cost === 9000 && c.product.price === 38000 && c.product.firstBatch === 150); switchKind(c, 'digital', 'template'); ok('디지털 값도 기억', c.product.price === 33000);
  c.channel = 'store'; switchKind(c, 'goods', 'food'); ok('없는 판매처는 바꿈', c.channel === 'own'); }
for (const k in KINDS) { ok('판매처 이름', Object.keys(CHANNEL_TEXT[k]).every(x => CHANNELS[x])); ok('완성도 단계가 오름', qualitySteps(k).every((s, i, a) => !i || s.at > a[i - 1].at));
  for (const t in TYPES[k]) { const c = cfg(); Object.assign(c.product, defaultsFor(k, t)); ok('추천값이면 한국에서 남음 ' + t, E.unitEconomics(c, 'KR').margin > 0, E.unitEconomics(c, 'KR').margin); const r = rangeOf(c, 'product.price'); ok('범위 순서', r[0] < r[1] && r[1] < r[2]); const z = E.autoRun(E.newGame(c, G, 2), ST(c)[0], 2); ok('끝까지 계산됨 ' + t, !finite(z)); } }
ok('다음 단계', stepOf('goods', 40).next.at === 55 && stepOf('goods', 90).next === null);
{ // 나라별 가격
  const c = cfg(), pl = E.defaultPlan(c); pl.open = ['US']; pl.prices = { US: 1.5 }; const r = E.step(E.newGame(c, G, 4), pl).ledger[0].markets;
  ok('나라마다 다른 가격', r.US.price === 57000 && r.KR.price === 38000, [r.US.price, r.KR.price]); const b = E.bestPrice(c, 'US', MARKETS), v = m => E.unitEconomics(c, 'US', MARKETS, m).margin * E.priceFit(c, 'US', MARKETS, m); ok('추천 가격이 앞뒤 가격보다 나음', v(b) >= v(b - 0.1) && b >= 0.5 && b <= 2.5, b); }
for (const p of PRESETS) for (const pr of PROJECTS) { let s = E.newGame(p.cfg, G, 7), pl = E.defaultPlan(p.cfg); pl.open = ['US']; s.cash = 9e7; s = E.step(s, pl); s.pending = null; const at = pr.abroad ? 'US' : 'KR';
  const a = E.step(s, { ...pl, open: [], project: { id: pr.id, at } }), row = a.ledger.at(-1); ok('과제 실행 ' + pr.id, row.project?.id === pr.id && row.cost.과제 === pr.cost && !finite(a)); a.pending = null; ok('바로 다시 못 함 ' + pr.id, !available(a, pr, at)); }
{ let s = E.newGame(cfg(), G, 3); const pl = E.defaultPlan(cfg()), seen = new Set(); for (let i = 0; i < 10 && !s.over; i++) { const L = suggest(s); ok('제안은 3개까지, 중복 없음', L.length <= 3 && new Set(L.map(x => x.p.id)).size === L.length); L.forEach(x => seen.add(x.p.id)); s = E.step(s, { ...pl, project: L[0] ? { id: L[0].p.id, at: L[0].at } : null }); while (s.pending) s = E.applyEvent(s, 0); } ok('달마다 제안이 바뀜', seen.size >= 5, seen.size); }
for (const p of PRESETS) { const g4 = { ...G }; for (const k in MARKETS) g4[k] ||= assumedSignals(); const a = A.advise(p.cfg, g4, MARKETS, 40), t = A.tweaks(p.cfg, g4, MARKETS, a, 40);
  ok('나라 8개 비교', a.rows.length === 8 && !finite(a.rows)); ok('순서대로 늦어짐', a.order.every((o, i, x) => !i || o.month > x[i - 1].month)); ok('추천은 남는 돈이 늘 때만', a.order.every(o => o.cash > 0)); ok('위험을 말함', a.rows.filter(r => r.id !== 'KR').every(r => r.risk.length)); ok('변경 제안은 나아질 때만', t.every(x => x.gain > 0));
  const k = A.unlock(p.cfg, g4, MARKETS, a, t, 40); ok('나갈 조건은 해외가 보류일 때만', a.order.length ? k === null : k === null || (k.order.length > 0 && k.cash > 0)); ok('보류 이유를 말함', a.rows.every(r => r.id === 'KR' || r.rank >= 0 || r.hold));
  let s = E.newGame(p.cfg, g4, 6); const pl = E.defaultPlan(p.cfg), keep = JSON.stringify(s); A.openCheck(s, pl, 'US'); A.projectChoices(s, pl); A.timeAdvice(s, pl); ok('추천 계산이 진행 상황을 바꾸지 않음', JSON.stringify(s) === keep); pl.open = ['US']; s = E.step(s, pl); s.pending = null; pl.open = []; for (const id of ['KR', 'US']) for (const f of A.improve(s, pl, id)) for (const x of f.tips) if (x.act) ok('고치기 적용 가능', !finite(E.step(s, { ...pl, ...x.act }))); }
ok('원 가격 읽기', JSON.stringify(pricesIn('3만 5천원, 12,900원, 2~3만원, 1만 2,000원', 'ko').sort((a, b) => a - b)) === '[12000,12900,20000,30000,35000]', pricesIn('3만 5천원, 12,900원, 2~3만원, 1만 2,000원', 'ko'));
ok('가격이 적으면 말하지 않음', priceSummary([1, 2]) === null && priceSummary([1000, 2000, 3000, 4000, 5000]).mid === 3000);
for (const k of ['demand', 'priceLevel', 'cpc', 'tax', 'ship']) for (const v of [0, 99999999]) { // 가정값 표에 적을 수 있는 끝값
  const P = JSON.parse(JSON.stringify(MARKETS)); if (!(k in P.KR)) continue; for (const id in P) P[id][k] = v; const c = PRESETS[0].cfg, G = Object.fromEntries(Object.keys(MARKETS).map(id => [id, sampleSignals('ko')])); let g = E.newGame(c, G, 5, P), miss = null;
  for (let i = 0; i < 6 && !g.over; i++) { g = g.pending ? E.applyEvent(g, E.eventOf(g).def) : E.step(g, E.defaultPlan(c)); miss ||= finite(g.markets) || (Number.isFinite(g.cash) && Number.isFinite(g.markets[c.home].ai) ? null : 'cash/ai'); } // 복사하면 NaN 이 null 이 되므로 달마다 본다
  ok(`가정값 ${k} ${v}`, !miss, miss);
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

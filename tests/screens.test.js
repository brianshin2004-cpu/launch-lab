// 화면 시험: 여러 판을 달마다 그려 보고 빠진 값이나 오류가 없는지 본다
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.navigator ||= {}; globalThis.matchMedia ||= () => ({ matches: false }); globalThis.location ||= { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const V = await import('../web/js/screens.js'), E = await import('../web/js/engine.js'), Q = await import('../web/js/quiz.js'), R = await import('../web/js/report.js'), M = await import('../web/js/partner.js'), W = await import('../web/js/state.js');
const { sampleSignals } = await import('../web/js/sample.js'), { MARKETS } = await import('../web/js/markets.js'), { planPanel } = await import('../web/js/plan.js');
let bad = 0, n = 0; const failed = new Set();
const ok = (name, c, x) => { n++; if (!c) { bad++; if (!failed.has(name)) print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); failed.add(name); } };
const copy = o => JSON.parse(JSON.stringify(o)), G = { KR: sampleSignals('ko'), US: sampleSignals('en') };
const look = (name, f) => { let t; try { t = String(f() ?? ''); } catch (e) { return ok(name, false, String(e)); } const m = t.match(/.{40}(undefined|NaN|\[object|Infinity|function ?\(|=&gt;).{30}/s); ok(name, !m, m?.[0]); return t; };
for (const [item, seed, tone] of [['balm', 1, 'warm'], ['socks', 2, 'witty'], ['shoot', 3, 'cool'], ['balm', 7, null]]) {
  const cfg = Q.quickCfg(Q.itemOf(item), { brand: '모루', code: 'TGW' }), st = { screen: 'play', key: false, editable: true, params: copy(MARKETS), cfg, signals: G, game: E.newGame(cfg, G, seed), me: { code: 'TGW', stats: [5, 5, 5, 5, 5], likes: [] }, log: [], snaps: [], sel: 'KR', rival: seed === 2 ? { name: '지민', brand: '느린상점', item: 'balm', cash: 3e7, revenue: 1e8, rank: 6, months: 24, level: 2 } : null };
  st.plan = { ...Q.firstPlan(E.defaultPlan(cfg), 'TGW') }; look('운영 0', () => V.play(st)); let k = seed;
  while (!st.game.over) {
    const plan = { ...st.plan, buzz: { id: 'reels', opt: 'skit', at: 'KR' } }; const was = V.before(st.game); st.log.push({ plan: copy(plan) }); st.game = E.step(st.game, plan); const g = st.game; look('운영', () => V.play(st)); look('중간 결과', () => V.result(st));
    if (g.pending) { st.snaps.push(R.snap(g)); const e = E.eventOf(g), t = look('사건 ' + e.id, () => V.eventBox(st, e)); ok('선택지 단추', t && t.split('data-act="choose"').length - 1 === e.choices.length); st.weigh = { at: g.month, ...M.weigh(g, plan, 6) }; look('비교한 사건', () => V.eventBox(st, e)); st.weigh = null; st.game = E.applyEvent(g, k++ % e.choices.length); look('결과 창', () => V.outcome(st)); }
    for (const id of ['cash', 'revenue', 'joy', item === 'shoot' ? 'hands' : 'stock', 'people', 'trust', 'quality', 'energy']) look('설명 ' + id, () => V.whyBox(st, id));
    if (tone && !st.game.over) { st.game = E.applyReply(st.game, tone); look('답글 뒤', () => V.play(st)); } for (const view of Object.keys(V.VIEWS)) { st.view = view; for (const w of [1200, 375]) { globalThis.innerWidth = w; const t = look(`탭 ${view} ${w}`, () => V.play(st)); ok('실행 단추는 늘 하나', st.game.over || t.split('data-act="step"').length + t.split('data-act="event"').length === 3); } } globalThis.innerWidth = 1200; st.view = 'todo'; look('한 달 결과창', () => V.monthBox(st, was).html);
  }
  const t = look('결과', () => V.result(st)); ok('성적표가 있음', /CEO 최종 성적표/.test(t) && /과목별 점수/.test(t) && /나는 어떻게 정하는 사장이었나/.test(t)); st.swing = { at: 1, all: 3, list: [], done: false }; look('계산 중', () => V.result(st)); st.swing = { done: true, list: R.swings(st.game, st.snaps.slice(0, 5), st.log, 8) }; ok('다르게 골랐다면', /그때 다르게 골랐다면/.test(look('비교 결과', () => V.result(st)))); st.log = undefined; st.snaps = undefined; st.swing = null; look('기록 없는 결과', () => V.result(st));
  // 투자와 대출이 있는 판
  const s = copy(st.game); s.ledger[5].funds = 2e7; s.cash += 2e7; st.game = s; ok('투자금을 따로 밝힘', /투자와 대출로 들어온 돈/.test(look('투자받은 결과', () => V.result(st)))); ok('내 힘으로 남긴 돈', Math.abs(W.ownCash(s) - (s.cash - W.funds(s))) < 1);
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

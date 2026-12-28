// 난이도: 같은 시작 조건과 같은 운(시드)으로 전략만 바꿔, 결과가 합리적으로 갈리는지 본다. 젠랭크를 부르지 않고 보관한 자료만 쓴다
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.matchMedia ||= () => ({ matches: false });
const E = await import('../web/js/engine.js'), O = await import('../web/js/order.js'), S = await import('../web/js/scout.js'), { EVENTS } = await import('../web/js/events.js'), { ownCash } = await import('../web/js/state.js'), { HARD } = await import('../web/js/markets.js');
let bad = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const saved = JSON.parse(read('shared/market.json')), copy = o => JSON.parse(JSON.stringify(o));
// 서버의 market.seats 와 같은 모양으로 질문 하나를 만든다
const seat = (slug, text, volume, said, asked, key = 'products-home-lighting') => ({ slug, text, volume, top: [['1위', 'one', said, asked]], key, cat: '분야', type: O.KIND[key], week: '2026-12-27', fw: '2026-12-27', field: [['가', 18, 192], ['나', 22, 192], ['다', 19, 192], ['라', 10, 192], ['마', 8, 192]], types: [['other', 0.65], ['shopping', 0.42], ['media', 0.2]], hard: 0.24 });
const open = seat('q-open', '덜 굳은 질문 추천해 줘', 100, 6, 24), shut = seat('q-shut', '굳은 질문 추천해 줘', 100, 22, 24), RUNS = 24;
ok('보관한 자료가 있음', JSON.stringify(saved).length > 1e4);
const cfg = q => { const c = O.cfgOf({ ...O.fresh(q), n: 60 }, q), a = S.nicheOf(q); c.clue = { slug: q.slug, text: q.text, share: a.share, volume: a.volume }; return c; };
const base = c => { const p = E.defaultPlan(c); p.ads.KR = 0; return p; };
const PLAN = {
  idle: c => () => ({ ...base(c), open: [] }),
  ads: c => () => { const p = base(c); p.ads.KR = 2e6; return p; },
  good: c => { const st = E.strategies(c).find(x => x.id === 'buzz'); return g => { const p = E.planFor(g, st); p.ads.KR = 0; p.time = { product: 20, content: 30, sales: 0, support: 50 }; p.prices = { KR: E.bestPrice(c, 'KR', g.params) }; return p; }; },
  late: c => { const a = PLAN.idle(c), b = PLAN.good(c); return g => g.month < 11 ? a(g) : b(g); },
  turn: c => { const b = PLAN.good(c); return g => { const p = b(g); if (g.month === 8) p.pivot = S.nicheOf(open); return p; }; },
};
const play = (q, how, seed) => { const c = cfg(q), f = PLAN[how](c); let g = E.newGame(c, { KR: O.signalOf(q) }, seed), k = 0; while (!g.over && k++ < 99) g = g.pending ? E.applyEvent(g, EVENTS.find(e => e.id === g.pending).def) : E.step(g, f(g)); return g; };
const many = (q, how) => { const r = Array.from({ length: RUNS }, (_, i) => play(q, how, 1 + i * 7919)), own = r.map(g => g.over.kind === 'done' ? ownCash(g) : 0).sort((a, b) => a - b); return { live: r.filter(g => g.over.kind === 'done').length / RUNS, kept: own.filter(x => x >= 2e7).length / RUNS, mid: own[RUNS >> 1], r }; };
const idle = many(open, 'idle'), ads = many(open, 'ads'), good = many(open, 'good'), late = many(open, 'late'), stay = many(shut, 'good'), turn = many(shut, 'turn'), show = x => [x.live, x.kept, Math.round(x.mid / 1e4)];
ok('실행만 누르면 원금을 지키기 어렵다', idle.kept <= 0.25, show(idle));
ok('광고에 몰아 쓰면 대개 문을 닫는다', ads.live <= 0.4, show(ads));
ok('좋은 전략이면 대개 살아남는다', good.live >= 0.9, show(good));
ok('좋은 전략이면 절반 넘게 원금을 지킨다. 그래도 늘 되는 것은 아니다', good.kept >= 0.5 && good.kept < 1, show(good));
ok('늦게라도 전략을 바꾸면 낫다', late.mid > idle.mid * 1.1 && late.mid < good.mid, [show(idle), show(late), show(good)]);
ok('답이 굳은 질문에서는 옮기는 편이 낫다', turn.mid > stay.mid * 1.05, [show(stay), show(turn)]);
ok('덜 굳은 질문에서 시작하면 더 쉽다', good.mid > stay.mid, [show(stay), show(good)]);
ok('같은 시드와 같은 선택이면 같은 결과', JSON.stringify(play(open, 'good', 77)) === JSON.stringify(play(open, 'good', 77)));

const { PROOF } = await import('../web/js/fun.js'); ok('첫 화면에 적은 판 수가 지금 규칙과 같음', PROOF.n === RUNS && JSON.stringify(PROOF.rows.map(r => r[1])) === JSON.stringify([idle, ads, late, good].map(x => Math.round(x.kept * RUNS))), [idle, ads, late, good].map(x => Math.round(x.kept * RUNS)));
// 처음은 조용하고, 뒤로 갈수록 서서히 어려워진다. 갑자기 뛰지 않는다
const g0 = E.newGame(cfg(open), { KR: O.signalOf(open) }, 1), heat = Array.from({ length: 24 }, (_, i) => E.heatOf(g0, 'KR', i + 1));
ok('처음 여섯 달은 경쟁이 없음', heat.slice(0, HARD.calm).every(x => x === 0), heat); ok('달마다 조금씩', heat.every((x, i) => !i || x - heat[i - 1] < 0.1 && x >= heat[i - 1])); ok('끝에는 최대', heat.at(-1) === 1);
for (const g of idle.r.slice(0, 5)) { ok('첫 석 달은 보관비 없음', g.ledger.slice(0, 3).every(x => x.cost.보관 === 0)); ok('작은 가게는 규모 유지비 없음', g.ledger.slice(0, 3).every(x => x.cost['규모 유지'] === 0)); }
const strong = copy(g0), weak = copy(g0); strong.quality = 85; strong.markets.KR.trust = 0.7; weak.quality = 45; weak.markets.KR.trust = 0.2; ok('완성도와 신뢰가 경쟁을 막음', E.rivalLoss(strong, 'KR', 20) < E.rivalLoss(weak, 'KR', 20) * 0.5);
ok('굳은 질문일수록 경쟁이 셈', E.rivalLoss({ ...g0, niche: S.nicheOf(shut) }, 'KR', 20) > E.rivalLoss({ ...g0, niche: S.nicheOf(open) }, 'KR', 20));
// 질문 옮기기
const g9 = (() => { let g = E.newGame(cfg(shut), { KR: O.signalOf(shut) }, 5); while (g.month < 9 && !g.over) g = g.pending ? E.applyEvent(g, EVENTS.find(e => e.id === g.pending).def) : E.step(g, PLAN.idle(g.cfg)(g)); g.pending = null; return g; })();
ok('지금 질문으로는 못 옮김', !E.canTurn(g9, S.nicheOf(shut)) && E.canTurn(g9, S.nicheOf(open))); const t9 = E.step(g9, { ...base(g9.cfg), pivot: S.nicheOf(open) }), row = t9.ledger.at(-1);
ok('옮기면 질문이 바뀌고 값이 장부에 남음', t9.niche.slug === 'q-open' && row.cost['전략 전환'] === E.TURN.cost && row.turn.to === open.text); ok('바로 다시 옮길 수는 없음', !E.canTurn({ ...t9, pending: null }, S.nicheOf(shut)));
ok('장부의 합이 맞음', Math.abs(row.revenue + row.settled - row.entry - Object.values(row.cost).reduce((a, b) => a + b, 0) - row.profit) < 1);
const L = S.ways({ game: g9, plan: base(g9.cfg), seats: [open, shut] }); ok('탐정은 있는 자료로만 길을 찾음', L.filter(x => x.kind === 'ask').length === 0 || L.every(x => x.kind !== 'ask' || x.q.asked === 24)); ok('자리를 지키는 길도 있음', L.some(x => x.kind === 'hold' && Number.isFinite(x.v.next)));
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개 방치 ${show(idle)} 광고 ${show(ads)} 좋은 전략 ${show(good)} 늦게 ${show(late)} 굳은 질문 ${show(stay)} 옮김 ${show(turn)}`); if (bad) quit(1);

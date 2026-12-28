// 규칙이 바뀐 뒤에도 지켜야 할 것: 하던 가게는 하던 규칙으로, 편지와 가게는 같은 규칙으로, 기록은 사실대로
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.navigator ||= {}; globalThis.matchMedia ||= () => ({ matches: false });
const E = await import('../web/js/engine.js'), O = await import('../web/js/order.js'), F = await import('../web/js/future.js'), S = await import('../web/js/scout.js'), D = await import('../web/js/ending.js'), C = await import('../web/js/cards.js'), P = await import('../web/js/plan.js'), V = await import('../web/js/post.js'), { EVENTS } = await import('../web/js/events.js'), { assumedSignals } = await import('../web/js/genrank.js'), { RULES } = await import('../web/js/markets.js');
let bad = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } }, copy = o => JSON.parse(JSON.stringify(o));
const seat = (slug, said) => ({ slug, text: '침실 무드등 추천해 줘', volume: 226, top: [['1위', 'one', said, 24]], key: 'products-home-lighting', cat: '조명', type: O.KIND['products-home-lighting'], week: '2026-12-27', fw: '2026-12-27', field: [['가', 18, 192], ['나', 22, 192], ['다', 19, 192]], types: [['other', 0.65], ['shopping', 0.42]], hard: 0.24 });
const s = seat('q-a', 6), hard = seat('q-b', 22), o = { ...O.fresh(s), n: 100 }, sig = { KR: O.signalOf(s) }, plan = c => { const p = E.defaultPlan(c); return p; };
const go = (g, to) => { while (g.month < to && !g.over) g = g.pending ? E.applyEvent(g, EVENTS.find(e => e.id === g.pending).def) : E.step(g, plan(g.cfg)); return g; };

// 1) 난이도가 오르기 전에 연 가게
const now = E.newGame(O.cfgOf(o, s), sig, 7); ok('새 가게에는 규칙의 판이 적힘', now.rule === RULES);
const old = copy(now); delete old.rule; const a = go(old, 24), b = go(copy(now), 24);
ok('예전 가게는 경쟁이 세지지 않음', [7, 12, 24].every(m => E.heatOf(old, 'KR', m) === 0)); ok('예전 가게에는 새 비용이 없음', a.ledger.every(x => !x.cost.보관 && !x.cost['규모 유지'])); ok('24개월 내내 예전 규칙', a.rule === undefined);
ok('새 가게는 경쟁이 세짐', E.heatOf(now, 'KR', 24) === 1); ok('예전 가게에는 탐정의 경쟁 소식을 띄우지 않음', !String(S.scoutLine({ game: go(old, 9), plan: plan(old.cfg), seats: [s, hard] }) || ''));
// 2) 편지와 가게가 같은 질문을 노린다
const c = O.cfgOf(o, s); ok('편지의 가게도 질문을 앎', c.clue?.slug === 'q-a' && c.clue.share === 0.25 && c.clue.volume === 226, c.clue); ok('자료가 없으면 지어내지 않음', !O.cfgOf(o, { ...s, top: [] }).clue);
const e1 = F.lives(o, s), e2 = F.lives(o, hard); ok('1위가 굳은 질문의 편지가 더 어려움', e1.own.reduce((x, y) => x + y, 0) > e2.own.reduce((x, y) => x + y, 0)); ok('편지에 규칙의 판이 적힘', F.send(o, s).rule === RULES);
const r = F.send(o, s), stale = copy(r); delete stale.rule; ok('같은 규칙의 편지는 그대로', F.samePlan(r, o)); ok('예전 규칙의 편지는 다시 받게 함', !F.samePlan(stale, o)); ok('규칙이 다른 두 편지의 돈을 견주지 않음', !F.write(r, r.code, stale).join(' ').includes('지난번 미래와') && F.write(r, r.code, r).join(' ').includes('지난번 미래와'));
for (const [name, st] of Object.entries({ 편지함: { mail: [stale], post: { a: stale.id, view: 'box' } }, 읽는중: { mail: [stale], post: { a: stale.id, view: 'letter' } }, 둘다예전: { mail: [{ ...stale, id: 'x', from: stale.id }, stale], post: { a: stale.id, b: 'x', view: 'two' } }, 하나만예전: { mail: [{ ...r, id: 'y', from: stale.id }, stale], post: { a: stale.id, b: 'y', view: 'two' } } }))
  for (const ord of [{ ...o }, { ...o, price: o.price + 1000 }]) { let t = ''; try { t = String(V.post({ seats: [s, hard], order: ord, ...st })); } catch (e) { t = 'THROW ' + e; } ok('예전 편지가 있어도 우체국이 열리고 다음에 할 일이 있음: ' + name, !/THROW|undefined|NaN/.test(t) && /data-act="(mail|two|keepnew)"/.test(t), t.slice(0, 200)); }
// 3) 예상 지출에 보관비
const g5 = { ...go(copy(now), 5), pending: null, stock: 1000, incoming: [] }, st5 = { game: g5, plan: { ...plan(g5.cfg), open: [], prices: {} } }, num = t => { const x = String(t).replace(/,/g, ''); return parseFloat(x) * (x.includes('만') ? 1e4 : 1); };
const more = num(P.planOut(st5).total) - num(P.planOut({ ...st5, game: { ...g5, stock: 0 } }).total); ok('재고가 많으면 예상 지출에 보관비가 보임', Math.abs(more - E.storeCost(g5, 6)) < 2e4 && more > 1e5, [more, E.storeCost(g5, 6)]);
// 4) 최고 기록은 최근 열두 판이 아니라 모든 판에서
const over = (cash, i) => { const g = copy(b); g.over = { kind: 'done', month: 24 }; g.month = 24; g.cash = cash; g.seed = 100 + i; g.run = 0; g.ledger.forEach(x => { x.funds = 0; }); return g; };
let album = null; const add = (cash, i) => { const g = over(cash, i); album = C.keep(album, { game: g, me: { code: 'TGW' }, album }); return String(D.endingCard({ game: g, me: { code: 'TGW' }, album, seats: [s] })); };
ok('첫 판은 첫 기록', add(9e7, 0).includes('첫 기록입니다')); for (let i = 1; i <= 15; i++) add(1e6, i); const t = add(5e7, 16);
ok('오래된 최고 기록을 잊지 않음', !t.includes('기록 갱신') && t.includes('9,000만원'), t.slice(0, 600)); const u = add(1e8, 17); ok('넘으면 갱신', u.includes('기록 갱신!') && u.includes('9,000만원에서')); ok('다시 그려도 그대로', String(D.endingCard({ game: over(1e8, 17), me: { code: 'TGW' }, album, seats: [] })).includes('기록 갱신!'));
ok('도전장은 사실대로', !u.includes('같은 가게로 겨루는'));
// 5) 폐업한 가게에 24개월이라고 하지 않는다
for (const e of D.ENDINGS.filter(e => e.kind === 'dead')) ok('폐업 제목에 24개월 없음', !e.title.includes('24개월'), e.title);
// 6) 탐정의 글
const w = S.ways({ game: { ...go(copy(now), 9), pending: null }, plan: plan(now.cfg), seats: [s, hard] }); ok('길이 있음', w.length > 0);
for (const [seats, src] of [[[s, hard], 'genrank'], [[], 'assumed']]) { const g = { ...go(copy(now), 9), pending: null }; if (src === 'assumed') g.signals.KR = assumedSignals(); const x = String(S.scoutBox({ game: g, plan: plan(g.cfg), seats })).replace(/<[^>]+>/g, '').replace(/\s+/g, ' '); ok('탐정 글이 온전함', !/undefined|NaN|늘리고|\. \./.test(x), x.slice(0, 500)); }
// 7) 터무니없는 값: 첫 화면에 적을 수 있는 가장 비싼 값으로도 큰돈이 생기지 않는다. 보통 값 근처의 셈은 그대로다
for (const price of [1e5, 1e6, O.LIMIT.price[1]]) for (const seed of [2, 5, 11]) { const g = go(E.newGame(O.cfgOf({ ...o, n: 60, price }, s), sig, seed), 24); ok('비싸게 적기만 해서는 못 번다', g.cash < g.cfg.founder.capital, [price, seed, Math.round(g.cash)]); }
{ const c = O.cfgOf(o, s), f = m => E.priceFit(c, 'KR', now.params, m); ok('값이 오를수록 끝까지 덜 산다', [1, 2, 4, 8, 50].every((m, i, L) => !i || f(m) < f(L[i - 1]))); }
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

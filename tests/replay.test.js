// 같은 조건 재도전, 전략을 바꾼 뒤의 비교, 처음 한 번만 나오는 안내, 초기화의 범위
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.navigator ||= {}; globalThis.matchMedia ||= () => ({ matches: false });
const E = await import('../web/js/engine.js'), O = await import('../web/js/order.js'), S = await import('../web/js/scout.js'), R = await import('../web/js/report.js'), T = await import('../web/js/tour.js'), V = await import('../web/js/screens.js'), X = await import('../web/js/reset.js');
let bad = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } }, copy = o => JSON.parse(JSON.stringify(o));
const seats = O.seatsOf(JSON.parse(read('web/index.html').match(/id="seats"[^>]*>([\s\S]*?)<\/script>/)[1])), shut = seats.find(x => x.slug === 'food-snacks-best-office-snack'), others = seats.filter(x => x.key === shut.key && x !== shut);
const open = seed => { const c = O.cfgOf({ ...O.fresh(shut), n: 60 }, shut), q = S.nicheOf(shut); c.clue = { slug: q.slug, text: q.text, share: q.share, volume: q.volume }; return E.newGame(c, { KR: O.signalOf(shut) }, seed); };
const plan = c => { const p = E.defaultPlan(c); p.ads.KR = 0; return p; };
// how(g, p): 그달의 계획을 고친다. 화면(main.js 의 next)과 같은 순서로 산다
function live(seed, how = (g, p) => p, until = 24, tone) { let g = open(seed); const st = { seats, log: [], plan: plan(g.cfg) }; while (!g.over && g.month < until) { const p = how(g, copy(plan(g.cfg))), w = p.way; if (w) st.fork = { at: R.snap(g), way: w }; st.log.push({ plan: copy(p) }); g = E.play(g, p); for (let k = 0; g.pending && k < 3; k++) g = E.decide(g, 0); if (tone && !g.over) g = E.talk(g, tone); } st.game = g; return st; }
const buzz = p => ({ ...p, buzz: { id: 'reels', opt: 'making', at: 'KR' } });

{ // 같은 시드와 같은 계획이면 끝까지 똑같다. 전략만 바꿔도 시작은 똑같다
  for (const seed of [1, 77, 2028]) { const a = live(seed), b = live(seed), c = live(seed, (g, p) => buzz(p)); ok('같은 계획은 같은 결과', JSON.stringify(a.game.ledger) === JSON.stringify(b.game.ledger)); ok('다른 전략은 다른 결과', JSON.stringify(a.game.ledger) !== JSON.stringify(c.game.ledger));
    const x = open(seed), y = E.newGame(E.startCfg(a.game), copy(a.game.signals), a.game.seed, copy(a.game.params)); ok('재도전의 자본, 상품, 시장 자료, 시드가 같음', JSON.stringify([x.cash, x.cfg, x.signals, x.seed, x.markets, x.stock, x.niche]) === JSON.stringify([y.cash, y.cfg, y.signals, y.seed, y.markets, y.stock, y.niche])); }
  const g = live(5, undefined, 6).game; ok('앞에서 난수를 몇 번 썼든 같은 달은 같은 운', JSON.stringify(E.play({ ...g, pending: null, rng: 1 }, plan(g.cfg)).ledger) === JSON.stringify(E.play({ ...g, pending: null, rng: 999 }, plan(g.cfg)).ledger));
}
{ // 바꾸지 않았다면: 아무것도 바꾸지 않은 갈림길은 실제와 한 푼도 다르지 않아야 한다
  for (const seed of [3, 9, 2028, 4001]) for (const until of [10, 14, 20]) { const st = live(seed, (g, p) => g.month === 8 ? { ...buzz(p), way: { kind: 'none' } } : buzz(p), until, 'warm'), r = S.sinceWay(st); if (!r) continue; ok('같은 길을 되짚으면 같은 통장', Math.abs(r.cash - r.else) < 1, [seed, until, r.cash, r.else]); }
}
{ // 질문을 옮기면 다음 달 계획에 반영되고, 까닭이 장부의 차이와 맞는다
  const q = others.map(S.nicheOf).sort((a, b) => a.share - b.share)[0]; let up = 0, down = 0;
  for (let seed = 1; seed <= 16; seed++) { const st = live(seed, (g, p) => g.month === 8 && !g.pending ? { ...buzz(p), pivot: q, way: { kind: 'ask', id: q.slug, label: q.text, said: q.said, asked: q.asked } } : buzz(p), 20), r = S.sinceWay(st); if (st.game.month < 9 || !st.game.ledger[8]?.turn) continue;
    ok('실행한 달에 옮겨짐', st.game.ledger[8].turn.to === q.text && st.game.niche.slug === q.slug && st.game.ledger[8].cost['전략 전환'] === E.TURN.cost); ok('경쟁이 약해짐', r.b.rival < r.a.rival, [r.a.rival, r.b.rival]); r.cash > r.else ? up++ : down++;
    const spent = t => Object.values(t.cost).reduce((a, b) => a + b, 0), gap = (r.b.매출 - spent(r.b)) - (r.a.매출 - spent(r.a)); if (!r.dead) ok('까닭을 다 더하면 통장 차이와 같음', Math.abs(gap - (r.cash - r.else)) < 2, [seed, gap, r.cash - r.else]);
    const t = String(S.wayCard(st)); ok('실측과 계산을 나눠 적음', /젠랭크<\/span>/.test(t) && /계산<\/span>/.test(t) && /차이가 난 까닭/.test(t) && !/undefined|NaN/.test(t)); }
  ok('옮긴다고 늘 이기지는 않음', up > 0 && down > 0, [up, down]);
  const g = live(6, undefined, 8).game; g.pending = null; const st = { game: g, plan: plan(g.cfg), seats, log: [] }; st.scout = { list: S.ways(st) }; const t = String(S.scoutBox(st)); ok('예상에도 까닭이 있음', t.split('차이가 나는 까닭').length > 2 && !/undefined|NaN/.test(t)); ok('강요하지 않음', /바꾸지 않고 닫기/.test(t));
}
{ // 두 판 비교표
  const a = live(2028), b = live(2028, (g, p) => buzz(p)), g = { ...b.game, prev: V.brief(a.game, a.log) }, t = String(V.result({ ...b, game: g, me: null, params: {}, screen: 'result' })); ok('결과와 선택 차이', /같은 조건, 다른 전략/.test(t) && /다르게 고른 것/.test(t) && /홍보한 달/.test(t) && /돈이 갈린 곳/.test(t) && /시드\(2028\)/.test(t) && !/undefined|NaN/.test(t)); const old = String(V.result({ ...b, game: { ...b.game, prev: { months: 9, cash: 1, revenue: 1, lost: 0, ai: 1 } }, me: null, params: {}, screen: 'result' })); ok('예전에 저장한 판과도 열림', /같은 조건, 다른 전략/.test(old) && !/undefined|NaN/.test(old));
}
{ // 처음 한 번만
  const g = live(6, undefined, 8).game; g.pending = null; const st = { game: g, tour: 'off', plan: plan(g.cfg) }; for (const id of Object.keys(T.HINTS)) { ok(id + ' 처음에는 나옴', String(T.hint(st, id)).includes('알겠어요')); ok(id + ' 본 뒤에는 안 나옴', T.hint({ ...st, hints: { [id]: 1 } }, id) === ''); ok(id + ' 건너뛰면 안 나옴', T.hint({ ...st, hints: { all: 1 } }, id) === ''); ok(id + ' 첫 달 안내와 겹치지 않음', T.hint({ ...st, tour: 'on' }, id) === ''); }
}
{ // 초기화
  const m = { 'launchlab.v1': '1', 'launchlab.orders': '1', 'launchlab.letters': '1', 'launchlab.notes': '1', 'other.app': 'keep', launchlabel: 'keep' }, box = { getItem: k => m[k] ?? null, removeItem: k => { delete m[k]; } }; X.wipeAll(box); ok('전체 초기화는 이 앱의 칸만', JSON.stringify(Object.keys(m)) === '["other.app","launchlabel"]', m); let hurt = false; try { X.wipeAll({ removeItem() { throw 0; } }); X.wipeAll(null); } catch { hurt = true; } ok('저장이 막혀도 멈추지 않음', !hurt);
  const album = { runs: [{ cash: 5 }], ends: { wage: 1 }, cards: {}, badges: {} }, st = X.freshGame({ ...live(6, undefined, 8), album, me: { code: 'TGW' }, mail: [1], sheets: [2], order: { n: 3 }, mute: true, hints: { scout: 1 }, rival: { name: 'a' } }); ok('현재 게임만: 판은 비움', !st.game && !st.plan && !st.fork && !st.log.length); ok('현재 게임만: 기록은 남김', st.album === album && st.me.code === 'TGW' && st.mail.length && st.sheets.length && st.order.n === 3 && st.mute && st.hints.scout && st.rival);
  const t = String(V.menu({ ...live(6, undefined, 8), album, key: true })), z = String(V.menu({ key: true })); for (const x of ['resume', 'retour', 'resetgame', 'resetall']) ok('메뉴 ' + x, t.includes(`data-act="${x}"`)); ok('판이 없으면 이어하기도 판 초기화도 없음', !/data-act="(resume|resetgame)"/.test(z) && /resetall/.test(z)); ok('확인창에 사라지는 것', /사라지는 것/.test(String(V.sure({ title: 'a', gone: 'b', yes: 'c' }))));
}
{ // 시연 모드: 붙박은 측정값으로 돌려 docs/demo.md 의 1판이 그대로 나오고, 주소에 ?demo 가 남는다
  const doc = read('docs/demo.md'), fixed = O.seatsOf((await import('../web/js/demoseats.js')).default), seat = fixed.find(x => x.slug === 'food-snacks-best-office-snack'); ok('시연 측정값: 질문이 있음', !!seat && fixed.length === 24, fixed.length);
  const [y, m, d] = seat.fw.split('-').map(Number); ok('시연 측정값: 문서에 적은 주', doc.includes(`${y}년 ${m}월 ${d}일 주`), seat.fw); ok('시연 측정값: 문서에 적은 1위', doc.includes(`${seat.top[0][0]}`) && doc.includes(`${seat.top[0][3]}번 중 ${seat.top[0][2]}번`), seat.top[0]);
  const c = O.cfgOf({ ...O.fresh(seat), n: 60, ads: 0 }, seat); let g = E.newGame(c, { KR: O.signalOf(seat) }, 2028); while (!g.over) { const p = E.defaultPlan(c); p.ads.KR = 0; g = E.play(g, p); while (g.pending) g = E.decide(g, 0); }
  ok('시연 1판: 16개월 폐업', g.over.kind === 'bankrupt' && g.month === 16 && doc.includes('16개월 만에 폐업'), [g.over.kind, g.month]);
  const P = await import('../web/js/places.js'), was = globalThis.location; globalThis.location = { pathname: '/simulation' }; ok('보통 주소', P.urlOf('play') === '/simulation' && P.urlOf('home') === '/'); P.keepDemo(); ok('시연 주소는 남는다', P.urlOf('play') === '/simulation?demo' && P.urlOf('home') === '/?demo'); globalThis.location = { pathname: '/launch-lab/' }; ok('화면 파일만 올린 곳', P.urlOf('play') === '/launch-lab/?demo'); globalThis.location = was;
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

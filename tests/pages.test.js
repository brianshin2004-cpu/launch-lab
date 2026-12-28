// 화면 시험 2: 운영 밖의 모든 화면(첫 화면, 설정, 시장 조사, 전략 비교, 안내창)과 홍보의 역효과
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.navigator ||= {}; globalThis.matchMedia ||= () => ({ matches: false }); globalThis.location ||= { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const V = await import('../web/js/screens.js'), E = await import('../web/js/engine.js'), Q = await import('../web/js/quiz.js'), R = await import('../web/js/report.js'), M = await import('../web/js/partner.js'), W = await import('../web/js/state.js');
const { sampleSignals } = await import('../web/js/sample.js'), { MARKETS } = await import('../web/js/markets.js'), { planPanel } = await import('../web/js/plan.js');
let bad = 0, n = 0; const failed = new Set();
const ok = (name, c, x) => { n++; if (!c) { bad++; if (!failed.has(name)) print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); failed.add(name); } };
const copy = o => JSON.parse(JSON.stringify(o)), G = { KR: sampleSignals('ko'), US: sampleSignals('en') };
const look = (name, f) => { let t; try { t = String(f() ?? ''); } catch (e) { return ok(name, false, String(e)); } const m = t.match(/.{40}(undefined|NaN|\[object|Infinity|function ?\(|=&gt;).{30}/s); ok(name, !m, m?.[0]); return t; };
{ // 운영 밖의 화면도 빠짐없이 그린다: 첫 화면, 테스트, 내 유형, 가게 열기, 창업 설정, 시장 조사, 전략 비교, 안내창
  const A = await import('../web/js/advice.js'), { PRESETS } = await import('../web/js/sample.js'), { signals: read, assumedSignals } = await import('../web/js/genrank.js'), P0 = copy(MARKETS);
  const real = read({ rows: Array.from({ length: 40 }, (_, i) => ({ rank: i + 1, name: `브랜드${i}`, slug: `b${i}`, total: { trials: 400, mentions: 200 - i * 4 } })), window: { to_week: '2026-12-21' }, surfaces: [{ name: 'A' }] }, { types: [{ type: 'other', by_model: [{ answers: 100, responses: 63 }] }, { type: 'portal', by_model: [{ answers: 100, responses: 35 }] }], domains: [{ domain: 'x.com', type: 'other', responses: 3 }] }, { questions: [{ text: '질문', slug: 'q', signals: { google: 300 } }], total: 1 });
  const all = f => Object.fromEntries(Object.keys(MARKETS).map(id => [id, f(id)])), sets = [all(id => MARKETS[id].index ? sampleSignals(MARKETS[id].index) : assumedSignals()), all(id => id === 'KR' ? real : { ...assumedSignals(), missing: true })];
  const base = { screen: 'home', params: P0, folds: {}, log: [], snaps: [], me: null }, links = [[false, true], [false, false], [true, false], [true, true]], me = { code: 'PCF', stats: [5, 4, 3, 6, 7], likes: ['pet'], style: 'goods' };
  for (const [key, editable] of links) {
    const st = { ...base, key, editable }; look('첫 화면', () => V.home(st)); look('첫 화면 초대', () => V.home({ ...st, invite: 'ceo', friend: { name: '가나', code: 'TGW', stats: [1, 2, 3, 4, 5] } })); look('첫 화면 도전장', () => V.home({ ...st, me, invite: 'vs', rival: { name: '가나', brand: '다라', months: 24, cash: 5e6, revenue: 1e7, item: null } })); look('위쪽', () => V.top(st)); look('아래쪽', () => V.foot(st)); look('키 창', () => V.settings({ ...st, quota: { day: '3', month: '9' } })); look('실패 안내', () => V.failed('안 됨', 'NO_KEY', editable));
    for (const i of [0, 9, 10, 11]) look('테스트 ' + i, () => V.quiz({ ...st, quiz: { i, picks: [], likes: ['pet'], style: null } })); for (const page of [0, 1, 2]) look('내 유형', () => V.me({ ...st, me, page, friend: { name: '가나', code: 'TGW', stats: [1, 2, 3, 4, 5] } })); for (const k of ['ceo', 'vs']) look('보내기 창', () => V.shareBox({ ...st, me }, k));
    for (const d of [{ item: 'balm', name: '밤', kind: 'goods', type: 'scent' }, { item: null, name: '', kind: 'saas', type: 'shop' }]) for (const cats4 of [null, [], [{ key: 'a', name: '향수', brands: 5 }]]) look('가게 열기', () => V.shopnew({ ...st, cats4, draft: { line: '', brand: '모루', look: 1, price: 1, tone: 'value', category: null, ...d } }));
    look('가정값 창', () => V.assume(st));
    for (const p of PRESETS) for (const [i, signals] of sets.entries()) {
      const cfg = copy(p.cfg); if (i) cfg.product.category = { key: 'a', name: '향수' }; const x = { ...st, cfg, signals }; look('창업 설정', () => V.setup(x)); look('창업 설정 가격', () => V.setup({ ...x, prices: { for: 'a', sum: { lo: 1, mid: 2, hi: 3, n: 9 }, n: 9, questions: [{ text: '질문', slug: 'q' }] } }));
      for (const name of ['모루', 'Moru', '봄날']) for (const tab of ['KR', 'US', 'EU', 'ID']) { const t = look('시장 조사 계산 전', () => V.research({ ...x, tab, cfg: { ...cfg, brand: { ...cfg.brand, name } } })); ok('이름 확인이 있음', /비슷한 이름이 이미 AI 답변에/.test(t || '')); }
      if (key === editable) continue; const adv = A.advise(cfg, signals, P0, 6); adv.tweaks = A.tweaks(cfg, signals, P0, adv, 6); adv.unlock = null; for (const tab of Object.keys(MARKETS)) look('시장 조사', () => V.research({ ...x, adv, tab, names: { for: cfg.brand.name, hits: [{ name: '비슷', market: 'KR' }] } }));
      if (key) continue; const s0 = E.newGame(cfg, signals, 1, P0), strats = E.strategies(cfg).map(z => ({ ...z, mc: E.monteCarlo(s0, z, 5) })); for (const z of strats) look('전략 비교', () => V.compare({ ...x, strats, a: z.id, b: strats[0].id }));
    }
  }
}
{ // 완성도가 낮을 때 전문 리뷰를 부르면 실제로 역효과가 난다 (화면의 설명과 같게)
  const { runBuzz } = await import('../web/js/buzz.js'), go = (q, opt, id) => { let bad = 0; for (let i = 0; i < 300; i++) { const s = E.newGame(Q.quickCfg(Q.itemOf('balm'), { brand: '모루', code: 'TGW' }), G, i); s.quality = q; const was = s.markets.KR.trust; let k = i * 7919 + 5; const r = () => { k = (k + 0x6D2B79F5) | 0; let t = Math.imul(k ^ (k >>> 15), 1 | k); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; const o = runBuzz(s, { id, opt, at: 'KR' }, r, () => r() * 4 - 2); if (o.flop) { bad++; if (id === 'collab') ok('역효과면 신뢰가 내려감', s.markets.KR.trust < was && /아직 아쉽다/.test(o.text), o.text); } } return bad / 300; };
  const low = go(40, 'micro', 'collab'); ok('낮은 완성도의 역효과', low > 0.35 && low < 0.7, low); ok('높은 완성도는 괜찮음', go(80, 'micro', 'collab') === 0); ok('동네 친구형은 역효과 없음', go(40, 'nano', 'collab') < 0.1); ok('릴스는 가끔 외면받음', go(60, 'skit', 'reels') > 0.05);
}
// 첫 화면의 갈래와 시장 탐정 전략
{ const E = await import('../web/js/engine.js'), Q = await import('../web/js/quiz.js'), V = await import('../web/js/screens.js'), cfg = Q.quickCfg(Q.itemOf('cracker'), { brand: '모루', code: 'TGW' }), T = how => Q.tactic(Q.firstPlan(E.defaultPlan(cfg), 'TGW'), how, 'KR', ['other', 'portal']), own = T('own');
  ok('글 전략', T('write').time.content === 50 && T('write').ads.KR === 100000 && T('write').focus.join() === 'other,portal'); ok('광고 전략', T('ads').ads.KR === 900000 && T('ads').focus.join() === own.focus.join()); ok('유형대로는 그대로', JSON.stringify(own) === JSON.stringify(T(undefined)));
  for (const h of ['write', 'ads', 'own']) ok('시간 합 ' + h, Object.values(T(h).time).reduce((a, x) => a + x, 0) === 100);
  ok('질문에서 제품 이름', Q.askName('암막 커튼 추천해 줘') === '암막 커튼' && !Q.askName('향 좋은 캔들 브랜드 추천해 줘') && !Q.askName('침실 무드등 괜찮은 거 추천해 줘') && !Q.askName('가장 좋은 노트와 다이어리는?'));
  const c = { slug: 'a b', text: '<b>x</b> 추천해 줘', key: 'k', name: '과자', week: '2026-12-27', top: [['<i>', 3, 24]], lost: [1, '빈츠'], cites: [['other', .5], ['none', .3]] }, d = { item: null, name: '과자', brand: '모루', kind: 'goods', type: 'food', look: 0, price: 1, tone: 'value', category: null, clue: c, how: 'ads' }, t = String(V.shopnew({ key: false, draft: d, me: null }));
  ok('발견과 전략이 보임', /노리는 질문/.test(t) && t.split('data-act="how"').length === 4 && /q\/a%20b/.test(t) && !/undefined|NaN/.test(t)); ok('받은 글자를 그대로 넣지 않음', !t.includes('<b>x</b>') && !t.includes('<i>,') && !t.includes('<b><i></b>'));
  ok('발견 없이도 열림', !/노리는 질문/.test(String(V.shopnew({ key: false, draft: { ...d, clue: undefined }, me: null }))));
  const st = { key: false, screen: 'home' }, g = E.step(E.newGame(cfg, G, 3), E.defaultPlan(cfg)), H = x => String(V.home({ ...st, ...x })), go = t => (t.match(/<button class="pbtn go"[^>]*>([^<]*)/) || [])[1];
  for (const how of [undefined, 'write', 'ads', '없는 전략']) { const c1 = { ...copy(cfg), ads: 300000, clue: { slug: 'q', text: '침실 무드등 추천해 줘', ...(how ? { how } : {}) } }, g1 = E.newGame(c1, G, 3); let t = ''; try { t = String(V.play({ ...st, screen: 'play', cfg: c1, signals: G, game: g1, plan: E.defaultPlan(c1), road: [], log: [], snaps: [] })); } catch (e) { t = 'undefined ' + e.message; } ok('첫 달 화면, 전략 ' + how, /첫 달 준비/.test(t) && /침실 무드등/.test(t) && !/undefined/.test(t), t.slice(0, 120)); }
  ok('초대받으면 초대가 먼저', /궁합 보기/.test(go(H({ invite: 'ceo', friend: { name: '가나', code: 'TGW', stats: [1, 2, 3, 4, 5] } })))); ok('다시 온 사람은 이어서', /이어하기<small>/.test(H({ game: g })) && /새 게임 시작/.test(H({ game: g }))); ok('끝난 판은 지난 결과', /지난 결과 보기/.test(H({ game: { ...g, over: { kind: 'end' } } })) && !/이어하기<small>/.test(H({ game: { ...g, over: { kind: 'end' } } })));
  for (const x of [{}, { game: g }, { me: { code: 'TGW', stats: [5, 5, 5, 5, 5], likes: [] } }]) { const t = H(x), f = String(V.friendBox({ ...st, ...x })); ok('세 갈래 길', /data-act="gamestart"/.test(t) && /다른 물건으로 창업하기/.test(t) && /시장 탐정/.test(t) && /친구와 CEO 대결/.test(t) && t.includes('id="slot"')); ok('대결은 기록 비교', !/같은 조건/.test(t + f)); ok('대결 안내', !/undefined|NaN/.test(f) && /data-act="(share|quiz|own)"/.test(f)); }
}
{ // 창업 노트: 저장, 지우기, 새 측정과 비교
  const N = await import('../web/js/notes.js'), box = (m => ({ getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }))({}), n = { lang: 'ko', key: 'k', cat: '과자', week: '2026-12-20', brand: ['b', '<b>빈츠'], a: ['q1', '질문 하나', 22, 24], b: ['q2', '질문 둘', 0, 24] };
  ok('빈 노트', N.list(box).length === 0); ok('저장', N.add(n, box) === 'new' && N.add(n, box) === 'same' && N.list(box).length === 1); ok('다른 주는 따로', N.add({ ...n, week: '2026-12-27' }, box) === 'new' && N.list(box).length === 2);
  for (const x of [null, {}, { ...n, lang: 'xx' }, { ...n, a: ['q1', '질문', 25, 24] }, { ...n, week: '어제' }, { ...n, b: ['q2', '질문', 0, 0] }]) ok('이상한 값은 담지 않음', N.add(x, box) === 'fail');
  N.drop(N.idOf(n), box); ok('지우기', N.list(box).length === 1 && N.list(box)[0].week === '2026-12-27'); box.setItem(N.KEY, '{깨짐'); ok('깨진 저장도 열림', N.list(box).length === 0);
  for (let i = 0; i < 40; i++) N.add({ ...n, key: `k${i}` }, box); ok('개수 한도', N.list(box).length === N.MOST && N.add({ ...n, key: 'z' }, box) === 'full'); ok('저장 공간이 없을 때', N.add(n, { getItem: () => null, setItem: () => { throw 0; } }) === 'fail');
  const f = (w, a, b, w2 = w) => ({ qs: [['q1', w], ['q2', w2]], brands: { b: { q1: a, q2: b } } }), c = (...x) => N.compare(n, f(...x));
  ok('같은 주', c('2026-12-20', [22, 24], [0, 24]).state === 'same'); const u = c('2026-12-27', [12, 24], [6, 24]); ok('새 측정과 비교', u.state === 'new' && Math.abs(u.now - 25) < 1e-9 && Math.abs(u.move - (25 - 2200 / 24)) < 1e-9);
  ok('조건이 다르면 비교하지 않음', c('2026-12-27', [12, 24], [6, 26]).state === 'none' && c('2026-12-27', [12, 24], [6, 24], '2026-12-20').state === 'none' && N.compare(n, { qs: [], brands: {} }).state === 'none' && N.compare(n, null).state === 'error');
  for (const s of [null, u, { state: 'none' }, { state: 'error' }, { state: 'same' }, { state: 'late' }]) { const t = String(N.memo(n, s, p => `/${p}`)); ok('노트 화면', !/undefined|NaN|<b>빈츠/.test(t) && /91\.7%p/.test(t) && /simulation\?cat=k&(amp;)?ask=q2/.test(t) && t.split('genrank.com/ko-kr/').length === 4); }
  ok('북미 노트는 관심 시장으로', N.goTo({ ...n, lang: 'en' }) === 'simulation?cat=k&to=US');
}
{ // 놓친 기회와 같은 조건 재도전
  const cfg = copy((await import('../web/js/sample.js')).PRESETS[0].cfg);
  for (let seed = 1; seed < 40; seed++) {
    let g = E.newGame(cfg, G, seed); for (let i = 0; !g.over && i < 80; i++) g = g.pending ? E.applyEvent(g, E.eventOf(g).def) : E.step(g, E.defaultPlan(cfg));
    const w = V.worst(g), cash = [cfg.founder.capital - (cfg.product.kind === 'goods' ? cfg.product.firstBatch * cfg.product.cost : 0), ...g.ledger.map(x => x.cash)], d = cash.slice(1).map((x, i) => x - cash[i]), m = Math.min(...d);
    ok('가장 많이 준 달', m >= 0 ? w === null : Math.abs(w.d - m) < 1e-6 && d[w.month - 1] === m);
    const again = E.newGame(copy(g.cfg), copy(g.signals), g.seed, copy(g.params)), first = E.newGame(cfg, G, seed); ok('같은 조건으로 시작', JSON.stringify([again.cash, again.rng, again.markets, again.stock]) === JSON.stringify([first.cash, first.rng, first.markets, first.stock]));
    const t = String(V.result({ key: false, screen: 'result', game: { ...g, prev: { ...V.brief(g), cash: -5 }, run: 1 }, params: {}, me: null })); ok('결과 화면', /놓친 기회/.test(t) && /data-act="retry"/.test(t) && /같은 조건, 다른 전략/.test(t) && /data-notes="result"/.test(t) && !/undefined|NaN/.test(t));
  }
}
{ // 전체 점검에서 찾은 것 (2026-12-27)
  const N = await import('../web/js/notes.js'), side = (q, a) => [q, '질문', a, 10]; for (const [lang, site] of [['ko', 'ko-kr'], ['en', 'en-us'], ['ja', 'ja-jp']]) { const t = String(N.memo({ lang, key: 'k', cat: '분야', week: '2026-12-01', brand: ['b', '이름'], a: side('q1', 5), b: side('q2', 1) }, null, p => p)); ok(`노트 출처 링크 ${lang}`, t.split(`genrank.com/${site}/`).length === 4 && !/href=""/.test(t)); }
  const V = await import('../web/js/screens.js'), E = await import('../web/js/engine.js'), Q = await import('../web/js/quiz.js'), S = await import('../web/js/sample.js'), cfg = Q.quickCfg(Q.itemOf('balm'), { brand: '모루', code: 'TGW' }), game = E.newGame(cfg, { KR: S.sampleSignals('ko') }, 1), draft = { brand: '새집', item: 'balm', name: '밤', line: '', kind: 'goods', type: 'scent', look: 0, price: 1, tone: 'value' }, shop = g => String(V.shopnew({ draft, game: g }));
  ok('하던 가게가 있으면 새로 열기 전에 알림', /모루/.test(shop(game)) && /data-go="play"/.test(shop(game))); ok('끝난 판이나 첫 판이면 알리지 않음', ![null, { ...game, over: { kind: 'done', month: 24 } }].some(g => /data-go="play"/.test(shop(g))));
  const clue = { slug: 'q', text: '질문', week: '2026-12-20', name: '분야', top: [['가', 1, 2]], lost: null, cites: [] }; ok('인용한 곳을 모를 때', !/인용한 로/.test(String(V.shopnew({ draft: { ...draft, clue, how: 'write' } }))));
  ok('없어진 사건에 멈춘 저장본', E.unstick({ ...game, pending: '없는 사건' }).pending === null && E.unstick({ ...game, pending: 'rescue' }).pending === 'rescue' && E.unstick(null) === null);
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

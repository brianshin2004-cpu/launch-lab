// 최종 검수 시험: NPC 그림, 가게 5단계, 기간 문구, 조사, 댓글 답변 비용, AI 인용 출처의 기준
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.matchMedia ||= () => ({ matches: false }); globalThis.location ||= { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const load = f => import('../web/js/' + f + '.js');
const [V, F, Q, E, W, R, M, X, P, T] = [await load('story'), await load('fun'), await load('quiz'), await load('engine'), await load('state'), await load('report'), await load('partner'), await load('screens'), await load('pixel'), await load('fmt')];
const { EVENTS } = await load('events'), { feedOf, TONES } = await load('sns'), { sampleSignals } = await load('sample'), { NPCS } = await load('animals'), { LEVELS } = await load('game'), { topCites, citesText } = await load('genrank'), { result, monthBox, before } = X, { faceSvg, sceneSvg, shopSvg, townSvg } = P, { won, josa, recent } = T;
let bad = 0, n = 0; const seen = new Set(), ok = (name, c, x) => { n++; if (!c) { bad++; if (!seen.has(name)) print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); seen.add(name); } };
const G = { KR: sampleSignals('ko'), US: sampleSignals('en') }, strange = t => /undefined|NaN|\[object|Infinity|null/.test(String(t)), REELS = { buzz: { id: 'reels', opt: 'skit', at: 'KR' } };
const start = (item, seed = 1) => E.newGame(Q.quickCfg(Q.itemOf(item), { brand: '모루', code: 'TGW' }), G, seed), planOf = (s, x = {}) => ({ ...Q.firstPlan(E.defaultPlan(s.cfg), 'TGW'), ...x });

{ // 최종 검수: NPC 네 명은 어느 화면이든 팀이 준 그림 하나
  const file = { mori: 'mori', rival: 'taeo', star: 'rina', yujin: 'yujin' }, img = t => [...String(t).matchAll(/img\/(\w+)\.(gif|png)/g)].map(x => x[1]);
  ok('NPC 네 명', Object.keys(NPCS).sort().join() === Object.keys(file).sort().join());
  for (const k in file) ok('얼굴 그림 ' + k, [undefined, 'wow', 'worry', 'happy'].every(m => img(faceSvg(k, m)).join() === file[k]));
  const s = start('balm', 4), st = { game: s, plan: planOf(s), me: { code: 'TGW' }, folds: {}, log: [] };
  ok('주변 사람들', img(V.friends(s)).join() === 'taeo,rina,yujin', img(V.friends(s))); ok('모리 한마디', img((await import('../web/js/tour.js')).coach({ ...st, tour: 'on' }, 'buzz')).join() === 'mori'); ok('모리 상담', img(V.partnerCard(st)).join() === 'mori');
  let t = s; const pl = planOf(s, REELS); while (!t.pending) t = E.step(t, pl);
  for (const e of EVENTS) { const z = { ...st, game: { ...t, pending: e.id, ctx: { n: 12 } } }, want = file[e.who] ? [file[e.who], 'mori'] : ['mori']; ok(e.id + ' 사건 그림', img(V.eventBox(z, e)).join() === want.join(), img(V.eventBox(z, e))); }
}
{ // 가게 5단계: 단계마다 다른 그림이 운영 화면, 레벨업, 첫 화면, 마지막 결과에 이어진다
  const looks = LEVELS.map((_, i) => String(sceneSvg(i, 0, '가게', 'TGW'))), shops = LEVELS.map((_, i) => String(shopSvg(i, 0, '가게', ''))); ok('5단계 그림이 모두 다름', LEVELS.length === 5 && new Set(looks).size === 5 && new Set(shops).size === 5); ok('첫 화면에 5단계', ['노점', '작은 가게', '인기 매장', '본사', '글로벌'].every(x => String(townSvg()).includes(x)));
  const s0 = start('balm', 4), row = m => ({ month: 1, revenue: m, orders: 5, lost: 0, fans: 0, cash: 1e7, profit: 1, energy: 90, joy: 75, customers: 5, visits: 10, cost: { 광고: 0 }, markets: { KR: { orders: 5, revenue: m, f: {}, vis: {} }, US: { orders: 1, revenue: 1, f: {}, vis: {} } } });
  LEVELS.forEach(([name, need], i) => { const g = { ...s0, month: 1, ledger: [row(need + 1)] }, t = String(F.scene({ game: g, me: { code: 'TGW' } })); ok('운영 화면 단계 ' + name, t.includes(`LV.${i + 1}`) && t.includes(name), t.slice(0, 80)); if (i) { const m = monthBox({ game: g, me: { code: 'TGW' } }, before(s0)); ok('레벨업 단계 ' + name, m.m.k === 'level' && m.m.level === i, m.m); } });
}
{ // 기간 문구: 플레이한 만큼만 말한다
  ok('기간 말', recent(1, 3) === '이번 달' && recent(2, 3) === '최근 2개월' && recent(3, 3) === '최근 3개월' && recent(9, 3) === '최근 3개월' && recent(9, 6) === '최근 6개월' && recent(4, 6) === '최근 4개월');
  let s = start('balm', 4); const pl = planOf(s, REELS);
  for (let m = 1; m <= 7; m++) { s = E.step(s, pl); if (s.pending) s = E.applyEvent(s, 0); if (s.over) break; const t = R.grades(s, null).map(x => x.t).join(' '), k = String(result({ game: s, me: { code: 'TGW' }, album: { cards: {}, badges: {}, runs: [] }, log: [], signals: G }));
    const a = m === 1 ? '이번 달' : `최근 ${Math.min(m, 3)}개월`, b = m === 1 ? '이번 달' : `최근 ${Math.min(m, 6)}개월`; ok(m + '개월차 이익 문구', t.includes(`${a}은 `) && k.includes(m === 1 ? '이번 달 이익' : `${a} 평균 이익`), t); ok(m + '개월차 만족도 문구', t.includes(m === 1 ? '이번 달 만족도는' : `${b} 평균 만족도는`), t); ok(m + '개월차에 없는 기간을 말하지 않음', !/석 달 평균|최근 석 달|여섯 달 만족도/.test(t + k)); }
}
{ // 조사
  const st = who => ({ game: { ...start('balm', 4), ledger: [{ now: 'event', event: { who, choice: '가', result: '나', diff: {}, mods: [], tie: 1 } }] } }), t = who => String(V.outcome(st(who)));
  ok('유진과의', t('yujin').includes('유진과의 사이가')); ok('태오와의', t('rival').includes('태오와의 사이가')); ok('리나와의', t('star').includes('리나와의 사이가')); ok('세금으로, 배송으로, 광고로', josa('세금', '으로', '로') === '세금으로' && josa('배송', '으로', '로') === '배송으로' && josa('광고', '으로', '로') === '광고로');
}
{ // 댓글 답변: 고르기 전에 본 것과 실제가 같다
  let coupon = 0, shown = 0; for (const item of ['balm', 'shoot', 'socks']) for (let seed = 1; seed <= 12; seed++) { let s = start(item, seed); const pl = planOf(s, REELS); for (let m = 0; m < 6 && !s.over; m++) { s = E.step(s, pl); if (s.pending) s = E.applyEvent(s, 0); if (s.over || s.pending) break;
    const f = feedOf(s), keep = JSON.stringify(s), box = String(V.snsCard({ game: s })); ok('미리 보기가 가게를 바꾸지 않음', JSON.stringify(s) === keep); ok('답변 화면 글', !strange(box));
    for (const k in TONES) { const o = M.replyOdds(s, k), z = E.applyReply(s, k), r = z.ledger.at(-1).sns; ok('비용이 실제와 같음', (r.cost || 0) === o.cost && Math.abs(s.cash - z.cash - o.cost) < 1, [r.cost, o.cost, s.cash - z.cash]); ok('바뀐 것이 미리 보인 것 안에 있음', Object.keys(r.diff).every(d => d === 'cash' || o.rows.some(x => x.k === d)), [r.diff, o]); if (o.cost) { coupon++; if (box.includes(`쿠폰 비용 ${won(o.cost)}`)) shown++; } } s = E.applyReply(s, 'warm'); if (s.pending) s = E.applyEvent(s, 0); } }
  ok('쿠폰 비용이 늘 보임', coupon > 5 && coupon === shown, [coupon, shown]);
}
{ // AI 인용 출처: 모든 화면이 같은 기준
  const g = G.KR, top = topCites(g); ok('가장 큰 둘', top[0].share >= top[1].share && g.types.every(t => t.share <= top[1].share || t.type === top[0].type)); ok('비율을 함께 적음', /\d+%, .*\d+%/.test(citesText(g)), citesText(g));
  const sig = { ...g, types: [{ type: 'other', share: 0.5 }, { type: 'portal', share: 0.45 }, { type: 'community', share: 0.4 }] }; let s = E.newGame(start('balm', 4).cfg, { KR: sig, US: G.US }, 4); s = E.step(s, planOf(s)); const t = String(F.rankCard({ game: s, plan: { ...planOf(s), focus: ['public'] } }, 'KR')); ok('순위전도 같은 두 곳', t.includes('기업·개인 사이트, 포털') && !t.includes('포털, 커뮤니티'), t.slice(-700));
}
{ // 결과창의 매출은 언제나 장부의 합과 같은 글자로 보인다. 한 달씩, 석 달씩 모두
  const { revenueSince } = await load('month'); let pend = 0;
  for (const item of ['balm', 'socks', 'shoot']) for (let seed = 1; seed <= 12; seed++) { let g = start(item, seed); const p = planOf(g, REELS), size = seed % 2 ? 3 : 1;
    while (!g.over) { const w = before(g); for (let i = 0; i < size && !g.over && !g.pending; i++) g = E.step(g, p); const t = String(monthBox({ me: { code: 'TGW' }, plan: p, game: g }, w).html), sum = g.ledger.slice(w.month).reduce((a, x) => a + x.revenue, 0), shown = t.match(/<div class="mo-n"><p>.*?<b[^>]*>([^<]*)<\/b>/s)?.[1];
      ok('결과창 매출 = 장부 합계', shown === won(Math.round(sum)) && sum === revenueSince(g, w.month), [shown, won(sum)]); ok('순이익도 장부와 같음', t.includes(`data-to="${Math.round(g.ledger.slice(w.month).reduce((a, x) => a + x.profit, 0))}"`)); ok('현금도 장부와 같음', Math.abs(g.ledger.at(-1).cash - g.cash) < 1); ok('사건 전이면 알려 줌', t.includes('사건을 결정하기 전') === !!g.pending); if (g.pending) pend++;
      while (g.pending) g = E.applyEvent(g, (seed + g.month) % E.eventOf(g).choices.length); } }
  ok('사건이 있는 달도 시험함', pend > 20, pend);
}
{ // 사파리에서 숫자가 두 줄로 끊기지 않게 나누는 규칙
  const { pieces } = await load('ui'); ok('숫자만 골라냄', pieces('1,500만원으로 시작해 1.25억원, 2달. 3번').join('|') === '|1,500|만원으로 시작해 |1.25|억원, 2달. 3번', pieces('1,500만원으로 시작해 1.25억원, 2달. 3번')); ok('글은 그대로', pieces('2달 매출, 3.').length === 1);
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

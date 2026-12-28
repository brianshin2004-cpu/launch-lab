// 엔딩: 장부에 있는 사실로만 정하고, 모든 끝난 판에 꼭 하나가 붙는다
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.navigator ||= {}; globalThis.matchMedia ||= () => ({ matches: false });
const E = await import('../web/js/engine.js'), Q = await import('../web/js/quiz.js'), D = await import('../web/js/ending.js'), C = await import('../web/js/cards.js'), V = await import('../web/js/screens.js'), { EVENTS } = await import('../web/js/events.js'), { ownCash } = await import('../web/js/state.js'), { sampleSignals } = await import('../web/js/sample.js');
let bad = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } }, G = { KR: sampleSignals('ko'), US: sampleSignals('en') }, seen = {};
let album = null;
for (const item of ['balm', 'socks', 'granola', 'shoot', 'reel', 'petlog']) for (const how of ['idle', 'ads', 'buzz', 'focus', 'world']) for (let i = 0; i < 5; i++) {
  const c = Q.quickCfg(Q.itemOf(item), { brand: '모루', code: 'TGW' }); c.targets = ['US']; const st = E.strategies(c).find(x => x.id === how); let g = E.newGame(c, G, 11 + i * 7919), k = i;
  while (!g.over) g = g.pending ? E.applyEvent(g, k++ % EVENTS.find(e => e.id === g.pending).choices.length) : E.step(g, st ? E.planFor(g, st) : { ...E.defaultPlan(c), open: [] });
  const e = D.endingOf(g), f = D.facts(g); seen[e.id] = (seen[e.id] || 0) + 1; ok('글이 온전함', e.title && !/undefined|NaN|Infinity|null/.test(e.title + e.line), e); ok('제목은 짧게', e.title.length <= 18, e.title);
  ok('폐업과 완주를 바꿔 말하지 않음', (e.kind === 'dead') === (g.over.kind === 'bankrupt'), e); ok('성공은 원금을 지켰거나 살아난 판만', e.kind !== 'win' || ownCash(g) >= f.cap || e.id === 'back', [e, ownCash(g)]);
  g.run = n; album = C.keep(album, { game: g, me: { code: 'TGW' }, album }); const t = String(V.result({ game: g, me: { code: 'TGW' }, album, log: [], seats: [], screen: 'result' })); ok('결과 화면 첫머리는 엔딩', t.indexOf('id="ending"') > 0 && t.split('<h1').length === 2 && t.includes(e.title)); ok('매각 대금을 지어내지 않음', !/매각 대금 [\d,]+/.test(t));
}
ok('엔딩이 여러 가지로 갈림', Object.keys(seen).length >= 7, seen); ok('코미디 엔딩도 나옴', D.ENDINGS.some(e => e.fun && seen[e.id])); ok('모은 엔딩이 쌓임', Object.keys(album.ends).length === Object.keys(seen).length); ok('진행 중에는 엔딩 없음', D.endingOf(E.newGame(Q.quickCfg(Q.itemOf('balm'), { brand: 'a', code: 'TGW' }), G, 1)) === null);
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개 ${JSON.stringify(seen)}`); if (bad) quit(1);

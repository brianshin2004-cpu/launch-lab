// 첫 달 같이 하기: 한 번에 하나만 짚고, 직접 누르면 넘어가고, 건너뛰기와 다시 보기가 언제나 있다
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.navigator ||= {}; globalThis.matchMedia ||= () => ({ matches: false });
const V = await import('../web/js/screens.js'), E = await import('../web/js/engine.js'), Q = await import('../web/js/quiz.js'), A = await import('../web/js/advice.js'), T = await import('../web/js/tour.js');
const { sampleSignals } = await import('../web/js/sample.js'), { MARKETS } = await import('../web/js/markets.js');
let bad = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const copy = o => JSON.parse(JSON.stringify(o)), count = (t, s) => t.split(s).length - 1, G = { KR: sampleSignals('ko') };
for (const item of ['balm', 'socks', 'shoot']) for (const w of [1200, 375]) {
  globalThis.innerWidth = w; const cfg = Q.quickCfg(Q.itemOf(item), { brand: '모루', code: 'TGW' }), g = E.newGame(cfg, G, 5), tag = `${item} ${w} `;
  const st = { screen: 'play', params: copy(MARKETS), cfg, signals: G, game: g, plan: { ...Q.firstPlan(E.defaultPlan(cfg), 'TGW'), project: null, buzz: null, open: [], prices: {} }, me: { code: 'TGW' }, log: [], snaps: [], road: [], folds: {}, tour: 'on', view: 'todo' };
  st.tips = { open: {}, projects: A.projectChoices(g, st.plan), time: null }; const see = () => String(V.play(st));
  const one = (id, t) => { ok(tag + id + ' 차례', T.tourAt(st) === id, T.tourAt(st)); ok(tag + id + ' 말풍선은 하나', count(t, 'id="coach"') === 1, count(t, 'id="coach"')); ok(tag + id + ' 강조는 한 곳', (t.match(/class="[^"]*\bhere\b[^"]*"/g) || []).length === 1, t.match(/class="[^"]*\bhere\b[^"]*"/g)); ok(tag + id + ' 건너뛰기', count(t, 'data-act="untour"') === 1 && !/data-act="tour"/.test(t)); ok(tag + id + ' 글은 짧게', T.STEPS[id].length <= 45, T.STEPS[id].length); };
  const runGo = t => /class="pbtn go" data-act="step"/.test(t);
  let t = see(); one('buzz', t); ok(tag + '미리 읽는 설명 없음', !/나머지는 제가|무슨 뜻인지 나옵니다\.<\/li>/.test(t)); ok(tag + '실행은 아직 강조하지 않음', !runGo(t));
  st.plan.project = { id: st.tips.projects[0].id, at: 'KR' }; ok(tag + '순서를 바꿔 과제부터 골라도 홍보를 짚음', T.tourAt(st) === 'buzz'); st.plan.project = null;
  st.plan.buzz = { id: 'reels', opt: 'skit', at: 'KR' }; one('project', see()); st.plan.project = { id: st.tips.projects[0].id, at: 'KR' }; t = see(); one('run', t); ok(tag + '실행을 강조', runGo(t));
  st.game = E.step(g, st.plan); st.game.pending = null; st.tour = T.spent(st.tour); st.plan = { ...st.plan, project: null, buzz: null }; t = see(); one('num', t); ok(tag + '짚는 숫자는 통장', /class="[^"]*here"[^>]*>.{0,2000}/.test(t) && /data-id="cash" class="[^"]*here/.test(t));
  ok(tag + '사건이 있으면 먼저 사건', T.tourAt({ ...st, game: { ...st.game, pending: 'viral' } }) === null);
  ok(tag + '숫자를 안 눌러도 다음 달에는 끝', T.spent(st.tour) === 'off');
  for (const x of ['off', undefined]) { st.tour = x; t = see(); ok(tag + '끝나면 아무것도 짚지 않음', !/id="coach"|\bhere\b"/.test(t) && runGo(t)); ok(tag + '다시 보기', count(t, 'data-act="tour"') === 1); }
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

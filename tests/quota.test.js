// 하루 한도가 끝난 날: 보관한 실제 자료로 이어 가고, 화면은 그렇다고 밝힌다. 숫자를 지어내지 않는다
let bad = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
globalThis.URLSearchParams ||= class { constructor(o) { this.o = o; } toString() { return Object.entries(this.o).map(([k, v]) => `${k}=${v}`).join('&'); } };
globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener ||= () => {}; globalThis.innerWidth ||= 1200; globalThis.navigator ||= {}; globalThis.matchMedia ||= () => ({ matches: false });
const Api = await import('../web/js/api.js'), V = await import('../web/js/screens.js'), Q = await import('../web/js/quiz.js'), E = await import('../web/js/engine.js'), { MARKETS } = await import('../web/js/markets.js');
const kept = JSON.parse(read('shared/market.json')), cat = kept['products-beauty-fragrance'];
const good = data => ({ ok: true, json: async () => ({ data, at: 0, stale: true, saved: true }) }), no = code => ({ ok: false, json: async () => ({ code, error: 'x', retry_after_seconds: 22206 }) });
let code = 'QUOTA_EXCEEDED';
globalThis.fetch = async url => {
  if (!/language=ko/.test(url) || !/products-beauty-fragrance|categories\?/.test(url)) return no(code);
  if (/matrix/.test(url)) return good({ window: { to_week: cat.week }, surfaces: [], difficulty: 0.4321, rows: cat.brands.map(b => ({ name: b.name, slug: b.slug, rank: b.rank, total: { mentions: b.mentions, trials: b.trials } })) });
  if (/citations/.test(url)) return good({ types: cat.types.map(([type, responses, answers]) => ({ type, by_model: [{ responses, answers }] })), domains: [] });
  if (/questions/.test(url)) return good({ total: cat.asked, questions: cat.questions.map(q => ({ slug: q.slug, text: q.text, status: 'active', volume: q.volume })) });
  return good({ categories: [{ key: 'products-beauty-fragrance', name_ko: '향수', name_en: '', level: 3, saved: true }] });
};
const cfg = { home: 'KR', targets: [], product: { category: { key: 'products-beauty-fragrance', name: '향수' } } };
const s = await Api.loadSignals(cfg, true);
ok('한국은 보관한 실제 자료', s.KR.source === 'genrank' && s.KR.saved && s.KR.comp.length === 10, s.KR.source);
ok('난이도는 전체로 계산해 둔 값', s.KR.difficulty === 0.4321, s.KR.difficulty);
ok('검색량은 받은 그대로', s.KR.volume === cat.questions.reduce((a, q) => a + q.volume, 0) && s.KR.questionsTotal === cat.asked);
ok('다른 나라는 가정값이고 나중에 다시 읽을 수 있음', s.US.source === 'assume' && s.US.later && !s.US.missing && s.JP.later);
let err; try { await Api.loadSignals({ ...cfg, product: { category: { key: 'software-education' } } }, true); } catch (e) { err = e; }
ok('보관하지 않은 분야는 알리고 멈춤', err?.code === 'QUOTA_EXCEEDED' && /약 6시간 뒤/.test(err.message), err?.message);
const box = String(V.failed(err.message, err.code, false)); ok('분야를 바꿀 단추', /data-go="setup"/.test(box) && !/data-act="research"/.test(box));
code = 'OFFLINE'; err = null; try { await Api.loadSignals(cfg, true); } catch (e) { err = e; } ok('잠깐 끊긴 것은 다시 시도하게', err?.code === 'OFFLINE' && /data-act="research"/.test(String(V.failed(err.message, err.code, false))));
const list = await Api.categories(); ok('분야 목록이 보관본임을 앎', list.saved === true);
const pick = Q.pickCats({ name: '향수', kind: 'goods', type: 'scent' }, list); ok('보관한 분야를 고를 수 있음', pick[0]?.key === 'products-beauty-fragrance', pick);
const st = { screen: 'shopnew', key: true, cats4: pick, catsSaved: true, me: null, draft: { brand: '모루', name: '향수', line: '', kind: 'goods', type: 'scent', look: 0, price: 1, tone: 'value', category: pick[0], item: null } };
const t = String(V.shopnew(st)); ok('지어낸 브랜드 수를 적지 않음', !/undefined|null개|NaN/.test(t), t.match(/.{20}(undefined|null개|NaN)/)?.[0]); ok('보관한 자료라고 밝힘', /저장해 둔 분야/.test(t));
const c = { ...Q.quickCfg(Q.itemOf('balm'), { brand: '모루', code: 'TGW' }) }; c.product.category = cfg.product.category; let g = E.newGame(c, s, 1); for (let i = 0; i < 3 && !g.over; i++) { g = E.step(g, E.defaultPlan(c)); if (g.pending) g.pending = null; } ok('보관한 자료로 게임이 돔', Number.isFinite(g.cash), g.cash);
{ // 첫 접속: 잠깐 끊긴 서버는 다시 물어보고, 서버가 없는 곳(404)에서만 예시로 돈다
  const was = globalThis.fetch; let hits = 0; const run = async f => { hits = 0; globalThis.fetch = async () => { hits++; return f(hits); }; return Api.status(true, 1); }, html = status => ({ ok: false, status, json: async () => { throw new Error('html'); } }), live = { ok: true, status: 200, json: async () => ({ key: true, editable: false, quota: {} }) };
  let x = await run(k => k < 3 ? html(502) : live); ok('두 번 끊겨도 실제 자료로', x.key && !x.demo && hits === 3, [x, hits]); x = await run(k => { if (k < 2) throw new Error('끊김'); return live; }); ok('연결이 한 번 끊겨도 실제 자료로', x.key && hits === 2);
  x = await run(() => html(404)); ok('서버가 없는 곳은 바로 예시', x.demo && hits === 1, hits); x = await run(() => html(503)); ok('계속 안 되면 예시', x.demo && hits === 4, hits); globalThis.fetch = was;
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

// 입구(유형 테스트, 추천, 궁합, 링크)와 게임 요소(홍보, 순위, 단계, 배지) 시험
import * as Q from '../web/js/quiz.js';
import * as E from '../web/js/engine.js';
import * as P from '../web/js/pixel.js';
import { BUZZ, buzzOf, canBuzz } from '../web/js/buzz.js';
import { LEVELS, levelOf, rankOf, ladder, badgesOf, newsOf } from '../web/js/game.js';
import { josa } from '../web/js/fmt.js';
import { sampleSignals } from '../web/js/sample.js';
import { assumedSignals } from '../web/js/genrank.js';
import { MARKETS } from '../web/js/markets.js';
import { TYPES, CHANNEL_TEXT } from '../web/js/guide.js';
// jsc 에는 브라우저의 글자 변환 도구가 없어 같은 일을 하는 것을 넣는다
const A64 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
globalThis.TextEncoder ||= class { encode(s) { return Uint8Array.from(unescape(encodeURIComponent(s)), c => c.charCodeAt(0)); } };
globalThis.TextDecoder ||= class { decode(b) { return decodeURIComponent(escape(String.fromCharCode(...b))); } };
globalThis.btoa ||= s => { let o = ''; for (let i = 0; i < s.length; i += 3) { const b = [0, 1, 2].map(k => s.charCodeAt(i + k)), v = (b[0] << 16) | ((b[1] || 0) << 8) | (b[2] || 0); o += A64[v >> 18] + A64[v >> 12 & 63] + (i + 1 < s.length ? A64[v >> 6 & 63] : '=') + (i + 2 < s.length ? A64[v & 63] : '='); } return o; };
globalThis.atob ||= s => { let o = '', v = 0, b = 0; for (const c of s) { const i = A64.indexOf(c); if (i < 0) throw new Error('atob'); v = v << 6 | i; b += 6; if (b >= 8) { b -= 8; o += String.fromCharCode(v >> b & 255); } } return o; };
let bad = 0, n = 0;
const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const finite = (o, path = '') => { for (const k in o) { const v = o[k]; if (typeof v === 'number' && !Number.isFinite(v)) return path + k; if (v && typeof v === 'object') { const r = finite(v, path + k + '.'); if (r) return r; } } return null; };
const G = { KR: sampleSignals('ko'), US: sampleSignals('en'), JP: sampleSignals('ja') }; for (const k in MARKETS) G[k] ||= assumedSignals();
const codes = Object.keys(Q.CEO), J = JSON.stringify;

{ // 모든 답 조합
  const seen = {}; for (let i = 0; i < 2 ** Q.QUESTIONS.length; i++) { const r = Q.scoreOf(Q.QUESTIONS.map((_, k) => i >> k & 1)); seen[r.code] = (seen[r.code] || 0) + 1; ok('점수 범위', r.stats.length === 5 && r.stats.every(x => Number.isInteger(x) && x >= 1 && x <= 10), r.stats); }
  ok('여덟 유형이 모두 나옴', codes.length === 8 && codes.every(c => seen[c]), seen); ok('한 유형에 몰리지 않음', Math.max(...Object.values(seen)) < 2 * Math.min(...Object.values(seen)), seen);
}
for (const t of Object.keys(Q.INTERESTS)) for (const style of Object.keys(Q.STYLES)) { const r = Q.recommend({ code: 'TGW', likes: [t], style }, 9); ok('추천은 9개, 겹치지 않음', r.length === 9 && new Set(r.map(x => x.id)).size === 9); ok('첫 추천은 고른 취향', r[0].tags.includes(t) || !Q.ITEMS.some(x => x.tags.includes(t) && (style === 'digital' ? ['digital', 'saas'].includes(x.kind) : x.kind === style)), [t, style, r[0].name]); if (style !== 'any') ok('첫 세 개는 고른 종류', r.slice(0, 3).every(x => style === 'digital' ? ['digital', 'saas'].includes(x.kind) : x.kind === style), [t, style, r.slice(0, 3).map(x => x.name)]); }
for (const a in Q.INTERESTS) for (const b in Q.INTERESTS) if (a !== b) { const r = Q.recommend({ code: 'PCF', likes: [a, b], style: 'any' }); ok('고른 취향이 첫 세 개에 모두 나옴', [a, b].every(t => r.some(x => x.tags.includes(t))), [a, b, r.map(x => x.name)]); }
for (const a of codes) for (const b of codes) { // 궁합은 누가 열어도 같다
  const x = { code: a, stats: [8, 4, 6, 7, 5] }, y = { code: b, stats: [3, 9, 6, 2, 8] }, m = Q.match(x, y), w = Q.match(y, x); ok('궁합 범위', m.score >= 41 && m.score <= 97); ok('서로 같은 점수와 역할', m.score === w.score && m.role.a === w.role.b && m.role.b === w.role.a && m.title === w.title, [a, b, m, w]); }
{ const m = codes.flatMap(a => codes.map(b => Q.match({ code: a, stats: [5, 5, 5, 5, 5] }, { code: b, stats: [5, 5, 5, 5, 5] }).title)); ok('궁합 결과가 여러 가지', new Set(m).size === 4, [...new Set(m)]); }
{ // 링크: 남이 만든 값도 안전하게
  const a = { n: '지민', t: 'PCW', s: [9, 3, 3, 10, 7] }, u = Q.unpack('#ceo=' + Q.pack(a)); ok('유형 링크', u.name === '지민' && u.code === 'PCW' && J(u.stats) === J(a.s));
  const v = Q.unpack('#vs=' + Q.pack({ n: '', b: '느린상점', i: 'balm', c: -5e5, r: 1.4e8, k: 6, m: 24, l: 2 })); ok('도전장', v.name === '친구' && v.item === 'balm' && v.cash === -500000 && v.rank === 6 && v.months === 24, v);
  ok('순위 밖', Q.unpack('#vs=' + Q.pack({ b: 'x', c: 1, r: 1, m: 3, l: 0 })).rank === null); ok('넘치는 값은 줄임', Q.unpack('#vs=' + Q.pack({ b: 'x'.repeat(200), c: 1e99, r: 1, m: 900, l: 77, i: '__proto__' })).brand.length === 40);
  for (const x of ['', '#', '#ceo=', '#ceo=xxxxxxxxxxxx', '#vs=eyJjIjoiYSJ9', '#other=abcdefghij', '#ceo=' + Q.pack({ t: 'constructor', s: [1, 1, 1, 1, 1] }), '#ceo=' + Q.pack({ t: 'PCW', s: [1, 2] }), '#ceo=' + Q.pack({ t: 'PCW', s: [99, 1, 1, 1, 1] }), '#ceo=' + Q.pack({ t: 'PCW', s: ['<', 1, 1, 1, 1] }), '#vs=' + Q.pack({ c: 'a', r: 1, m: 1 })]) ok('이상한 링크는 무시', Q.unpack(x) === null, x);
}
for (const [w, k] of [['고양이 모양 키링', 'fashion'], ['수제 쿠키', 'food'], ['수면 앱', 'app'], ['영어 과외', 'coach'], ['비건 립밤 크림', 'scent'], ['아무 말', 'home'], ['', 'home']]) ok('종류 짐작 ' + w, Q.guessKind(w)[1] === k, Q.guessKind(w));
{ const L = [['products-beauty-fragrance', '향수', 3], ['places-x', '동네 및 주거 지역', 2], ['products-beauty-bath', '배스 및 바디케어', 3], ['products-beauty-skincare', '스킨케어', 3], ['products-fashion-accessories', '패션 잡화', 3], ['products-home-lighting', '조명', 3]].map(([key, name_ko, level]) => ({ key, name_ko, level, brands: 50 }));
  ok('추천 아이템은 정해 둔 분야', Q.pickCats({ item: 'cream', name: '우리 동네 재료 핸드크림', type: 'scent' }, L)[0].key === 'products-beauty-bath'); ok('끝 낱말로 찾음', Q.pickCats({ item: null, name: '노란 고체향수', type: 'home' }, L)[0].name === '향수');
  ok('앞 낱말에 속지 않음', !Q.pickCats({ item: null, name: '동네 키링', type: 'fashion' }, L).some(c => c.key === 'places-x')); ok('못 찾으면 종류의 분야', Q.pickCats({ item: null, name: '키링', type: 'fashion' }, L)[0].key === 'products-fashion-accessories'); ok('빈 목록', Q.pickCats({ item: 'balm', name: 'x', type: 'scent' }, []).length === 0); }
for (const x of Q.ITEMS) { ok('아이템 분류', TYPES[x.kind]?.[x.type] && x.tags.every(t => Q.INTERESTS[t]) && x.cats.length > 0, x.id); // 추천 아이템으로 시작하면 해볼 만해야 한다
  const c = Q.quickCfg(x, { brand: '모루', code: 'TCW' }); ok('판매처', !!CHANNEL_TEXT[x.kind][c.channel]); const s = E.newGame(c, G, 1), m = E.monteCarlo(s, { plan: Q.firstPlan(E.defaultPlan(c), 'TCW'), buzz: true, projects: true }, 40); ok('처음 하는 사람도 버틸 만함 ' + x.name, m.survive >= 0.6 && !finite(m), m.survive); }

const cfg = (o = {}) => Object.assign(Q.quickCfg(Q.itemOf('balm'), { brand: '모루', code: 'TGW' }), o), step = (s, buzz) => E.step(s, { ...E.defaultPlan(s.cfg), buzz });
for (const b of BUZZ) for (const o of b.opts) { const s = E.newGame(cfg(), G, 11); s.cash = 9e7; s.markets.KR.fans = 2000; const keep = J(s), r = step(s, { id: b.id, opt: o.id, at: 'KR' }), x = r.ledger[0];
  ok('홍보 실행 ' + o.id, x.buzz?.opt === o.id && x.cost.홍보 === o.cost && x.buzz.views > 0 && !finite(r), x.buzz); ok('원래 상태는 그대로', J(s) === keep); ok('돈이 맞음', Math.abs(s.cash + x.profit - r.cash) < 1, [s.cash + x.profit, r.cash]); ok('결과 문장', x.buzz.text.length > 5); }
{ const s = E.newGame(cfg(), G, 3); s.cash = 1e5; const r = step(s, { id: 'collab', opt: 'star', at: 'KR' }); ok('돈이 모자라면 하지 않음', !r.ledger[0].buzz && r.ledger[0].cost.홍보 === 0); ok('모르는 홍보', !step(E.newGame(cfg(), G, 3), { id: 'x', opt: 'y', at: 'KR' }).ledger[0].buzz && !canBuzz(s, buzzOf(null))); ok('안 연 나라면 본국에서', step(E.newGame(cfg(), G, 3), { id: 'reels', opt: 'skit', at: 'US' }).ledger[0].buzz.at === 'KR'); }
{ const sum = b => { let t = 0; for (let i = 1; i <= 60; i++) { let s = E.newGame(cfg(), G, i * 7919); for (let k = 0; k < 3; k++) { s = step(s, b); if (s.pending) s = E.applyEvent(s, 0); } t += s.ledger.reduce((a, x) => a + x.visits, 0); } return t; }; ok('릴스를 올리면 방문이 늘어남', sum({ id: 'reels', opt: 'making', at: 'KR' }) > sum(null) * 1.03); }
{ // 순위와 단계
  const s = G.KR, top = s.comp[0].rate; ok('0이면 순위 밖', rankOf(s, 0).out && rankOf(assumedSignals(), 0.1) === null); ok('1위', rankOf(s, top + 0.01).rank === 1); const mid = ladder(s, (s.comp[3].rate + s.comp[4].rate) / 2); ok('가운데 순위', mid.rank === 5 && mid.rival.name === s.comp[3].name && mid.up.at(-1).rank === 4 && mid.down[0].rank === 6, mid); ok('1위면 다음 상대 없음', ladder(s, 1).rival === null); ok('오를 수 있는 끝은 1위가 아님', ladder(s, 0.1).best > 1);
  const row = (rev, sea) => ({ revenue: rev, markets: { KR: { orders: 5 }, ...(sea ? { US: { orders: 1 } } : {}) } }); ok('노점에서 시작', levelOf([]).i === 0); ok('매출로 자람', levelOf([row(1e6)]).i === 1 && levelOf([row(5e6), row(0)]).i === 2); ok('글로벌은 해외 주문이 있어야', levelOf([row(9e7)]).i === 3 && levelOf([row(9e7, true)]).i === 4 && levelOf([row(9e7, true)]).next === null); }
{ let s = E.newGame(cfg(), G, 5), pl = E.defaultPlan(s.cfg), ranks = 0; ok('첫 달 전에는 소식 없음', newsOf(s).length === 0 && badgesOf(s).every(b => !b.month)); while (!s.over) { s = E.step(s, { ...pl, buzz: { id: 'reels', opt: 'making', at: 'KR' } }); while (s.pending) s = E.applyEvent(s, 0); const L = newsOf(s); ok('소식에 빈 말이 없음', L.every(x => x.t && !/undefined|NaN/.test(x.t + x.d)), L); ranks += L.filter(x => x.k === 'rank').length; } ok('순위 소식이 있음', ranks > 0); ok('업적 20개', badgesOf(s).length === 20 && badgesOf(s).some(b => b.month)); }
const { ANIMALS, srcOf } = await import('../web/js/animals.js'), bytes = f => { try { return readFile('web/' + f, 'binary').length; } catch { return 0; } };
  ok('유형마다 동물이 하나', codes.every(c => ANIMALS[c]) && new Set(codes.map(c => ANIMALS[c].file)).size === 8);
  for (const c of codes) { ok('동물 그림', P.personSvg(c, '<b>').startsWith('<img') && !P.personSvg(c, '<b>').includes('<b>')); ok('그림 파일', bytes(srcOf(c, false)) > 1e4 && bytes(srcOf(c, true)) > 1e4, c); ok('가게 앞에 서 있음', P.sceneSvg(1, 0, '가게', c, 3).includes(srcOf(c))); }
  ok('손님은 사람 그림', P.personSvg('fan').startsWith('<svg')); LEVELS.forEach((_, i) => ok('가게 그림', P.shopSvg(i, i, '<b>&"').includes('&#60;b&#62;') && !P.sceneSvg(i, 9, '<img>', 'TGW', 6).includes('<img')));
ok('조사', josa('매장', '으로', '로') === '매장으로' && josa('가게', '으로', '로') === '가게로' && josa('건물', '으로', '로') === '건물로' && josa('지민', '이', '가') === '지민이' && josa('Kim', '이', '가') === 'Kim가');
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

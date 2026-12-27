// CEO 최종 성적표와 경쟁사 배틀 시험: 화면에 적힌 값이 장부에서 다시 센 값과 같은가
import * as Q from '../web/js/quiz.js';
import * as E from '../web/js/engine.js';
import * as R from '../web/js/report.js';
import { levelOf, LEVELS } from '../web/js/game.js';
import { sampleSignals } from '../web/js/sample.js';
globalThis.innerWidth = 1200; globalThis.document ||= { addEventListener() {}, querySelector: () => null, querySelectorAll: () => [] }; globalThis.location = { hostname: 'localhost', host: 'localhost', origin: '', pathname: '/' }; globalThis.matchMedia ||= () => ({ matches: false, addEventListener() {} });
const C = await import('../web/js/ceo.js');
let bad = 0, n = 0; const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const copy = o => JSON.parse(JSON.stringify(o)), S = { KR: sampleSignals('ko'), US: sampleSignals('en') }, strange = t => /undefined|NaN|\[object|=>|Infinity|null/.test(String(t));
const run = (item, seed, code = 'TGW', x = {}) => { const cfg = Q.quickCfg(Q.itemOf(item), { brand: '모루', code }); let s = E.newGame(cfg, copy(S), seed), k = seed; const plan = { ...Q.firstPlan(E.defaultPlan(cfg), code), ...x }, log = [], snaps = []; while (!s.over) { log.push({ plan: copy(plan) }); s = E.step(s, plan); if (s.pending) { snaps.push(R.snap(s)); s = E.applyEvent(s, k++ % E.eventOf(s).choices.length); } } return { s, log, snaps }; };
let kinds = new Set(), moved = 0, dead = 0, alts = 0, levels = new Set();
for (const item of ['balm', 'shoot']) for (let seed = 1; seed <= 14; seed++) for (const x of [{}, { ads: { KR: 9e5 } }]) {
  const code = seed % 2 ? 'TGW' : 'PCF', { s, log, snaps } = run(item, seed, code, x), st = { game: s, log, me: { code, stats: [5, 5, 5, 5, 5] } }, L = s.ledger, o = C.overall(s, log), G = R.grades(s, log);
  if (s.over.kind === 'bankrupt') { dead++; ok('문 닫은 판은 D', o.g === 'D'); } else { const m = G.reduce((a, g) => a + 'DCBA'.indexOf(g.g) + 1, 0) / G.length; ok('종합 등급은 과목 평균', o.g === (m >= 3.5 ? 'A' : m >= 2.5 ? 'B' : m >= 1.5 ? 'C' : 'D'), [o, m]); }
  ok('유형은 등급에 영향이 없음', C.overall({ ...s, me: 'x' }, log).g === o.g);
  const t = C.turn(s, code); ok('유형 변화', !!Q.CEO[t.to] && (t.to === t.from) === (t.why.length === 0), t); ok('결정이 적으면 그대로', t.n >= 3 || t.to === t.from); if (t.to !== t.from) moved++; ok('테스트를 안 했으면 시작 유형 없음', C.turn(s).from === null && !/시작 유형<\/span>/.test(String(C.ceoReport({ ...st, me: null }))));
  const v = C.growth(s); ok('첫 단계는 문 연 날', v[0].i === 0 && v[0].month === 0); ok('마지막은 지금 단계', v.at(-1).i === levelOf(L, s.cfg.home).i); ok('실제로 그달에 올라섬', v.slice(1).every(g => levelOf(L.slice(0, g.month), s.cfg.home).i === g.i && levelOf(L.slice(0, g.month - 1), s.cfg.home).i < g.i && L[g.month - 1].revenue === g.revenue)); v.forEach(g => levels.add(g.i));
  const A = C.chances(s, log, null); ok('세 개까지, 큰돈부터', A.length <= 3 && A.every((a, i) => !i || A[i - 1].won >= a.won) && !A.some(a => strange(a.t + a.d))); ok('계산 전에는 다른 선택을 말하지 않음', A.every(a => !a.alt && a.k !== 'swing')); A.forEach(a => kinds.add(a.k));
  const lost = A.find(a => a.k === 'lost'), sum = L.reduce((a, y) => a + (y.lost || 0), 0); if (lost) ok('놓친 주문 셈', lost.t.includes(Math.round(sum).toLocaleString('ko-KR')) && Math.abs(lost.won - Math.max(0, sum * E.unitEconomics(s.cfg, 'KR', s.params).margin)) < 1);
  if (seed < 4 && x.ads) { const swing = { done: true, list: R.swings(s, snaps, log, 8) }, B = C.chances(s, log, swing), b = B.find(a => a.k === 'swing'), y = R.swingText(swing.list).bad; if (b) { alts++; ok('대안은 계산된 값', y.lose.sure && Math.abs(b.won + y.lose.cash) < 1 && /골랐다면/.test(b.alt)); } ok('계산 중에는 붙지 않음', !C.chances(s, log, { ...swing, done: false }).some(a => a.alt)); }
  const h = String(C.ceoReport(st)); ok('성적표 화면', /나의 CEO 최종 성적표/.test(h) && /data-act="cardimg"/.test(h) && /data-act="retry"/.test(h) && /실제 수익이 아닙니다/.test(h) && !strange(h)); ok('올라선 단계 수만큼만', h.split('<ol class="years">')[1].split('</ol>')[0].split('<li>').length - 1 === v.length);
  // 배틀
  const F = C.foes(s), c = F.first, r = String(C.rivalCard(st)), mine = s.markets.KR.ai; ok('배틀 화면', !strange(r) && /지어낸 예시/.test(r) && !/실제 측정값/.test(r)); ok('이긴 쪽', mine > c.rate ? /차이로 앞섭니다/.test(r) && !/차이로 [^<]+[이가] 앞섭니다/.test(r) : mine === c.rate || /앞섭니다/.test(r)); ok('상대 고르기', F.list.length >= 3 && F.list.length <= 10 && F.list.every(f => C.rivalCard({ ...st, foe: f.name }) && String(C.rivalCard({ ...st, foe: f.name })).includes(`<h3>${f.name}</h3>`)), F.list.map(f => f.name));
  const first = L.find(y => y.markets.KR.ai > c.rate); ok('처음 제친 달', first ? r.includes(`${first.month}개월차에`) : /아직 한 번도/.test(r));
  const q = copy(s); q.signals.KR.source = 'genrank'; const z = String(C.rivalCard({ ...st, game: q })); ok('실제 값과 계산 값의 꼬리표', /tag real/.test(z) && /tag calc/.test(z) && /실제 측정값/.test(z) && !/지어낸/.test(z) && !strange(z));
}
{ const { s, log } = run('balm', 3), g = { ...copy(s), over: null }; const h = String(C.ceoReport({ game: g, log, me: null })); ok('도중에는 중간 성적표', /중간 성적표/.test(h) && !/cardimg|retry|놓친 기회/.test(h)); const e = copy(s); e.signals.KR.comp = []; ok('경쟁 자료가 없으면 배틀을 뺌', C.rivalCard({ game: e, log }) === ''); }
ok('여러 까닭이 나옴', kinds.size >= 3, [...kinds]); ok('유형이 바뀐 판이 있음', moved > 3, moved); ok('단계가 여러 가지', levels.size >= 3, [...levels]); ok('대안이 붙은 판이 있음', alts > 0, alts);
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

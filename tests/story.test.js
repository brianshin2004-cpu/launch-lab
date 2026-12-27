// 이야기(사건, 이어지는 사건), 만족도와 예약 주문, 브랜드 SNS, 업적 보상, 경영 파트너, 성적표 시험
import * as Q from '../web/js/quiz.js';
import * as E from '../web/js/engine.js';
import * as W from '../web/js/state.js';
import * as R from '../web/js/report.js';
import * as M from '../web/js/partner.js';
import { EVENTS, LEANS, titleOf } from '../web/js/events.js';
import { CAST } from '../web/js/cast.js';
import { eventSvg, faceSvg, iconSvg } from '../web/js/pixel.js';
import { feedOf, voiceOf, TONES } from '../web/js/sns.js';
import { AWARDS, badgesOf } from '../web/js/awards.js';
import { buzzOf, costOf } from '../web/js/buzz.js';
import { sampleSignals } from '../web/js/sample.js';
let bad = 0, n = 0;
const ok = (name, c, x) => { n++; if (!c) { bad++; print('FAIL ' + name + (x !== undefined ? ' ' + JSON.stringify(x) : '')); } };
const copy = o => JSON.parse(JSON.stringify(o)), mean = a => a.reduce((x, y) => x + y, 0) / a.length, G = { KR: sampleSignals('ko'), US: sampleSignals('en') };
const start = (item, seed = 1) => { const c = Q.quickCfg(Q.itemOf(item), { brand: '모루', code: 'TGW' }); return E.newGame(c, G, seed); }, planOf = (s, x = {}) => ({ ...Q.firstPlan(E.defaultPlan(s.cfg), 'TGW'), ...x });
const strange = t => /undefined|NaN|\[object|function|=>|Infinity|null/.test(String(t));
const run = (item, seed, pick = 0, plan = {}, tone) => { let s = start(item, seed), k = pick; const pl = planOf(s, plan), log = [], snaps = []; while (!s.over) { log.push({ plan: copy(pl) }); s = E.step(s, pl); if (s.pending) { snaps.push(R.snap(s)); s = E.applyEvent(s, k++ % E.eventOf(s).choices.length); } if (tone && !s.over) s = E.applyReply(s, tone); } return { s, log, snaps, pl }; };
const REELS = { buzz: { id: 'reels', opt: 'skit', at: 'KR' } };

{ // 사건 목록의 모양
  ok('사건 이름이 겹치지 않음', new Set(EVENTS.map(e => e.id)).size === EVENTS.length); ok('사건이 충분함', EVENTS.length >= 25, EVENTS.length);
  for (const e of EVENTS) { ok(e.id + ' 등장인물', !!CAST[e.who]); ok(e.id + ' 선택지 2~3개', e.choices.length >= 2 && e.choices.length <= 3); ok(e.id + ' 기본 선택', !!e.choices[e.def]); ok(e.id + ' 성향', e.choices.every(c => LEANS[c.lean])); ok(e.id + ' 성향이 모두 같지는 않음', new Set(e.choices.map(c => c.lean)).size > 1); const a = eventSvg(e); ok(e.id + ' 그림', a.startsWith('<svg') && !strange(a)); }
  for (const c in CAST) ok('얼굴 ' + c, ['wow', 'worry', 'happy', undefined].every(m => !strange(faceSvg(c, m)))); for (const i of ['heart', 'cash', 'bolt', 'gem', 'shield', 'people']) ok('그림 ' + i, iconSvg(i).length > 200);
}
{ // 모든 사건의 모든 선택을 실제 상황에서 골라 본다: 글이 온전하고, 장부가 맞고, 화면에 보인 변화가 실제 변화와 같다
  const done = new Set(), base = [];
  for (const [i, item] of ['balm', 'shoot', 'balm', 'shoot'].entries()) { const { s } = run(item, 3 + i, i, i % 2 ? REELS : {}); let z = start(item, 3 + i), pl = planOf(z, REELS); for (let k = 0; k < 9 && !z.over; k++) { z = E.step(z, pl); if (z.pending) z = E.applyEvent(z, 0); } if (!z.over) base.push(z); ok('끝까지 감', !!s.over); }
  for (const b of base) for (const e of EVENTS) for (let c = 0; c < e.choices.length; c++) for (const seed of [11, 12, 13]) {
    const s = copy(b); s.signals = b.signals; s.pending = e.id; s.ctx = { n: 12 }; s.rng = seed; const before = W.measure(s), keep = JSON.stringify(s), t = [titleOf(e, s), e.text(s), e.choices[c].label, e.choices[c].hint];
    const z = E.applyEvent(s, c), r0 = z.ledger.at(-1), r = { ...r0, event: r0[r0.now] }, d = W.gap(before, W.measure(z)); done.add(e.id + c);
    ok(e.id + c + ' 글', !strange(t.join(' ') + r.event.result) && r.event.title === t[0], [t, r.event.result]); ok(e.id + c + ' 원래 상태를 건드리지 않음', JSON.stringify(s) === keep);
    ok(e.id + c + ' 보여 준 변화 = 실제 변화', JSON.stringify(d) === JSON.stringify(r.event.diff), [d, r.event.diff]); ok(e.id + c + ' 통장과 장부', Math.abs(z.cash - s.cash - (r.profit - s.ledger.at(-1).profit) - (r.funds - s.ledger.at(-1).funds)) < 1, e.id); ok(e.id + c + ' 범위', z.energy >= 0 && z.energy <= 100 && W.joyOf(z) >= 0 && W.joyOf(z) <= 100 && z.stock >= 0);
  }
  ok('모든 선택을 시험함', done.size === EVENTS.reduce((a, e) => a + e.choices.length, 0));
}
{ // 기획의 핵심 장면: 릴스가 터졌는데 재고가 없다
  const e = EVENTS.find(e => e.id === 'rush'); let hit = null; for (let seed = 1; seed < 60 && !hit; seed++) { let s = start('balm', seed); const pl = planOf(s, REELS); while (!s.over) { s = E.step(s, pl); if (s.pending === 'rush' && s.ledger.at(-1).buzz?.viral) { hit = s; break; } if (s.pending) s = E.applyEvent(s, E.eventOf(s).def); } }
  ok('릴스가 터지고 재고가 모자란 달이 나옴', !!hit); const lost = hit.ledger.at(-1).lost, z = [0, 1, 2].map(i => E.applyEvent(hit, i)), d = z.map(s => s.ledger.at(-1).event.diff);
  ok('놓친 주문이 있음', lost >= 3); ok('예약 판매: 돈이 먼저 들어오고 보낼 예약이 생김', d[0].cash > 0 && d[0].owed > 0 && W.owedOf(z[0]) > 0, d[0]); ok('긴급 생산: 지금 팔리고 기력이 줄고, 예약보다 남는 돈이 적음', d[1].orders > 0 && d[1].energy < 0 && !d[1].owed && d[1].cash / d[1].orders < d[0].cash / d[0].owed, d[1]);
  ok('한정판: 돈은 그대로, 팔로워는 늘고 만족도는 떨어짐', !d[2].cash && d[2].fans > 0 && d[2].joy < 0, d[2]); ok('세 선택이 서로 다른 지표를 움직임', new Set(d.map(x => Object.keys(x).join())).size === 3);
  ok('제목이 상황에 맞음', /릴스|터/.test(titleOf(e, hit)), titleOf(e, hit)); let s = z[0]; const pl = planOf(s), owed = W.owedOf(s); for (let k = 0; k < 4 && W.owedOf(s) && !s.over; k++) { s = E.step(s, pl); if (s.pending) s = E.applyEvent(s, E.eventOf(s).def); } ok('예약 물건은 결국 보내거나 돈을 돌려줌', s.over?.kind === 'bankrupt' || W.owedOf(s) === 0, [owed, W.owedOf(s)]); ok('예약을 처리한 기록', s.ledger.some(x => x.kept?.n));
}
{ // 이어지는 사건은 앞선 선택이 있어야만 나온다
  const after = { delay: 'rush', defect: 'rush', resell: 'rush', regular2: 'regular' }, saw = {}; for (let seed = 1; seed <= 40; seed++) { const { s } = run(seed % 2 ? 'balm' : 'shoot', seed, seed, REELS), ids = s.ledger.map(x => x.event?.id); ids.forEach((id, i) => { if (after[id]) { saw[id] = 1; ok(id + ' 앞에 ' + after[id], ids.slice(0, i).includes(after[id]), ids); } }); const L = s.ledger; ok('장부', L.every((x, i) => i === 0 || Math.abs(x.cash - L[i - 1].cash - x.profit - (x.funds || 0)) < 2)); ok('한 달에 사건 하나까지', L.length <= 24); ok('만족도 기록', L.every(x => x.joy >= 0 && x.joy <= 100)); }
  ok('이어지는 사건이 실제로 나옴', Object.keys(saw).length >= 3, saw);
}
{ // 만족도가 돈으로 이어진다: 같은 가게, 같은 운, 만족도만 다르게
  const f = joy => mean([1, 2, 3, 4, 5, 6].map(seed => { let s = start('balm', seed); const pl = planOf(s); for (let k = 0; k < 6 && !s.over; k++) { s.joy = joy; s = E.step(s, pl); s.pending = null; } return s.ledger.reduce((a, x) => a + x.revenue, 0); })), lo = f(40), mid = f(70), hi = f(90); ok('만족도가 높을수록 더 팔림', lo < mid && mid < hi, [lo, mid, hi]); ok('만족도만으로 두 배가 되지는 않음', hi < lo * 2, [lo, hi]);
}
{ // 투자와 대출은 이익이 아니다
  let s = start('balm', 4); const pl = planOf(s); for (let k = 0; k < 8; k++) { s = E.step(s, pl); if (s.pending) s = E.applyEvent(s, E.eventOf(s).def); } s.pending = 'invest'; const p0 = s.ledger.at(-1).profit, own = W.ownCash(s); let z = E.applyEvent(s, 0); ok('투자금은 통장으로만', z.cash - s.cash === 2e7 && z.ledger.at(-1).profit === p0 && z.ledger.at(-1).funds >= 2e7); ok('내 힘으로 남긴 돈은 그대로', Math.abs(W.ownCash(z) - own) < 1); z = E.step(z, pl); ok('이익이 나면 투자자 몫이 나감', z.ledger.at(-1).profit <= 0 || z.ledger.at(-1).cost['나누는 몫'] > 0);
  s.pending = 'loan'; let q = E.applyEvent(s, 0), paid = 0; const out = q.later.filter(x => x.why === '대출 상환'); ok('대출은 열두 번 갚음', out.length === 12); ok('갚는 돈 = 빌린 돈 + 이자', Math.abs(out.reduce((a, x) => a - x.cash, 0) - 1.05e7) < 10); const c0 = q.cash, m0 = q.month; q.pending = null; q = E.step(q, pl); const x = q.ledger.at(-1); ok('원금은 이익에서 빼지 않음', Math.abs(x.funds + 833333) < 1 && Math.abs(x.settled + 41667) < 50, [x.funds, x.settled]);
}
{ // 브랜드 SNS
  let s = start('balm', 2); const pl = planOf(s, REELS); ok('첫 달 전에는 글이 없음', feedOf(s) === null); s = E.step(s, pl); s.pending = null; const f = feedOf(s), again = feedOf(s); ok('같은 달에는 같은 글', JSON.stringify(f) === JSON.stringify(again)); ok('네 말투의 답', Object.keys(TONES).every(t => f.ask.a[t]?.length > 5)); ok('글이 온전함', !strange(JSON.stringify([f.text, f.ask, f.other]).replace(/null/g, '')));
  const z = E.applyReply(s, 'warm'), y = E.applyReply(z, 'real'); ok('답글은 한 달에 한 번', z.ledger.at(-1).sns && JSON.stringify(y) === JSON.stringify(z)); s.pending = 'rush'; ok('사건이 있으면 먼저 정한다', !E.applyReply(s, 'warm').ledger.at(-1).sns);
  const a = run('balm', 6, 0, REELS, 'warm').s, b = run('balm', 6, 0, REELS).s; ok('같은 말투로 답하면 말투가 굳음', voiceOf(a).steady && voiceOf(a).k === 'warm' && !voiceOf(b).steady); const texts = new Set(), ids = []; let u = start('balm', 9); while (!u.over) { u = E.step(u, planOf(u, REELS)); if (u.pending) u = E.applyEvent(u, E.eventOf(u).def); if (u.over) break; const g = feedOf(u); texts.add(g.ask.text); ids.push(g.ask.id); u = E.applyReply(u, 'real'); } ok('댓글이 다양함', texts.size >= 7, texts.size);
  const d = ['warm', 'witty', 'cool', 'real'].map(t => mean([1, 2, 3, 4, 5, 6, 7, 8].map(seed => W.joyOf(run('balm', seed, 0, REELS, t).s)))); ok('어느 말투도 지나치게 유리하지 않음', Math.max(...d) - Math.min(...d) < 12, d);
}
{ // 업적 보상이 실제 숫자를 바꾼다
  ok('업적 20개', AWARDS.length === 20); const s = start('balm', 1), z = copy(s); ok('시작할 때는 없음', badgesOf(s).every(b => !b.month && b.gives && b.how)); z.perks = { black: 1 }; ok('공장 할인', Math.abs(W.unitCost(z) / W.unitCost(s) - 0.97) < 1e-9); const b = buzzOf({ id: 'collab', opt: 'nano' }) || buzzOf({ id: 'collab', opt: 'micro' }); if (b) { const f = copy(s); f.perks = { fans: 1 }; ok('협업 할인', costOf(f, b) < costOf(s, b)); }
  const g = run('balm', 6, 0, REELS).s, got = badgesOf(g).filter(b => b.month); ok('달성한 달이 기록됨', got.length >= 2 && got.every(b => b.month >= 1 && b.month <= 24), got.map(b => b.id));
}
{ // 경영 파트너: 비교는 하되 답을 정하지 않는다
  let s = start('balm', 5); const pl = planOf(s, REELS); while (!s.pending) s = E.step(s, pl); const keep = JSON.stringify(s), w = M.weigh(s, pl, 20), e = E.eventOf(s); ok('선택마다 결과가 하나씩', w.rows.length === e.choices.length && w.rows.every(r => Number.isFinite(r.cash) && r.low <= r.cash + 1 && r.joy >= 0 && r.broke >= 0)); ok('질문으로 끝남', /\?$/.test(w.ask), w.ask); ok('비교가 게임을 바꾸지 않음', JSON.stringify(s) === keep); ok('다시 해도 같은 비교', JSON.stringify(w) === JSON.stringify(M.weigh(s, pl, 20)));
  for (let i = 0; i < e.choices.length; i++) { const o = M.odds(s, i), z = E.applyEvent(s, i).ledger.at(-1).event.diff; for (const k in z) { const r = o.rows.find(r => r.k === k); ok('미리 보인 범위 ' + k, r && z[k] >= r.lo - Math.abs(r.lo) * 0.6 - 3 && z[k] <= r.hi + Math.abs(r.hi) * 0.6 + 3, [k, z[k], r]); } }
  let count = 0; for (let seed = 1; seed <= 6; seed++) { let z = start(seed % 2 ? 'balm' : 'shoot', seed); const p = planOf(z, REELS); while (!z.over) { const N = M.notes(z, p); count += N.length; ok('모리의 말', N.length >= 1 && N.length <= 2 && N.every(x => !strange(x.t + x.q) && /\?$/.test(x.q) && !/하세요|추천합니다|해야 합니다/.test(x.t + x.q)), N); z = E.step(z, p); if (z.pending) { const w2 = M.weigh(z, p, 6); ok('모든 사건에서 질문', /\?$/.test(w2.ask) && !strange(w2.ask), w2.ask); z = E.applyEvent(z, 1); } } } ok('할 말이 있음', count > 100);
}
{ // 성적표
  for (const [item, seed] of [['balm', 5], ['shoot', 8], ['balm', 12]]) { const { s, log, snaps } = run(item, seed, seed, REELS), g = R.grades(s, log), y = R.styleOf(s); ok('다섯 과목', g.length === 5 && g.every(x => 'ABCD'.includes(x.g) && !strange(x.t)), g); ok('성향 합 = 사건 수', y.by.reduce((a, x) => a + x.n, 0) === s.ledger.filter(x => x.event).length); ok('유형과 비교', ['TGW', 'PCF'].every(c => !strange(R.mirror(c, y))));
    // 되돌리기: 같은 운과 같은 선택이면 실제와 똑같이 끝난다
    const p = snaps[0], { row, ...rest } = copy(p); let z = { ...rest, signals: s.signals, params: s.params, cfg: { ...s.cfg }, ledger: [...s.ledger.slice(Math.max(0, p.month - 3), p.month - 1), row] }; while (true) { if (z.pending) z = E.applyEvent(z, s.ledger[z.month - 1].event.pick); if (z.over || z.month >= s.month) break; z = E.step(z, log[z.month].plan); } ok('되돌리면 실제와 같음', Math.abs(z.cash - s.cash) < 1, [z.cash, s.cash]);
    const keep = JSON.stringify(s), sw = R.swings(s, snaps.slice(0, 4), log, 10), t = R.swingText(sw); ok('비교에 내 선택은 없음', sw.every(x => x.others.every(o => o.label !== x.mine) && x.others.length >= 1)); ok('투자와 대출은 뺌', sw.every(x => !/투자|대출/.test(x.title))); ok('비교가 게임을 바꾸지 않음', JSON.stringify(s) === keep); ok('작은 차이는 내세우지 않음', (!t.good || t.good.win.sure) && (!t.bad || t.bad.lose.sure)); }
  const { s } = run('balm', 5, 0); ok('기록이 없으면 대처 과목을 뺌', R.grades(s, null).length === 4 && R.troubles(s, []) === null); ok('비교할 기록이 없으면 빈 목록', R.swings(s, [], []).length === 0);
}
{ // 대처하는 힘: 같은 문제를 겪은 달 수로 본다
  const L = (...m) => m.map((lost, i) => ({ month: i + 1, lost, limit: lost ? 'time' : null, energy: 80, profit: 1 })), P = cs => ({ plan: { time: { product: 5, support: 5 }, ads: {}, prices: {}, outsource: { cs } } }), T = (rows, plans) => R.troubles({ ledger: L(...rows) }, plans.map(P));
  ok('바로 고침', T([9, 0, 0, 0], [false, true, true, true])[0].wait === 1); ok('두 달 만에 고침', T([9, 9, 0, 0], [false, false, true, true])[0].wait === 2); const x = T([9, 0, 9, 9], [false, false, false, false])[0]; ok('띄엄띄엄 겪어도 센다', x.wait === null && x.n === 3, x); ok('문제가 없으면 비어 있음', T([0, 0, 0], [false, false, false]).length === 0);
}
{ // 예전 판에서 저장한 가게도 이어서 할 수 있다
  let s = start('balm', 3); const pl = planOf(s); for (let k = 0; k < 5; k++) { s = E.step(s, pl); s.pending = null; } for (const k of ['joy', 'owed', 'story', 'perks', 'seen', 'voice', 'quiet', 'moved']) delete s[k]; s.ledger.forEach(x => { delete x.joy; delete x.funds; delete x.need; }); W.mend(s); delete pl.cover; ok('빈칸을 채움', s.joy === 70 && Array.isArray(s.owed)); while (!s.over) { feedOf(s); M.notes(s, pl); s = E.step(s, pl); if (s.pending) s = E.applyEvent(s, 0); } ok('끝까지 감', Number.isFinite(s.cash) && R.grades(s, null).every(x => !strange(x.t)));
}
{ // 사건에서 산 AI 추천 효과가 다음 달 과제에 덮이지 않는다
  const s0 = start('balm', 3), push = x => { const s = copy(s0); s.markets.KR.aiPush = x; return s; }, pl = planOf(s0), cite = { ...pl, project: { id: 'cite', at: 'KR' } }, ai = (s, p) => E.step(s, p).markets.KR.ai;
  ok('사건 효과만', ai(push(0.14), pl) > ai(push(0), pl)); ok('과제 효과만', ai(push(0), cite) > ai(push(0), pl)); ok('사건과 과제가 함께 남음', ai(push(0.14), cite) > ai(push(0), cite) + 1e-6, [ai(push(0.14), cite), ai(push(0), cite)]);
}
{ // 도중에 배송 방법을 바꿔도 처음 조건과 그때의 형편은 그대로 남는다
  let s = start('balm', 3); const pl = planOf(s); s = E.step(s, pl); s.pending = 'love'; const was = R.snap(s); s.pending = null; s = E.step(s, { ...pl, ship: 'local' });
  ok('지금은 바뀐 방법으로 보냄', s.cfg.ship === 'local'); ok('비교할 때는 그달의 방법으로', R.wake(s, was).cfg.ship === 'direct', R.wake(s, was).cfg.ship);
  const c = E.startCfg(s); ok('다시 시작하면 처음 방법으로', c.ship === 'direct' && s.cfg.ship === 'local'); ok('나머지 설정은 같음', JSON.stringify({ ...c, ship: 0 }) === JSON.stringify({ ...s.cfg, ship: 0 })); const old = copy(s); delete old.ship0; ok('예전 저장도 열림', E.startCfg(old).ship === 'local');
}
print(bad ? `실패 ${bad}/${n}` : `통과 ${n}개`); if (bad) quit(1);

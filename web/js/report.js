// 창업 성적표: 결과와 함께 "어떻게 정했는가"를 본다. 모든 값은 장부와 결정 기록에서 계산한다
import * as E from './engine.js';
import { EVENTS, LEANS } from './events.js';
import { rankOf } from './awards.js';
import { topRate } from './engine.js';
import { joyOf } from './state.js';
import { won, int, pct, recent } from './fmt.js';

const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1), copy = o => JSON.parse(JSON.stringify(o));
const mark = (v, a, b, c) => v >= a ? 'A' : v >= b ? 'B' : v >= c ? 'C' : 'D';

// 결정 직전의 상태. 무거운 자료(시장 신호, 장부)는 빼고 담는다
export function snap(g) { const { signals, params, cfg, ledger, ...rest } = g; return copy({ ...rest, ship: cfg.ship, row: ledger.at(-1) }); }
export const wake = (g, p) => { const { row, ship, ...rest } = copy(p); return { ...rest, signals: g.signals, params: g.params, cfg: { ...g.cfg, ship: ship ?? g.cfg.ship }, ledger: [...g.ledger.slice(Math.max(0, p.month - 3), p.month - 1), row] }; };

// 문제가 생긴 뒤 몇 달 만에 계획을 바꿨나. log[m-1] = m개월차의 계획
export function troubles(g, log) {
  const out = [], L = g.ledger, share = p => p.time.support / (Object.values(p.time).reduce((a, b) => a + b, 0) || 1);
  if (!log || log.length < L.length) return null;
  const kinds = [
    ['손이 모자람', x => x.limit === 'time' && x.lost >= 3, (a, b) => share(b.plan) > share(a.plan) + 0.03 || (b.plan.outsource.cs && !a.plan.outsource.cs) || b.plan.project?.id === 'auto'],
    ['재고 부족', x => x.limit === 'stock' && x.lost >= 3, (a, b) => (b.plan.cover || 0) > (a.plan.cover || 0) || b.plan.order > 0 || (b.plan.autoOrder && !a.plan.autoOrder)],
    ['기력 바닥', x => x.energy < 35, (a, b) => b.plan.rest || (b.plan.outsource.cs && !a.plan.outsource.cs) || (b.plan.outsource.content && !a.plan.outsource.content)],
    ['적자 석 달', (x, i) => i >= 2 && [L[i], L[i - 1], L[i - 2]].every(y => y.profit < 0), (a, b) => JSON.stringify([a.plan.time, a.plan.ads, a.plan.prices, a.plan.outsource]) !== JSON.stringify([b.plan.time, b.plan.ads, b.plan.prices, b.plan.outsource])],
  ];
  for (const [name, bad, fix] of kinds) for (let i = 0; i < L.length; i++) if (bad(L[i], i)) {
    let k = i + 1; while (k < log.length && !fix(log[k - 1], log[k])) k++;
    const n = L.slice(i, k).filter((x, j) => bad(x, i + j)).length, done = k < log.length; // n: 계획을 바꾸기 전까지 같은 문제를 겪은 달
    out.push({ name, month: L[i].month, n, wait: done ? n : null }); i = done ? k : L.length;
  }
  return out;
}

export function styleOf(g) { // 어떤 것을 앞세워 골랐나
  const E1 = g.ledger.filter(x => x.event?.lean).map(x => x.event.lean), n = E1.length; if (!n) return null;
  const by = Object.keys(LEANS).map(k => ({ k, name: LEANS[k], n: E1.filter(x => x === k).length })).sort((a, b) => b.n - a.n), top = by[0];
  const T = { cash: ['계산기부터 두드리는 사장님', '돈이 새는 곳을 먼저 막았습니다.'], care: ['손님 얼굴부터 떠올리는 사장님', '비용이 들어도 손님 쪽으로 기울었습니다.'], grow: ['기회가 오면 잡는 사장님', '흔들려도 커지는 쪽을 골랐습니다.'], craft: ['이름을 걸고 만드는 사장님', '제품과 이름을 지키는 쪽을 골랐습니다.'], self: ['오래 가는 법을 아는 사장님', '지치지 않는 것도 실력이라고 봤습니다.'] };
  return { by, n, top: top.k, name: T[top.k][0], line: T[top.k][1], even: by[1].n === top.n };
}
export function mirror(code, s) { // 테스트에서 나온 유형과 실제 선택을 견준다
  if (!code || !s || s.n < 3) return ''; const f = k => (s.by.find(x => x.k === k)?.n || 0) / s.n, bold = f('grow'), safe = f('cash') + f('self');
  if (code[1] === 'G') return bold >= 0.35 ? '테스트에서도 "일단 지르는" 쪽이었고, 실제로도 그렇게 골랐습니다.' : safe >= 0.4 ? '테스트에서는 "일단 지르는" 쪽이었지만, 내 돈이 걸리자 신중해졌습니다.' : '테스트에서는 "일단 지르는" 쪽이었지만, 실제로는 손님과 제품을 먼저 봤습니다.';
  return bold >= 0.4 ? '테스트에서는 "재 보는" 쪽이었지만, 막상 기회가 오자 과감했습니다.' : safe >= 0.35 ? '테스트에서도 "재 보는" 쪽이었고, 실제로도 꼼꼼하게 골랐습니다.' : '테스트에서는 "재 보는" 쪽이었고, 실제로는 손님과 제품에 마음을 더 썼습니다.';
}

const STUCK = { '손이 모자람': '손이 모자란', '재고 부족': '재고가 모자란', '기력 바닥': '기력이 바닥난', '적자 석 달': '석 달째 적자인' };
export function grades(g, log) {
  const L = g.ledger, dead = g.over?.kind === 'bankrupt', l3 = mean(L.slice(-3).map(x => x.profit)), cap = Math.max(1, g.cfg.founder.capital), low = Math.min(...L.map(x => x.cash)) / cap, joys = L.slice(-6).map(x => x.joy ?? 70), joy = mean(joys), lost = L.reduce((a, x) => a + (x.lost || 0), 0), ask = L.reduce((a, x) => a + (x.need || x.orders), 0) || 1;
  const s = g.signals[g.cfg.home], ai = g.markets[g.cfg.home].ai, top = topRate(s) * 0.6 * (1 - 0.5 * s.difficulty), r = rankOf(s, ai), fans = L.at(-1).fans || 0, tr = troubles(g, log);
  const out = [
    { k: '돈 버는 힘', g: dead ? 'D' : mark(l3, 2.5e6, 5e5, -2e5), t: `${recent(L.length, 3)}은 ${L.length > 1 ? '한 달 평균 ' : ''}${won(l3)}${l3 >= 0 ? ' 남았습니다' : '입니다'}.` },
    { k: '버티는 힘', g: dead ? 'D' : mark(low, 0.6, 0.3, 0.1), t: dead ? '통장이 비어 끝났습니다.' : `통장이 가장 얇았을 때도 자본금의 ${pct(Math.max(0, low))}가 있었습니다.` },
    { k: '손님 마음', g: mark(joy - lost / ask * 30, 80, 71, 60), t: `${recent(L.length, 6)} ${L.length > 1 ? '평균 ' : ''}만족도는 ${Math.round(joy)}점, 놓친 주문은 ${pct(lost / ask)}입니다.` },
    { k: '브랜드', g: mark(ai / top + Math.min(0.25, fans / 12000), 0.8, 0.5, 0.25), t: `AI 추천은 ${r ? r.out ? '순위 밖' : `${r.rank}위` : `100번 중 ${(ai * 100).toFixed(0)}번`}, 팔로워는 ${int(fans)}명입니다.` },
  ];
  if (tr) { // 한 번 스친 문제는 세지 않는다
    const hard = tr.filter(x => x.wait != null || x.n >= 2), left = hard.filter(x => x.wait == null).sort((a, b) => b.n - a.n), fixed = hard.filter(x => x.wait != null), stuck = left[0] && `${STUCK[left[0].name]} 달이 ${left[0].n}번 있었지만 계획을 바꾸지 않았습니다.`;
    out.push({ k: '대처하는 힘', g: hard.length ? mark(-mean(hard.map(x => x.wait ?? Math.max(4, x.n))), -1.5, -2.6, -4.5) : 'A', t: !hard.length ? '오래 끈 문제가 없었습니다.' : fixed.length ? `문제가 생기면 평균 ${mean(fixed.map(x => x.wait)).toFixed(1)}달 만에 계획을 바꿨습니다.${stuck ? ` ${stuck}` : ''}` : stuck });
  }
  return out;
}

// 그때 다르게 골랐다면: 같은 순간으로 돌아가 다른 선택을 하고, 그 뒤 계획은 그대로 따라간다
export function swings(g, snaps, log, n = 24) {
  if (!snaps?.length || !log?.length) return []; const out = [];
  for (const p of snaps) {
    const x = g.ledger[p.month - 1]?.event, e = EVENTS.find(e => e.id === p.pending); if (!x || !e || e.money || x.id !== e.id || p.month >= g.month) continue; // 빌리거나 투자받은 돈은 실력으로 치지 않는다
    const run = i => { const r = []; for (let k = 0; k < n; k++) { let s = wake(g, p); s.rng = (6007 + k * 7919) | 0; s = E.applyEvent(s, i);
      for (let m = s.month; m < g.month && !s.over; m++) { s.rng = (6007 + k * 7919 + m * 104729) | 0; if (s.pending) s = E.applyEvent(s, s.pending === 'rescue' ? g.ledger.find(y => y.rescue)?.rescue.pick ?? 2 : EVENTS.find(e => e.id === s.pending).def); if (!s.over) s = E.step(s, log[m]?.plan || log.at(-1).plan); } r.push(s); }
      return { cash: r.map(s => Math.max(0, s.cash)), joy: r.map(joyOf) }; };
    const all = e.choices.map((c, i) => ({ label: c.label, i, ...run(i) })), me = all.find(a => a.i === x.pick); if (!me) continue;
    const diff = (a, b) => { const d = a.map((v, k) => v - b[k]), m = mean(d), se = Math.sqrt(d.reduce((q, v) => q + (v - m) ** 2, 0) / Math.max(1, d.length - 1) / d.length); return [m, Math.abs(m) > 2 * se]; }; // 같은 운끼리 짝지어 뺀다. 흔들림보다 작은 차이는 차이로 치지 않는다
    out.push({ month: p.month, title: x.title, mine: x.choice, others: all.filter(a => a !== me).map(a => { const [cash, sure] = diff(me.cash, a.cash), [joy] = diff(me.joy, a.joy); return { label: a.label, cash, joy, sure: sure && Math.abs(cash) > 1e5 }; }) });
  }
  return out;
}
export function swingText(list) { // 가장 잘 먹힌 결정과 가장 아쉬운 결정
  const flat = list.map(x => { const best = x.others.reduce((a, b) => b.cash < a.cash ? b : a), worst = x.others.reduce((a, b) => b.cash > a.cash ? b : a); return { ...x, lose: best, win: worst }; });
  const good = [...flat].filter(x => (x.lose.cash >= 0 || !x.lose.sure) && x.win.sure && x.win.cash > 2e5).sort((a, b) => b.win.cash - a.win.cash)[0] || null, bad = [...flat].filter(x => x.lose.sure && x.lose.cash < -2e5 && x !== good).sort((a, b) => a.lose.cash - b.lose.cash)[0] || null;
  return { good, bad };
}

// 경영 파트너 모리. 답을 정해 주지 않는다. 선택마다 얻는 것과 잃는 것을 숫자로 보여 주고 질문으로 돌려준다
import * as E from './engine.js';
import { METERS, measure, joyOf, owedOf, openIds, last, unitCost } from './state.js';
import { VIS } from './labels.js';
import { won, int, pct, josa, recent } from './fmt.js';

const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const light = (g, seed) => ({ ...g, ledger: g.ledger.slice(-3), rng: seed | 0 });

const of = r => { const x = r.ledger.at(-1); return x[x.now || 'event']; };
// 고르는 순간 바뀌는 것. 운이 끼어들면 lo와 hi가 벌어진다
export function odds(g, i, n = 24) {
  const a = measure(g), runs = Array.from({ length: n }, (_, k) => E.applyEvent(light(g, 4001 + k * 7919), i)), out = [];
  for (const k in METERS) { const v = runs.map(r => (of(r).diff[k] || 0)), lo = Math.min(...v), hi = Math.max(...v); if (lo || hi) out.push({ k, lo, hi, mid: mean(v), sure: hi - lo < Math.max(METERS[k].eps * 2, Math.abs(hi) * 0.02) }); }
  const mods = runs.map(r => of(r).mods), same = mods.every(m => JSON.stringify(m) === JSON.stringify(mods[0]));
  return { rows: out, mods: same ? mods[0] : [], maybe: !same, now: a };
}

// 선택마다 석 달 뒤를 같은 운으로 돌려 비교한다
export function weigh(g, plan, n = 40) {
  const e = E.eventOf(g), months = Math.min(3, E.MONTHS - g.month), p = { ...plan, project: null, buzz: null, open: [], rest: false }; if (!e) return null;
  const rows = e.choices.map((c, i) => {
    const r = Array.from({ length: n }, (_, k) => { const seed = 9001 + k * 7919, s = E.applyEvent(light(g, seed), i); return s.over || !months ? s : s.pending === 'rescue' ? E.applyEvent(s, 2) : E.look(s, p, months, 1, seed)[0]; }), cash = r.map(s => Math.max(0, s.cash)).sort((a, b) => a - b);
    return { label: c.label, lean: c.lean, cash: mean(cash), low: cash[Math.floor(n * 0.1)], joy: mean(r.map(joyOf)), energy: mean(r.map(s => s.energy)), broke: r.filter(s => s.over?.kind === 'bankrupt').length / n };
  });
  return { months, rows, ask: e.ask || question(g, rows) };
}
const lead = (rows, f, gap) => { const s = [...rows].sort((a, b) => f(b) - f(a)); return f(s[0]) - f(s[1]) > gap ? s[0] : null; };
function question(g, rows) {
  const a = lead(rows, r => r.cash, 1.5e5), b = lead(rows, r => r.joy, 0.8), c = lead(rows, r => r.energy, 3), risk = rows.find(r => r.broke > 0.1);
  if (risk) return `"${josa(risk.label, '"은', '"는')} 석 달 안에 통장이 빌 수 있습니다. 그 위험을 안고서라도 얻고 싶은 것이 있나요?`;
  if (a && b && a !== b) return `석 달 뒤 통장은 "${josa(a.label, '"이', '"가')}, 손님 만족은 "${josa(b.label, '"이', '"가')} 앞섭니다. 지금 우리 가게에 더 급한 것은 어느 쪽인가요?`;
  if (a && a === b) { const less = Math.max(...rows.map(r => r.energy)) - a.energy; return `통장과 손님 만족 모두 "${josa(a.label, '"이', '"가')} 앞섭니다. ${less > 3 ? `대신 기력이 ${Math.round(less)} 더 줄어듭니다. 감당할 수 있나요?` : '석 달 뒤보다 더 먼 일까지 생각해도 같은 선택인가요?'}`; }
  if (a && c && a !== c) return `돈으로는 "${josa(a.label, '"이', '"가')} 앞서지만 기력은 "${josa(c.label, '"이', '"가')} 더 남습니다. 앞으로 ${E.MONTHS - g.month}달을 더 가야 합니다. 어떻게 할까요?`;
  if (a) return `통장만 보면 "${josa(a.label, '"이', '"가')} 앞섭니다. 신뢰나 팔로워처럼 석 달 안에 돈으로 보이지 않는 것도 함께 보셨나요?`;
  if (b) return `돈은 거의 같고 손님 만족은 "${josa(b.label, '"이', '"가')} 앞섭니다. 그 차이가 지금 중요한가요?`;
  return '석 달 뒤 숫자는 거의 같습니다. 어느 쪽이 우리 가게다운 선택인가요?';
}

// 댓글 말투마다 바뀌는 것. 답하기 전에 보여 준다. 쿠폰처럼 정해진 돈은 금액까지, 운에 달린 것은 방향만
export function replyOdds(g, tone, n = 12) {
  const runs = Array.from({ length: n }, (_, k) => E.applyReply({ ...g, signals: {}, rng: 5003 + k * 7919 | 0 }, tone).ledger.at(-1).sns), out = [];
  for (const k in METERS) { const v = runs.map(r => r?.diff[k] || 0), lo = Math.min(...v), hi = Math.max(...v); if (lo || hi) out.push({ k, lo, hi, v: mean(v) }); }
  return { cost: Math.max(0, ...runs.map(r => r?.cost || 0)), rows: out.filter(x => x.k !== 'cash'), maybe: new Set(runs.map(r => r?.result)).size > 1 };
}

// 이번 달에 눈여겨볼 것. 사실과 질문만 말한다
export function notes(g, plan) {
  const x = last(g), L = g.ledger, out = [], add = (w, k, t, q) => out.push({ w, k, t, q }); if (!x) return [{ k: 'start', t: `통장에 ${josa(won(g.cash), '이', '가')} 있고, 이번 달에 쓸 시간은 일주일에 ${g.cfg.founder.hours}시간입니다.`, q: '첫 달에는 무엇을 먼저 알리고 싶나요? 제품인가요, 가게인가요?' }];
  const l3 = L.slice(-3), avg = mean(l3.map(r => r.profit + Math.min(0, r.funds || 0))), goods = g.cfg.product.kind === 'goods', price = x.markets[g.cfg.home]?.price || g.cfg.product.price, prev = L.at(-4)?.joy ?? L[0].joy ?? 70;
  if (avg < 0) { const m = g.cash / -avg; if (m < 15) add(m < 5 ? 9 : 5, 'cash', `${l3.length > 1 ? `${recent(L.length, 3)}은 한 달 평균 ${won(-avg)}씩` : `지난달에는 ${won(-avg)}이`} 줄었습니다. 이대로면 통장은 약 ${Math.max(1, Math.floor(m))}달 버팁니다.`, '씀씀이를 줄일까요, 더 벌 방법에 걸어 볼까요?'); }
  if (owedOf(g)) add(8, 'owed', `예약 ${int(owedOf(g))}건을 보내야 합니다. 들어올 물건은 ${int(g.incoming.reduce((a, o) => a + o.n, 0))}개, 지금 재고는 ${int(g.stock)}개입니다.`, '새 주문과 예약 손님, 어느 쪽에 물건을 먼저 쓸 생각인가요?');
  if (x.lost >= 3 && x.limit === 'time') add(7, 'time', `손이 모자라 놓친 주문이 ${int(x.lost)}건, 값으로 약 ${won(x.lost * price)}입니다.${plan.outsource.cs ? '' : ' 응대를 맡기면 한 달에 70만원이 듭니다.'}`, '내 시간을 더 쓸까요, 돈으로 시간을 살까요, 아니면 덜 팔아도 괜찮을까요?');
  if (goods) { const m = (g.stock + g.incoming.reduce((a, o) => a + o.n, 0) - owedOf(g)) / Math.max(1, x.pace || x.orders); if (m < 0.9) add(6, 'stock', `지금 재고와 들어올 물건을 더해도 지난달 주문의 ${m.toFixed(1)}달 치입니다.`, `더 만들면 한 개에 ${won(unitCost(g))}씩 현금이 묶이고, 그대로 두면 품절이 날 수 있습니다. 어느 쪽을 감수할까요?`); else if (m > 3.5) add(4, 'stock', `창고에 ${m.toFixed(1)}달 치가 쌓여 있습니다. 돈으로 치면 약 ${won(g.stock * unitCost(g))}입니다.`, '이 물건을 빨리 돈으로 바꿀 방법이 있을까요?'); }
  if (joyOf(g) < 60) add(6, 'joy', `만족도가 ${Math.round(joyOf(g))}점입니다. 72점보다 낮으면 다시 사는 손님과 입소문이 줄어듭니다.`, '손님이 가장 답답해하는 것은 무엇일까요?'); else if (joyOf(g) < prev - 6) add(5, 'joy', `만족도가 석 달 사이 ${Math.round(prev)}점에서 ${Math.round(joyOf(g))}점으로 내려왔습니다.`, '매출이 버티는 동안 고칠 것이 있을까요?');
  if (g.energy < 45) add(7, 'energy', `기력이 ${Math.round(g.energy)}입니다. 지금은 원래 시간의 ${pct(0.45 + 0.55 * g.energy / 100)}만큼만 일할 수 있습니다.`, '한 달 쉬면 매출이 줄고, 계속하면 더 지칩니다. 언제 쉴 생각인가요?');
  const vis = {}; for (const m of Object.values(x.markets)) for (const k in m.vis) vis[k] = (vis[k] || 0) + m.vis[k]; const all = Object.values(vis).reduce((a, b) => a + b, 0) || 1, [tk, tv] = Object.entries(vis).sort((a, b) => b[1] - a[1])[0];
  const adOrders = Object.values(x.markets).reduce((a, m) => a + m.vis.ads * m.conv, 0), u = E.unitEconomics(g.cfg, g.cfg.home, g.params, E.mulOf(plan, g.cfg.home)).margin; if (x.cost.광고 > 0 && adOrders > 0.5) { const cac = x.cost.광고 / adOrders; if (cac > u) add(4.5, 'ads', `광고로 손님 한 명을 데려오는 데 ${won(cac)}이 들었고, 하나 팔면 ${josa(won(u), '이', '가')} 남습니다.`, '다시 사러 올 손님이라고 믿고 계속 쓸까요, 다른 길을 찾을까요?'); }
  if (tv / all > 0.6) add(3, 'one', `방문의 ${pct(tv / all)}가 ${VIS[tk]} 한 곳에서 옵니다.`, '그 길이 갑자기 막히면 무엇이 남을까요?');
  if (g.cash > g.cfg.founder.capital * 1.8 && openIds(g).length === 1 && g.month < 18) add(3.5, 'rich', `시작할 때보다 돈이 ${(g.cash / g.cfg.founder.capital).toFixed(1)}배로 늘었습니다.`, '여유를 지킬까요, 다음 나라나 제품에 걸어 볼까요?');
  if (!out.length) add(1, 'calm', `이번 달은 급한 일이 없습니다. 지난달 이익은 ${won(x.profit)}입니다.`, '조용할 때 무엇을 준비해 두면 석 달 뒤가 편할까요?');
  return out.sort((a, b) => b.w - a.w).slice(0, 2);
}

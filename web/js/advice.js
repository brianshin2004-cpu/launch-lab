// 판단을 돕는 계산. 모두 같은 엔진을 여러 번 돌려 나온 차이로 말한다. 화면 글도 여기서 숫자와 함께 만든다.
import * as E from './engine.js';
import { MARKETS, CHANNELS, SHIPS, SOURCE_TYPES, STRENGTHS } from './markets.js';
import { CHANNEL_TEXT, rangeOf } from './guide.js';
import { sourceFit, topCites, citesText } from './genrank.js';
import { PROJECTS, available, suggest } from './projects.js';
import { won, pct } from './fmt.js';

const mid = a => { a = [...a].sort((x, y) => x - y); return a[Math.floor(a.length / 2)] || 0; };
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
const topTypes = g => topCites(g).map(t => t.type);
// 생존을 먼저, 그다음 남는 돈을 본다
const score = m => m.cash + m.survive * 2e7;

function basePlan(cfg, signals) {
  const plan = E.defaultPlan(cfg); plan.focus = topTypes(signals[cfg.home]); if (!plan.focus.length) plan.focus = ['media', 'community'];
  return { plan, openAt: {}, reinvest: 0.1, projects: true };
}
function run(cfg, signals, params, st, n) { return E.monteCarlo(E.newGame(cfg, signals, 1, params), st, n); }

export function verdictOf(m) {
  if (m.survive >= 0.85 && m.profitable >= 0.6) return { id: 'go', text: '시작해 볼 만합니다' };
  if (m.survive >= 0.55) return { id: 'maybe', text: '조건을 고치고 시작하세요' };
  return { id: 'stop', text: '지금 설정으로는 권하지 않습니다' };
}

// 나라별 진출 순서: 하나씩 더해 보며 생존을 크게 해치지 않고 남는 돈이 늘어나는 나라와 시기를 고른다
export function advise(cfg, signals, params, n = 100) {
  const st = basePlan(cfg, signals), alone = run(cfg, signals, params, st, n), tried = {}, order = [];
  let cur = alone, left = Object.keys(MARKETS).filter(id => id !== cfg.home);
  for (let round = 0; round < 3 && left.length; round++) {
    let best = null; const from = round ? order[round - 1].month + 3 : 4;
    for (const id of left) {
      let mine = null;
      for (const at of round ? [from, from + 4] : [4, 8, 12]) {
        if (at > 18) continue;
        const next = { ...st, openAt: { ...st.openAt, [id]: at }, plan: { ...st.plan, ads: { ...st.plan.ads, [id]: 200000 } } };
        const m = run(cfg, signals, params, next, n);
        if (!mine || score(m) > score(mine.m)) mine = { id, at, m, next };
      }
      if (!mine) continue;
      if (!round) tried[id] = { month: mine.at, cash: mine.m.cash - alone.cash, survive: mine.m.survive - alone.survive };
      if (mine.m.cash > cur.cash + 5e5 && mine.m.survive >= cur.survive - 0.05 && (!best || score(mine.m) > score(best.m))) best = mine;
    }
    if (!best) break;
    order.push({ id: best.id, month: best.at, cash: best.m.cash - cur.cash, survive: best.m.survive - cur.survive });
    cur = best.m; st.openAt = best.next.openAt; st.plan = best.next.plan; left = left.filter(x => x !== best.id);
  }
  const rows = Object.keys(MARKETS).map(id => row(cfg, signals, params, id, order.findIndex(o => o.id === id), tried[id]));
  return { cfg: JSON.parse(JSON.stringify(cfg)), alone, final: cur, verdict: verdictOf(cur), order, rows, strategy: { id: 'advice', name: '추천 순서', note: '시장 조사에서 추천한 순서와 시기로 진출합니다.', ...st }, n };
}

function row(cfg, signals, params, id, rank, tried) {
  const G = signals[id], P = params[id], mul = id === cfg.home ? 1 : E.bestPrice(cfg, id, params), u = E.unitEconomics(cfg, id, params, mul), H = signals[cfg.home];
  const entry = id === cfg.home ? 0 : P.entry, size = P.demand * G.demandMult, why = [], risk = [];
  const fit = sourceFit(G, topTypes(H)), rate = u.margin / Math.max(1, u.price);
  if (rate > 0.4) why.push(`${won(u.price)}에 팔면 한 개에 ${won(u.margin)}이 남습니다.`);
  if (size >= 1.8) why.push(`수요가 한국 평균 분야의 ${size.toFixed(1)}배입니다.`);
  if (G.source !== 'assume' && G.difficulty < 0.45) why.push(`난이도 ${Math.round(G.difficulty * 100)}점으로, 상위 브랜드가 AI 답변을 독차지하지 않습니다.`);
  if (P.cpc < 0.8) why.push(`광고 단가가 한국의 ${pct(P.cpc)}입니다.`);
  if (id !== cfg.home && G.source !== 'assume' && fit > 0.8) why.push(`본국에서 글을 쓰는 곳(${topTypes(H).map(t => SOURCE_TYPES[t]).join(', ')})이 여기서도 잘 인용됩니다.`);
  if (id !== cfg.home && entry <= cfg.founder.capital * 0.08) why.push(`진출 비용이 자본금의 ${pct(entry / cfg.founder.capital)}입니다.`);
  if (u.margin <= 0) risk.push(`가장 나은 가격에도 한 개에 ${won(-u.margin)}을 잃습니다.`); else if (rate < 0.25) risk.push(`판매가의 ${pct(rate)}만 남아 광고비를 감당하기 어렵습니다.`);
  if (entry > cfg.founder.capital * 0.12) risk.push(`진출 비용 ${won(entry)}이 자본금의 ${pct(entry / cfg.founder.capital)}입니다.`);
  if (G.source !== 'assume' && G.difficulty > 0.55) risk.push(`난이도 ${Math.round(G.difficulty * 100)}점. 1위 브랜드(${G.comp[0]?.name || '없음'})는 AI 답변 100번 중 ${Math.round((G.comp[0]?.rate || 0) * 100)}번 나옵니다.`);
  if (id !== cfg.home && G.source !== 'assume' && fit < 0.6) risk.push(`AI가 참고하는 곳이 달라 ${topTypes(G).map(t => SOURCE_TYPES[t]).join(', ')}용 글을 따로 써야 합니다.`);
  if (cfg.product.kind === 'goods' && id !== cfg.home) risk.push(`배송비가 한 건에 ${won(u.ship)}이고 통관이 막힐 수 있습니다.`);
  if (P.fxVol >= 0.03) risk.push('환율이 크게 흔들립니다.');
  if (G.source === 'assume') risk.push('실제 경쟁 자료가 없어 추천이 틀릴 수 있습니다.');
  const hold = id === cfg.home || rank >= 0 ? null : u.margin <= 0 ? '추천 가격에도 팔수록 손해라서 보류입니다.' : tried && tried.cash <= 0 ? `팔면 남지만, 진출 비용과 나뉘는 시간 때문에 ${MARKETS[cfg.home].name}에서 덜 버는 돈이 더 큽니다.` : tried && tried.survive < -0.05 ? '돈은 늘 수 있지만 그 전에 통장이 빌 위험이 큽니다.' : '더 나은 나라를 먼저 넣고 나니 더해도 이득이 작았습니다.';
  return { id, rank, tried, hold, mul, price: u.price, margin: u.margin, entry, size, fit, even: u.margin > 0 ? Math.ceil(entry / u.margin) : null, why: why.slice(0, 3), risk: risk.slice(0, 3) };
}

// 무엇을 바꾸면 가장 좋아지는가. set이 있으면 바로 적용할 수 있다
export function tweaks(cfg, signals, params, adv, n = 100) {
  const c0 = JSON.stringify(cfg), list = [], p = cfg.product, r = rangeOf(cfg, 'product.price'), step = p.price < 20000 ? 500 : 1000;
  const add = (name, set, note) => { const c = JSON.parse(c0); for (const k in set) { const [a, b] = k.split('.'); if (b) c[a][b] = set[k]; else c[a] = set[k]; } list.push({ name, set, note, c }); };
  for (const m of [0.85, 1.15, 1.3]) { const v = Math.round(p.price * m / step) * step; if (v !== p.price && v >= r[0] * 0.5 && v <= r[2] * 1.5) add(`가격을 ${won(v)}으로 ${m < 1 ? '내리기' : '올리기'}`, { 'product.price': v }); }
  for (const k in CHANNEL_TEXT[p.kind]) if (k !== cfg.channel) add(`판매처 바꾸기: ${CHANNEL_TEXT[p.kind][k][0]}`, { channel: k });
  if (p.kind === 'goods') {
    for (const k in SHIPS) if (k !== cfg.ship && (k !== 'local' || adv.order.length)) add(`배송 방법 바꾸기: ${SHIPS[k].name}`, { ship: k });
    if (p.firstBatch >= 60) add(`첫 생산을 ${Math.round(p.firstBatch / 20) * 10}개로 줄이기`, { 'product.firstBatch': Math.round(p.firstBatch / 20) * 10 });
  }
  if (p.cost > 1000) add(`원가를 ${won(Math.round(p.cost * 0.8))}까지 낮추기`, { 'product.cost': Math.round(p.cost * 0.8) }, '직접 해내야 하는 목표');
  if (cfg.founder.hours <= 45) add(`일주일에 ${cfg.founder.hours + 8}시간 쓰기`, { 'founder.hours': cfg.founder.hours + 8 }, '직접 해내야 하는 목표');
  if (p.quality < 70) add('완성도를 한 단계 올리고 시작하기', { 'product.quality': p.quality + 15 }, '직접 해내야 하는 목표');
  const base = score(adv.final);
  return list.map(x => { const m = run(x.c, signals, params, adv.strategy, n); return { name: x.name, set: x.set, note: x.note, cash: m.cash - adv.final.cash, survive: m.survive - adv.final.survive, gain: score(m) - base }; }).filter(x => x.gain > 3e5 && x.survive > -0.03).sort((a, b) => b.gain - a.gain).slice(0, 4);
}

// 해외가 모두 보류일 때: 무엇을 바꾸면 나갈 수 있는지
export function unlock(cfg, signals, params, adv, list, n = 60) {
  if (adv.order.length) return null;
  const top = list.find(t => t.set['product.price']) || list.find(t => !t.note), tries = [], p = cfg.product;
  if (p.kind === 'goods' && cfg.ship !== 'local') { tries.push([`배송 방법을 ${SHIPS.local.name}로 바꾸기`, { ship: 'local' }]); if (top?.set['product.price']) tries.push([`배송 방법을 ${SHIPS.local.name}로 바꾸고 ${top.name}`, { ship: 'local', ...top.set }]); }
  else if (top) tries.push([top.name, top.set]);
  let best = null;
  for (const [name, set] of tries) {
    const c = JSON.parse(JSON.stringify(cfg)); for (const k in set) { const [a, b] = k.split('.'); if (b) c[a][b] = set[k]; else c[a] = set[k]; }
    const a = advise(c, signals, params, n); if (a.order.length && a.final.cash > adv.final.cash && (!best || a.final.cash > best.total)) best = { name, set, order: a.order, total: a.final.cash, cash: a.final.cash - adv.final.cash, survive: a.final.survive - adv.final.survive };
  }
  return best;
}

// 운영 중: 시간 배분 추천
const SPLITS = [[25, 35, 15, 25], [40, 30, 10, 20], [20, 50, 10, 20], [15, 35, 10, 40], [20, 25, 35, 20], [10, 50, 25, 15], [35, 40, 10, 15], [10, 30, 5, 55], [30, 20, 10, 40], [15, 55, 15, 15], [25, 45, 25, 5], [20, 35, 20, 25]];
export function timeAdvice(g, plan) {
  const m = Math.min(12, E.MONTHS - g.month), worth = s => Math.max(0, s.cash) + (s.over?.kind === 'bankrupt' ? -5e6 : 0) + (s.ledger.length ? s.ledger[s.ledger.length - 1].profit * Math.min(6, E.MONTHS - s.month) : 0);
  const val = time => mean(E.look(g, { ...plan, time, project: null, rest: false }, m, 50).map(worth)), now = val(plan.time);
  let best = null;
  for (const a of SPLITS) { const time = Object.fromEntries(E.TRACKS.map((k, i) => [k, a[i]])), v = val(time); if (!best || v > best.v) best = { time, v }; }
  const sum = Object.values(plan.time).reduce((a, b) => a + b, 0) || 1, gain = best.v - now;
  if (gain < Math.max(2e5, Math.abs(now) * 0.01)) return { ok: true, months: m };
  const diff = E.TRACKS.map(k => [k, best.time[k] - plan.time[k] / sum * 100]).sort((a, b) => b[1] - a[1]), r = g.ledger[g.ledger.length - 1], ai = Math.max(...Object.values(g.markets).map(x => x.ai));
  const why = { support: r?.lost ? `지난달 주문 ${r.lost}건을 처리하지 못했습니다.` : '주문이 늘면 응대·발송 시간이 먼저 모자랍니다.', content: `AI 추천이 아직 100번 중 ${(ai * 100).toFixed(0)}번이라 글이 쌓일수록 방문이 늘어납니다.`, product: `완성도가 ${Math.round(g.quality)}점이라 올리면 모든 나라의 구매율이 함께 오릅니다.`, sales: '제휴로 데려오는 방문이 지금은 가장 싸게 먹힙니다.' };
  return { time: best.time, gain, months: m, more: diff[0][0], less: diff[3][0], why: why[diff[0][0]], text: `${STRENGTHS[diff[0][0]]} 시간을 늘리고 ${STRENGTHS[diff[3][0]]} 시간을 줄여 보세요.` };
}

// 이달의 과제 3개와 여섯 달 뒤 예상 차이
export function projectChoices(g, plan) {
  const list = suggest(g, 6), months = Math.min(6, E.MONTHS - g.month); if (!list.length) return [];
  const val = project => { const r = E.look(g, { ...plan, project }, months, 120); return { cash: mean(r.map(s => s.cash)), orders: mean(r.map(s => s.ledger.slice(g.ledger.length).reduce((a, x) => a + x.orders, 0))) }; }, base = val(null);
  return list.map(({ p, at }) => { const v = val({ id: p.id, at }); return { ...p, at, months, dCash: v.cash - base.cash, dOrders: v.orders - base.orders }; }).filter(x => x.dCash > 0 || x.dOrders >= 1).slice(0, 3); // 도움이 안 되는 과제는 권하지 않는다
}

// 지금 진출하면 어떻게 되나: 나가는 경우와 안 나가는 경우를 같은 운으로 비교
export function openCheck(g, plan, id) {
  const months = Math.min(12, E.MONTHS - g.month), n = 100; if (months < 1) return null;
  const val = p => { const r = E.look(g, { ...p, project: null, rest: false }, months, n); return { cash: mean(r.map(s => Math.max(0, s.cash))), live: r.filter(s => s.over?.kind !== 'bankrupt').length / n }; };
  const others = plan.open.filter(x => x !== id), a = val({ ...plan, open: others });
  const b = val({ ...plan, open: [...others, id], ads: { ...plan.ads, [id]: plan.ads[id] || 200000 }, prices: { ...plan.prices, [id]: plan.prices[id] ?? E.bestPrice(g.cfg, id, g.params) } });
  return { months, cash: b.cash - a.cash, survive: b.live - a.live, base: a.live };
}

// 낮은 값마다 무엇을 하면 오르는지. act: 화면에서 바로 적용할 변경
export function improve(g, plan, id) {
  const m = g.markets[id], x = g.ledger[g.ledger.length - 1]?.markets[id], out = []; if (!x) return out;
  const total = Object.values(plan.time).reduce((a, b) => a + b, 0) || 1, can = pid => available(g, PROJECTS.find(p => p.id === pid), id) && !(plan.project?.id === pid && plan.project.at === id), more = (k, v) => ({ time: { ...plan.time, [k]: Math.min(100, plan.time[k] + v) } });
  if (m.trust < 0.55) out.push({ k: '신뢰', now: pct(m.trust), goal: '55%', tips: [
    x.served < 0.95 && { t: `주문의 ${pct(1 - x.served)}를 놓치고 있습니다. 응대 시간을 늘리거나 응대를 맡기세요.`, b: '응대 대행 켜기', act: plan.outsource.cs ? null : { outsource: { ...plan.outsource, cs: true } } },
    g.quality < 75 && { t: `신뢰는 완성도(${Math.round(g.quality)})를 따라 오릅니다.`, b: '제품 시간 +10', act: more('product', 10) },
    x.orders >= 3 && can('reviews') ? { t: '구매 후기를 모으면 바로 9%p 오릅니다.', b: '이달의 과제로 하기', act: { project: { id: 'reviews', at: id } } } : { t: '주문을 빠짐없이 처리할수록 달마다 조금씩 오릅니다.' }].filter(Boolean) });
  if (id !== g.cfg.home && m.loc < 0.8) { const h = g.cfg.founder.hours * 4.3 * plan.time.content / total; out.push({ k: '현지화', now: pct(m.loc), goal: '80%', tips: [
    { t: plan.outsource.local ? `번역 대행으로 매달 10%p씩 올라 약 ${Math.max(1, Math.ceil((0.8 - m.loc) / 0.11))}달 뒤 80%가 됩니다.` : `지금처럼 글만 쓰면 한 달에 ${(h * 0.16 / Object.values(g.markets).filter(y => y.open).length).toFixed(1)}%p쯤 오릅니다. 번역 대행은 매달 10%p를 더합니다.`, b: '번역 대행 켜기', act: plan.outsource.local ? null : { outsource: { ...plan.outsource, local: true } } },
    can('native') && { t: '현지인에게 문구를 검수받으면 한 번에 15%p 오릅니다.', b: '이달의 과제로 하기', act: { project: { id: 'native', at: id } } }].filter(Boolean) }); }
  const mul = E.mulOf(plan, id), best = E.bestPrice(g.cfg, id, g.params);
  if (Math.abs(best - mul) > 0.12) out.push({ k: '가격', now: won(g.cfg.product.price * mul), goal: won(g.cfg.product.price * best), tips: [{ t: `이 나라의 보통 가격은 ${won(g.cfg.product.refPrice * g.params[id].priceLevel)}입니다. 남는 돈과 구매율을 함께 보면 ${won(g.cfg.product.price * best)}이 낫습니다.`, b: '추천 가격 적용', act: { prices: { ...plan.prices, [id]: best } } }] });
  const fit = sourceFit(g.signals[id], plan.focus);
  if (fit < 0.75) out.push({ k: '글 쓰는 곳', now: `적합도 ${pct(fit)}`, goal: '75%', tips: [{ t: `${MARKETS[id].name}에서 AI 답변이 가장 많이 인용하는 곳은 ${topTypes(g.signals[id]).map(t => SOURCE_TYPES[t]).join(', ')}입니다 (인용한 답변의 비율: ${citesText(g.signals[id])}).`, b: '글 쓸 곳 바꾸기', act: { focus: topTypes(g.signals[id]) } }] });
  if (g.quality < 60) out.push({ k: '완성도', now: `${Math.round(g.quality)}점`, goal: '60점', tips: [{ t: '제품 만들기 시간을 늘리면 달마다 오릅니다.', b: '제품 시간 +10', act: more('product', 10) }] });
  return out;
}

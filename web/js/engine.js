// 순수 계산. 화면도 네트워크도 모른다. 같은 설정·씨앗값·결정이면 결과가 항상 같다.
import { MARKETS, KINDS, TONES, CHANNELS, SHIPS, HARD, RULES } from './markets.js';
import { sourceFit, assumedSignals } from './genrank.js';
import { EVENTS, titleOf } from './events.js';
import { PROJECTS, available, suggest } from './projects.js';
import { runBuzz, fansOf, BUZZ, canBuzz, buzzOf } from './buzz.js';
import { grant } from './awards.js';
import { answer, image } from './sns.js';
import { modOf as mod, perk, joyOf, joyMul, unitCost, measure, gap, JOY0, entryCost } from './state.js';

export const MONTHS = 24;
export const TRACKS = ['product', 'content', 'sales', 'support'];
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const copy = o => JSON.parse(JSON.stringify(o));

function rnd(s) { // mulberry32, 상태는 s.rng 에 저장
  s.rng = (s.rng + 0x6D2B79F5) | 0;
  let t = Math.imul(s.rng ^ (s.rng >>> 15), 1 | s.rng);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
}
const gauss = s => Math.sqrt(-2 * Math.log(rnd(s) || 1e-9)) * Math.cos(6.283185 * rnd(s));
function count(s, x) { // 평균 x인 정수
  if (x <= 0) return 0;
  if (x > 40) return Math.max(0, Math.round(x + gauss(s) * Math.sqrt(x)));
  let n = 0, p = Math.exp(-x), acc = p; const u = rnd(s);
  while (u > acc && n < 200) { n++; p *= x / n; acc += p; }
  return n;
}

export function defaultPlan(cfg) {
  const goods = cfg.product.kind === 'goods';
  return {
    time: { product: 25, content: 35, sales: 15, support: 25 },
    ads: Object.fromEntries(Object.keys(MARKETS).map(id => [id, id === cfg.home ? 300000 : 0])),
    prices: {}, focus: ['media', 'community'], project: null, buzz: null,
    outsource: { cs: false, content: false, local: false },
    autoOrder: goods, cover: 1.5, order: 0, open: [], rest: false,
  };
}

export function newGame(cfg, signals, seed = 1, markets = MARKETS) {
  cfg = copy(cfg);
  const s = {
    v: 1, rule: RULES, cfg, ship0: cfg.ship, seed, rng: seed | 0, month: 0, cash: cfg.founder.capital, energy: 90,
    quality: clamp(cfg.product.quality, 5, 100), stock: 0, incoming: [], later: [], mods: [], flags: {},
    params: copy(markets), signals: {}, markets: {}, ledger: [], news: [], pending: null, over: null, extra: 0,
    joy: JOY0, owed: [], story: [], perks: {}, seen: {}, voice: {}, quiet: 0, bond: {},
  };
  for (const id of Object.keys(markets)) {
    s.signals[id] = signals?.[id] || assumedSignals();
    s.markets[id] = { open: false, openedAt: 0, loc: 0, trust: 0.12, ai: 0, stockOfContent: 0, network: 0, customers: 0, fx: 1 };
  }
  openMarket(s, cfg.home);
  if (cfg.product.kind === 'goods') {
    s.stock = Math.max(0, Math.round(cfg.product.firstBatch || 0));
    s.cash -= s.stock * cfg.product.cost;
  }
  if (cfg.clue?.share != null) s.niche = { slug: cfg.clue.slug, text: cfg.clue.text, share: cfg.clue.share, volume: cfg.clue.volume || 0 }; // 계산서나 시장 탐정에서 고른 질문
  if (s.cash < 0) s.over = { kind: 'bankrupt', month: 0 };
  return s;
}

// 이 판을 시작할 때의 설정. 배송 방법은 도중에 바뀌므로 처음 것으로 되돌린다
export const startCfg = s => ({ ...copy(s.cfg), ship: s.ship0 ?? s.cfg.ship });

// 시장 반응: 팔아 보기 전에는 아무도 모르는 운. 시장마다 한 번 정해진다.
const luck = s => clamp(Math.exp(gauss(s) * 0.32), 0.45, 2);

function openMarket(s, id) {
  const m = s.markets[id];
  if (!m || m.open) return 0;
  const home = id === s.cfg.home;
  const latin = /[a-z]/i.test(s.cfg.brand.name);
  Object.assign(m, { open: true, openedAt: s.month + 1, loc: home ? 1 : clamp(0.42 + (latin ? 0.08 : 0), 0, 1), trust: home ? 0.14 : 0.08, luck: luck(s) });
  const cost = home ? 0 : entryCost(s, id); if (!home) delete s.flags.landing;
  s.cash -= cost;
  return cost;
}

export function unitEconomics(cfg, id, params = MARKETS, priceMul = 1) {
  const P = params[id], p = cfg.product, home = id === cfg.home, goods = p.kind === 'goods';
  const price = p.price * priceMul, ship = goods ? (home ? 3500 : P.ship) * SHIPS[cfg.ship].cost : 0;
  const tax = price * P.tax / (1 + P.tax), fee = price * CHANNELS[cfg.channel].fee, back = price * KINDS[p.kind].returns;
  const cost = p.cost + KINDS[p.kind].perUser;
  return { price, tax, fee, back, cost, ship, margin: price - tax - fee - back - cost - ship };
}

// 나라마다 가격을 따로 둘 수 있다. 정하지 않은 나라는 본국 가격을 쓴다.
export const mulOf = (plan, id) => plan.prices?.[id] ?? plan.priceMul ?? 1;
// 남는 돈 × 가격 매력이 가장 큰 값 (현지 보통 가격의 1.4배까지)
export function bestPrice(cfg, id, params) {
  let best = 1, top = -Infinity;
  const cap = 1.4 * cfg.product.refPrice * params[id].priceLevel / Math.max(1, cfg.product.price);
  for (let m = 0.5; m <= Math.max(0.5, Math.min(2.5, cap)); m += 0.05) {
    const v = unitEconomics(cfg, id, params, m).margin * priceFit(cfg, id, params, m);
    if (v > top) { top = v; best = m; }
  }
  return Math.round(best * 20) / 20;
}

export function fixedCosts(cfg, plan, cut = 0) { // cut: 줄어든 다른 수입의 비율
  const o = plan.outsource;
  return {
    도구: cfg.product.kind === 'saas' ? 220000 : 120000,
    물류: cfg.product.kind === 'goods' ? SHIPS[cfg.ship].fixed : 0,
    외주: (o.cs ? 700000 : 0) + (o.content ? 600000 : 0) + (o.local ? 500000 : 0),
    생활비: Math.max(0, cfg.founder.living - cfg.founder.salary * (1 - cut)),
  };
}

export function priceFit(cfg, id, params, priceMul) {
  const ref = Math.max(1, cfg.product.refPrice) * params[id].priceLevel;
  return clamp(Math.exp(-TONES[cfg.brand.tone].elastic * (cfg.product.price * priceMul / ref - 1)), 0, 2); // 아래 한도를 두지 않는다. 두면 과자를 2,000만원에 내놓아도 팔려 큰돈이 된다
}

export const topRate = G => G.comp.length ? Math.max(0.01, ...G.comp.map(c => c.rate)) : 0.4;

// 갈수록 어려워지는 정도 (0~1). 나라마다 문을 연 때부터 센다. 이 규칙이 생기기 전에 연 가게(rule 없음)는 끝까지 예전 규칙으로 한다
export const heatOf = (s, id = s.cfg.home, month = s.month) => !s.rule ? 0 : clamp((month - (s.markets[id]?.openedAt || 1) + 1 - HARD.calm) / HARD.ramp, 0, 1);
// 완성도와 신뢰가 높을수록 경쟁에 덜 흔들린다 (0~1)
export const shieldOf = (s, id = s.cfg.home) => clamp((0.5 * clamp((s.quality - 45) / 40, 0, 1) + 0.5 * clamp(((s.markets[id]?.trust || 0) - 0.2) / 0.5, 0, 1)), 0, 1);
// 노리는 질문의 답이 덜 굳었을수록 경쟁이 약하다. 1위가 나온 비율은 젠랭크 측정값, 그것을 경쟁의 세기로 바꾸는 식은 가정
export const crowdOf = s => s.niche ? clamp(0.1 + 0.95 * s.niche.share, 0.2, 1) : 1;
// 노리는 질문 바꾸기: 다듬는 달에는 덜 팔리고 AI 추천도 조금 잃지만, 덜 굳은 질문으로 가면 그 뒤 경쟁이 약해진다
export const TURN = { cost: 4e5, hours: 16, energy: 6, wait: 5, dip: 0.85, fresh: 0.7, last: 5 }; // fresh: 지금보다 덜 굳은 질문으로 가면, 덜 굳은 만큼 몇 달 동안 손님이 더 온다
export const canTurn = (s, n) => !!n && n.slug !== s.niche?.slug && !s.over && !s.pending && s.cash > TURN.cost * 1.5 && s.month + 1 - (s.turned ?? -99) >= TURN.wait;
const pullOf = s => s.niche ? clamp(0.92 + 0.06 * Math.log10(1 + s.niche.volume), 0.92, 1.08) : 1; // 많이 찾는 질문일수록 검색과 AI로 오는 손님이 많다 (가정)
export const rivalLoss = (s, id = s.cfg.home, month = s.month) => HARD.rival * heatOf(s, id, month) * (id === s.cfg.home ? crowdOf(s) : 1) * (1 - HARD.shield * shieldOf(s, id));
// 규모 유지비: 창고, 사무실, 일손. 석 달 평균 매출이 기준을 넘은 만큼만
export const storeCost = (s, month = s.month, n = s.stock) => s.cfg.product.kind === 'goods' && s.rule && month > HARD.free ? n * unitCost(s) * HARD.store : 0;
export const sizeCost = s => { if (!s.rule) return 0; const l = s.ledger.slice(-3), avg = l.reduce((a, x) => a + x.revenue, 0) / 3; return Math.max(0, avg - HARD.floor) * HARD.size[s.cfg.product.kind]; };
// 가게에 매달릴수록 다른 수입이 준다. 직장을 다니며 조금씩 하는 사람(주 20시간 이하)은 그대로다
export const sideCut = (s, month = s.month) => HARD.side * heatOf(s, s.cfg.home, month) * clamp((s.cfg.founder.hours - 20) / 15, 0, 1);

// 소식 없는 가게는 경쟁이 세질수록 빨리 잊힌다 (방문에 곱하는 값)
export const hushOf = (s, id = s.cfg.home) => 1 - HARD.hush * heatOf(s, id) * Math.min(1, (s.hush || 0) / HARD.forget);

function advance(s, plan) {
  if (s.over || s.pending) return s;
  const { cfg } = s;
  if (plan.ship && SHIPS[plan.ship]) cfg.ship = plan.ship;
  const p = cfg.product, K = KINDS[p.kind], C = CHANNELS[cfg.channel], S = SHIPS[cfg.ship], goods = p.kind === 'goods';
  s.month++; s.news = []; s.extra = 0; s.moved = 0;
  const row = { month: s.month, revenue: 0, orders: 0, visits: 0, cost: {}, markets: {}, entry: 0, settled: 0, funds: 0 };
  for (const x of s.later.filter(x => x.at === s.month)) { s.cash += x.cash; const mine = x.fund ? -(x.cost || 0) : x.cash; row.settled += mine; row.funds += x.cash - mine; s.news.push(`${x.why} ${x.cash >= 0 ? '입금' : '지출'}`); }
  s.later = s.later.filter(x => x.at > s.month);
  const arrived = s.incoming.filter(x => x.at === s.month).reduce((a, x) => a + x.n, 0);
  s.stock += arrived; s.incoming = s.incoming.filter(x => x.at > s.month);
  // 예약으로 미리 판 물건을 먼저 보낸다. 모자라면 돈을 돌려준다
  let owedShip = 0; s.owed ||= [];
  for (const o of s.owed.filter(o => o.at <= s.month)) {
    const n = Math.min(o.n, s.stock), short = o.n - n, back = short * o.paid; s.stock -= n; s.markets[cfg.home].customers += n; owedShip += n;
    s.cash -= back; row.settled -= back; s.joy = clamp(joyOf(s) + (short ? -12 * short / o.n : 1.5), 0, 100); row.kept = { n, short };
  }
  s.owed = s.owed.filter(o => o.at > s.month);
  for (const id of plan.open || []) { const c = openMarket(s, id); if (c) { row.entry += c; s.news.push(`${s.params[id].name} 진출`); } }

  const turn = canTurn({ ...s, pending: null, month: s.month - 1 }, plan.pivot) ? plan.pivot : null;
  if (turn) { const h0 = s.markets[cfg.home], room = Math.max(0, (s.niche?.share ?? 0.5) - turn.share); row.turn = { from: s.niche?.text || null, to: turn.text }; s.niche = copy(turn); s.turned = s.month; s.energy -= TURN.energy; h0.ai *= 0.9; s.mods.push({ k: 'conv', v: TURN.dip, left: 1 }, { k: 'visits', v: 1 + TURN.fresh * room, left: TURN.last }); s.news.push('노리는 질문을 바꿨습니다'); }

  let project = 0, projectHours = 0;
  const pr = plan.project && PROJECTS.find(x => x.id === plan.project.id);
  if (pr && available(s, pr, plan.project.at)) {
    project = pr.cost; projectHours = pr.hours; s.done = { ...s.done, [pr.id]: s.month };
    pr.run(s, plan.project.at); row.project = { id: pr.id, name: pr.name, at: plan.project.at };
  }

  const bz = plan.buzz ? runBuzz(s, plan.buzz, () => rnd(s), () => gauss(s)) : null;
  if (bz) row.buzz = bz;

  s.hush = bz || row.project || turn ? Math.max(0, (s.hush || 0) - 2) : (s.hush || 0) + 1; // 소식 없이 보낸 달. 한 번 움직이면 두 달 치를 되찾는다
  const ids = Object.keys(s.markets).filter(id => s.markets[id].open);
  const forced = s.energy < 12, rest = plan.rest || forced;
  if (forced) s.news.push('기력이 바닥나 이번 달은 강제로 쉬었습니다');
  // 시간: 진출한 달에는 준비에 시간을 뺏긴다
  const week = cfg.founder.hours * (rest ? 0.35 : 1);
  let hours = Math.max(0, week * 4.3 * (0.45 + 0.55 * clamp(s.energy, 0, 100) / 100) * mod(s, 'hours') * (perk(s, 'calm') ? 1.05 : 1) - (row.entry ? 25 : 0) - projectHours - (turn ? TURN.hours : 0) - (bz?.hours || 0) - (cfg.channel === 'both' ? 6 : 0));
  const sum = TRACKS.reduce((a, t) => a + Math.max(0, plan.time[t] || 0), 0) || 1;
  const h = {};
  for (const t of TRACKS) h[t] = hours * Math.max(0, plan.time[t] || 0) / sum * (cfg.founder.strength === t ? 1.3 : 1);
  if (plan.outsource.content) h.content += 28;
  if (plan.outsource.cs) h.support += 70;

  s.quality = clamp(s.quality + h.product * 0.11 * (1 - s.quality / 108) - 0.5 - HARD.stale * heatOf(s), 5, 100);
  const q = s.quality / 100;
  const demandAll = ids.reduce((a, id) => a + s.params[id].demand, 0);
  const priceAt = id => p.price * mulOf(plan, id) * mod(s, 'price');
  // 비싼 물건일수록 방문자 중 사는 사람이 적다
  const dear = clamp((K.ref / Math.max(1, p.refPrice)) ** 0.6, 0.25, 2.5);

  // 1) 시장별 수요
  const want = {}, happy = joyMul(s), img = image(s);
  for (const id of ids) {
    const m = s.markets[id], P = s.params[id], G = s.signals[id], home = id === cfg.home, loss = rivalLoss(s, id), stay = 1 - HARD.loyal * loss;
    const share = 0.5 / ids.length + 0.5 * (demandAll ? P.demand / demandAll : 1 / ids.length); // 수요를 모두 0으로 적어도 셀 수 있게
    const ch = h.content * share, sh = h.sales * share;
    m.fx = clamp(m.fx * (1 + (home ? 0 : gauss(s) * P.fxVol)) * (home ? 1 : 1 - (m.fx - 1) * 0.08), 0.7, 1.4);
    if (!home) m.loc = clamp(m.loc + (plan.outsource.local ? 0.1 : 0) + ch * 0.0016, 0, 1);
    const fit = sourceFit(G, plan.focus), fitMul = 0.3 + 0.7 * fit;
    // AI 추천은 그 시장 1위 브랜드의 언급률을 기준으로 잰다. 혼자 하는 새 브랜드는 1위의 60%를 넘지 못한다
    const top = topRate(G), aiMax = top * 0.6 * (1 - 0.5 * G.difficulty);
    const named = cfg.brand.collision ? 0.7 : 1;
    const gain = top * 0.09 * (1 - Math.exp(-ch / 22)) * fitMul * (0.35 + 0.65 * q) * (0.45 + 0.55 * m.loc) * (0.6 + 0.8 * m.trust) * (1 - 0.7 * G.difficulty) * named;
    m.ai = clamp(m.ai * 0.95 + (gain + aiMax * (m.aiPush || 0)) * (1 - m.ai / aiMax), 0, aiMax); m.aiPush = 0;
    m.stockOfContent = m.stockOfContent * 0.93 + ch * (0.45 + 0.55 * m.loc);
    m.network = m.network * 0.9 + sh * 0.9;
    const size = P.demand * G.demandMult;
    const cpc = K.cpc * P.cpc * (1 + 0.5 * G.difficulty) * mod(s, 'cpc') * (perk(s, 'hq') ? 0.95 : 1) * (1 + HARD.cpc * heatOf(s, id) * (home ? crowdOf(s) : 1)), cap = 9000 * size, ad = Math.max(0, plan.ads[id] || 0);
    const vis = {
      ads: cap * (1 - Math.exp(-ad / cpc / cap)),
      ai: m.ai / top * 4800 * size * (home ? pullOf(s) : 1),
      content: m.stockOfContent * 5.5 * Math.sqrt(size) * (home ? pullOf(s) : 1),
      partner: m.network * 4 * Math.sqrt(size),
      buzz: ((m.buzz || 0) * (s.rule && s.month <= 4 ? HARD.open : 1) + (m.fans || 0) * 0.05) / C.reach,
      word: m.customers * (cfg.brand.tone === 'ethical' ? 0.7 : 0.45) * m.trust * happy * stay,
    };
    m.buzz = (m.buzz || 0) * 0.25; m.fans = (m.fans || 0) * 0.985;
    const boost = C.reach * mod(s, 'visits') * (perk(s, 'pal') ? 1.03 : 1) * (home ? 1 : mod(s, 'abroad')) * hushOf(s, id) * (1 + gauss(s) * 0.06);
    for (const k in vis) vis[k] = Math.max(0, vis[k] * boost);
    const visits = Object.values(vis).reduce((a, b) => a + b, 0);
    const f = {
      price: priceFit(cfg, id, s.params, mulOf(plan, id) * mod(s, 'price')),
      quality: 0.4 + 0.85 * q * (cfg.brand.tone === 'premium' && q < 0.6 ? 0.75 : 1),
      trust: (cfg.brand.tone === 'expert' ? 0.3 : 0.45) + (cfg.brand.tone === 'expert' ? 1.3 : 0.95) * clamp(m.trust + C.trust, 0, 1),
      local: 0.35 + 0.65 * m.loc,
      ship: goods && !home ? (cfg.ship === 'local' ? 1 : 0.8) : 1,
      luck: m.luck,
      rival: 1 - loss,
      event: mod(s, 'conv') * img.conv * (perk(s, 'typo') ? 1.03 : 1),
    };
    const conv = clamp(K.conv * dear * Object.values(f).reduce((a, b) => a * b, 1), 0, 0.25);
    const fresh = count(s, visits * conv);
    const back = K.repeat ? count(s, m.customers * K.repeat * (0.5 + m.trust) * mod(s, 'repeat') * img.repeat * happy * stay * (perk(s, 'joy') ? 1.1 : 1)) : 0;
    want[id] = { vis, visits, f, conv, fresh, back, fit, ad, cpc };
  }

  // 2) 처리 능력: 시간과 재고
  const need = ids.reduce((a, id) => a + want[id].fresh + want[id].back, 0);
  const perOrder = K.hours * (goods ? S.hours : 1) * (s.flags.auto ? 0.75 : 1) * (perk(s, 'clean') ? 0.92 : 1);
  const base = ids.reduce((a, id) => a + s.markets[id].customers, 0) * (p.kind === 'saas' ? 0.03 : 0.004);
  const canDo = perOrder > 0 ? Math.max(0, h.support - base - owedShip * perOrder * 0.6) / perOrder : Infinity;
  const canShip = goods ? s.stock : Infinity;
  const can = Math.min(canDo, canShip), rate = need > 0 ? Math.min(1, can / need) : 1;
  row.need = need; row.lost = 0; row.limit = rate < 0.995 ? (canShip < canDo ? 'stock' : 'time') : null;
  let left = Math.floor(Math.min(can, need));

  // 3) 돈
  const made = unitCost(s);
  const cost = { 원가: 0, 배송: owedShip * 3500 * S.cost * (perk(s, 'hundred') ? 0.92 : 1), 수수료: 0, 세금: 0, 환불: 0, 광고: 0, 홍보: bz?.cost || 0, 과제: project, '전략 전환': turn ? TURN.cost : 0, ...fixedCosts(cfg, plan, sideCut(s)), '규모 유지': sizeCost(s), 보관: storeCost(s) };
  if (!goods && perk(s, 'black')) cost.도구 *= 0.8;
  for (const id of ids) {
    const m = s.markets[id], P = s.params[id], w = want[id], home = id === cfg.home;
    const total = w.fresh + w.back, done = Math.min(left, Math.round(total * rate)); left -= done;
    const fresh = Math.min(done, Math.round(w.fresh * rate));
    row.lost += total - done;
    const kept = m.customers * (1 - K.fade * mod(s, 'fade') * (1.5 - m.trust) / happy);
    m.customers = Math.max(0, kept + fresh);
    const units = p.kind === 'saas' ? Math.round(m.customers) : done;
    const price = priceAt(id), rev = units * price * m.fx;
    const ship = goods ? done * (home ? 3500 : P.ship) * S.cost * (perk(s, 'hundred') ? 0.92 : 1) : 0;
    const c = { 원가: goods ? 0 : units * (made + K.perUser), 배송: ship, 수수료: rev * C.fee, 세금: rev * P.tax / (1 + P.tax), 환불: rev * K.returns * (1.6 - q) * mod(s, 'refund') * img.refund * (perk(s, 'craft') ? 0.9 : 1) / happy, 광고: w.ad };
    for (const k in c) cost[k] += c[k];
    if (goods) s.stock -= done;
    row.revenue += rev; row.orders += done; row.visits += w.visits;
    const target = clamp(0.15 + 0.75 * q * rate + (m.customers > 50 ? 0.08 : 0), 0, 1);
    m.trust = clamp(m.trust + (target - m.trust) * (0.03 + Math.min(0.12, done * 0.004)) - (rate < 0.9 ? 0.05 * (1 - rate) : 0), 0.02, 1);
    row.markets[id] = {
      revenue: rev, orders: done, visits: w.visits, vis: w.vis, f: w.f, conv: w.conv, fit: w.fit, ai: m.ai, trust: m.trust, loc: m.loc,
      customers: m.customers, fx: m.fx, price, served: rate, profit: rev - c.원가 - (goods ? done * made : 0) - c.배송 - c.수수료 - c.세금 - c.환불 - c.광고,
    };
  }
  // 발주: 이번 달에 돈을 내고 다음 달에 들어온다
  if (goods) {
    const onWay = s.incoming.reduce((a, x) => a + x.n, 0);
    row.pace = Math.min(need, Math.max(row.orders, canDo)); // 손이 닿는 만큼만 채운다. 보내지 못할 물건까지 쌓지 않는다
    const goal = Math.ceil(row.pace * (plan.cover || 1.5) + 5) + s.owed.reduce((a, o) => a + o.n, 0);
    let n = plan.autoOrder ? Math.max(0, goal - s.stock - onWay) : Math.max(0, Math.round(plan.order || 0));
    if (plan.autoOrder) n = Math.min(n, Math.max(0, Math.floor((s.cash + row.revenue) * 0.5 / Math.max(1, made))));
    if (n) { s.incoming.push({ at: s.month + 1, n }); cost.원가 += n * made; }
    row.ordered = n;
  }
  if (s.flags.share) cost['나누는 몫'] = Math.max(0, row.revenue - Object.values(cost).reduce((a, b) => a + b, 0)) * s.flags.share;
  const out = Object.values(cost).reduce((a, b) => a + b, 0);
  s.cash += row.revenue - out;
  row.cost = cost; row.profit = row.revenue + row.settled - out - row.entry;

  // 산 사람의 만족도: 물건이 좋고, 제때 받고, 값이 맞을수록 오른다
  const fair = priceFit(cfg, cfg.home, s.params, mulOf(plan, cfg.home) * mod(s, 'price')), glad = clamp(28 + 52 * q + 20 * rate - 14 * (1 - rate) - (fair < 0.8 ? 6 : 0), 0, 100);
  s.joy = clamp(joyOf(s) + (glad - joyOf(s)) * 0.22, 0, 100);

  // 4) 사람
  const wk = week;
  s.energy = clamp(s.energy + (rest ? 26 : 9 - Math.max(0, wk - 30) * 0.42 - (row.limit === 'time' ? 6 : 0) - (ids.length - 1) * 1.2 - (row.entry ? 5 : 0)), 0, 100);
  s.mods.forEach(m => m.left--); s.mods = s.mods.filter(m => m.left > 0);

  Object.assign(row, { cash: s.cash, energy: s.energy, quality: s.quality, joy: s.joy, stock: s.stock, hours, h, fans: fansOf(s), customers: ids.reduce((a, id) => a + s.markets[id].customers, 0) });
  s.ledger.push(row); if (s.cash >= 0) grant(s);
  if (s.cash < 0) broke(s);
  else if (s.month >= MONTHS) s.over = { kind: 'done', month: s.month };
  else draw(s);
  if (s.over?.kind === 'done') grant(s);
  return s;
}

// 통장이 바닥난 날. 한 판에 한 번은 살릴 기회가 온다. 마지막 달이거나 두 번째면 문을 닫는다
function broke(s) {
  if (s.flags.rescue || s.month >= MONTHS) { s.over = { kind: 'bankrupt', month: s.month }; return; }
  s.flags.rescue = s.month; s.pending = 'rescue'; s.ctx = null; s.seen.rescue = s.month; s.quiet = 0;
}

// 사건 고르기: 이어지는 이야기 -> 이번 달에 꼭 정할 일 -> 우연. 사건 다음 달은 늘 쉬고, 우연은 두 달 넘게 조용해야 온다
function draw(s) {
  s.story ||= []; s.seen ||= {}; s.ctx = null;
  const set = (e, ctx) => { s.pending = e.id; s.ctx = ctx || null; s.seen[e.id] = s.month; s.quiet = 0; s.recent = [e.id, ...(s.recent || [])].slice(0, 8); };
  if (s.recent?.length && !s.quiet) { s.quiet = 1; return; } // 밀린 이야기는 다음 달에 이어진다
  const due = s.story.find(x => x.at <= s.month);
  if (due) { s.story = s.story.filter(x => x !== due); const e = EVENTS.find(e => e.id === due.id); if (e) return set(e, { n: due.n }); }
  const must = EVENTS.find(e => e.must?.(s) && s.month - (s.seen[e.id] ?? -9) >= (typeof e.every === 'function' ? e.every(s.ledger[s.ledger.length - 1]) : e.every || 4)); if (must) return set(must);
  if (s.month < 2 || (s.recent?.length && s.quiet < 2) || rnd(s) >= 0.2 + 0.14 * Math.min(4, s.quiet || 0)) { s.quiet = (s.quiet || 0) + 1; return; }
  const recent = s.recent || [];
  const pool = EVENTS.map(e => [e, recent.includes(e.id) ? 0 : Math.max(0, e.when?.(s) || 0)]);
  let x = rnd(s) * pool.reduce((a, [, w]) => a + w, 0);
  for (const [e, w] of pool) { if ((x -= w) < 0) return set(e); }
}

function choose(s, i) {
  const e = EVENTS.find(e => e.id === s.pending);
  if (!e) return s;
  const c = e.choices[i] || e.choices[e.def], row = s.ledger[s.ledger.length - 1];
  const before = measure(s), mods = s.mods.length, title = titleOf(e, s); s.extra = 0; s.moved = 0;
  const result = c.fx(s, () => rnd(s));
  s.pending = null; if (c.tie) { s.bond ||= {}; s.bond[e.who] = clamp((s.bond[e.who] || 0) + c.tie, -5, 5); }
  const slot = e.id === 'rescue' ? 'rescue' : 'event'; row.now = slot; row.bond = { ...s.bond };
  const rec = row[slot] = { id: e.id, who: e.who, title, choice: c.label, pick: e.choices.indexOf(c), lean: c.lean, result, mods: copy(s.mods.slice(mods)) };
  if (c.tie) rec.tie = c.tie;
  return settle(s, row, before, rec);
}
function settle(s, row, before, rec) { // 선택이 끝난 뒤 장부의 마지막 줄을 맞춘다
  s.energy = clamp(s.energy, 0, 100); rec.diff = gap(before, measure(s));
  Object.assign(row, { cash: s.cash, energy: s.energy, joy: s.joy, stock: s.stock, quality: s.quality, fans: fansOf(s), profit: row.profit + s.extra, funds: (row.funds || 0) + (s.moved || 0), customers: Object.values(s.markets).reduce((a, m) => a + (m.open ? m.customers : 0), 0) }); s.extra = 0; s.moved = 0;
  if (s.cash < 0) broke(s); else if (s.flags.closed) s.over = { kind: 'bankrupt', month: s.month };
  return s;
}
// 브랜드 SNS의 댓글에 답한다. 한 달에 한 번
function speak(s, tone) {
  const row = s.ledger[s.ledger.length - 1]; if (!row || row.sns || s.pending || s.over) return s;
  const before = measure(s); s.extra = 0; s.moved = 0; const rec = answer(s, tone, () => rnd(s)); if (!rec) return s;
  row.sns = rec; return settle(s, row, before, rec);
}

// 직접 하는 판: 달마다 시드에서 정해진 운을 새로 꺼낸다. 앞에서 무엇을 골랐든 같은 시드의 같은 달에는 같은 운에서 시작한다
const drawn = (s, k) => ({ ...copy(s), rng: (s.seed + s.month * 104729 + k) | 0 });
export const play = (s, plan) => advance(drawn(s, 0), plan);
export const decide = (s, i) => choose(drawn(s, 17), i);
export const talk = (s, tone) => speak(drawn(s, 31), tone);
export const step = (s, plan) => advance(copy(s), plan);
export const applyEvent = (s, i) => choose(copy(s), i);
export const applyReply = (s, tone) => speak(copy(s), tone);
export const eventOf = s => EVENTS.find(e => e.id === s.pending) || null;
export const unstick = s => { if (s?.pending && !eventOf(s)) s.pending = null; return s; }; // 저장한 뒤에 없어진 사건이면 그냥 지나간다

// 전략 = { plan, openAt: {US: 7}, reinvest: 0.2 } — 정해 둔 규칙대로 끝까지 돌린다
export function planFor(s, st) {
  const plan = copy(st.plan); plan.prices ||= {};
  if (st.openPrices) Object.assign(plan.prices, st.openPrices);
  plan.open = Object.entries(st.openAt || {}).filter(([id, at]) => at === s.month + 1 && !s.markets[id]?.open && s.cash > s.params[id].entry * 1.5).map(([id]) => id);
  const row = s.ledger[s.ledger.length - 1];
  const ids = Object.keys(s.markets).filter(id => s.markets[id].open || plan.open.includes(id));
  for (const id of plan.open) if (plan.prices[id] == null) plan.prices[id] = bestPrice(s.cfg, id, s.params);
  if (st.reinvest && row) for (const id of ids) plan.ads[id] = Math.max(plan.ads[id] || 0, (row.markets[id]?.revenue || 0) * st.reinvest);
  // 석 달 치 고정비가 안 남으면 광고를 반으로 줄인다
  const fixed = Object.values(fixedCosts(s.cfg, plan, sideCut(s, s.month + 1))).reduce((a, b) => a + b, 0);
  if (s.cash < fixed * 3) for (const id of ids) plan.ads[id] *= 0.4;
  if (row?.limit === 'time' && s.cash > 4e6) plan.outsource.cs = true;
  plan.project = null; plan.buzz = null; plan.pivot = null;
  // 홍보: 달마다 돌아가며, 형편이 되는 것으로
  if (st.buzz) { const list = BUZZ.flatMap(b => b.opts.map(o => ({ id: b.id, opt: o.id, at: s.cfg.home }))).filter(p => ['reels', 'collab', 'live'].includes(p.id) && canBuzz(s, buzzOf(p)) && s.cash > buzzOf(p).cost * 9 && !(p.id === 'live' && fansOf(s) < 400) && p.opt !== 'star'); if (list.length) plan.buzz = list[s.month % list.length]; }
  if (st.projects && row) { const [x] = suggest(s, 1); if (x && s.cash > x.p.cost * 8) plan.project = { id: x.p.id, at: x.at }; }
  if (s.energy < 30) plan.rest = true;
  return plan;
}

export function autoRun(start, st, seed) {
  const s = copy(start);
  if (seed != null) {
    s.rng = seed | 0;
    if (s.month === 0) s.markets[s.cfg.home].luck = luck(s);
  }
  while (!s.over) {
    if (s.pending) choose(s, EVENTS.find(e => e.id === s.pending).def);
    else advance(s, planFor(s, st));
  }
  return s;
}

// 지금 상태에서 이 계획으로 몇 달만 앞을 본다. 과제와 진출은 첫 달에만 적용한다.
// 끝까지 한 판. 달마다 정해진 운을 쓰므로, 계획을 바꿔 다시 돌려도 같은 달에는 같은 운이 온다 (future.js 의 두 미래 비교)
export function walk(start, st, seed0) {
  const s = copy(start);
  for (let k = 0; !s.over && k < MONTHS; k++) {
    s.rng = (seed0 + k * 104729) | 0;
    if (s.pending) choose(s, EVENTS.find(e => e.id === s.pending).def);
    if (!s.over) advance(s, planFor(s, st));
  }
  if (!s.over && s.pending) choose(s, EVENTS.find(e => e.id === s.pending).def);
  return s;
}
export function look(start, plan, months, n = 200, seed0 = 500) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const s = copy(start);
    for (let k = 0; k < months && !s.over; k++) {
      s.rng = (seed0 + i * 7919 + k * 104729) | 0; // 달마다 같은 운을 쓴다. 그래야 계획이나 선택의 차이만 남는다
      if (s.pending) choose(s, EVENTS.find(e => e.id === s.pending).def);
      if (s.over) break;
      advance(s, k ? { ...plan, project: null, buzz: null, pivot: null, open: [], rest: false } : plan);
    }
    if (s.pending === 'rescue') choose(s, 2); // 앞을 내다볼 때는 바닥난 통장을 폐업으로 센다
    out.push(s);
  }
  return out;
}

export function monteCarlo(start, st, n = 200, seed0 = 1000) {
  const runs = [];
  for (let i = 0; i < n; i++) runs.push(autoRun(start, st, seed0 + i * 7919));
  const at = (r, m) => r.ledger.find(x => x.month === m)?.cash ?? (r.over.kind === 'bankrupt' && m >= r.over.month ? 0 : r.cash);
  const pick = (a, p) => { a = [...a].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
  const band = [];
  for (let m = start.month + 1; m <= MONTHS; m++) { const v = runs.map(r => at(r, m)); band.push({ month: m, lo: pick(v, 0.1), mid: pick(v, 0.5), hi: pick(v, 0.9) }); }
  const alive = runs.filter(r => r.over.kind === 'done');
  const last3 = r => r.ledger.slice(-3).reduce((a, x) => a + x.profit, 0) / Math.min(3, r.ledger.length);
  return {
    n, survive: alive.length / n, band,
    profitable: runs.filter(r => r.over.kind === 'done' && last3(r) > 0).length / n,
    cash: pick(runs.map(r => Math.max(0, r.cash)), 0.5),
    revenue: pick(runs.map(r => r.ledger.reduce((a, x) => a + x.revenue, 0)), 0.5),
    monthly: pick(runs.map(r => r.over.kind === 'done' ? last3(r) : Math.min(0, last3(r))), 0.5),
  };
}

export function strategies(cfg) {
  const base = defaultPlan(cfg), others = cfg.targets.filter(t => t !== cfg.home), p = (o) => ({ ...copy(base), ...o });
  const adsAt = (home, abroad) => Object.fromEntries(Object.keys(base.ads).map(id => [id, id === cfg.home ? home : others.includes(id) ? abroad : 0]));
  const list = [
    { id: 'focus', name: '한 시장에 집중', note: '해외 진출 없이 국내에서 제품을 다듬습니다.', plan: p({ time: { product: 35, content: 30, sales: 10, support: 25 }, ads: adsAt(400000, 0) }), openAt: {}, reinvest: 0.12 },
    { id: 'ai', name: 'AI 추천 먼저', note: '광고를 줄이고 AI가 인용하는 곳에 글을 쌓습니다.', plan: p({ time: { product: 25, content: 50, sales: 5, support: 20 }, ads: adsAt(100000, 100000) }), openAt: Object.fromEntries(others.map((t, i) => [t, 7 + i * 4])), reinvest: 0.05 },
    { id: 'buzz', name: '릴스와 협업으로', note: '광고 대신 릴스, 인플루언서 협업, 라이브를 달마다 돌립니다.', plan: p({ time: { product: 25, content: 40, sales: 10, support: 25 }, ads: adsAt(100000, 0) }), openAt: {}, reinvest: 0.03, buzz: true },
    { id: 'ads', name: '광고로 빠르게', note: '첫 달부터 광고비를 크게 씁니다.', plan: p({ time: { product: 25, content: 20, sales: 20, support: 35 }, ads: adsAt(900000, 500000) }), openAt: Object.fromEntries(others.map((t, i) => [t, 5 + i * 3])), reinvest: 0.25 },
    { id: 'world', name: '동시에 진출', note: '고른 시장을 석 달 안에 모두 엽니다.', plan: p({ ads: adsAt(250000, 200000), outsource: { cs: false, content: false, local: true } }), openAt: Object.fromEntries(others.map((t, i) => [t, 2 + i])), reinvest: 0.1 },
  ];
  for (const x of list) x.projects = true;
  return others.length ? list : list.filter(x => x.id !== 'world');
}

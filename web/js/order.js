// 첫 주문 계산서: 내일 첫 재고를 주문하려는 사람이 전날 밤 "몇 개?"를 정하는 계산. 화면도 네트워크도 모른다.
// 젠랭크가 잰 값(seat)과 그 사람이 적은 숫자를 게임과 같은 엔진(engine.js)에 넣어, 재고가 넉넉할 때 달마다 몇 개가 나가는지 100번 돌려 본다.
import { quickCfg } from './quiz.js';
import { TYPES } from './guide.js';
import { newGame, look, defaultPlan, unitEconomics } from './engine.js';
import { MARKETS } from './markets.js';
import { store } from './fmt.js';

export const RUNS = 100, SPAN = 12, SOON = 3, SURE = 0.8; // 100번 중 80번은 석 달 안에 다 나가는 수량을 권한다
const PLENTY = 6000, clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const LIMIT = { n: [1, 5000], cost: [0, 1e7], price: [100, 2e7], ads: [0, 1e7], ref: [100, 2e7] };

// "여행용 미니 크로스백 추천해 줘" -> "여행용 미니 크로스백"
export const thing = t => String(t).replace(/[?\s]+$/, '').replace(/\s*(추천해 줘|추천해줘|뭐 있어|알려 줘)$/, '').replace(/\s*(브랜드|괜찮은 거|제품)$/, '').replace(/\s+(예쁜|좋은)$/, '').replace(/(은|는)$/, m => /[가-힣]/.test(m) ? '' : m).trim() || String(t);

export function fresh(seat) { // 고른 질문의 출발값
  const t = TYPES.goods[seat.type]; return { ask: seat.slug, n: 100, cost: t.cost[1], price: t.price[1], ads: 0, ref: t.price[1] }; // 첫 발주는 광고 없이 시작한다. 월 30만원을 넣으면 저장한 스물네 물건 모두 석 달 안에 적자다 (tests/order.test.js)
}
export const fix = (k, v) => clamp(Math.round(+v || 0), ...LIMIT[k]);

export const KIND = { 'products-home-decor': 'home', 'products-home-lighting': 'home', 'products-beauty-fragrance': 'scent', 'products-beauty-bath': 'scent', 'products-food-snacks': 'food', 'products-fashion-bags': 'fashion', 'products-office-notebooks': 'hobby', 'products-pets-toys': 'hobby' };
// 서버가 HTML에 넣어 준 자료(#seats)를 질문마다 한 자리로 편다
export const seatsOf = cats => (cats || []).flatMap(c => c.asks.map(q => ({ ...q, key: c.key, cat: c.name, type: KIND[c.key] || 'home', fw: c.week, field: c.field, types: c.types, hard: c.hard, shift: c.shift })));
// 처음 보일 질문: 가장 많이 찾는 것
// 처음 여는 물건: 검색 수가 잡힌 것 가운데 가장 적게 찾는 것. 찾는 사람보다 시킬 재고가 많다는 것이 첫눈에 보인다
const OPEN = 'fashion-bags-best-work-bags-2';
export const first = seats => seats.find(s => s.slug === OPEN) || [...seats].filter(s => s.volume).sort((a, b) => a.volume - b.volume)[0] || seats[0];
// 이 질문의 석 달 검색: 젠랭크가 붙인 월 검색 수에 3을 곱한 것. 판매량이 아니고, 수량 계산의 상한도 아니다 (0은 검색 수가 잡히지 않은 것)
export const hits = seat => (seat?.volume || 0) * SOON;
export function mend(o, seats) { // 저장된 값이 낡았거나 깨졌으면 고친다
  const s = seats.find(x => x.slug === o?.ask); if (!s) return fresh(first(seats)); const d = fresh(s), out = { ask: s.slug };
  for (const k in LIMIT) out[k] = Number.isFinite(o[k]) ? fix(k, o[k]) : d[k]; return out;
}

// 젠랭크 자료 -> 엔진이 읽는 시장 신호. 난이도와 인용은 게임처럼 분야 전체로, 수요는 이 질문의 월 검색 수로
export function signalOf(seat) {
  const v = seat.volume;
  return {
    source: 'genrank', week: seat.week, surfaces: [], domains: [], questions: [], questionsTotal: 0, volume: v,
    comp: seat.field.map(([name, mentions, trials], i) => ({ name, rank: i + 1, mentions, trials, rate: trials ? mentions / trials : 0 })),
    types: seat.types.map(([type, share]) => ({ type, share, responses: 0, answers: 0 })),
    difficulty: seat.hard, demandMult: v > 0 ? clamp(0.6 + 0.2 * (Math.log10(v) - 2), 0.5, 1.5) : 0.5,
  };
}
export function cfgOf(o, seat) {
  const c = quickCfg({ id: null, kind: 'goods', type: seat.type, name: thing(seat.text), line: '' }, { brand: '새 가게', price: o.price });
  Object.assign(c.product, { cost: o.cost, refPrice: o.ref, firstBatch: o.n, category: { key: seat.key, name: seat.cat } }); const t = seat.top?.[0]; if (t?.[3]) c.clue = { slug: seat.slug, text: seat.text, share: t[2] / t[3], volume: seat.volume || 0 }; /* 편지도 가게와 같은 질문을 노린다. 빠지면 편지에서만 경쟁이 세다 */ return c;
}
export function planOf(cfg, o) { const p = defaultPlan(cfg); p.ads[cfg.home] = o.ads; return p; }

// 달마다 나간 개수의 누적. 재고와 돈이 모자라 멈추지 않게 넉넉히 두고, 새로 발주하지 않는다
export function curves(o, seat, params = MARKETS, runs = RUNS) {
  const c = cfgOf({ ...o, n: PLENTY }, seat), sig = signalOf(seat), plan = { ...planOf(c, o), autoOrder: false, order: 0 }; c.founder.capital = PLENTY * o.cost + 1e9;
  // 시장 반응(운)은 가게를 열 때 한 번 정해진다. 판마다 새로 열어 운이 좋은 가게와 나쁜 가게를 고루 본다
  return Array.from({ length: runs }, (_, r) => { const [s] = look(newGame(c, { KR: sig }, 1000 + r * 7919, params), plan, SPAN, 1, 500 + r * 7919); let a = 0; return Array.from({ length: SPAN }, (_, i) => a += s.ledger[i]?.orders || 0); });
}
const at = (list, p) => { const a = [...list].sort((x, y) => x - y); return a[Math.min(a.length - 1, Math.floor(p * a.length))]; };
const tidy = n => n >= 50 ? Math.floor(n / 10) * 10 : n >= 10 ? Math.floor(n / 5) * 5 : n;

export function answer(o, seat, params = MARKETS, C = curves(o, seat, params)) {
  const u = unitEconomics(cfgOf(o, seat), 'KR', params), keep = u.margin + o.cost; // 물건값을 내기 전에 한 개가 남기는 돈
  const row = n => { const m = C.map(c => { const i = c.findIndex(x => x >= n); return i < 0 ? SPAN + 1 : i + 1; });
    return { n, pay: n * o.cost, months: at(m, 0.5), late: at(m, 0.8), soon: m.filter(x => x <= SOON).length / C.length, left: at(C.map(c => Math.max(0, n - c[SOON - 1])), 0.5), money: at(C.map(c => Math.min(n, c[SOON - 1])), 0.5) * keep - n * o.cost - SOON * o.ads }; }; // money: 석 달 동안 판 돈에서 물건값과 광고비를 뺀 것
  const share = (u.price - u.tax - u.fee - u.back) / u.price, floor = Math.ceil((o.cost + u.ship) / share / 100) * 100; // 손해가 나지 않는 가장 낮은 값
  const mid = C[0].map((_, i) => at(C.map(c => c[i]), 0.5)); // 달마다 나간 수의 가운데 값
  return { row, mid, floor, loss: u.margin <= 0, mine: row(o.n), best: tidy(at(C.map(c => c[SOON - 1]), 1 - SURE)), pace: at(C.map(c => c[SOON - 1] / SOON), 0.5), margin: u.margin, back: keep > 0 ? Math.ceil(o.n * o.cost / keep) : Infinity, adsNeed: u.margin > 0 ? Math.ceil(o.ads / u.margin) : Infinity, unit: u };
}

// 공급처에 보낼 글. AI들이 함께 말한 조건(server/market.py wants)도 묻는다. 결정은 답을 받은 뒤에 한다
// open: 수량을 아직 정하지 않았을 때(팔수록 손해거나, 돈이 비거나, 거의 안 나갈 때). 화면의 답장이 "수량은 내일 정할게요"이므로 글도 같은 말을 한다
export const letter = (o, seat, open = false) => { const n = o.n.toLocaleString('ko-KR'), more = (seat.needs || []).map(([, , ask], i) => `\n${i + 5}. ${ask}`).join(''); return `안녕하세요. ${thing(seat.text)} ${open ? '첫 주문을 준비하고 있습니다' : `${n}개를 주문하려고 합니다`}. 아래 ${['네', '다섯', '여섯', '일곱'][seat.needs?.length || 0]} 가지를 알려 주세요.\n1. ${n}개일 때 한 개 값이 ${o.cost.toLocaleString('ko-KR')}원이 맞나요?\n2. 더 적게 주문할 수 있는 최소 수량은 몇 개인가요?\n3. 내일 주문하면 언제 받을 수 있나요?\n4. 불량이 있으면 어떻게 바꿔 주시나요?${more}\n답을 받고 수량을 정하겠습니다.`; };

// ---- 계산서 보관: 이 브라우저에만 남는다. 주문한 뒤 팔린 수를 적으면 재고가 떨어질 날을 다시 센다
export const KEY = 'launchlab.orders', MOST = 6, DAY = 864e5;
const isDay = x => /^\d{4}-\d\d-\d\d$/.test(x) && Number.isFinite(Date.parse(x)), good = x => x && isDay(x.at) && isDay(x.from) && typeof x.ask === 'string' && typeof x.name === 'string' && Object.keys(LIMIT).every(k => Number.isFinite(x[k])) && Array.isArray(x.mid) && x.mid.length === SPAN && x.mid.every(Number.isFinite) && isDay(x.week) && Array.isArray(x.top) && typeof x.top[0] === 'string' && Number.isFinite(x.top[1]) && Number.isFinite(x.top[2]) && (x.sold == null || Number.isFinite(x.sold) && x.sold >= 0 && isDay(x.seen));
export const today = (t = Date.now()) => new Date(t + 9 * 36e5).toISOString().slice(0, 10); // 한국 날짜
export const days = (a, b) => Math.round((Date.parse(b) - Date.parse(a)) / DAY);
export const plus = (d, n) => new Date(Date.parse(d) + n * DAY).toISOString().slice(0, 10);
export const sunday = d => plus(d, 7 - new Date(Date.parse(d)).getUTCDay()); // 다음 측정이 나오는 일요일
export const late = (week, d = today()) => (x => x > week ? x : '')(plus(sunday(d), -7)); // 일요일이 지났는데 아직 그 주의 값을 못 받았으면 그 일요일
export const said = (d, now = today()) => { const [y, m, x] = d.split('-'); return `${y !== now.slice(0, 4) && Math.abs(days(now, d)) > 60 ? `${y}년 ` : ''}${+m}월 ${+x}일`; }; // 올해가 아니면 연도를 붙인다. 두 달 안쪽이면 헷갈리지 않으므로 뺀다 (12월 30일에 보는 1월 3일)
export function sheets(box = store()) { try { const L = JSON.parse(box.getItem(KEY)); return Array.isArray(L) ? L.filter(good) : []; } catch { return []; } }
function put(L, box) { try { box.setItem(KEY, JSON.stringify(L)); return true; } catch { return false; } }
// 최소 수량을 그대로 받아도 석 달 안에 돈이 비지 않는 가장 비싼 한 개 값. 사 오는 값은 팔리는 수를 바꾸지 않으므로 석 달 돈을 수량으로 나눠 더하면 나온다
export const mostCost = (o, a, n) => Math.floor((o.cost + a.row(n).money / n) / 10) * 10;
export const idOf = x => `${x.at}|${x.ask}`;
export function keep(o, seat, a, box = store(), now = today()) { // 같은 날 같은 물건이면 고쳐 쓰되, 적어 둔 팔린 수는 남긴다
  const old = sheets(box).find(y => y.at === now && y.ask === o.ask);
  const [name, , said, asked] = seat.top[0] || ['', '', 0, 0], x = { ...o, at: now, from: old?.from || now, name: thing(seat.text), best: a.best, months: a.mine.months, mid: a.mid, week: seat.week, top: [name, said, asked], sold: old?.sold == null ? null : Math.min(old.sold, o.n), seen: old?.seen || null };
  return put([x, ...sheets(box).filter(y => idOf(y) !== idOf(x))].slice(0, MOST), box);
}
export const drop = (id, box = store()) => put(sheets(box).filter(x => idOf(x) !== id), box);
export const mark = (id, sold, from, box = store(), now = today()) => put(sheets(box).map(x => idOf(x) === id ? { ...x, sold: clamp(Math.round(+sold || 0), 0, x.n), from: isDay(from) && from <= now ? from : x.from, seen: now } : x), box);

// 팔린 수 -> 지금 속도, 떨어지는 날, 계산과의 차이
export function track(x, now = today()) {
  if (x.sold == null || !x.seen) return null;
  const d = Math.max(1, days(x.from, x.seen)), rate = x.sold / d, left = x.n - x.sold, m = d / 30.4, i = Math.min(SPAN - 1, Math.floor(m)), was = i ? x.mid[i - 1] : 0, plan = Math.min(x.n, was + (x.mid[i] - was) * Math.min(1, m - i));
  const run = left <= 0 ? 0 : rate > 0 ? Math.ceil(left / rate) : Infinity;
  const out = run <= 36500 ? plus(x.seen, run) : null;
  return { d, rate, left, run, out, late: left > 0 && !!out && out < now, plan, pace: plan < 1 ? 'early' : x.sold > plan * 1.2 ? 'fast' : x.sold < plan * 0.8 ? 'slow' : 'same', again: !!out && days(now, out) <= 21, next: Math.max(1, Math.round(rate * 91)) };
}

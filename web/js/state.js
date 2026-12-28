// 엔진, 사건, SNS, 업적이 함께 쓰는 상태 도우미. 돈을 움직이는 일은 모두 여기를 지나 장부와 맞는다.
import { CHANNELS, SHIPS } from './markets.js';
import { won, int } from './fmt.js';

export const cut = (x, a, b) => Math.min(b, Math.max(a, x));
export const last = s => s.ledger[s.ledger.length - 1];
export const modOf = (s, k) => s.mods.filter(m => m.k === k).reduce((a, m) => a * m.v, 1);
export const perk = (s, id) => !!s.perks?.[id];
export const JOY0 = 70;
export const joyOf = s => s.joy ?? JOY0;
// 산 사람이 만족할수록 다시 사고, 떠나지 않고, 주변에 말한다. 72점이 기준(1배)
export const joyMul = s => 1 + (joyOf(s) - 72) / 100 * 0.8;
export const unitCost = s => s.cfg.product.cost * modOf(s, 'cost') * (perk(s, 'black') && s.cfg.product.kind === 'goods' ? 0.97 : 1) * (perk(s, 'stock') ? 0.98 : 1);
export const entryCost = (s, id) => s.params[id].entry * (perk(s, 'sea') ? 0.85 : 1) * (s.flags.landing || 1); // 다음 나라에 가는 값
export const openIds = s => Object.keys(s.markets).filter(id => s.markets[id].open);
export const owedOf = s => (s.owed || []).reduce((a, x) => a + x.n, 0);

export const pay = (s, x) => { s.cash -= x; s.extra -= x; };
// 투자, 대출, 밀린 정산: 통장은 움직이지만 번 돈도 쓴 돈도 아니다. 이익과 따로 적는다
export const fund = (s, x) => { s.cash += x; s.moved = (s.moved || 0) + x; };
export const funds = s => Math.max(0, s.ledger.reduce((a, x) => a + (x.funds || 0), 0));
export const ownCash = s => s.cash - funds(s); // 남에게서 받은 돈을 뺀, 내 힘으로 남긴 돈
// 사건으로 더 판 주문. 매출, 수수료, 세금, 배송비, 만드는 값을 같은 달 장부에 넣고 남은 돈을 돌려준다
export function sell(s, n, { mul = 1, ship = true, make = 0, arrive = true } = {}) {
  n = Math.max(0, Math.round(n)); if (!n) return 0;
  const { cfg } = s, row = last(s), home = cfg.home, goods = cfg.product.kind === 'goods', x = row.markets[home], tax = s.params[home].tax;
  const rev = n * Math.min(x?.price ?? cfg.product.price, 2 * cfg.product.refPrice * s.params[home].priceLevel) * mul; // 단체 주문이나 떨이도 보통 값의 두 배까지만 쳐준다
  const c = { 수수료: rev * CHANNELS[cfg.channel].fee, 세금: rev * tax / (1 + tax), 배송: goods && ship ? n * 3500 * SHIPS[cfg.ship].cost : 0, 원가: n * (goods ? make : make + unitCost(s)) };
  let net = rev; for (const k in c) { net -= c[k]; row.cost[k] = (row.cost[k] || 0) + c[k]; }
  row.revenue += rev; row.orders += n; row.lost = Math.max(0, row.lost - n);
  if (x) { x.revenue += rev; x.orders += n; x.profit += net; }
  if (arrive) s.markets[home].customers += n;
  s.cash += net; s.extra += net; return net;
}

// 선택 앞뒤를 재는 자. 화면의 "바뀐 것"은 모두 이 값의 차이다
export const METERS = {
  cash: { name: '통장', eps: 5000, fmt: won }, orders: { name: '판매', eps: 0.5, fmt: x => `${int(x)}건` }, stock: { name: '재고', eps: 0.5, fmt: x => `${int(x)}개` },
  owed: { name: '보낼 예약', eps: 0.5, fmt: x => `${int(x)}건`, flip: true }, joy: { name: '만족도', eps: 0.4, fmt: x => x.toFixed(0) }, trust: { name: '신뢰', eps: 0.4, fmt: x => `${x.toFixed(0)}%p` },
  energy: { name: '기력', eps: 0.4, fmt: x => x.toFixed(0) }, quality: { name: '완성도', eps: 0.4, fmt: x => x.toFixed(0) }, fans: { name: '팔로워', eps: 2, fmt: x => `${int(x)}명` }, ai: { name: 'AI 추천', eps: 0.08, fmt: x => `${x.toFixed(1)}번` },
};
export function measure(s) {
  const ids = openIds(s), h = s.markets[s.cfg.home];
  return { cash: s.cash, orders: last(s)?.orders || 0, stock: s.stock, owed: owedOf(s), joy: joyOf(s), trust: ids.reduce((a, id) => a + s.markets[id].trust, 0) / ids.length * 100, energy: cut(s.energy, 0, 100), quality: s.quality, fans: ids.reduce((a, id) => a + (s.markets[id].fans || 0), 0), ai: h.ai * 100 };
}
export function gap(a, b) { const o = {}; for (const k in METERS) { const d = b[k] - a[k]; if (Math.abs(d) >= METERS[k].eps) o[k] = d; } return o; }
const MODS = { conv: '구매율', visits: '방문', price: '파는 가격', hours: '일할 시간', repeat: '재구매', fade: '떠나는 손님', refund: '환불', cpc: '광고 단가', abroad: '해외 방문', cost: '만드는 값' };
export const modText = m => `${m.left > 1 ? `${m.left}달 동안 ` : '다음 달 '}${MODS[m.k]} ${m.v >= 1 ? '+' : '-'}${Math.round(Math.abs(m.v - 1) * 100)}%`;
export const modName = m => MODS[m.k];
export const badMod = m => ['fade', 'refund', 'cpc', 'cost'].includes(m.k) ? m.v > 1 : m.v < 1;
// 예전 판에서 저장한 가게를 지금 규칙에 맞게 채운다
export function mend(s) {
  if (!s) return s; const add = { joy: JOY0, owed: [], story: [], perks: {}, seen: {}, voice: {}, quiet: 0, later: [], mods: [], flags: {}, moved: 0, bond: {} };
  for (const k in add) s[k] ??= add[k];
  if (s.voice.pro) { s.voice.real = (s.voice.real || 0) + s.voice.pro; delete s.voice.pro; } return s;
}

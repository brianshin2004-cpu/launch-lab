// 이달의 과제: 매달 상황에 맞는 3개가 제안된다. at = 적용할 시장. need(s, at)가 클수록 먼저 제안한다.
const last = s => s.ledger[s.ledger.length - 1];
const up = (s, at, k, v) => { s.markets[at][k] = Math.min(1, Math.max(0, s.markets[at][k] + v)); };
const mod = (s, k, v, left) => s.mods.push({ k, v, left });
const kind = s => s.cfg.product.kind;

export const PROJECTS = [
  { id: 'interview', name: '고객 10명 인터뷰', cost: 1e5, hours: 12, every: 4, gain: '완성도 +5', why: '무엇을 고쳐야 할지 알게 됩니다.', need: s => (80 - s.quality) / 30, run: s => { s.quality = Math.min(100, s.quality + 5); } },
  { id: 'reviews', name: '구매 후기 모으기', cost: 2e5, hours: 8, every: 3, gain: '신뢰 +9', why: '처음 보는 브랜드는 후기가 없으면 잘 사지 않습니다.', need: (s, at) => (last(s)?.markets[at]?.orders || 0) >= 3 ? (0.75 - s.markets[at].trust) * 3 : 0, run: (s, at) => up(s, at, 'trust', 0.09) },
  { id: 'native', name: '현지인에게 문구 검수받기', cost: 6e5, hours: 10, every: 3, abroad: true, gain: '현지화 +15', why: '어색한 번역은 구매 직전에 손님을 놓치게 합니다.', need: (s, at) => (0.9 - s.markets[at].loc) * 3.2, run: (s, at) => up(s, at, 'loc', 0.15) },
  { id: 'partner', name: '현지 파트너 찾기', cost: 8e5, hours: 14, every: 5, abroad: true, gain: '제휴 방문, 현지화 +5', why: '이미 손님이 있는 가게나 매체와 손을 잡습니다.', need: () => 0.9, run: (s, at) => { s.markets[at].network += 45; up(s, at, 'loc', 0.05); } },
  { id: 'cite', name: 'AI가 인용할 비교 자료 만들기', cost: 3e5, hours: 22, every: 3, gain: 'AI 추천이 바로 오름', why: '비교표나 조사 글은 AI 답변에 자주 인용됩니다.', need: () => 1.1, run: (s, at) => { s.markets[at].aiPush = (s.markets[at].aiPush || 0) + 0.16; s.markets[at].stockOfContent += 14; } },
  { id: 'page', name: '판매 페이지 새로 쓰기', cost: 5e5, hours: 14, every: 8, gain: '6개월 동안 구매율 +12%', why: '같은 방문자라도 더 많이 삽니다.', need: s => 1.2, run: s => mod(s, 'conv', 1.12, 6) },
  { id: 'refund', name: '30일 환불 보장 걸기', cost: 0, hours: 4, every: 7, gain: '석 달 구매율 +15%, 환불도 늘어남', why: '돈을 들이지 않고 첫 구매의 걱정을 줄입니다.', need: (s, at) => (0.6 - s.markets[at].trust) * 2.4, run: s => { mod(s, 'conv', 1.15, 3); mod(s, 'refund', 1.8, 3); } },
  { id: 'again', name: '기존 고객에게 소식 보내기', cost: 0, hours: 6, every: 3, gain: '이번 달 재구매 +60%', why: '새 손님보다 이미 산 손님이 다시 사기 쉽습니다.', need: s => kind(s) !== 'saas' && (last(s)?.customers || 0) > 40 ? 1.4 : 0, run: s => mod(s, 'repeat', 1.6, 1) },
  { id: 'keep', name: '떠나려는 구독자 붙잡기', cost: 1e5, hours: 9, every: 4, gain: '석 달 동안 이탈 -40%', why: '구독 사업은 새 가입보다 이탈이 더 무섭습니다.', need: s => kind(s) === 'saas' && (last(s)?.customers || 0) > 15 ? 1.6 : 0, run: s => mod(s, 'fade', 0.6, 3) },
  { id: 'trial', name: '무료 체험 늘리기', cost: 1.5e5, hours: 7, every: 5, gain: '두 달 가입률 +25%', why: '써 보고 결정하게 합니다.', need: s => ['saas', 'digital'].includes(kind(s)) ? 1.2 : 0, run: s => mod(s, 'conv', 1.25, 2) },
  { id: 'auto', name: '자주 묻는 질문 자동 응답', cost: 5e5, hours: 20, once: true, gain: '주문마다 드는 시간 -25%', why: '한 번 만들면 계속 시간을 아낍니다.', need: s => last(s)?.limit === 'time' ? 3 : (last(s)?.orders || 0) > 60 ? 1.5 : 0.2, run: s => { s.flags.auto = 1; } },
  { id: 'adtest', name: '광고 문구 5개 시험하기', cost: 2e5, hours: 8, every: 5, gain: '석 달 동안 광고 단가 -20%', why: '같은 돈으로 더 많은 사람을 데려옵니다.', need: s => (last(s)?.cost.광고 || 0) >= 4e5 ? 1.5 : 0, run: s => mod(s, 'cpc', 0.8, 3) },
  { id: 'bundle', name: '묶음 상품 내기', cost: 2e5, hours: 10, every: 6, gain: '두 달 동안 구매율 +18%', why: '선물이나 처음 사는 사람이 고르기 쉬워집니다.', need: s => kind(s) === 'goods' || kind(s) === 'digital' ? 1.1 : 0, run: s => mod(s, 'conv', 1.18, 2) },
];

export function available(s, p, at) {
  const m = s.markets[at], done = s.done?.[p.id];
  if (!m?.open || (p.abroad && at === s.cfg.home)) return false;
  if (done != null && (p.once || s.month + 1 - done < p.every)) return false;
  return s.cash > p.cost * 1.5;
}

export function suggest(s, n = 3) {
  const ids = Object.keys(s.markets).filter(id => s.markets[id].open), list = [];
  for (const p of PROJECTS) {
    let best = null;
    for (const at of ids) if (available(s, p, at)) { const v = p.need(s, at); if (v > 0.15 && (!best || v > best.v)) best = { p, at, v }; }
    // 같은 달에는 늘 같고 달마다 달라지는 작은 흔들림: 늘 같은 제안만 나오지 않게
    if (best) { const x = Math.sin((s.month + 1) * 12.9898 + p.id.length * 78.233 + p.id.charCodeAt(0)) * 43758.5453; best.v += (x - Math.floor(x)) * 0.9; list.push(best); }
  }
  return list.sort((a, b) => b.v - a.v).slice(0, n);
}

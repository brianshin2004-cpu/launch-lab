// 업적과 보상. 실제 경영 성과로만 얻고, 보상은 경영 조건을 바꾼다. gives의 효과는 엔진(engine.js, buzz.js, state.js)이 적용한다.
import { cut } from './state.js';
export const RICH = 1.2e7; // 본사 건물 단계의 월 매출
// 내 언급률을 실제 경쟁 브랜드 사이에 끼워 본 순위 (계산값). 자료가 없는 시장은 null
export function rankOf(sig, rate) { if (!sig?.comp.length) return null; const n = sig.comp.filter(c => c.rate > rate).length, last = Math.min(...sig.comp.map(c => c.rate)); return rate <= 0 || (n >= sig.comp.length && rate < last) ? { out: true, size: sig.comp.length } : { rank: n + 1, size: sig.comp.length }; }
const goal = g => (g.signals[g.cfg.home]?.comp.length >= 30 ? 30 : 8);
const made = g => g.cfg.product.kind === 'goods';
const three = (L, i, f) => i >= 2 && [L[i], L[i - 1], L[i - 2]].every(f);
const sea = (g, x) => Object.entries(x.markets).some(([id, m]) => id !== g.cfg.home && m.orders > 0);

// hit(g, L, i): i번째 달에 이루었는가
export const AWARDS = [
  { id: 'first', name: '첫 손님', how: () => '처음으로 주문을 받는다', gives: '첫 후기가 생겨 신뢰 +3%p', hit: (g, L, i) => L[i].orders > 0, once: s => { const m = s.markets[s.cfg.home]; m.trust = cut(m.trust + 0.03, 0, 1); } },
  { id: 'black', name: '흑자 사장', how: () => '한 달이라도 이익을 낸다', gives: g => g.cfg.product.kind === 'goods' ? '공장이 단가를 3% 깎아 줌' : '도구 회사 할인으로 도구 비용 -20%', hit: (g, L, i) => L[i].profit > 0 },
  { id: 'viral', name: '알고리즘의 간택', how: () => '홍보가 한 번 터진다', gives: '홍보로 늘어나는 팔로워 +15%', hit: (g, L, i) => !!L[i].buzz?.viral },
  { id: 'fans', name: '팔로워 1천', how: () => '팔로워 1,000명을 모은다', gives: '협업 비용 -15%', hit: (g, L, i) => (L[i].fans || 0) >= 1000 },
  { id: 'joy', name: '단골 부자', how: () => '만족도 80 이상을 석 달 지킨다', gives: '재구매 +10%', hit: (g, L, i) => three(L, i, x => (x.joy || 0) >= 80 && x.orders > 0) },
  { id: 'clean', name: '약속 지킨 가게', how: () => '주문 10건 이상을 석 달 연속 하나도 놓치지 않는다', gives: '한 건 처리하는 시간 -8%', hit: (g, L, i) => three(L, i, x => x.orders >= 10 && x.lost === 0) },
  { id: 'rank', name: 'AI도 나를 알아요', how: g => `AI 추천 ${goal(g)}위 안에 든다`, gives: '제휴 문의가 들어와 방문이 늘어남', hit: (g, L, i) => { const r = rankOf(g.signals[g.cfg.home], L[i].markets[g.cfg.home]?.ai || 0); return !!r && !r.out && r.rank <= goal(g); }, once: s => { s.markets[s.cfg.home].network += 40; } },
  { id: 'sea', name: '바다 건너', how: () => '해외에서 주문을 받는다', gives: '다음 나라 진출 비용 -15%', hit: (g, L, i) => sea(g, L[i]) },
  { id: 'hq', name: '건물주', how: () => '본사 건물 단계에 오른다', gives: '광고 단가 -5%', hit: (g, L, i) => L[i].revenue >= RICH },
  { id: 'done', name: '2년 차 CEO', how: () => '끝까지 버틴다', gives: '기록실에 남는 왕관', hit: (g, L, i) => L[i].month >= 24 && g.over?.kind === 'done' },
  { id: 'stock', name: '창고 부자', how: g => made(g) ? '한 달 주문의 세 배가 넘는 재고를 쌓는다' : '한 달에 60건을 처리한다', gives: g => made(g) ? '대량 주문 할인으로 만드는 값 -2%' : '한 건에 드는 비용 -2%', hit: (g, L, i) => made(g) ? L[i].stock >= 120 && L[i].orders > 0 && L[i].stock >= L[i].orders * 3 : L[i].orders >= 60 },
  { id: 'hundred', name: '송장 100장', how: g => made(g) ? '한 달에 100건을 보낸다' : '한 달에 100건을 판다', gives: g => made(g) ? '택배사 할인으로 배송비 -8%' : '새 손님 소개로 방문이 늘어남', hit: (g, L, i) => L[i].orders >= 100, once: s => { if (s.cfg.product.kind !== 'goods') s.markets[s.cfg.home].network += 30; } },
  { id: 'craft', name: '장인 정신', how: () => '완성도를 75까지 올린다', gives: '환불 -10%', hit: (g, L, i) => (L[i].quality || 0) >= 75 },
  { id: 'calm', name: '칼퇴하는 사장', how: () => '기력 70 이상으로 석 달을 일한다 (주문 10건 이상)', gives: '일할 수 있는 시간 +5%', hit: (g, L, i) => three(L, i, x => x.energy >= 70 && x.orders >= 10) },
  { id: 'reply', name: '댓글 요정', how: () => '손님 댓글에 열 번 답한다', gives: '답글을 달아도 지치지 않음', hit: (g, L, i) => L.slice(0, i + 1).filter(x => x.sns).length >= 10 },
  { id: 'yujin', name: '유진의 인정', how: () => '까다로운 고객 유진을 든든한 팬으로 만든다', gives: '신뢰 +5%p', hit: (g, L, i) => (L[i].bond?.yujin || 0) >= 2, once: s => { const m = s.markets[s.cfg.home]; m.trust = cut(m.trust + 0.05, 0, 1); } },
  { id: 'pal', name: '적과의 동침', secret: true, how: () => '라이벌 태오와 협업 파트너가 된다', gives: '서로 소개해 방문 +3%', hit: (g, L, i) => (L[i].bond?.rival || 0) >= 2 },
  { id: 'typo', name: '오타가 특허였다면', secret: true, how: () => '오타를 재산으로 만든다', gives: '기억하기 쉬워 구매율 +3%', hit: (g, L, i) => L[i].event?.id === 'typo' && L[i].event.pick === 1 },
  { id: 'million', name: '조회수는 조회수일 뿐', secret: true, how: () => '조회수 100만에 판매량 3개를 겪는다', gives: '고양이를 보러 온 팔로워 +100명', hit: (g, L, i) => L[i].event?.id === 'million', once: s => { const m = s.markets[s.cfg.home]; m.fans = (m.fans || 0) + 100; } },
  { id: 'alive', name: '응, 안 망해', secret: true, how: () => '바닥난 통장을 살리고 석 달을 더 버틴다', gives: '기력 +15', hit: (g, L, i) => i >= 3 && L.slice(0, i - 2).some(x => x.rescue && x.rescue.pick < 2), once: s => { s.energy = Math.min(100, s.energy + 15); } },
];
export const givesOf = (g, a) => typeof a.gives === 'function' ? a.gives(g) : a.gives;
export function grant(s) { // 새로 이룬 업적의 보상을 준다. 지난달의 선택으로 이룬 것도 함께 본다
  const L = s.ledger, i = L.length - 1; s.perks ||= {};
  for (const a of AWARDS) if (!s.perks[a.id] && (a.hit(s, L, i) || (i > 0 && a.hit(s, L, i - 1)))) { s.perks[a.id] = s.month; a.once?.(s); }
}
export const badgesOf = g => AWARDS.map(a => { const i = g.ledger.findIndex((_, k) => a.hit(g, g.ledger, k)); return { id: a.id, name: a.name, secret: !!a.secret, how: a.how(g), gives: givesOf(g, a), month: i < 0 ? undefined : g.ledger[i].month }; });

// 업적과 보상. 실제 경영 성과로만 얻고, 보상은 경영 조건을 바꾼다. gives의 효과는 엔진(engine.js, buzz.js, state.js)이 적용한다.
import { cut } from './state.js';
export const RICH = 1.2e7; // 본사 건물 단계의 월 매출
// 내 언급률을 실제 경쟁 브랜드 사이에 끼워 본 순위 (계산값). 자료가 없는 시장은 null
export function rankOf(sig, rate) { if (!sig?.comp.length) return null; const n = sig.comp.filter(c => c.rate > rate).length, last = Math.min(...sig.comp.map(c => c.rate)); return rate <= 0 || (n >= sig.comp.length && rate < last) ? { out: true, size: sig.comp.length } : { rank: n + 1, size: sig.comp.length }; }
const goal = g => (g.signals[g.cfg.home]?.comp.length >= 30 ? 30 : 8);
const three = (L, i, f) => i >= 2 && [L[i], L[i - 1], L[i - 2]].every(f);
const sea = (g, x) => Object.entries(x.markets).some(([id, m]) => id !== g.cfg.home && m.orders > 0);

// hit(g, L, i): i번째 달에 이루었는가
export const AWARDS = [
  { id: 'first', name: '첫 손님', how: () => '처음으로 주문을 받는다', gives: '첫 후기가 생겨 신뢰 +3%p', hit: (g, L, i) => L[i].orders > 0, once: s => { const m = s.markets[s.cfg.home]; m.trust = cut(m.trust + 0.03, 0, 1); } },
  { id: 'black', name: '흑자 사장', how: () => '한 달이라도 이익을 낸다', gives: g => g.cfg.product.kind === 'goods' ? '공장이 단가를 3% 깎아 줌' : '도구 회사 할인으로 도구 비용 -20%', hit: (g, L, i) => L[i].profit > 0 },
  { id: 'viral', name: '릴스 스타', how: () => '홍보가 한 번 터진다', gives: '홍보로 늘어나는 팔로워 +15%', hit: (g, L, i) => !!L[i].buzz?.viral },
  { id: 'fans', name: '팔로워 1천', how: () => '팔로워 1,000명을 모은다', gives: '협업 비용 -15%', hit: (g, L, i) => (L[i].fans || 0) >= 1000 },
  { id: 'joy', name: '단골 부자', how: () => '만족도 80 이상을 석 달 지킨다', gives: '재구매 +10%', hit: (g, L, i) => three(L, i, x => (x.joy || 0) >= 80 && x.orders > 0) },
  { id: 'clean', name: '약속 지킨 가게', how: () => '주문 10건 이상을 석 달 연속 하나도 놓치지 않는다', gives: '한 건 처리하는 시간 -8%', hit: (g, L, i) => three(L, i, x => x.orders >= 10 && x.lost === 0) },
  { id: 'rank', name: 'AI가 아는 가게', how: g => `AI 추천 ${goal(g)}위 안에 든다`, gives: '제휴 문의가 들어와 방문이 늘어남', hit: (g, L, i) => { const r = rankOf(g.signals[g.cfg.home], L[i].markets[g.cfg.home]?.ai || 0); return !!r && !r.out && r.rank <= goal(g); }, once: s => { s.markets[s.cfg.home].network += 40; } },
  { id: 'sea', name: '바다 건너', how: () => '해외에서 주문을 받는다', gives: '다음 나라 진출 비용 -15%', hit: (g, L, i) => sea(g, L[i]) },
  { id: 'hq', name: '건물주', how: () => '본사 건물 단계에 오른다', gives: '광고 단가 -5%', hit: (g, L, i) => L[i].revenue >= RICH },
  { id: 'done', name: '24개월 생존', how: () => '끝까지 버틴다', gives: '성적표에 남는 기록', hit: (g, L, i) => L[i].month >= 24 && g.over?.kind === 'done' },
];
export const givesOf = (g, a) => typeof a.gives === 'function' ? a.gives(g) : a.gives;
export function grant(s) { // 이번 달에 새로 이룬 업적의 보상을 준다
  const L = s.ledger, i = L.length - 1; s.perks ||= {};
  for (const a of AWARDS) if (!s.perks[a.id] && a.hit(s, L, i)) { s.perks[a.id] = s.month; a.once?.(s); }
}
export const badgesOf = g => AWARDS.map(a => { const i = g.ledger.findIndex((_, k) => a.hit(g, g.ledger, k)); return { id: a.id, name: a.name, how: a.how(g), gives: givesOf(g, a), month: i < 0 ? undefined : g.ledger[i].month }; });

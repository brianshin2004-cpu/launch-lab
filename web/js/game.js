// 게임처럼 보여 주는 값: 가게 단계, AI 추천 순위, 이달의 소식. 모두 장부에서 다시 계산하므로 따로 저장하지 않는다.
import { topRate } from './engine.js';
import { josa } from './fmt.js';
import { rankOf, badgesOf, RICH } from './awards.js';
export { rankOf, badgesOf };
export const LEVELS = [['노점', 0], ['작은 가게', 1e6], ['인기 매장', 4e6], ['본사 건물', RICH], ['글로벌 본사', 3e7]];
export const bestMonth = L => L.reduce((a, x) => Math.max(a, x.revenue), 0);
const money = x => `한 달 매출 ${(x / 1e4).toLocaleString('ko-KR')}만원`;
// 마지막 단계는 해외에서도 팔아야 오른다
export function levelOf(L, home = 'KR') {
  const m = bestMonth(L), sea = L.some(x => Object.entries(x.markets).some(([id, k]) => id !== home && k.orders > 0)); let i = 0; LEVELS.forEach(([, v], k) => { if (m >= v && (k < 4 || sea)) i = k; }); const next = LEVELS[i + 1];
  return { i, name: LEVELS[i][0], next: next ? { name: next[0], need: money(next[1]) + (i === 3 && !sea ? '과 해외 주문' : ''), done: Math.min(1, m / next[1]) * (i === 3 && !sea ? 0.8 : 1) } : null };
}

export function ladder(sig, rate, span = 2) {
  const all = [...sig.comp].sort((a, b) => b.rate - a.rate), r = rankOf(sig, rate); if (!r) return null;
  const n = r.out ? all.length : r.rank - 1, up = all.slice(Math.max(0, n - span - 1), n), down = all.slice(n, n + span);
  const cap = topRate(sig) * 0.6 * (1 - 0.5 * sig.difficulty);
  return { ...r, up: up.map(c => ({ name: c.name, rate: c.rate, rank: all.indexOf(c) + 1 })), down: down.map(c => ({ name: c.name, rate: c.rate, rank: all.indexOf(c) + 2 })), rival: all[n - 1] || null, best: all.filter(c => c.rate > cap).length + 1, cap };
}

// 이번 달에 새로 생긴 좋은 소식
export function newsOf(g) {
  const L = g.ledger, x = L[L.length - 1]; if (!x) return []; const p = L.slice(0, -1), out = [];
  const a = levelOf(p, g.cfg.home), b = levelOf(L, g.cfg.home); if (b.i > a.i) out.push({ k: 'level', big: true, level: b.i, t: `${josa(b.name, '으로', '로')} 커졌습니다`, d: `이번 달 매출은 ${Math.round(x.revenue / 1e4).toLocaleString('ko-KR')}만원입니다.` });
  if (x.buzz) out.push({ k: x.buzz.viral ? 'viral' : 'buzz', big: x.buzz.viral, icon: x.buzz.id, t: x.buzz.viral ? `${x.buzz.title}, 대박이 났습니다!` : x.buzz.title, d: `${x.buzz.text}${x.buzz.fans >= 1 ? ` 팔로워 +${Math.round(x.buzz.fans).toLocaleString('ko-KR')}명` : ''}` });
  for (const id in x.markets) { const s = g.signals[id], now = rankOf(s, x.markets[id].ai), was = rankOf(s, p[p.length - 1]?.markets[id]?.ai || 0); if (!now || now.out) continue;
    const from = was.out ? was.size + 1 : was.rank; if (now.rank < from) { const beat = [...s.comp].sort((c, d) => d.rate - c.rate)[now.rank - 1]; out.push({ k: 'rank', at: id, t: was.out ? `AI 추천 ${now.size}위 안에 들었습니다` : `AI 추천 ${from}위에서 ${now.rank}위로`, d: beat ? `제친 상대: ${beat.name}` : '' }); } }
  if (x.lost >= 3 && x.limit) out.push({ k: 'lost', icon: 'service', t: `주문 ${Math.round(x.lost).toLocaleString('ko-KR')}건을 놓쳤습니다`, d: x.limit === 'time' ? '응대하고 보낼 시간이 모자랐습니다. 손님이 더 와도 매출이 늘지 않습니다.' : '재고가 모자랐습니다.', act: g.over ? null : x.limit });
  for (const y of badgesOf(g)) if (y.month === x.month && y.id !== 'done') out.push({ k: 'badge', t: `업적: ${y.name}`, d: `보상: ${y.gives}` });
  return out;
}

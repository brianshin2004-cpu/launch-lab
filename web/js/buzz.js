// 이달의 홍보: 릴스, 인플루언서 협업, 라이브, 팝업. 한 달에 하나. 조회수와 전환은 모두 가정값이며 실제 통계가 아니다.
import { perk } from './state.js';
import { image } from './sns.js';
// views: 보통 조회수, spread: 들쭉날쭉함, viral: 터질 확률, rate: 조회수 중 가게에 오는 비율, fan: 조회수 중 팔로워가 되는 비율
export const BUZZ = [
  { id: 'reels', name: '릴스 올리기', hours: 10, note: '돈은 안 들고 운이 큽니다', opts: [
    { id: 'making', name: '만드는 과정', cost: 0, views: 7000, spread: 0.6, viral: 0.05, rate: 0.022, fan: 0.016, trust: 0.02, hint: '꾸준히 팬이 쌓입니다' },
    { id: 'skit', name: '웃긴 상황극', cost: 0, views: 9000, spread: 1.1, viral: 0.11, rate: 0.013, fan: 0.008, trust: 0, hint: '망하거나 터지거나' },
    { id: 'trend', name: '유행 챌린지', cost: 0, views: 15000, spread: 0.7, viral: 0.06, rate: 0.01, fan: 0.004, trust: 0, hint: '많이 보지만 금방 잊습니다' }] },
  { id: 'collab', name: '인플루언서 협업', hours: 8, note: '돈으로 믿음을 빌립니다', opts: [
    { id: 'nano', name: '동네 친구형', cost: 150000, views: 26000, spread: 0.4, viral: 0.02, rate: 0.017, fan: 0.004, trust: 0.04, hint: '팔로워 5천 명, 댓글에 다 답합니다' },
    { id: 'micro', name: '전문 리뷰형', cost: 700000, views: 130000, spread: 0.5, viral: 0.03, rate: 0.014, fan: 0.003, trust: 0.06, hint: '팔로워 5만 명, 완성도가 낮으면 역효과', strict: true },
    { id: 'star', name: '모두가 아는 사람', cost: 3000000, views: 620000, spread: 0.7, viral: 0.03, rate: 0.011, fan: 0.002, trust: 0.05, hint: '팔로워 50만 명, 완성도가 낮으면 역효과', strict: true }] },
  { id: 'live', name: '라이브 방송', hours: 12, note: '팔로워가 많을수록 셉니다', opts: [
    { id: 'chat', name: '손님과 수다', cost: 50000, live: 0.22, trust: 0.04, hint: '팔로워의 22%가 들어옵니다' },
    { id: 'sale', name: '한 시간 특가', cost: 50000, live: 0.34, trust: 0, sale: true, hint: '더 많이 오지만 이번 달은 10% 싸게 팝니다' }] },
  { id: 'popup', name: '주말 팝업', hours: 22, note: '직접 만나면 오래 기억합니다', goods: true, opts: [
    { id: 'market', name: '플리마켓 한 칸', cost: 250000, meet: 420, fanAdd: 90, trust: 0.05, hint: '주말 이틀, 작은 탁자 하나' },
    { id: 'store', name: '편집숍 한쪽', cost: 1200000, meet: 1700, fanAdd: 320, trust: 0.07, hint: '두 주 동안 진열합니다' }] },
];
export const buzzOf = p => { const b = BUZZ.find(x => x.id === p?.id), o = b?.opts.find(x => x.id === p.opt); return o ? { ...b, ...o, id: b.id, opt: o.id, title: `${b.name}: ${o.name}` } : null; };
export const costOf = (s, b) => Math.round(b.cost * (b.id === 'collab' && perk(s, 'fans') ? 0.85 : 1));
export const canBuzz = (s, b) => !!b && s.markets[b.at || s.cfg.home]?.open && (!b.goods || s.cfg.product.kind === 'goods') && s.cash > costOf(s, b) * 1.3;
export const fansOf = s => Object.values(s.markets).reduce((a, m) => a + (m.fans || 0), 0);

const cut = (x, a, b) => Math.min(b, Math.max(a, x));
export function runBuzz(s, plan, rnd, gauss) { // 결과 {views, visits, fans, viral, text}
  const at = s.markets[plan.at]?.open ? plan.at : s.cfg.home, b = buzzOf(plan), m = s.markets[at], q = s.quality / 100, fans = m.fans || 0;
  if (!canBuzz(s, { ...b, at })) return null;
  const tired = s.lastBuzz === `${b.id}.${b.opt}` ? 0.6 : s.lastBuzz?.startsWith(b.id) ? 0.85 : 1; s.lastBuzz = `${b.id}.${b.opt}`;
  const out = { id: b.id, opt: b.opt, title: b.title, at, cost: costOf(s, b), hours: b.hours, views: 0, visits: 0, fans: 0, viral: false, flop: false };
  const hit = rnd() < (b.viral || 0), luck = Math.max(hit ? 0.9 : 0, Math.exp(gauss() * (b.spread || 0.25))), loc = 0.4 + 0.6 * m.loc;
  if (b.live) { out.views = Math.round(fans * b.live * luck); out.visits = out.views * 0.9; out.fans = out.views * 0.04; if (b.sale) s.mods.push({ k: 'price', v: 0.9, left: 1 }, { k: 'conv', v: 1.3, left: 1 }); }
  else if (b.meet) { out.views = Math.round(b.meet * luck); out.visits = out.views; out.fans = b.fanAdd * luck; }
  else {
    const boom = hit ? 14 * (1 + 2 * rnd() ** 2) : 1; // 터지면 보통의 14~42배
    out.viral = hit; out.flop = b.strict ? !hit && q < 0.55 && rnd() < 0.55 : !hit && luck < 0.4; // 완성도가 낮은데 전문 리뷰나 유명인을 부르면 역효과
    out.views = Math.round(b.views * luck * boom * tired * loc * (0.7 + 0.6 * q) * Math.sqrt(1 + fans / 3000));
    out.visits = out.views * b.rate * (hit ? 0.8 : 1) * (b.strict && out.flop ? 0.4 : 1); out.fans = out.views * b.fan * (hit ? 0.5 : 1);
  }
  out.fans *= (perk(s, 'viral') ? 1.15 : 1) * image(s).fan;
  m.fans = fans + out.fans; if (b.id === 'collab') s.flags.star = s.month; m.buzz = (m.buzz || 0) + out.visits; m.trust = cut(m.trust + (b.strict && out.flop ? -0.05 : b.trust), 0.02, 1);
  // SNS를 많이 인용하는 시장일수록 화제가 AI 추천으로 이어진다 (인용 비율은 젠랭크 자료)
  const social = s.signals[at].types.find(t => t.type === 'social')?.share || 0;
  m.aiPush = (m.aiPush || 0) + cut(out.visits / 1500, 0.05, 1) * cut(social / 0.2, 0.2, 1.6) * 0.1;
  const v = out.views.toLocaleString('ko-KR');
  out.text = b.live ? (fans < 100 ? `팔로워가 적어 ${v}명만 들어왔습니다. 릴스로 팔로워부터 모아 보세요.` : `${v}명이 들어와 이야기를 나눴습니다.`)
    : b.meet ? `${v}명이 직접 만져 보고 갔습니다.`
    : hit ? `터졌습니다! 조회수 ${v}회` : b.strict && out.flop ? `조회수는 ${v}회지만 "아직 아쉽다"는 평이 달렸습니다. 완성도를 먼저 올려 보세요.` : out.flop ? `조회수 ${v}회. 알고리즘이 외면했습니다.` : out.views > b.views * 1.8 ? `조회수 ${v}회. 보통 때보다 훨씬 많이 봤습니다.` : `조회수 ${v}회. 무난하게 퍼졌습니다.`;
  return out;
}

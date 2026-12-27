// 한 달 결과창: 무슨 일이 있었는지 한눈에. 장부의 값만 쓰고, 자세한 이유는 원래 있던 화면에 맡긴다
import { h, raw, won, int } from './ui.js';
import { LEVELS, levelOf, bestMonth, rankOf } from './game.js';
import { sceneSvg, iconSvg } from './pixel.js';
import { animalImg } from './animals.js';
import { MONTH, VOICE, pickOf } from './quips.js';

const WEIGHT = { dead: 100, done: 95, level: 90, first: 85, viral: 80, black: 75, rank: 60, fans: 55, best: 50, hole: 45, lost: 40, flat: 0 };
const BAD = ['dead', 'hole', 'lost'];
const FANS = [100, 1000, 5000, 10000, 50000, 100000];
const placeOf = (g, x) => { const r = rankOf(g.signals[g.cfg.home], x?.markets[g.cfg.home]?.ai || 0); return r && !r.out ? r.rank : null; };
export const before = g => { const x = g.ledger.at(-1); return { month: g.month, cash: g.cash, customers: x?.customers || 0, fans: x?.fans || 0, rank: placeOf(g, x) }; }; // 실행 직전의 형편

// 장부의 i번째 달이 어떤 달이었나. 여러 가지가 겹치면 가장 드문 일을 고른다
export function momentOf(g, i = g.ledger.length - 1) {
  const L = g.ledger.slice(0, i + 1), x = L[i], p = L.slice(0, i), home = g.cfg.home, out = [], add = (k, t) => out.push({ k, t }), last = i === g.ledger.length - 1;
  if (last && g.over) add(g.over.kind === 'done' ? 'done' : 'dead', g.over.kind === 'done' ? '24개월 완주!' : '영업 종료');
  const a = levelOf(p, home).i, b = levelOf(L, home).i; if (b > a) out.push({ k: 'level', t: `${LEVELS[b][0]} 달성!`, level: b });
  if (x.orders >= 1 && p.every(y => y.orders < 1)) add('first', '첫 매출 달성!');
  if (x.buzz?.viral) add('viral', `조회수 ${int(x.buzz.views)}회, 대박!`);
  if (x.profit > 0 && i > 0 && p.every(y => y.profit <= 0)) add('black', '첫 흑자 달성!');
  const now = placeOf(g, x), was = placeOf(g, p.at(-1)); if (now && !was && p.every(y => !placeOf(g, y))) add('rank', `AI 추천 ${now}위 진입!`);
  const f = FANS.filter(n => (x.fans || 0) >= n && (p.at(-1)?.fans || 0) < n && p.every(y => (y.fans || 0) < n)).at(-1); if (f) add('fans', `팔로워 ${int(f)}명 돌파!`);
  if (i > 3 && x.revenue > bestMonth(p) * 1.3) add('best', '월 매출 신기록!');
  const drop = (p.at(-1)?.cash ?? g.cfg.founder.capital) - x.cash; if (i > 0 && drop > Math.max(2e6, g.cfg.founder.capital * 0.2)) add('hole', '통장에 구멍 난 달');
  const miss = y => y.lost >= 8 && y.lost > y.orders * 0.5; if (miss(x) && !p.slice(-6).some(miss)) add('lost', `주문 ${int(x.lost)}건을 놓친 달`);
  const top = out.sort((c, d) => WEIGHT[d.k] - WEIGHT[c.k])[0] || { k: 'flat', t: x.profit >= 0 ? '무사히 남긴 달' : '조금 까먹은 달' };
  return { ...top, w: WEIGHT[top.k], bad: BAD.includes(top.k) || (top.k === 'flat' && x.profit < 0), special: top.k !== 'flat', month: x.month, loss: x.profit < 0 };
}
export function bestOf(g, from) { // 석 달을 한 번에 넘겼으면 그 가운데 가장 큰 일
  const all = g.ledger.map((x, i) => i).filter(i => g.ledger[i].month > from).map(i => momentOf(g, i)); return all.sort((a, b) => b.w - a.w || b.month - a.month)[0] || momentOf(g);
}
export function quipOf(g, m, code) { // 셋 중 한 번은 캐릭터가 자기 말투로 말한다
  if (!m.special) return ''; const n = g.seed + m.month * 7, own = { viral: 'viral', black: 'up', best: 'up', level: 'up', hole: 'down' }[m.k], v = VOICE[code];
  return own && v && n % 3 === 0 && !(own === 'viral' && m.loss) ? v[own] : pickOf(MONTH[m.k === 'viral' && m.loss ? 'viralbad' : m.k], n);
}

const FMT = { won, people: x => `${int(x)}명` };
const part = (x, f, sign) => { const t = FMT[f](Math.abs(x)); return `${sign ? (Math.round(x) > 0 ? '+' : Math.round(x) < 0 ? '-' : '') : x < 0 ? '-' : ''}${t}`; };
const num = (x, f, sign) => h`<b class="num ${sign ? Math.round(x) > 0 ? 'up' : Math.round(x) < 0 ? 'dn' : '' : ''}">${part(x, f, sign)}</b>`;
export const revenueSince = (g, month) => g.ledger.filter(y => y.month > month).reduce((a, y) => a + y.revenue, 0); // 그달 뒤로 장부에 적힌 매출의 합
export function monthBox(st, was) {
  const g = st.game, L = g.ledger, x = L.at(-1); if (!x) return null; const b = was || { month: x.month - 1, cash: L.at(-2)?.cash ?? g.cfg.founder.capital, customers: L.at(-2)?.customers || 0, fans: L.at(-2)?.fans || 0, rank: placeOf(g, L.at(-2)) };
  const n = g.month - b.month, m = bestOf(g, b.month), code = st.me?.code || 'TGW', rev = revenueSince(g, b.month), rank = placeOf(g, x), q = quipOf(g, m, code), lost = L.filter(y => y.month > b.month).reduce((a, y) => a + (y.lost || 0), 0);
  const row = (icon, t, v) => h`<li>${raw(iconSvg(icon))}<span>${t}</span>${v}</li>`;
  return { m, html: h`<div class="fun pop mo ${m.bad ? 'sad' : m.special ? 'yay' : ''}" data-act="close"><p class="mo-t">${n > 1 ? `${b.month + 1}~${g.month}개월차 결과` : `${g.month}개월차 결과`}</p>
  ${m.k === 'level' ? h`<div class="lvup"><b aria-hidden="true">LEVEL UP</b>${raw(sceneSvg(m.level, g.cfg.look || 0, g.cfg.brand.name, code, 5))}</div>` : ''}<h2>${m.t}</h2>
  <p class="mo-b"><span>${n > 1 ? `${n}달 매출` : '이번 달 매출'}</span>${num(rev, 'won')}</p>
  <ul>${row('people', '고객', num(x.customers - b.customers, 'people', true))}${row('reels', '팔로워', num((x.fans || 0) - b.fans, 'people', true))}${rank && rank !== b.rank ? row('cup', 'AI 추천', h`<b class="${!b.rank || rank < b.rank ? 'up' : 'dn'}">${b.rank ? `${b.rank}위 → ` : ''}${rank}위</b>`) : ''}${lost >= 1 ? row('service', '놓친 주문', h`<b class="dn">${int(lost)}건</b>`) : ''}${row('cash', '현금', num(x.cash - b.cash, 'won', true))}</ul>
  ${g.pending ? h`<p class="mo-l sub">사건을 결정하기 전의 숫자입니다. 선택에 따라 ${g.month}개월차 장부가 달라질 수 있습니다.</p>` : ''}
  ${q ? h`<div class="mo-q">${raw(animalImg(code))}<p>${q}</p></div>` : ''}
  <button class="pbtn go" data-act="close">${g.pending ? '무슨 일이 생겼습니다' : g.over ? '최종 결과 보기' : '계속하기'}</button>
  <p class="mo-l">${m.special ? h`<button class="link" data-act="brag">이 순간 자랑하기</button>` : h`<button class="link" data-act="brief">평범한 달은 결과창 건너뛰기</button>`}</p></div>` };
}

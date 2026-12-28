// 한 달 결과창: 무슨 일이 있었는지 한눈에. 장부의 값만 쓰고, 자세한 이유는 원래 있던 화면에 맡긴다
import { h, raw, won, int, pct, tag } from './ui.js';
import { LEVELS, levelOf, bestMonth, rankOf } from './game.js';
import { sceneSvg, iconSvg, emoSvg } from './pixel.js';
import { animalImg } from './animals.js';
import { rivalLoss } from './engine.js';
import { HARD } from './markets.js';
import { asksOf } from './scout.js';
import { joyOf } from './state.js';
import { MONTH, VOICE, pickOf } from './quips.js';

const WEIGHT = { dead: 100, done: 95, level: 90, first: 85, thin: 82, viral: 80, back: 77, black: 75, pass: 65, rank: 60, fans: 55, best: 50, hole: 45, lost: 40, flat: 0 };
const BAD = ['dead', 'thin', 'hole', 'lost'], BIG = 75; // BIG: 이 무게부터 화면 전체로 보여 줄 순간
const FANS = [100, 1000, 5000, 10000, 50000, 100000];
const placeOf = (g, x) => { const r = rankOf(g.signals[g.cfg.home], x?.markets[g.cfg.home]?.ai || 0); return r && !r.out ? r.rank : null; };
export const before = g => { const x = g.ledger.at(-1); return { month: g.month, cash: g.cash, joy: joyOf(g), stock: g.stock, revenue: x?.revenue || 0, profit: x?.profit || 0, customers: x?.customers || 0, fans: x?.fans || 0, rank: placeOf(g, x) }; }; // 실행 직전의 형편

// 장부의 i번째 달이 어떤 달이었나. 여러 가지가 겹치면 가장 드문 일을 고른다
export function momentOf(g, i = g.ledger.length - 1) {
  const L = g.ledger.slice(0, i + 1), x = L[i], p = L.slice(0, i), home = g.cfg.home, out = [], add = (k, t) => out.push({ k, t }), last = i === g.ledger.length - 1;
  if (last && g.over) add(g.over.kind === 'done' ? 'done' : 'dead', g.over.kind === 'done' ? '24개월 완주!' : '영업 종료');
  const a = levelOf(p, home).i, b = levelOf(L, home).i; if (b > a) out.push({ k: 'level', t: `${LEVELS[b][0]} 달성!`, level: b });
  if (x.orders >= 1 && p.every(y => y.orders < 1)) add('first', '첫 매출 달성!');
  if (x.buzz?.viral) add('viral', `조회수 ${int(x.buzz.views)}회, 대박!`);
  if (x.profit > 0 && i > 0 && p.every(y => y.profit <= 0)) add('black', '첫 흑자 달성!');
  if (i > 4 && x.profit > 0 && [1, 2, 3].every(k => L[i - k].profit <= 0) && p.some(y => y.profit > 0)) add('back', '석 달 적자를 뒤집었습니다!');
  const cap = Math.max(1, g.cfg.founder.capital), poor = y => y.cash < cap * 0.2; if (i > 0 && poor(x) && !p.some(poor) && !(last && g.over)) add('thin', `통장에 ${won(Math.max(0, x.cash))} 남았습니다`);
  const now = placeOf(g, x), was = placeOf(g, p.at(-1)); if (now && !was && p.every(y => !placeOf(g, y))) add('rank', `AI 추천 ${now}위 진입!`);
  const step = now && was && [1, 3, 5, 10].find(t => now <= t); if (step && now < was && p.every(y => (placeOf(g, y) || 99) > step)) add('pass', `역전! AI 추천 ${now}위`);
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
// 뉴스 속보: 미리 정해진 시장의 변화와 큰 결정만 알린다. 아무 달에나 나오지 않는다
export function flash(st, from) {
  const g = st.game, L = g.ledger.filter(x => x.month > from), hit = m => from < m && m <= g.month && !g.over, turn = L.find(x => x.turn), home = g.markets[g.cfg.home], q = asksOf(st).find(x => x.slug === g.niche?.slug), loss = rivalLoss(g, g.cfg.home, g.month + 1), top = q ? h` 우리가 노리는 질문에서 AI가 가장 자주 말하는 이름은 <b>${q.top}</b>(${q.said}/${q.asked})입니다 ${tag('real')}.` : '';
  if (turn) return { t: '노리는 질문을 옮겼습니다', d: h`이제 "${turn.turn.to}"를 묻는 손님을 봅니다. 첫 달은 덜 팔릴 수 있습니다.` };
  if (!home?.open || !g.rule) return null; const start = home.openedAt - 1 + HARD.calm, half = start + HARD.ramp / 2, full = start + HARD.ramp;
  if (hit(start)) return { t: '비슷한 가게들이 문을 엽니다', d: h`다음 달부터 손님이 갈라지기 시작합니다.${top}`, scout: true };
  if (hit(half)) return { t: '경쟁이 뜨거워졌습니다', d: h`다음 달 구매율이 ${pct(loss)} 깎일 것으로 계산됩니다 ${tag('calc')}.${top}`, scout: true };
  if (hit(full)) return { t: '시장이 꽉 찼습니다', d: h`경쟁이 가장 센 때입니다. 다음 달 구매율이 ${pct(loss)} 깎입니다 ${tag('calc')}. 완성도와 신뢰가 버팀목입니다.`, scout: true };
  return null;
}
const FACE = { happy: 'jump', wow: 'dance', worry: 'shake', tired: 'nap' };
const feel = (g, m) => ['dead', 'thin', 'hole', 'lost'].includes(m.k) ? 'worry' : g.energy < 32 ? 'tired' : ['viral', 'level', 'back', 'pass', 'done'].includes(m.k) ? 'wow' : m.bad ? 'worry' : 'happy';
const CALM = { happy: '이번 달은 남았습니다.', worry: '번 것보다 쓴 게 많습니다.', tired: '몸이 먼저 지쳤습니다.', wow: '' };
const face = (code, mood) => h`<div class="react ${FACE[mood]}">${raw(animalImg(code))}${raw(emoSvg(mood))}</div>`;
// 숫자가 앞 달 값에서 이번 달 값으로 올라가거나 내려간다. 글자는 처음부터 끝 값이라 움직임을 줄인 기기에서도 그대로 읽힌다
const roll = (from, to, cls = '') => h`<b class="num ${cls}" data-from="${Math.round(from)}" data-to="${Math.round(to)}">${won(to)}</b>`;

export function monthBox(st, was) {
  const g = st.game, L = g.ledger, x = L.at(-1); if (!x) return null; const y = L.at(-2), b = { joy: y?.joy ?? 70, stock: y?.stock ?? g.stock, revenue: y?.revenue || 0, profit: y?.profit || 0, ...(was || { month: x.month - 1, cash: y?.cash ?? g.cfg.founder.capital, customers: y?.customers || 0, fans: y?.fans || 0, rank: placeOf(g, y) }) };
  const n = g.month - b.month, m = bestOf(g, b.month), code = st.me?.code || 'TGW', span = L.filter(z => z.month > b.month), rev = revenueSince(g, b.month), net = span.reduce((a, z) => a + z.profit, 0), rank = placeOf(g, x), q = quipOf(g, m, code), lost = span.reduce((a, z) => a + (z.lost || 0), 0), big = m.special && m.w >= BIG, mood = feel(g, m), news = flash(st, b.month), cap = Math.max(1, g.cfg.founder.capital), wide = v => Math.max(0, Math.min(100, v / Math.max(cap, b.cash, x.cash) * 100)).toFixed(1), dc = x.cash - b.cash;
  const row = (icon, t, v) => h`<li>${raw(iconSvg(icon))}<span>${t}</span>${v}</li>`, dj = Math.round((x.joy ?? 70) - b.joy), ds = Math.round((x.stock || 0) - b.stock), goods = g.cfg.product.kind === 'goods', arrow = (d, t) => h`<b class="${d > 0 ? 'up' : d < 0 ? 'dn' : ''}">${t}</b>`;
  return { m, big, news, html: h`<div class="fun pop mo ${m.bad ? 'sad' : m.special ? 'yay' : 'calm'} ${big ? 'cine' : ''} k-${m.k}" data-act="close"><p class="mo-t">${n > 1 ? `${b.month + 1}~${g.month}개월차 결과` : `${g.month}개월차 결과`}</p>
  ${m.k === 'level' ? h`<div class="lvup"><b aria-hidden="true">LEVEL UP</b>${raw(sceneSvg(m.level, g.cfg.look || 0, g.cfg.brand.name, code, 5))}</div>` : ''}<h2>${m.t}</h2>
  <div class="mo-n"><p><span>${n > 1 ? `${n}달 매출` : '이번 달 매출'}</span>${roll(n > 1 ? 0 : b.revenue, rev)}</p><p><span>${n > 1 ? `${n}달 순이익` : '순이익'}</span>${roll(n > 1 ? 0 : b.profit, net, net >= 0 ? 'up' : 'dn')}</p></div>
  <div class="mo-c ${dc < 0 ? 'down' : 'gain'}"><p><span>통장</span>${roll(b.cash, x.cash)}<b class="${dc < 0 ? 'dn' : 'up'}">${part(dc, 'won', true)}</b></p><i class="bar2" aria-hidden="true"><i class="was" style="width:${wide(b.cash)}%"></i><i class="now" style="width:${wide(x.cash)}%"></i></i></div>
  <ul>${row('heart', '만족도', arrow(dj, `${Math.round(x.joy ?? 70)}${dj ? ` (${dj > 0 ? '+' : ''}${dj})` : ''}`))}${goods ? row('goods', '재고', h`<b>${int(x.stock || 0)}개${ds ? ` (${ds > 0 ? '+' : ''}${int(ds)})` : ''}</b>`) : ''}${row('people', '고객', num(x.customers - b.customers, 'people', true))}${row('reels', '팔로워', num((x.fans || 0) - b.fans, 'people', true))}${rank && rank !== b.rank ? row('cup', 'AI 추천', h`<b class="${!b.rank || rank < b.rank ? 'up' : 'dn'}">${b.rank ? `${b.rank}위 → ` : ''}${rank}위</b>`) : ''}${lost >= 1 ? row('service', '놓친 주문', h`<b class="dn">${int(lost)}건</b>`) : ''}</ul>
  <div class="mo-q">${face(code, mood)}<p>${q || CALM[mood] || VOICE[code]?.up}</p></div>
  ${news ? h`<div class="flash" role="note"><p><b>속보</b> ${news.t}</p><p>${news.d}</p>${news.scout && !g.pending ? h`<button class="btn small" data-act="scout">시장 탐정에게 묻기</button>` : ''}<small>게임 속 가상 뉴스</small></div>` : ''}
  ${g.pending ? h`<p class="mo-l sub">사건을 결정하기 전의 숫자입니다. 선택에 따라 ${g.month}개월차 장부가 달라질 수 있습니다.</p>` : ''}
  <button class="pbtn go" data-act="close">${g.pending ? '무슨 일이 생겼습니다' : g.over ? '최종 결과 보기' : '계속하기'}</button>
  <p class="mo-l">${m.special ? h`<button class="link" data-act="brag">이 순간 자랑하기</button>` : h`<button class="link" data-act="brief">평범한 달은 결과창 건너뛰기</button>`}</p></div>` };
}

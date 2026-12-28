// 시장 탐정 찬스: 경쟁이 세졌을 때 젠랭크가 잰 다른 질문이나 나라로 옮기면 어떻게 될지 같은 운으로 견준다. 새로 부르는 자료는 없다
import { h, raw, won, int, pct, tag, lineChart } from './ui.js';
import { wake } from './report.js';
import { play, decide, talk, eventOf, look, rivalLoss, shieldOf, heatOf, canTurn, bestPrice, TURN, MONTHS } from './engine.js';
import { personSvg } from './pixel.js';
import { MARKETS, HARD } from './markets.js';
import { entryCost } from './state.js';
import { said } from './order.js';
import { link, topCites, citesText } from './genrank.js';
import { PROJECTS, available } from './projects.js';
import { page } from './places.js';
import { josa } from './fmt.js';
import { hint } from './tour.js';

const AHEAD = 12, RUNS = 40, mid = a => [...a].sort((x, y) => x - y)[a.length >> 1];
// 질문 하나를 엔진이 읽는 모양으로. share = 1위 이름이 나온 답변 ÷ 답변 수
export const nicheOf = q => { const t = q.top?.[0]; return t && t[3] ? { slug: q.slug, text: q.text, share: t[2] / t[3], volume: q.volume, top: t[0], said: t[2], asked: t[3], week: q.week } : null; };
export const asksOf = st => { const key = st.game?.cfg.product.category?.key; return (st.seats || []).filter(x => x.key === key).map(nicheOf).filter(Boolean); };
// 장부 몇 달의 합. 두 합을 빼면 차이가 어디서 났는지 나온다
const GROUP = { 원가: '물건값', 광고: '광고비', 수수료: '수수료와 세금', 세금: '수수료와 세금', 배송: '배송비', 환불: '환불', 홍보: '홍보와 과제', 과제: '홍보와 과제', '전략 전환': '질문 옮기는 값', '규모 유지': '규모 유지비와 보관비', 보관: '규모 유지비와 보관비', 외주: '외주' };
export function tally(L, home) {
  const t = { 매출: 0, orders: 0, visits: 0, lost: 0, rival: 0, cost: {} };
  for (const x of L) { t.매출 += x.revenue; t.orders += x.orders; t.visits += x.visits; t.lost += x.lost || 0; t.rival += 1 - (x.markets[home]?.f?.rival ?? 1); if (x.entry) t.cost['진출 비용'] = (t.cost['진출 비용'] || 0) + x.entry; let rest = x.revenue - (x.entry || 0) - x.profit - (x.funds || 0); for (const k in x.cost) { rest -= x.cost[k]; const g = GROUP[k] || '생활비와 고정비'; t.cost[g] = (t.cost[g] || 0) + x.cost[k]; } t.cost['사건과 밀린 정산'] = (t.cost['사건과 밀린 정산'] || 0) + rest; } // 다 더하면 통장이 움직인 만큼이 된다
  t.rival /= L.length || 1; return t;
}
export function reasons(a, b, most = 3) { // 통장에 더해진 돈은 +, 빠진 돈은 -
  const out = [['매출', b.매출 - a.매출]]; for (const k of new Set([...Object.keys(a.cost), ...Object.keys(b.cost)])) out.push([k, (a.cost[k] || 0) - (b.cost[k] || 0)]);
  return out.filter(x => Math.abs(x[1]) >= 5e4).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).slice(0, most);
}
const plus = v => h`<b class="${v >= 0 ? 'pos' : 'neg'}">${v >= 0 ? '+' : '-'}${won(Math.abs(v))}</b>`;
export const whyText = (a, b, most) => { const L = reasons(a, b, most), dr = Math.abs(a.rival - b.rival) >= 0.02; return h`${L.length ? h`${L.map(([k, v], i) => h`${i ? ', ' : ''}${k} ${plus(v)}`)}.` : '크게 달라진 항목이 없습니다.'}${dr ? h` 경쟁이 깎는 구매율은 평균 ${pct(a.rival)}에서 <b>${pct(b.rival)}</b>로 ${b.rival < a.rival ? '줄었습니다' : '늘었습니다'}.` : ''}`; };
const avg = ts => { const n = ts.length, o = { cost: {} }; for (const k of ['매출', 'orders', 'visits', 'lost', 'rival']) o[k] = ts.reduce((x, t) => x + t[k], 0) / n; for (const t of ts) for (const k in t.cost) o.cost[k] = (o.cost[k] || 0) + t.cost[k] / n; return o; };
// 두 계획을 같은 운으로 살아 본다. ahead 달 뒤 통장의 가운데 값과, 몇 번이나 앞섰는지
export function versus(g, plan, change, months = Math.min(AHEAD, MONTHS - g.month), n = RUNS) {
  const run = p => { const L = look(g, p, months, n), c = L.map(s => s.over?.kind === 'bankrupt' ? 0 : s.cash); c.t = avg(L.map(s => tally(s.ledger.filter(x => x.month > g.month), g.cfg.home))); return c; }, a = run(plan), b = run({ ...plan, ...change });
  return { months, n, a: a.t, b: b.t, now: mid(a), next: mid(b), wins: b.filter((x, i) => x > a[i]).length };
}
export function ways(st) { // 바꿔 볼 길. 질문은 젠랭크가 잰 것만, 나라는 한국 다음으로 자료가 있는 곳만
  const g = st.game, home = g.cfg.home, base = { ...st.plan, pivot: null }, out = [];
  for (const q of asksOf(st)) if (q.slug !== g.niche?.slug) { const ok = canTurn(g, q); out.push({ id: q.slug, kind: 'ask', q, ok, v: ok ? versus(g, base, { pivot: q }) : null }); }
  const [sea] = ['US', 'JP'].filter(id => id !== home && !g.markets[id].open && g.cash > entryCost(g, id) * 1.5).map(id => { const change = { open: [id], ads: { ...base.ads, [id]: 200000 }, prices: { ...base.prices, [id]: bestPrice(g.cfg, id, g.params) } }; return { id, kind: 'sea', change, ok: true, v: versus(g, base, change) }; }).sort((a, b) => b.v.next - a.v.next);
  if (sea) out.push(sea);
  // 지금 자리를 지키는 길: 완성도와 신뢰로 막고, AI가 이 분야에서 많이 인용한 곳에 글을 쓴다
  const cites = topCites(g.signals[home]), pr = ['reviews', 'interview', 'cite'].map(id => PROJECTS.find(x => x.id === id)).find(x => available(g, x, home) && x.need(g, home) > 0);
  const hold = { time: { product: 35, content: 35, sales: 5, support: 25 }, ...(cites.length === 2 && { focus: cites.map(t => t.type) }), ...(pr && { project: { id: pr.id, at: home } }) };
  out.push({ id: 'hold', kind: 'hold', change: hold, pr, ok: true, v: versus(g, base, hold) });
  return out.sort((a, b) => (b.v ? b.v.next - b.v.now : -1e9) - (a.v ? a.v.next - a.v.now : -1e9));
}
const cells = q => h`<i class="cells" role="img" aria-label="AI 답변 ${q.asked}번 중 1위 이름이 나온 것은 ${q.said}번">${Array.from({ length: q.asked }, (_, i) => h`<i class="${i < q.said ? 'on' : ''}"></i>`)}</i>`;
const src = (slug, t = '원본') => h`<a href="${link('ko', 'q', slug)}" target="_blank" rel="noopener">${t}</a>`;
const fact = q => h`${cells(q)}<p class="tiny">1위 <b>${q.top}</b>, 답변 ${q.asked}번 중 <b>${q.said}번</b>. 월 검색 ${q.volume ? `${int(q.volume)}번` : '자료 없음'} ${tag('real')} ${src(q.slug)}</p>`;
const better = v => v.wins >= v.n * 0.6 && v.next - v.now >= 2e5; // 통장 차이가 작으면 권하지 않는다
const vs = v => { const d = v.next - v.now, up = better(v), down = v.wins <= v.n * 0.4; return h`<div class="sv2"><div><span>지금 전략</span><b>${won(v.now)}</b></div><i aria-hidden="true">→</i><div class="${up ? 'good' : down ? 'badd' : ''}"><span>바꾼 전략</span><b>${won(v.next)}</b></div></div><p class="tiny">${v.months}달 뒤 통장입니다. ${up ? h`같은 운 ${v.n}번 가운데 <b class="pos">${v.wins}번</b> 바꾼 쪽이 앞섰습니다.` : down ? h`같은 운 ${v.n}번 가운데 바꾼 쪽이 앞선 것은 <b class="neg">${v.wins}번</b>뿐입니다.` : `${Math.abs(d) < 2e5 ? '두 쪽이 거의 같습니다.' : `같은 운 ${v.n}번 가운데 ${v.wins}번 앞서, 확실한 차이는 아닙니다.`}`} ${tag('calc')}</p><p class="tiny whyl"><b>차이가 나는 까닭</b> ${whyText(v.a, v.b)}</p>`; };

// 지금 경쟁이 얼마나 깎는가. 할 일 화면의 한 줄과 창의 머리말이 같은 값을 쓴다
export const pressed = g => ({ loss: rivalLoss(g, g.cfg.home, g.month + 1), heat: heatOf(g, g.cfg.home, g.month + 1), shield: shieldOf(g) });
export function scoutLine(st) {
  const g = st.game; if (!g.rule || g.over || g.pending || g.month < HARD.calm - 1) return ''; const p = pressed(g), piv = st.plan.pivot, hot = p.loss >= 0.15;
  return h`${hint(st, 'scout')}<section class="scoutl ${hot ? 'hot' : ''}">${raw(personSvg('PCF', ''))}<div><p>${piv ? h`다음 달에 <b>"${piv.text}"</b> 쪽으로 옮깁니다.` : hot ? h`경쟁이 구매율을 <b>${pct(p.loss)}</b> 깎고 있습니다. 덜 굳은 시장을 찾아볼까요?` : '비슷한 가게가 하나둘 생깁니다. 미리 다른 시장을 봐 둘까요?'}</p><div class="row">${piv ? h`<button class="btn small" data-act="unpivot">옮기지 않기</button>` : ''}<button class="btn small ${hot && !piv ? 'go' : ''}" data-act="scout">시장 탐정에게 묻기</button>${st.fork?.way && g.month > st.fork.at.month ? h`<button class="btn small" data-act="toway">바꾼 결과 보기</button>` : ''}</div></div></section>`;
}
export function scoutBox(st) {
  const g = st.game, p = pressed(g), L = st.scout?.list, now = asksOf(st).find(q => q.slug === g.niche?.slug), cat = g.cfg.product.category, wait = TURN.wait - (g.month + 1 - (g.turned ?? -99));
  const head = h`<div class="scouth">${raw(personSvg('PCF', '부엉이'))}<div><p class="tiny">시장 탐정</p><h2>${p.loss >= 0.15 ? '손님이 갈라지고 있습니다' : '아직은 조용합니다'}</h2><p>경쟁이 다음 달 구매율을 <b class="${p.loss >= 0.15 ? 'neg' : ''}">${pct(p.loss)}</b> 깎습니다. 완성도와 신뢰가 그 가운데 ${pct(HARD.shield * p.shield)}를 막고 있습니다. ${tag('calc')}</p></div></div>`;
  if (!L) return h`<div class="scout fun">${head}<p class="sub" aria-live="polite">같은 운으로 여러 전략을 살아 보는 중입니다.</p><progress></progress></div>`;
  return h`<div class="scout fun">${head}
  ${now ? h`<section class="qbx cur"><h3>지금 노리는 질문</h3><p>"${now.text}"</p>${fact(now)}</section>` : ''}
  <h3>탐정이 찾아온 길 ${L.length}가지</h3>${L.some(x => x.kind === 'ask') ? '' : h`<p class="note">${cat ? `"${cat.name}" 분야는 질문별 측정값을 보관하고 있지 않아 다른 질문을 견줄 수 없습니다.` : '이 가게는 젠랭크 분야를 고르지 않아 질문을 견줄 수 없습니다.'} <a href="${page('market')}" target="_blank">시장 탐정에서 여덟 분야 보기</a></p>`}
  ${L.map(x => x.kind === 'hold' ? h`<section class="qbx"><p><b>자리를 지키고 단단하게 만들기</b></p><p class="tiny">제품에 쓰는 시간을 늘립니다.${x.pr ? h` 이달의 과제는 <b>${x.pr.name}</b>입니다.` : ''}${x.change.focus ? h` 글은 AI가 이 분야에서 많이 인용한 <b>${citesText(g.signals[g.cfg.home])}</b>에 씁니다. ${g.signals[g.cfg.home].source === 'genrank' ? tag('real') : tag('demo')}` : ''}</p>${vs(x.v)}<button class="pbtn ${better(x.v) ? 'go' : ''}" data-act="holdon">이 계획으로 바꾸기</button></section>` : x.kind === 'ask' ? h`<section class="qbx"><p><b>"${x.q.text}"</b></p>${fact(x.q)}${x.v ? h`${vs(x.v)}<button class="pbtn ${better(x.v) ? 'go' : ''}" data-act="pivot" data-id="${x.id}">이 질문으로 옮기기<small>${won(TURN.cost)}, ${TURN.hours}시간</small></button>` : h`<p class="tiny sub">${wait > 0 ? `방향을 바꾼 지 얼마 안 됐습니다. ${wait}달 뒤에 다시 옮길 수 있습니다.` : `옮기는 데 ${josa(won(TURN.cost), '이', '가')} 듭니다. 지금은 통장이 모자랍니다.`}</p>`}</section>`
    : h`<section class="qbx"><p><b>${MARKETS[x.id].name}에서도 팔기</b></p><p class="tiny">${g.signals[x.id].source === 'genrank' ? h`이 분야 1위 <b>${g.signals[x.id].comp[0]?.name}</b>, 100번 중 ${(g.signals[x.id].comp[0]?.rate * 100).toFixed(1)}번 (${g.signals[x.id].week} 주) ${tag('real')}` : h`이 나라의 이 분야 측정값은 없어 가정값으로 계산했습니다 ${tag('guess')}`} 진출 비용 ${won(entryCost(g, x.id))}.</p>${vs(x.v)}<button class="pbtn" data-act="gosea" data-id="${x.id}">${MARKETS[x.id].name} 진출 준비</button></section>`)}
  <p class="tiny sub">1위가 적게 나온 질문일수록 경쟁을 약하게, 검색이 많은 질문일수록 손님을 많게 계산합니다. AI 답변에 나온 횟수는 ${now ? `${said(now.week)} 주까지의 ` : ''}젠랭크 측정값이고, 그것을 경쟁의 세기로 바꾸는 식은 가정입니다 ${tag('guess')}. 판매량이나 시장점유율이 아닙니다. 옮기는 달에는 구매율이 ${pct(1 - TURN.dip)} 떨어지고, 지금보다 덜 굳은 질문이면 그 뒤 ${TURN.last}달 동안 손님이 더 옵니다.</p>
  <button class="btn" data-act="close">바꾸지 않고 닫기</button></div>`;
}

// ---- 바꾼 뒤: 실제로 산 달과, 같은 달을 같은 운으로 바꾸지 않고 산 경우를 견준다. 예상이 아니라 이 판의 장부다
export function sinceWay(st) {
  const g = st.game, f = st.fork, log = st.log || []; if (!g || !f?.way || !f.at || g.month <= f.at.month || log.length < g.month) return null;
  const w = f.way, same = (x, y) => JSON.stringify(x) === JSON.stringify(y); let s = { ...wake(g, f.at), ledger: g.ledger.slice(0, f.at.month) };
  for (let m = f.at.month; m < g.month && !s.over; m++) {
    const p = { ...log[m].plan, pivot: w.kind === 'ask' && m === f.at.month ? null : log[m].plan.pivot };
    if (w.kind === 'hold') { for (const k of ['time', 'focus']) if (w.change[k] && same(p[k], w.change[k])) p[k] = w.old[k]; if (m === f.at.month) p.project = w.old.project; }
    if (w.kind === 'sea') { p.open = p.open.filter(id => id !== w.id); p.ads = { ...p.ads, [w.id]: 0 }; }
    s = play({ ...s, seed: g.seed }, p);
    const row = g.ledger[m]; for (let k = 0; s.pending && k < 3; k++) { const mine = [row.event, row.rescue].find(x => x?.id === s.pending); if (!mine && g.pending && m + 1 === g.month) break; s = decide(s, mine ? mine.pick : eventOf(s).def); }
    if (row.sns?.tone && !s.over && !s.pending) s = talk(s, row.sns.tone);
  }
  const real = g.ledger.filter(x => x.month > f.at.month), other = s.ledger.filter(x => x.month > f.at.month), home = g.cfg.home;
  return { w, from: f.at.month + 1, n: real.length, cash: g.cash, else: s.over?.kind === 'bankrupt' ? 0 : s.cash, dead: s.over?.kind === 'bankrupt', a: tally(other, home), b: tally(real, home), lines: [real.map(x => x.cash), real.map((_, i) => other[i]?.cash ?? 0)], months: real.map(x => x.month) };
}
const NAME = w => w.kind === 'ask' ? `"${w.label}" 질문으로 옮긴 뒤` : w.kind === 'sea' ? `${w.label} 진출 뒤` : '자리를 단단하게 만든 뒤';
export function wayCard(st) {
  const r = sinceWay(st); if (!r) return ''; const d = r.cash - r.else, row = (t, a, b, good) => h`<tr><th scope="row">${t}</th><td>${a}</td><td>${good ? h`<b>${b}</b>` : b}</td></tr>`;
  return h`<section class="card wayc" id="way"><h2>${NAME(r.w)} ${r.n}달</h2><p><b>${Math.abs(d) < 5e4 ? '바꾸지 않았을 때와 거의 같습니다.' : `바꾸지 않았을 때보다 통장이 ${won(Math.abs(d))} ${d > 0 ? '많습니다.' : '적습니다.'}`}</b>${r.n < 3 ? ' 아직 이릅니다. 바꾼 달에는 비용이 먼저 나갑니다.' : ''}</p>
  <div class="scroll"><table><thead><tr><th>${r.from}개월차부터</th><th>바꾸지 않았다면</th><th>실제</th></tr></thead><tbody>${row('통장', r.dead ? '문 닫음' : won(r.else), won(r.cash), d > 5e4)}${row('주문', `${int(r.a.orders)}건`, `${int(r.b.orders)}건`, r.b.orders > r.a.orders)}${row('경쟁이 깎은 구매율', pct(r.a.rival), pct(r.b.rival), r.b.rival < r.a.rival - 0.005)}</tbody></table></div>
  <p class="tiny whyl"><b>차이가 난 까닭</b> ${whyText(r.a, r.b)}</p>${r.n > 1 ? lineChart({ months: r.months, series: [{ name: '실제', color: '#d9481c', v: r.lines[0] }, { name: '바꾸지 않았다면', color: '#56636e', v: r.lines[1] }], label: '전략을 바꾼 뒤의 통장', height: 170 }) : ''}
  <p class="tiny sub">같은 달을 같은 운으로 다시 살아 본 게임 계산값입니다 ${tag('calc')}. 다른 계획은 실제와 똑같이 두었습니다. ${r.w.v ? `탐정의 예상은 ${r.from - 1 + r.w.v.months}개월차에 ${won(r.w.v.next)}이었습니다.` : ''} ${r.w.said ? h`고른 질문의 1위는 AI 답변 ${r.w.asked}번 중 ${r.w.said}번 ${tag('real')}.` : ''}</p></section>`;
}

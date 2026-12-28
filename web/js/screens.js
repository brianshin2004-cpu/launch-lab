import { page } from './places.js';
import { h, won, int, pct, tag, hbars, lineChart } from './ui.js';
import { worldMap } from './map.js';
import { MARKETS, MARKET_FIELDS, KINDS } from './markets.js';
import { MONTHS, unitEconomics } from './engine.js';
import { FACTORS, VIS } from './labels.js';
import { SPENT } from './api.js';
import { marketPanel } from './market.js';
import { planPanel, actBar } from './plan.js';
import { coach, tourAt } from './tour.js';
export { setup, econ, rangeNote } from './setup.js';
export { research } from './research.js';
export { planOut, timeBox } from './plan.js';
import { scene, news, rankCard, badges, versus, finale, shareCards } from './fun.js';
import { newsOf } from './game.js';
export { monthBox, before } from './month.js';
const newsCount = g => newsOf(g).length > 0;
export { solve, slip, heard, book, orderSum } from './sheet.js';
import { gameLetter } from './post.js';
export { post, two, where, capOf, kindred, arrived, gameLetter } from './post.js';
export { home, quiz, me, shopnew, preview, shareBox, friendBox } from './fun.js';
import { josa, recent } from './fmt.js';
import { ownCash, funds, entryCost } from './state.js';
import { dials, snsCard, partnerCard, reportCard, decisions, friends } from './story.js';
import { ceoReport, rivalCard } from './ceo.js';
export { worst, chanceCard } from './ceo.js';
export { whyBox, eventBox, outcome, swingCard } from './story.js';

const S1 = '#257de0', S2 = '#f47230';
const short = (t, s) => { if (s) return h`<span class="lg">${t}</span><span class="sm">${s}</span>`; const i = t.lastIndexOf(' '); return i < 0 ? t : h`<span class="lg">${t.slice(0, i + 1)}</span>${t.slice(i + 1)}`; }; // 휴대폰에서는 뒤 낱말만 보여 메뉴가 한 줄에 든다
export function top(st) {
  const g = st.game, ways = ['home', 'me'].includes(st.screen), tabs = [...(st.me ? [['me', '내 유형', true]] : []), ['setup', '창업 설정', !!st.cfg], ['research', '시장 조사', !!st.signals], ['play', '운영', !!g], ['compare', '전략 비교', !!st.signals], ['result', '결과', !!g?.ledger.length]].filter(([id, , on]) => ways ? on && ['me', 'play'].includes(id) : on || !['quiz', 'shopnew'].includes(st.screen)); // 첫 화면에서는 하던 가게와 내 유형만
  return h`<div class="bar"><button class="logo" data-go="home">Launch Lab</button><nav aria-label="단계">${tabs.map(([id, t, on]) => h`<button data-go="${id}" ${on ? '' : 'disabled'} ${st.screen === id ? h`aria-current="page"` : ''}>${short(t)}</button>`)}${ways ? h`<a href="${page('empty-seats')}">${short('주인 없는 질문', '빈자리')}</a><a href="${page('market')}">${short('시장 탐정')}</a><button data-act="friend">${short('친구와 대결')}</button>` : ''}</nav><button class="mute" data-act="mute" aria-pressed="${!!st.mute}" aria-label="효과음 끄기" title="${st.mute ? '효과음 꺼짐' : '효과음 켜짐'}"><svg viewBox="0 0 14 11" aria-hidden="true" shape-rendering="crispEdges"><path d="M1 4h2v3H1zM3 3h2v5H3zM5 1h2v9H5z" fill="currentColor"/>${st.mute ? h`<path d="M9 4h1v1H9zM12 4h1v1h-1zM10 5h2v1h-2zM9 6h1v1H9zM12 6h1v1h-1z" fill="#ff9d80"/>` : h`<path d="M8 4h1v3H8zM10 2h1v7h-1zM12 1h1v9h-1z" fill="currentColor"/>`}</svg></button><button class="key ${st.key ? 'on' : ''}" data-act="settings"><i></i>${st.key ? h`젠랭크<span class="lg"> 연결됨</span>` : st.editable ? '키 연결' : '예시 데이터'}</button></div>`;
}
export function foot(st) {
  const week = st.signals && Object.values(st.signals).find(s => s.source === 'genrank')?.week;
  return h`<div class="row between"><span>데이터 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a>${week ? ` (측정 주 ${week})` : ''}. 난이도와 매출은 Launch Lab이 계산한 값이며 GenRank.com의 견해가 아닙니다.</span><span class="row"><a href="${page('types')}">창업가 도감</a><a href="${page('market')}">시장 탐정</a><button class="link" data-act="assume">가정값 보기</button></span></div>`;
}

export const loading = (msg, v) => h`<div class="load"><h2>시장을 조사하고 있습니다</h2><progress max="1" value="${v || 0}"></progress><p class="sub" aria-live="polite">${msg}</p></div>`;
export const failed = (msg, code, editable) => h`<div class="load"><h2>${SPENT.includes(code) ? '오늘은 이 분야를 새로 조사할 수 없습니다' : '실제 데이터를 받지 못했습니다'}</h2><p>${msg}</p><div class="row" style="justify-content:center">${SPENT.includes(code) ? h`<button class="btn go" data-go="setup">저장해 둔 분야 고르기</button>` : h`<button class="btn go" data-act="research">다시 시도</button>`}${['NO_KEY', 'UNAUTHORIZED'].includes(code) && editable ? h`<button class="btn" data-act="settings">키 연결</button>` : ''}<button class="btn" data-act="usesample">예시 데이터로 계속</button></div></div>`;

export const letterBox = (t, body) => h`<h2>${t}</h2><p class="sub" style="margin:6px 0 10px">이 브라우저에서는 바로 복사하지 못했습니다. 아래 글을 길게 눌러 복사하세요.</p><textarea readonly rows="8" aria-label="${t}">${body}</textarea><div class="row" style="margin-top:12px"><button class="btn go" data-act="close">닫기</button></div>`;

export const VIEWS = { todo: '할 일', news: '소식', market: '시장', books: '장부' };
export const wide = () => innerWidth > 980;
export const viewOf = st => { const v = VIEWS[st.view] ? st.view : 'todo'; return wide() && v === 'todo' ? 'news' : v; }; // 넓은 화면에서는 할 일이 늘 오른쪽에 있다
export function play(st) {
  const g = st.game, L = g.ledger, r = L[L.length - 1], openIds = Object.keys(g.markets).filter(id => g.markets[id].open), sel = st.sel && g.markets[st.sel] ? st.sel : g.cfg.home, big = wide(), view = viewOf(st);
  const rev = Object.fromEntries(openIds.map(id => [id, r?.markets[id]?.revenue || 0]));
  const list = [...new Set([g.cfg.home, ...openIds, ...g.cfg.targets, ...Object.keys(MARKETS)])];
  const world = h`<div class="wmap">${worldMap(g.cfg.home, openIds, rev)}</div>`;
  const dot = { news: r && newsCount(g) && !g.over };
  const body = {
    todo: () => h`<section class="card" id="plan">${planPanel(st)}</section>`,
    news: () => h`${news(st)}${snsCard(st)}${g.month > 1 ? friends(g) : ''}`,
    market: () => h`${rankCard(st, sel)}${marketPanel(st, sel)}
  ${g.cfg.quick ? h`<details class="sea" data-keep="sea" ${st.sea ? 'open' : ''}><summary><b>해외로 나가기</b><span class="sub">${openIds.length > 1 ? `${openIds.length}개 나라에서 판매 중` : '나라별 진출 비용과 전망'}</span></summary><div class="dash">${world}</div></details>` : ''}
  <div class="mk ${g.cfg.quick ? 'after' : ''}">${list.map(id => { const m = g.markets[id], x = r?.markets[id]; return h`<button class="m" data-act="sel" data-id="${id}" data-jump="1" aria-pressed="${id === sel}"><b>${MARKETS[id].name}</b>${m.open ? h`<div class="v num">${won(x?.revenue || 0)}</div><span class="sub tiny">신뢰 ${pct(m.trust)}${id === g.cfg.home ? '' : `, 현지화 ${pct(m.loc)}`}</span>` : st.plan.open.includes(id) ? h`<div class="pos"><b>다음 달 진출</b></div>` : h`<div class="sub tiny">진출 비용 ${won(entryCost(g, id))}${(st.road || []).some(r => r.id === id) ? h`<br><b class="pos">${st.road.find(r => r.id === id).month}개월차 추천</b>` : ''}</div>`}</button>`; })}</div>`,
    books: () => h`${partnerCard(st)}${L.length ? h`<section class="card"><h2>통장 잔고 ${tag('calc')}</h2>${lineChart({ months: L.map(x => x.month), series: [{ name: '잔고', color: S1, v: L.map(x => x.cash) }], label: '월별 통장 잔고', height: 200, wide: !big })}</section>` : ''}${st.brief ? h`<p class="sub tiny">평범한 달의 결과창을 건너뛰고 있습니다. <button class="link" data-act="unbrief">다시 보기</button></p>` : ''}<section class="card"><h2>업적과 보상</h2>${badges(g)}</section>`,
  };
  return h`<div class="play ${big ? 'big' : ''}"><div class="stack">
  <section class="dash" aria-label="현황">${scene(st)}${dials(g, tourAt(st) === 'num' ? 'cash' : '')}${coach(st, 'num')}
  <div class="ticks" role="img" aria-label="${MONTHS}개월 중 ${g.month}개월 지남">${Array.from({ length: MONTHS }, (_, i) => h`<i class="${i < L.length ? (L[i].profit >= 0 ? 'up' : 'down') : i === L.length ? 'now' : ''}" title="${i + 1}개월${L[i] ? ` ${won(L[i].profit)}` : ''}"></i>`)}</div>${g.cfg.quick || view !== 'market' ? '' : world}</section>
  <div class="tabs" role="group" aria-label="자세히 볼 것">${Object.entries(VIEWS).filter(([k]) => !(big && k === 'todo')).map(([k, t]) => h`<button data-act="view" data-id="${k}" id="v-${k}" aria-pressed="${k === view}">${t}${dot[k] && k !== view ? h`<i><span class="vh">새 소식 있음</span></i>` : ''}</button>`)}</div>
  ${body[view]()}</div>${big ? h`<aside class="card" id="plan">${planPanel(st)}${actBar(st)}</aside>` : actBar(st)}</div>`;
}

export function diagnose(g) { // 결과 이유를 숫자에서 뽑는다
  const L = g.ledger, out = [], tot = f => L.reduce((a, x) => a + f(x), 0), rev = tot(x => x.revenue);
  const vis = {}; for (const x of L) for (const m of Object.values(x.markets)) for (const k in m.vis) vis[k] = (vis[k] || 0) + m.vis[k];
  const all = Object.values(vis).reduce((a, b) => a + b, 0) || 1, [bk, bv] = Object.entries(vis).sort((a, b) => b[1] - a[1])[0] || ['ads', 0];
  out.push([`방문의 ${pct(bv / all)}가 ${VIS[bk]}에서 왔습니다.${bk === 'ai' ? '' : ` AI 추천은 ${pct((vis.ai || 0) / all)}였습니다.`}`]);
  const ads = tot(x => x.cost.광고), adOrders = L.reduce((a, x) => a + Object.values(x.markets).reduce((b, m) => b + m.vis.ads * m.conv, 0), 0);
  if (ads > 0 && adOrders > 0) { const cac = ads / adOrders, u = unitEconomics(g.cfg, g.cfg.home, g.params).margin; const life = g.cfg.product.kind === 'saas' ? u / KINDS.saas.fade : u; out.push([`광고로 손님 한 명을 데려오는 데 ${won(cac)}이 들었습니다. ${g.cfg.product.kind === 'saas' ? `한 구독자가 떠나기 전까지 남기는 돈은 약 ${won(life)}` : `한 번 팔 때 남는 돈은 ${won(u)}`}입니다.`, cac > life]); }
  const mk = Object.keys(g.markets).filter(id => g.markets[id].open).map(id => [id, tot(x => x.markets[id]?.profit || 0) - (id === g.cfg.home ? 0 : g.params[id].entry)]).sort((a, b) => b[1] - a[1]);
  if (mk.length > 1) { out.push([`가장 많이 남긴 시장은 ${MARKETS[mk[0][0]].name}(${won(mk[0][1])})입니다.`, mk[0][1] < 0]); const w = mk[mk.length - 1]; if (w[1] < 0) out.push([`${MARKETS[w[0]].name}에서는 진출 비용을 포함해 ${won(-w[1])}을 잃었습니다.`, true]); }
  const lost = tot(x => x.lost || 0), t = L.filter(x => x.limit === 'time').length, k = L.filter(x => x.limit === 'stock').length;
  if (lost > 5) out.push([`처리하지 못해 놓친 주문이 ${int(lost)}건입니다. ${t >= k ? `${t}달은 응대·발송 시간이 모자랐습니다.` : `${k}달은 재고가 모자랐습니다.`}`, true]);
  const last = L[L.length - 1], h0 = last.markets[g.cfg.home]; if (h0) { const [fk, fv] = Object.entries(h0.f).filter(([k]) => k !== 'luck').sort((a, b) => a[1] - b[1])[0]; if (h0.f.luck < 0.8 || h0.f.luck > 1.25) out.push([`${MARKETS[g.cfg.home].name} 시장 반응은 ${h0.f.luck < 1 ? '운이 나쁜' : '운이 좋은'} 편(×${h0.f.luck.toFixed(2)})이었습니다. 미리 알 수 없는 값입니다.`, h0.f.luck < 1]); if (fv < 0.85) out.push([`마지막 달 ${MARKETS[g.cfg.home].name} 구매율을 가장 깎은 것은 ${FACTORS[fk]}(×${fv.toFixed(2)})입니다.`, true]); }
  const tired = L.filter(x => x.energy < 30).length; if (tired > 1) out.push([`기력이 30 아래였던 달이 ${tired}달입니다. 그만큼 일한 시간이 줄었습니다.`, true]);
  if (rev) { const big = Object.entries(L.reduce((a, x) => { for (const c in x.cost) a[c] = (a[c] || 0) + x.cost[c]; return a; }, {})).sort((a, b) => b[1] - a[1])[0]; out.push([`가장 큰 지출은 ${josa(big[0], '으로', '로')}, 매출의 ${pct(big[1] / rev)}였습니다.`]); }
  return out;
}

export const brief = g => ({ months: g.month, dead: g.over?.kind === 'bankrupt', cash: Math.round(ownCash(g)), revenue: Math.round(g.ledger.reduce((a, x) => a + x.revenue, 0)), lost: Math.round(g.ledger.reduce((a, x) => a + (x.lost || 0), 0)), ai: Math.round(g.markets[g.cfg.home].ai * 100) });
function before(g) { // 같은 조건으로 다시 한 판이면 앞 판과 나란히
  const a = g.prev, b = brief(g); if (!a) return ''; const row = (t, k, f, up = 1) => h`<tr><td>${t}</td><td>${f(a[k])}</td><td>${(b[k] - a[k]) * up > 0 ? h`<b>${f(b[k])}</b>` : f(b[k])}</td></tr>`;
  return h`<section class="card"><h2>지난 판과 비교 ${tag('calc')}</h2><p class="sub tiny">제품, 자본금, 경쟁 상대, 우리 시장의 반응이 같은 채로 시작한 두 판입니다. 나아진 값은 굵게 적었습니다.</p><div class="scroll"><table><thead><tr><th></th><th>지난 판</th><th>${g.over ? '이번 판' : `이번 판 (${g.month}개월차)`}</th></tr></thead><tbody>${row('버틴 달', 'months', x => `${x}개월`)}${row('남은 돈', 'cash', x => won(Math.max(0, x)))}${row('총매출', 'revenue', won)}${row('놓친 주문', 'lost', x => `${int(x)}건`, -1)}${row('AI 추천', 'ai', x => `100번 중 ${x}번`)}</tbody></table></div></section>`;
}

export function result(st) {
  const g = st.game, L = g.ledger, over = g.over, dead = over?.kind === 'bankrupt', last3 = L.slice(-3).reduce((a, x) => a + x.profit, 0) / Math.min(3, L.length), rev = L.reduce((a, x) => a + x.revenue, 0), start = g.cfg.founder.capital;
  const title = !over ? `${g.month}개월차 중간 결과` : dead ? `${over.month}개월 만에 문을 닫았습니다` : last3 > 0 && ownCash(g) > start ? '살아남았고, 돈을 벌고 있습니다' : last3 > 0 ? '흑자로 돌아섰지만 아직 원금은 못 찾았습니다' : '버텼지만 아직 적자입니다';
  const openIds = Object.keys(g.markets).filter(id => g.markets[id].open);
  return h`<div class="stack"><section class="verdict"><h1>${title}</h1><p>${g.cfg.brand.name}${g.cfg.brand.line ? `, ${g.cfg.brand.line}` : ''}. ${won(start)}으로 시작해 ${openIds.length}개 시장에서 ${won(rev)}어치를 팔았고, 통장에는 ${josa(won(Math.max(0, g.cash)), '이', '가')} 남았습니다.${funds(g) ? ` 이 가운데 ${josa(won(funds(g)), '은', '는')} 투자와 대출로 들어온 돈입니다.` : ''}${dead ? ' 얻은 업적과 카드는 기록실에 남았습니다.' : ''}</p><div class="row" style="margin-top:8px"><button class="btn go" data-go="compare">다른 전략이었다면?</button><button class="btn" data-act="again">새 운으로 다시</button><button class="btn" data-act="copy">결과 복사</button></div></section>
  ${ceoReport(st)}${gameLetter(st)}${before(g)}${versus(st)}${rivalCard(st)}${L.length ? shareCards(st) : ''}${L.length ? finale(st) : ''}
  <div class="mine-h" id="mine"><h2>나만 보는 창업 분석</h2><p class="sub">왜 이런 결과가 나왔는지 돌아보는 곳입니다. 공유 카드에는 들어가지 않습니다.</p></div>
  ${reportCard(st)}
  <div class="facts"><div><div class="k">누적 매출</div><div class="v">${won(rev)}</div></div><div><div class="k">${recent(L.length, 3)} ${L.length > 1 ? '평균 ' : ''}이익</div><div class="v ${last3 < 0 ? 'neg' : ''}">${won(last3)}</div></div><div><div class="k">남은 고객</div><div class="v">${int(L[L.length - 1].customers)}명</div></div><div><div class="k">${MARKETS[g.cfg.home].name} AI 추천</div><div class="v">100번 중 ${(g.markets[g.cfg.home].ai * 100).toFixed(0)}번</div></div></div>
  <section class="card"><h2 style="margin-bottom:10px">왜 이렇게 됐나 ${tag('calc')}</h2><ul class="why">${diagnose(g).map(([t, b]) => h`<li class="${b ? 'bad' : ''}">${t}</li>`)}</ul></section>
  <div class="grid2"><section class="card"><h2>통장 잔고</h2>${lineChart({ months: L.map(x => x.month), series: [{ name: '잔고', color: S1, v: L.map(x => x.cash) }], label: '월별 통장 잔고' })}</section><section class="card"><h2>매출과 이익</h2>${lineChart({ months: L.map(x => x.month), series: [{ name: '매출', color: S1, v: L.map(x => x.revenue) }, { name: '이익', color: S2, v: L.map(x => x.profit) }], label: '월별 매출과 이익' })}</section></div>
  <details class="card"><summary>월별 장부 보기</summary><div class="scroll"><table><thead><tr><th>월</th><th>방문</th><th>주문</th><th>매출</th><th>광고</th><th>이익</th>${L.some(x => x.funds) ? h`<th>투자·대출·밀린 정산</th>` : ''}<th>잔고</th><th>기력</th></tr></thead><tbody>${L.map(x => h`<tr><td>${x.month}</td><td>${int(x.visits)}</td><td>${int(x.orders)}</td><td>${won(x.revenue)}</td><td>${won(x.cost.광고)}</td><td class="${x.profit < 0 ? 'neg' : ''}">${won(x.profit)}</td>${L.some(x => x.funds) ? h`<td>${x.funds ? won(x.funds) : '-'}</td>` : ''}<td>${won(x.cash)}</td><td>${Math.round(x.energy)}</td></tr>`)}</tbody></table></div></details>
  ${decisions(g)}
  <section class="notebox"><div data-notes="result"></div></section></div>`;
}

export function compare(st) {
  const L = st.strats, A = L.find(x => x.id === st.a) || L[0], B = L.find(x => x.id === st.b) || L[1], a = A.mc, b = B.mc;
  const pick = (k, cur) => h`<div class="f"><label for="cmp-${k}">${k === 'a' ? '전략 A' : '전략 B'}</label><select id="cmp-${k}" data-cmp="${k}">${L.map(x => h`<option value="${x.id}" ${x.id === cur.id ? 'selected' : ''}>${x.name}</option>`)}</select><small>${cur.note}</small></div>`;
  const r = (t, f, k, up = true) => { const x = f(a), y = f(b); return h`<tr><td>${t}</td><td>${x === y || (x > y) !== up ? k(x) : h`<b>${k(x)}</b>`}</td><td>${x === y || (y > x) !== up ? k(y) : h`<b>${k(y)}</b>`}</td></tr>`; };
  return h`<div class="head"><div><h1>같은 사업, 다른 전략</h1><p>전략마다 운을 바꿔 가며 24개월을 200번씩 돌렸습니다. 시장 반응, 환율, 사건이 매번 달라집니다. ${tag('calc')}</p></div></div>
  <div class="stack"><section class="card"><div class="fields">${pick('a', A)}${pick('b', B)}</div></section>
  <section class="card"><h2>통장 잔고의 중간값</h2>${lineChart({ months: a.band.map(x => x.month), series: [{ name: `A ${A.name}`, color: S1, v: a.band.map(x => x.mid) }, { name: `B ${B.name}`, color: S2, v: b.band.map(x => x.mid) }], band: [{ color: S1, lo: a.band.map(x => x.lo), hi: a.band.map(x => x.hi) }, { color: S2, lo: b.band.map(x => x.lo), hi: b.band.map(x => x.hi) }], label: '두 전략의 통장 잔고 비교', height: 300, wide: true })}</section>
  <section class="card"><div class="scroll"><table><thead><tr><th>200번 중</th><th>A ${A.name}</th><th>B ${B.name}</th></tr></thead><tbody>${r('24개월 생존', m => m.survive, x => pct(x))}${r('흑자로 마침', m => m.profitable, x => pct(x))}${r('남은 돈 (중간값)', m => m.cash, won)}${r('총매출 (중간값)', m => m.revenue, won)}${r('막판 월 이익 (중간값)', m => m.monthly, won)}</tbody></table></div></section>
  <section class="card"><h2 style="margin-bottom:8px">모든 전략의 생존율</h2>${hbars([...L].sort((x, y) => y.mc.survive - x.mc.survive).map(x => ({ name: x.name, v: x.mc.survive, me: x.id === 'mine' })), 1)}</section>
  ${A.id !== 'mine' || B.id !== 'mine' ? h`<div class="row">${[A, B].filter(x => x.id !== 'mine').map(x => h`<button class="btn" data-act="adopt" data-id="${x.id}">"${josa(x.name, '"으로', '"로')} 새로 시작</button>`)}</div>` : ''}</div>`;
}

export const settings = st => h`<h2>${st.editable ? '젠랭크 키 연결' : '젠랭크 데이터'}</h2>${st.editable === false ? h`<p style="margin-top:8px">${st.key ? '이 사이트는 운영자의 젠랭크 키로 연결되어 있습니다.' : '이 주소는 체험판이라 젠랭크에 연결되어 있지 않습니다. 모든 경쟁 브랜드와 숫자는 지어낸 예시입니다.'}</p>` : h`<p class="sub" style="margin:8px 0 16px">키는 이 맥의 키체인에 저장되고 화면에 다시 나타나지 않습니다. 키가 없다면 <a href="https://www.genrank.com/api-key" target="_blank" rel="noopener">젠랭크에서 무료로 발급</a>받을 수 있습니다.</p>
  <form id="keyform"><div class="f"><label for="key">API 키</label><input id="key" type="password" autocomplete="off" spellcheck="false" placeholder="grk_로 시작하는 키"></div><p id="keymsg" role="alert" style="margin:10px 0"></p><div class="row"><button class="btn go">확인하고 저장</button>${st.key ? h`<button type="button" class="btn" data-act="delkey">저장된 키 지우기</button>` : ''}</div></form>`}
  ${st.key && st.quota?.day ? h`<p class="sub tiny" style="margin-top:14px">오늘 남은 요청 ${st.quota.day}회${st.quota.month ? `, 이번 달 ${st.quota.month}회` : ''}. 받은 데이터는 하루 동안 다시 씁니다.</p>` : ''}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn small" data-act="close">닫기</button></div>`;

export const assume = st => h`<h2>가정값 ${tag('guess')}</h2><p class="sub" style="margin:6px 0 14px">통계가 아니라 시뮬레이션을 돌리려고 정한 값입니다. 아는 숫자가 있으면 바꾸세요. 첫 주문 계산서에는 이 창을 닫으면 바로, 가게에는 새로 시작하는 사업부터 적용됩니다.</p><div class="scroll"><table class="asm"><thead><tr><th>시장</th>${Object.values(MARKET_FIELDS).map(([t, n]) => h`<th>${t}<br><span style="font-weight:400">${n}</span></th>`)}</tr></thead><tbody>${Object.keys(MARKETS).map(id => h`<tr><td>${MARKETS[id].name}</td>${Object.keys(MARKET_FIELDS).map(k => h`<td><input type="number" step="any" min="0" aria-label="${MARKETS[id].name} ${MARKET_FIELDS[k][0]}" data-asm="${id}.${k}" value="${st.params[id][k]}"></td>`)}</tr>`)}</tbody></table></div>
  <details><summary>제품 종류별 가정값</summary><div class="scroll"><table><thead><tr><th>종류</th><th>기본 구매율</th><th>광고 한 번 클릭</th><th>한 건 처리</th><th>매달 떠나는 비율</th></tr></thead><tbody>${Object.values(KINDS).map(k => h`<tr><td>${k.name}</td><td>${pct(k.conv, 2)}</td><td>${won(k.cpc)}</td><td>${Math.round(k.hours * 60)}분</td><td>${pct(k.fade, 1)}</td></tr>`)}</tbody></table></div></details>
  <div class="row between" style="margin-top:16px"><button class="btn small" data-act="resetasm">처음 값으로</button><button class="btn go" data-act="close">닫기</button></div>`;

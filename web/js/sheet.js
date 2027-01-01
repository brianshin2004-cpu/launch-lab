// 첫 화면의 계산서: 물건과 값을 고르면 "내일은 몇 개까지"가 그 자리에서 바뀐다. 계산은 order.js
import { h, raw, won, int, tag } from './ui.js';
import { josa } from './fmt.js';
import { link } from './genrank.js';
import { MARKETS } from './markets.js';
import { page } from './places.js';
import * as O from './order.js';
import { check, lack, tidy, MAX } from './check.js';
import { mailOf } from './post.js';
import { night, ring, quick, seen, below, wait, reply } from './reply.js';
import { ask } from './seen.js';
import { empty } from './states.js';
import { pile } from './pile.js';

export const digits = n => h`<b class="dg">${int(n)}</b>`; // 큰 숫자는 제목과 같은 픽셀 글꼴
// 선반: 상자 하나는 주문의 10분의 1. 달이 갈수록 비어 간다
function shelf(n, mid) {
  const left = [n, ...mid.slice(0, 6).map(x => Math.max(0, n - x))], say = left.map((x, i) => i ? `${i}달 뒤 ${int(x)}개` : `처음 ${int(x)}개`).join(', ');
  const box = (x, y) => `<path d="M${x} ${y}h9v7h-9z" fill="#c9803b"/><path d="M${x} ${y}h9v1h-9zM${x} ${y + 6}h9v1h-9zM${x} ${y}h1v7h-1zM${x + 8} ${y}h1v7h-1z" fill="#1d2b38"/><path d="M${x + 4} ${y + 1}h1v5h-1z" fill="#f3d9a4"/>`;
  return h`<figure class="shelf"><div class="shelf-r" role="img" aria-label="재고가 줄어드는 모습. ${say}">${left.map((x, i) => { const k = x ? Math.max(1, Math.round(x / n * 10)) : 0; return h`<span>${raw(`<svg viewBox="0 0 20 37" shape-rendering="crispEdges" aria-hidden="true">${Array.from({ length: k }, (_, j) => box(j % 2 ? 11 : 0, 28 - Math.floor(j / 2) * 7)).join('')}<path d="M0 35h20v2H0z" fill="#1d2b38"/></svg>`)}<b class="num">${int(x)}</b><i>${i ? `${i}달` : '도착'}</i></span>`; })}</div><figcaption>${int(n)}개를 받았을 때 창고에 남는 수. 100번 돌린 가운데 값 ${tag('calc')}</figcaption></figure>`;
}

const memo = { key: '', a: null };
export function solve(st) { // 같은 조건은 다시 계산하지 않는다
  const seats = st.seats || []; if (!seats.length) return null; const o = st.order = O.mend(st.order, seats), seat = seats.find(x => x.slug === o.ask), key = JSON.stringify([{ ...o, n: 0 }, seat.week, st.params]);
  if (memo.key !== key) { memo.key = key; memo.C = O.curves(o, seat, st.params || MARKETS); } return { o, seat, a: O.answer(o, seat, st.params || MARKETS, memo.C) };
}
// 권하는 수에 더할 몫: 이 물건을 친구 폰에 쏟아 보고(pour.js) 산다고 들은 수
export const friends = (st, { o, a }) => st.poll?.ask === o.ask && !a.loss && a.best >= 5 ? Math.max(0, Math.round(+st.poll.kept) || 0) : 0;
export const goalOf = (st, s) => s.a.best + friends(st, s); // 답장, 편지, 공급처 글이 모두 이 수를 권한다
// 다시 올 이유: 지난 측정과 견주어 실제로 바뀐 것과 다음 측정 날. 견줄 자료가 없으면 적지 않는다
const next = () => h`다음 측정은 ${O.said(O.sunday(O.today()))} 일요일. <a href="${page('sunday.ics')}">달력에 넣기</a>`;
export function weekly(seat) {
  const [n, all, before] = seat.shift || [], [was, old] = seat.was || [], top = seat.top[0]; let t = '';
  if (old && top) t = old[0] !== top[0] ? h`이 질문의 1위가 <b>${old[0]}</b>에서 <b>${top[0]}</b>${josa(top[0], '으로', '로').slice(top[0].length)} 바뀌었습니다 (${O.said(was)} 주 ${old[2]}/${old[3]}, 이번 ${top[2]}/${top[3]}).` : h`이 질문의 1위 ${top[0]}: ${O.said(was)} 주 ${old[2]}/${old[3]}, 이번 <b>${top[2]}/${top[3]}</b>.`;
  if (all) t = h`${t} ${seat.cat} 상위 이름 ${all}개${n ? h` 중 <b>${n}개</b>의 순위가 ${O.said(before)} 주와 달라졌습니다.` : h`의 순위는 ${O.said(before)} 주와 같습니다.`}`;
  return t ? h`<p class="weekly"><b class="wk">${O.said(seat.fw > seat.week ? seat.fw : seat.week)} 주</b> ${t} ${next()} ${src('c', seat.key, '원본')}</p>` : h`<p class="weekly">${next()}</p>`;
}
const span = m => m > O.SPAN ? '1년 넘게' : `${m}달`;
const src = (k, slug, t) => h`<a class="src" href="${link('ko', k, slug)}" target="_blank" rel="noopener">${t}</a>`;

export function slip(st) {
  const s = solve(st); if (!s) return ''; const { o, seat, a } = s, m = a.mine, pal = friends(st, s), goal = goalOf(st, s), over = o.n > goal, cols = [...new Set([a.loss ? 0 : a.best, o.n, Math.max(a.best, o.n) * 2])].filter(x => x >= 1).sort((x, y) => x - y).map(a.row);
  const none = a.loss || a.best < 5, b = a.row(Math.max(1, a.best)), sunk = !none && o.ads > 0 && b.money < 0 && b.money + O.SOON * o.ads >= 0, head = a.loss ? h`<p class="upto stop">이 값이면 팔수록 손해입니다</p>` : a.best < 5 ? h`<p class="upto stop">지금은 재고를 쌓지 마세요</p>` : h`<p class="upto"><span>${b.money < 0 ? '재고만 보면' : '내일은'}</span> ${digits(a.best)} <span>개까지</span></p>`;
  return h`<div class="slip-h"><b>첫 주문 계산서</b><span>${O.thing(seat.text)}</span></div>
  ${head}<dl class="judge"><div><dt>재고</dt><dd>${a.loss ? `한 개를 팔 때마다 ${won(-a.margin)}씩 잃습니다. 수수료, 세금, 배송비까지 내려면 적어도 ${won(a.floor)}에는 팔아야 합니다.` : a.best < 5 ? '석 달에 다섯 개도 못 파는 판이 100번 중 20번입니다. 파는 값이나 광고비를 바꿔 보세요.' : h`${int(a.best)}개는 100번 돌려 80번 이상 석 달 안에 다 나가는 수량입니다(재고 소진 기준). ${pal ? `친구가 산다는 ${int(pal)}개를 더하면 ${int(goal)}개입니다. ` : ''}${o.n === a.best ? '지금 적은 수량과 같습니다.' : h`지금 적은 ${int(o.n)}개는 ${sells(a)}`}`}</dd></div>
  <div><dt>수익성</dt><dd>${a.loss ? h`<b class="neg">팔수록 적자, 주문 보류</b>. 수량을 줄여도 해결되지 않습니다.` : none ? h`<b class="neg">판단 보류</b>. 팔리는 수가 너무 적습니다.` : b.money < 0 ? h`<b class="neg">적자 위험, 주문 보류 검토</b>. ${int(b.n)}개를 다 팔아도 ${won(-b.money)}이 빕니다. ${sunk ? h`석 달 광고비 ${won(O.SOON * o.ads)}이 남는 돈보다 큽니다. <button type="button" class="link" data-act="setads" data-id="0">광고 없이 계산하기</button>` : ''}` : h`<b class="pos">석 달 안에 돈이 남는 주문</b>. ${int(b.n)}개 기준으로 ${won(b.money)}이 손에 남습니다.`}</dd></div>${seat.re ? h`<div class="aiw"><dt>AI 추천</dt><dd>${turn(seat)} <button type="button" class="link" data-act="toward" data-id="again">맞춰 보기</button></dd></div>` : ''}</dl>
  ${a.loss ? h`<button type="button" class="btn fixn" data-act="setprice" data-id="${a.floor}">파는 값을 ${won(a.floor)}으로</button>` : !none && (over || o.n < a.best) ? h`<button type="button" class="btn fixn" data-act="setn" data-id="${goal}">${int(goal)}개로 ${over ? '줄이기' : '늘리기'}</button>` : ''}
  ${weekly(seat)}
  ${needs(st, seat)}<button type="button" class="btn deepb" data-act="deep" aria-expanded="${!!st.deep}" aria-controls="calc2">${st.deep ? '자세한 계산 접기' : '수량별로 자세히 보기'}</button><div class="calc2 ${st.deep ? 'on' : ''}" id="calc2"><table class="cols"><thead><tr><th scope="col">주문 수량</th>${cols.map(c => h`<th scope="col" class="${c.n === o.n ? 'me' : ''}">${int(c.n)}개${c.n === o.n ? h`<small>내 수량</small>` : c.n === a.best && !none ? h`<small>권하는 수량</small>` : ''}</th>`)}</tr></thead><tbody>
  <tr><th scope="row">내일 낼 돈</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}">${won(c.pay)}</td>`)}</tr>
  <tr><th scope="row">다 나가는 데 ${tag('calc')}</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}">${span(c.months)}${c.late > c.months ? h`<small>늦으면 ${span(c.late)}</small>` : ''}</td>`)}</tr>
  <tr><th scope="row">석 달 뒤 남는 수 ${tag('calc')}</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}">${int(c.left)}개</td>`)}</tr>
  <tr><th scope="row">석 달 뒤 손에 남는 돈 ${tag('calc')}</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}"><b class="${c.money < 0 ? 'neg' : 'pos'}">${won(c.money)}</b></td>`)}</tr></tbody></table>
  ${shelf(o.n, a.mid)}
  <ul class="lines"><li>${a.back === Infinity ? '한 개에서 수수료, 세금, 배송비를 빼면 물건값으로 돌아오는 돈이 없습니다.' : a.back > o.n ? h`<b class="neg">다 팔아도 물건값 ${won(o.n * o.cost)}을 못 건집니다.</b> 파는 값을 올리거나 더 싸게 사 와야 합니다.` : h`물건값은 <b>${int(a.back)}개째</b>에 돌아옵니다. 한 개를 팔면 수수료, 세금, 배송비, 물건값을 빼고 ${won(a.margin)}이 남습니다.`}</li>
  ${!o.ads ? h`<li>광고비 없이 글과 아는 사람 소개로만 파는 계산입니다. <button type="button" class="link" data-act="setads" data-id="300000">월 30만원 넣어 보기</button></li>` : a.margin > 0 ? h`<li>광고비 ${won(o.ads)}을 메우려면 한 달에 ${int(a.adsNeed)}개를 팔아야 합니다. 지금 조건이면 보통 <b class="${a.pace < a.adsNeed ? 'neg' : ''}">${int(a.pace)}개</b> 나갑니다. ${a.pace < a.adsNeed && !sunk ? h`<button type="button" class="link" data-act="setads" data-id="0">광고 없이 계산하기</button>` : ''}</li>` : ''}</ul></div>
  <div class="slip-a">${seat.needs ? '' : h`<button type="button" class="pbtn" data-act="letter">공급처에 물어볼 글 복사</button>`}<button type="button" class="pbtn" data-act="keeporder">계산서 저장</button></div>
  <p class="tiny sub">혼자 주 35시간 일하는 새 가게가 한국에서 파는 경우를 게임과 같은 식으로 계산했습니다. 실제 판매를 보장하지 않습니다. <button type="button" class="link" data-act="assume">쓰인 가정값</button></p>`;
}

// 주문하기 전에 공급처에 확인할 조건: 서로 다른 AI가 이름은 달리 불러도 함께 말한 것. 판매량 계산에는 넣지 않는다
export const hadOf = (st, seat) => { const L = st.had?.[seat.slug]; return Array.isArray(L) ? (seat.needs || []).filter(([t]) => L.includes(t)).length : 0; };
export const hadSay = (st, seat) => { const n = hadOf(st, seat), all = seat.needs.length; return n ? `${all}개 중 ${n}개 확인` : '된다는 답을 받으면 표시하세요'; };
const apart = s => s.nn[1] * 3 < s.of * 2; // 조건과 같은 잣대: 셋 중 둘이 함께 부른 이름이 없으면 갈렸다고 한다
// 공급처가 보낸 설명을 붙여 넣으면 빠진 조건을 찾는다(check.js). 글은 이 화면에만 있고 저장하지 않는다
const bulk = (o, a, c, best) => { // "100개부터만 돼요": 그 수량을 받아도 되는 한 개 값
  const n = c.moq, most = O.mostCost(o, a, n), now = c.cost || o.cost, left = a.row(n).left;
  return h`<div class="moq"><p><b>최소 수량 ${int(n)}개는 내일 주문해도 되는 ${int(best)}개보다 많습니다.</b> ${most < 100 ? '한 개 값을 아무리 깎아도 석 달 안에는 돈이 빕니다. 더 적게 되는지만 물어보세요.' : now <= most ? `한 개 ${int(now)}원이면 석 달 뒤 돈은 비지 않지만 ${int(left)}개가 창고에 남습니다.` : h`${int(n)}개를 받으려면 <b>한 개 값이 ${int(most)}원 이하여야 합니다.</b> 그래야 석 달 안에 돈이 비지 않습니다. 그때도 ${int(left)}개는 남습니다.`} ${tag('calc')}</p>
  ${most >= 100 && now > most ? h`<button type="button" class="pbtn" data-act="haggle">깎아 달라는 글 복사</button>` : ''}${n !== o.n && O.fix('n', n) === n ? h`<button type="button" class="link" data-act="setn" data-id="${n}">${int(n)}개를 주문하면?</button>` : ''}</div>`;
};
const SAY = { yes: '적혀 있음', part: '더 물어보기', no: '안 된다고 적힘', miss: '안 적혀 있음' };
export function checked(st) {
  const s = solve(st), { o, seat, a } = s, t = st.sup?.[seat.slug] || '', c = check(t, seat, o); if (!c) return '';
  const best = goalOf(st, s), L = lack(c, st.had?.[seat.slug], best), yes = c.rows.filter(r => r.s === 'yes').length, over = t.length > MAX;
  return h`${st.supeg?.[seat.slug] === t ? h`<p class="tiny"><b>지어낸 예시 글입니다.</b> 받은 글로 바꿔 붙여 넣으세요.</p>` : ''}<p class="sup-n"><b>${c.rows.length}가지 중 ${yes}가지가 적혀 있습니다.</b>${over ? ` 글이 길어 앞 ${int(MAX)}자만 읽었습니다.` : ''}</p>
  <ul class="sup-l">${c.rows.map(r => h`<li class="s-${r.s}"><b>${r.k}</b><span>${SAY[r.s]}</span>${r.q ? h`<q>${r.q[0]}<mark>${r.q[1]}</mark>${r.q[2]}</q>` : ''}</li>`)}</ul>
  ${c.cost && c.cost !== o.cost && O.fix('cost', c.cost) === c.cost ? h`<p>설명의 한 개 값은 ${int(c.cost)}원, 계산서에 넣은 값은 ${int(o.cost)}원입니다. <button type="button" class="link" data-act="setcost" data-id="${c.cost}">${int(c.cost)}원으로 다시 계산</button></p>` : ''}
  ${c.moq > best && best > 0 ? bulk(o, a, c, best) : ''}
  ${L.length ? h`<button type="button" class="pbtn go" data-act="askmiss">빠진 것만 물어볼 글 복사<small>질문 ${L.length}개</small></button>` : '<p>물어볼 것이 남지 않았습니다. 적힌 내용이 맞는지는 견본을 받아 확인하세요.</p>'}`;
}
const supply = (st, seat) => h`<details class="sup" data-fold="sup" ${st.folds?.sup ? 'open' : ''}><summary>공급처 설명을 받았다면: 빠진 조건 찾기</summary><div><label for="suptext">받은 설명이나 견적 글을 붙여 넣으세요</label><textarea id="suptext" rows="5" autocomplete="off" spellcheck="false">
${tidy(st.sup?.[seat.slug] || '')}</textarea><p class="tiny sub">글은 이 화면 안에서만 읽고 보내거나 저장하지 않습니다. 낱말로 찾으므로 다르게 쓴 말은 놓칠 수 있습니다. <button type="button" class="link" data-act="supeg">예시 글 넣어 보기</button></p><div id="supout" aria-live="polite">${checked(st)}</div></div></details>`;
function needs(st, seat) {
  if (!seat.needs?.length) return ''; const [names] = seat.nn, L = Array.isArray(st.had?.[seat.slug]) ? st.had[seat.slug] : [];
  return h`<details class="needs" id="needs" data-fold="needs" ${st.folds?.needs ?? innerWidth > 900 ? 'open' : ''}><summary><h2>공급처 답이 오면 확인할 조건 ${seat.needs.length}개</h2></summary><div><p>AI ${seat.of}곳이 부른 이름은 ${names}가지${apart(seat) ? '로 갈렸지만' : '였고'}, 이 조건은 함께 말했습니다. ${tag('calc')}</p>
  <ul>${seat.needs.map(([t, n]) => h`<li><label><input type="checkbox" data-need="${t}" ${L.includes(t) ? 'checked' : ''}><b>${t}</b><span class="num">${seat.of}곳 중 ${n}곳</span></label></li>`)}</ul><p class="tiny sub" id="hadsay">${hadSay(st, seat)}</p>
  <button type="button" class="pbtn" data-act="letter">조건까지 물어볼 글 복사<small>공급처에 그대로 보내는 질문 ${4 + seat.needs.length}개</small></button>
  ${supply(st, seat)}
  <p class="tiny sub">${O.said(seat.nw)} 주 AI 답변을 Launch Lab이 셌습니다. 많이 말한 조건일 뿐, 갖추면 추천되거나 더 팔린다는 뜻은 아니어서 위 계산에는 넣지 않았습니다. <a href="${page('supplier-questions')}">물건별 조건표</a> ${src('q', seat.slug, '답변 원본')}</p></div></details>`;
}

// AI 추천을 주문에 어떻게 쓸까: 이번 주에 부른 이름이 지난 3주에도 있었는지(re)와 함께 말한 조건
const turn = seat => { const [n, fresh] = seat.re; return h`AI가 이번 주에 이름을 부른 ${n}번 ${fresh ? h`중 <b>${fresh}번은 그 AI가 지난 3주에 안 부르던 이름</b>입니다.` : '모두 지난 3주에도 부른 이름입니다.'}${seat.needs ? ' 이름보다 함께 말한 조건을 먼저 확인하세요.' : fresh ? ' 이름만 보고 따라 주문하기엔 이릅니다.' : ''}`; };
const sells = a => { const n = Math.round(a.mine.soon * 100); return n ? h`석 달 안에 100번 중 <b>${n}번</b>${n < 80 ? '만' : ''} 다 나갑니다.` : h`<b>100번 모두</b> 석 달 넘게 걸립니다.`; };

// 고른 질문에서 실제로 잰 것: 이 질문의 1위와, 분야 1위가 여기서는 몇 번 나왔나
export function heard(st) {
  const s = solve(st); if (!s) return ''; const { seat } = s, [top, slug, said, asked] = seat.top[0] || [], [one] = seat.field[0] || [], lead = seat.lead; if (!top) return '';
  const bar = (t, name, a, n, cls) => h`<div class="ask1"><span>${t} <strong>${name}</strong></span><b>${a}/${n}</b></div><div class="meter ${cls}"><i style="width:${(a / n * 100).toFixed(1)}%"></i></div>`, twin = lead && one && one !== top && lead[1] >= 20 && !lead[2];
  return h`<h2>손님이 AI에게 물으면 ${tag('real')}</h2><p>"${seat.text}"</p>${bar('이 질문의 1위', top, said, asked, '')}${twin ? bar(`${seat.cat} 분야 1위`, one, lead[0], lead[1], 'low') : ''}
  <p>${twin ? h`<b>${!lead[0] ? '분야 1위가 이 질문에서는 한 번도 나오지 않았습니다.' : lead[0] * 4 < said ? '분야 1위가 이 질문에서는 거의 안 보입니다.' : '분야 1위와 이 질문의 1위가 다릅니다.'}</b> 겨룰 상대는 ${top}입니다. ` : ''}${said * 2 < asked ? `현재 비교 대상의 언급 횟수보다 1회 많은 것은 ${said + 1}번입니다.` : '이미 답이 굳은 질문이라, AI 추천보다 다른 길로 팔 계획이 필요합니다.'}</p>
  <p class="tiny sub">AI 답변 ${asked}번 가운데 이름이 나온 횟수. ${O.said(seat.week)} 주까지 4주 측정, 출처 GenRank.com ${src('q', seat.slug, '질문 원본')} ${src('c', seat.key, '분야 원본')} <a href="${page('market')}#leaders">다른 질문도 보기</a></p>`;
}

const field = (o, k, t, unit, step) => h`<div class="f"><label for="o-${k}">${t}</label><div class="unit"><input id="o-${k}" data-ord="${k}" type="number" inputmode="numeric" min="${O.LIMIT[k][0]}" max="${O.LIMIT[k][1]}" step="${step}" value="${o[k]}"><span>${unit}</span></div></div>`;
export const orderSum = st => { const { o } = solve(st); return `${int(o.cost)}원에 사서 ${int(o.price)}원에 팜${o.ads ? `, 광고비 월 ${won(o.ads)}` : ''}. 바꾸기`; };
export const refSay = st => { const { o, seat } = solve(st); return `비슷한 물건 값 ${int(o.ref)}원${o.ref === O.fresh(seat).ref ? '(가정)' : ''}`; }; // 우리가 정한 출발값이면 가정이라고 적는다
export function form(st) { // 공장에 보낼 답장처럼 생긴 입력칸. 네 값 가운데 무엇을 바꿔도 아래 답(#quick)과 계산서가 바로 바뀐다
  const s = solve(st); if (!s) return ''; const { o } = s, cats = [...new Map(st.seats.map(x => [x.key, x.cat]))];
  return h`<form class="ord-f mymsg" id="orderform" novalidate><div class="f what"><label for="o-ask">물건</label><select id="o-ask" data-ord="ask">${cats.map(([k, name]) => h`<optgroup label="${name}">${st.seats.filter(x => x.key === k).map(x => h`<option value="${x.slug}" ${x.slug === o.ask ? 'selected' : ''}>${O.thing(x.text)}</option>`)}</optgroup>`)}</select></div>
  <div class="qty"><button type="button" data-act="addn" data-id="-10" aria-label="10개 줄이기">-</button><span><input id="o-n" data-ord="n" type="number" inputmode="numeric" min="1" max="5000" value="${o.n}" aria-label="주문할 수량"><b aria-hidden="true">개요</b></span><button type="button" data-act="addn" data-id="10" aria-label="10개 늘리기">+</button></div>
  <details data-keep="more" ${st.more ? 'open' : ''}><summary id="ordsum">${orderSum(st)}</summary><div class="pairs">${field(o, 'cost', '한 개 사 오는 값', '원', 100)}${field(o, 'price', '한 개 파는 값', '원', 100)}${field(o, 'ads', '한 달 광고비', '원', 10000)}${field(o, 'ref', '비슷한 물건의 보통 값', '원', 100)}</div><p class="hint">적힌 값은 출발값입니다. 내 값으로 바꾸세요. ${tag('guess')}</p></details></form>`;
}

// 보관한 계산서: 주문한 뒤 다시 와서 볼 것
const EARLY = 21; // 재고가 떨어지기 세 주 전에 알린다. order.js 가 "다시 주문할 때"라고 말하는 날과 같다
const remind = (x, t) => { // 달력에 넣을 날. 주소에는 날짜만 담기고 무엇을 주문했는지는 가지 않는다
  const now = O.today(), tmr = O.plus(now, 1), late = d => d < tmr ? tmr : d; if (t && (!t.out || t.left <= 0 || t.again || O.days(now, t.out) > 1000)) return '';
  const d = late(t ? O.plus(t.out, -EARLY) : O.plus(x.from, 30)); return h`<p class="tiny">${t ? h`떨어지기 세 주 전인 <b>${O.said(d)}</b>에 다시 주문할지 정하세요.` : h`<b>${O.said(d)}</b>에 팔린 수를 적으러 오세요.`} <a href="${page(`again.ics?on=${d}`)}">달력에 넣기</a></p>`;
};
function sheet(x, st) {
  const t = O.track(x), id = O.idOf(x), now = (st.seats || []).find(s => s.slug === x.ask), fresh = now && now.week > x.week, [name, said, asked] = x.top, w = now?.top[0];
  const pace = { early: '아직 견주기 이릅니다', fast: '계산보다 빠릅니다', slow: '계산보다 느립니다', same: '계산과 비슷합니다' };
  return h`<article class="kept"><h3>${x.name} ${int(x.n)}개 <span class="sub">${O.said(x.at)}에 계산</span></h3>
  ${t ? h`<p><b>${t.d}일 동안 ${int(x.sold)}개, ${pace[t.pace]}.</b> ${t.left <= 0 ? '다 나갔습니다.' : t.late ? h`이 속도라면 <b>${O.said(t.out)}</b>쯤 다 떨어졌을 때입니다. 지금까지 팔린 수를 다시 적어 주세요.` : t.out ? h`지금 속도면 남은 ${int(t.left)}개는 <b>${O.said(t.out)}</b>쯤 떨어집니다.` : `아직 나간 것이 없어 ${int(t.left)}개가 그대로 있습니다. 파는 값이나 광고를 바꿔 볼 때입니다.`}</p>${t.again && t.rate && now ? h`<p class="now">다시 주문할 때입니다. 이 속도의 석 달 치는 <b>${int(t.next)}개</b>입니다.<br><button type="button" class="btn small" data-act="reorder" data-id="${id}">${int(t.next)}개로 새 계산서</button></p>` : ''}` : h`<p>주문했다면 팔린 수를 적어 보세요. 재고가 떨어질 날과 다시 주문할 때를 알려 드립니다.</p>`}
  ${now && (t || st.bought?.includes(id)) ? h`<div class="mine1"><p>${t && t.left <= 0 ? h`<b>내 창고가 비었습니다.</b>` : h`<b>내 창고에 ${int(t ? t.left : x.n)}개.</b> 팔린 수를 적으면 그만큼 사라집니다.`}</p>${pile(`own-${id}`, Math.max(0, t ? t.left : x.n), now, x.name, x.n)}</div>` : ''}${remind(x, t)}${mailOf(x, st)}<form class="soldf" data-id="${id}" novalidate><div class="f"><label for="s-${id}">지금까지 팔린 수</label><input id="s-${id}" name="sold" type="number" inputmode="numeric" min="0" max="${x.n}" value="${x.sold ?? ''}"></div><div class="f"><label for="d-${id}">팔기 시작한 날</label><input id="d-${id}" name="from" type="date" max="${O.today()}" value="${x.from}"></div><button class="btn">적기</button></form>
  ${name ? h`<p class="tiny">${fresh && w ? h`<b>AI 답변의 첫 자리가 새로 측정됐습니다.</b> ${O.said(x.week)} 주 ${name} ${said}/${asked}, ${O.said(now.week)} 주 ${w[0]} ${w[2]}/${w[3]}.` : h`AI 답변의 첫 자리는 ${name} ${said}/${asked} (${O.said(x.week)} 주). 새 측정은 ${O.said(O.sunday(O.today()))} 일요일부터 나옵니다. <a href="${page('sunday.ics')}">달력에 넣기</a>`} ${tag('real')} ${src('q', x.ask, '원본')}</p>` : ''}
  <button type="button" class="link tiny" data-act="droporder" data-id="${id}" aria-label="${x.name} ${x.n}개 계산서 지우기">지우기</button></article>`;
}
// 답장을 보내고 나갔던 사람이 다시 왔을 때 맨 위: 답이 왔는지, 주문했다면 몇 개 팔렸는지. 이번에 막 저장한 것은 아직 묻지 않는다
export function due(st) {
  const x = (st.sheets || [])[0], id = x && O.idOf(x); if (!x || st.fix || x.sold != null || !st.came?.includes(id) || !(st.seats || []).some(s => s.slug === x.ask)) return '';
  return st.bought?.includes(id) ? h`<section class="due1" aria-label="지난 주문"><p><b>${x.name} ${int(x.n)}개, 몇 개나 팔렸나요?</b></p><button type="button" class="pbtn go" data-act="tosold" data-id="${id}">팔린 수 적기</button></section>`
    : h`<section class="due1" aria-label="지난 답장"><p><b>${x.name} ${int(x.n)}개, 박 공장장 답이 왔나요?</b></p><button type="button" class="pbtn go" data-act="gotreply" data-id="${id}">받은 글 붙여 넣기</button><button type="button" class="ln" data-act="tosold" data-id="${id}">주문했어요. 팔린 수 적기</button></section>`;
}
// 친구가 수량을 고쳐서 돌려준 링크로 왔을 때. 두 수량은 이 화면에서 다시 계산한다
export function returned(st) {
  const r = st.returned, seat = r?.order && (st.seats || []).find(x => x.slug === r.order.ask); if (!seat || !(r.was >= 1)) return ''; const o = O.mend(r.order, st.seats), a = O.answer(o, seat, st.params || MARKETS), was = a.row(O.fix('n', r.was)), now = a.mine;
  return h`<section class="due1 ret1" aria-label="친구가 돌려준 재고"><p><b>${r.from ? `${r.from} 님이` : '친구가'} ${O.thing(seat.text)} ${int(was.n)}개를 ${now.n === was.n ? '그대로' : h`<em>${int(now.n)}개</em>로 바꿔서`} 돌려줬습니다</b><span>석 달 뒤 남는 재고가 ${was.left === now.left ? `${int(now.left)}개입니다` : h`${int(was.left)}개에서 <b>${int(now.left)}개</b>로 ${now.left < was.left ? '줄어듭니다' : '늘어납니다'}`}. 이 화면에서 다시 계산한 수입니다.</span></p><button type="button" class="pbtn go" data-act="takeback">${int(now.n)}개로 받기</button><button type="button" class="ln" data-act="dropback">내 수량 그대로 두기</button></section>`;
}
export function book(st) { const L = st.sheets || []; return L.length ? h`<section class="book1" id="orders"><h2>내 계산서</h2>${L.slice(0, 3).map(x => sheet(x, st))}${L.length > 3 ? h`<details data-keep="olds" ${st.olds ? 'open' : ''}><summary>지난 계산서 ${L.length - 3}개 더 보기</summary><div class="book1">${L.slice(3).map(x => sheet(x, st))}</div></details>` : ''}</section>` : ''; }

export const resume = st => { const g = st.game; return g && !g.over ? h`<button type="button" class="pbtn go resume1" data-go="play">이어하기<small>${g.cfg.brand.name} ${g.month ? `${g.month}개월차` : '개업 준비 중'}</small></button>` : ''; };
// 계산서 다음에 오는 게임: 이 주문으로 24개월을 직접 경영한다
export const eve = st => { const live = st.game && !st.game.over, set = !!solve(st); return h`<section class="start1" id="play1" aria-labelledby="play1-t"><h2 class="eve-n" id="play1-t">나도 <em>CEO</em> 재질일까?</h2><p>${set ? '이 주문으로 ' : ''}가게를 열고 <b>2,000만원으로 24개월</b>을 버티는 창업 생존 게임입니다. 일곱째 달부터 경쟁이 세집니다.</p>
  <div class="starts"><button type="button" class="pbtn ${live ? '' : 'go'}" data-act="gamestart">${live ? '새 게임 시작' : '게임 시작'}<small>${set ? '위의 주문 그대로 바로 개업' : '팔 물건을 고르고 개업'}</small></button>${st.me ? h`<button type="button" class="pbtn" data-go="me">내 CEO 유형 보기<small>성향 테스트 결과</small></button>` : h`<button type="button" class="pbtn" data-act="quiz">CEO 성향 테스트<small>질문 10개, 1분</small></button>`}</div>
  <ol class="path1"><li>첫 주문</li><li>달마다 경영</li><li>위기엔 시장 탐정</li><li>엔딩</li></ol>
  <div class="row"><button type="button" class="link" data-act="own">다른 물건으로 창업하기</button>${set && !st.post?.a ? h`<button type="button" class="link" data-act="tomail">직접 하기 전에, 2년 뒤의 나에게서 편지 받기</button>` : ''}${st.game?.over ? h`<button type="button" class="link" data-go="result">지난 결과 보기: ${st.game.cfg.brand.name} ${st.game.month}개월차</button>` : ''}</div></section>`; };
// 저장하지 않았어도, 지난번에 본 뒤 새로 잰 값이 있으면 무엇이 달라졌는지 맨 위에 적는다. 달라진 것이 없으면 적지 않는다
export const mark = st => { const s = solve(st); return s && { ask: s.seat.slug, week: s.seat.week, top: (s.seat.top[0] || []).filter((_, i) => i !== 1), n: s.o.n, best: s.a.loss || s.a.best < 5 ? 0 : s.a.best }; };
export function back(st) { // 두세 줄만. 길면 쏟기 단추가 첫 화면 밖으로 밀린다
  const p = st.since, seat = p && (st.seats || []).find(x => x.slug === p.ask), top = seat?.top[0]; if (!top || !(seat.week > p.week) || !Array.isArray(p.top) || p.top.length !== 3) return '';
  const o = O.mend(st.order, st.seats), now = o.ask === p.ask && o.n === p.n ? mark(st).best : 0, [name, said, asked] = p.top, cut = t => { const L = [...t]; return L.length > 14 ? `${L.slice(0, 13).join('')}…` : t; };
  return h`<section class="back1" aria-label="지난번에 본 뒤 달라진 것"><p><b class="wk">새 측정</b> ${O.thing(seat.text)}, 그사이 ${ask(seat, `${O.said(seat.week)} 주 측정`)}이 나왔습니다. ${p.best && now && p.best !== now ? h`권하는 수량 ${int(p.best)}개에서 <b>${int(now)}개</b>로.` : name === top[0] ? h`1위 그대로 ${cut(name)}, ${said}/${asked}번에서 <b>${top[2]}/${top[3]}번</b>.` : h`1위 ${cut(name)} ${said}/${asked}번에서 <b>${cut(top[0])} ${top[2]}/${top[3]}번</b>으로.`}</p></section>`;
}
export function order(st, main = true) { // 세 장면(reply.js)과 계산서. main: 이 화면의 제목인가
  const t = 'ord-t', head = raw('내일 첫 재고,<br>몇 개 주문할까?'), title = main ? h`<h1 id="${t}">${head}</h1>` : h`<h2 class="h1" id="${t}">${head}</h2>`, about = h`<p class="ord-p">첫 발주를 앞둔 1인 판매자가 주문 전에 살 사람을 세는 곳입니다.</p>`;
  if (!solve(st)) return main ? h`<section class="ord ord0" id="order" aria-labelledby="${t}"><div class="n1">${night(st, title, '')}${ring()}${empty()}</div></section>` : '';
  const at = st.at ?? (st.sheets?.length ? 2 : 0); // 계산서를 저장해 둔 사람은 이미 본 장면이다
  return h`<section class="ord" id="order" data-at="${at}" aria-labelledby="${t}"><div class="n1">${night(st, title, about)}<div class="quick" id="quick" aria-live="polite">${quick(st)}</div><div class="seen" id="seen">${seen(st)}</div>${ring()}${form(st)}<div class="quick" id="below">${below(st)}</div></div>
  <section class="y1" id="wait" tabindex="-1" aria-labelledby="wait-t">${wait(st)}</section><section class="n2" id="said" tabindex="-1" aria-labelledby="said-t">${reply(st)}</section>
  ${st.ssr ? '' : h`<div class="sheet1"><details class="slipf" id="slipf" ${st.slipo ?? at < 2 ? 'open' : ''}><summary><b>첫 주문 계산서</b><span class="more">계산서 보기</span><span class="less">계산서 접기</span></summary><div class="slip" id="slip" tabindex="-1" aria-live="polite">${slip(st)}</div></details><details class="fold1 fh" data-keep="hopen" ${st.hopen ?? innerWidth > 900 ? 'open' : ''}><summary>이 질문의 1위와 분야 1위</summary><div class="heard" id="heard">${heard(st)}</div></details></div>`}</section>`; // ssr: 첫 HTML에는 세 장면만 담고, 눌러야 나오는 계산서는 스크립트가 붙인다
}

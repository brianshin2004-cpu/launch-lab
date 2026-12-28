// 첫 화면의 계산서: 물건과 값을 고르면 "내일은 몇 개까지"가 그 자리에서 바뀐다. 계산은 order.js
import { h, raw, won, int, tag } from './ui.js';
import { josa } from './fmt.js';
import { link } from './genrank.js';
import { MARKETS } from './markets.js';
import { page } from './places.js';
import * as O from './order.js';

// 직접 그린 픽셀 숫자 (한 칸 5 x 7). 글꼴 파일을 받지 않아도 어느 휴대폰에서나 같은 모양이다
const DIGIT = ['01110100011001110101110011000101110', '00100011000010000100001000010001110', '01110100010000100010001000100011111', '01110100010000100110000011000101110', '00010001100101010010111110001000010', '11111100001111000001000011000101110', '01110100011000011110100011000101110', '11111000010001000100001000010000100', '01110100011000101110100011000101110', '01110100011000101111000011000101110'];
export function digits(n) {
  const s = String(n), px = [...s].flatMap((c, i) => [...DIGIT[c]].flatMap((b, k) => b === '1' ? [`M${i * 6 + k % 5} ${Math.floor(k / 5)}h1v1h-1z`] : [])).join('');
  return raw(`<svg class="dg" viewBox="0 0 ${s.length * 6 - 1} 7" style="aspect-ratio:${s.length * 6 - 1}/7" role="img" aria-label="${s}" shape-rendering="crispEdges"><path d="${px}" fill="currentColor"/></svg>`);
}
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
const span = m => m > O.SPAN ? '1년 넘게' : `${m}달`;
const src = (k, slug, t) => h`<a class="src" href="${link('ko', k, slug)}" target="_blank" rel="noopener">${t}</a>`;

export function slip(st) {
  const s = solve(st); if (!s) return ''; const { o, seat, a } = s, m = a.mine, over = o.n > a.best, cols = [...new Set([a.loss ? 0 : a.best, o.n, Math.max(a.best, o.n) * 2])].filter(x => x >= 1).sort((x, y) => x - y).map(a.row), [top, slug, said, asked] = seat.top[0] || [];
  const none = a.loss || a.best < 5, n100 = Math.round(m.soon * 100), b = a.row(Math.max(1, a.best)), sunk = !none && o.ads > 0 && b.money < 0 && b.money + O.SOON * o.ads >= 0, head = a.loss ? h`<p class="upto stop">이 값이면 팔수록 손해입니다</p>` : a.best < 5 ? h`<p class="upto stop">지금은 재고를 쌓지 마세요</p>` : h`<p class="upto"><span>내일은</span> ${digits(a.best)} <span>개까지</span></p>`;
  return h`<div class="slip-h"><b>첫 주문 계산서</b><span>${O.thing(seat.text)}</span></div>
  ${head}<p class="why1">${a.loss ? `한 개를 팔 때마다 ${won(-a.margin)}씩 잃습니다. 수수료, 세금, 배송비까지 내려면 적어도 ${won(a.floor)}에는 팔아야 합니다.` : a.best < 5 ? '석 달에 다섯 개도 못 파는 판이 100번 중 20번입니다. 파는 값이나 광고비를 바꿔 보세요.' : h`100번 돌려 80번은 석 달 안에 다 나가는 수량입니다. ${o.n === a.best ? '지금 적은 수량과 같습니다.' : h`지금 적은 ${int(o.n)}개는 100번 중 <b>${n100}번</b>${n100 < 80 ? '만' : ''} 석 달 안에 다 나갑니다.`}`}</p>
  ${sunk ? h`<p class="why1"><b class="neg">그런데 다 팔아도 ${won(-b.money)}이 빕니다.</b> 석 달 광고비 ${won(O.SOON * o.ads)}이 남는 돈보다 큽니다. <button type="button" class="link" data-act="setads" data-id="0">광고 없이 계산하기</button></p>` : ''}
  ${a.loss ? h`<button type="button" class="btn fixn" data-act="setprice" data-id="${a.floor}">파는 값을 ${won(a.floor)}으로</button>` : !none && o.n !== a.best ? h`<button type="button" class="btn fixn" data-act="setn" data-id="${a.best}">${int(a.best)}개로 ${over ? '줄이기' : '늘리기'}</button>` : ''}
  <table class="cols"><thead><tr><th scope="col">주문 수량</th>${cols.map(c => h`<th scope="col" class="${c.n === o.n ? 'me' : ''}">${int(c.n)}개${c.n === o.n ? h`<small>내 수량</small>` : c.n === a.best && !none ? h`<small>권하는 수량</small>` : ''}</th>`)}</tr></thead><tbody>
  <tr><th scope="row">내일 낼 돈</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}">${won(c.pay)}</td>`)}</tr>
  <tr><th scope="row">다 나가는 데 ${tag('calc')}</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}">${span(c.months)}${c.late > c.months ? h`<small>늦으면 ${span(c.late)}</small>` : ''}</td>`)}</tr>
  <tr><th scope="row">석 달 뒤 남는 수 ${tag('calc')}</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}">${int(c.left)}개</td>`)}</tr>
  <tr><th scope="row">석 달 뒤 손에 남는 돈 ${tag('calc')}</th>${cols.map(c => h`<td class="${c.n === o.n ? 'me' : ''}"><b class="${c.money < 0 ? 'neg' : 'pos'}">${won(c.money)}</b></td>`)}</tr></tbody></table>
  <div class="slip-a"><button type="button" class="pbtn go" data-act="letter">공급처에 물어볼 글 복사</button><button type="button" class="pbtn" data-act="keeporder">계산서 저장</button><button type="button" class="link" data-act="orderplay">이 주문으로 24개월 가게 운영해 보기</button></div>
  ${shelf(o.n, a.mid)}
  <ul class="lines"><li>${a.back === Infinity ? '한 개에서 수수료, 세금, 배송비를 빼면 물건값으로 돌아오는 돈이 없습니다.' : a.back > o.n ? h`<b class="neg">다 팔아도 물건값 ${won(o.n * o.cost)}을 못 건집니다.</b> 파는 값을 올리거나 더 싸게 사 와야 합니다.` : h`물건값은 <b>${int(a.back)}개째</b>에 돌아옵니다. 한 개를 팔면 수수료, 세금, 배송비, 물건값을 빼고 ${won(a.margin)}이 남습니다.`}</li>
  ${!o.ads ? h`<li>광고비 없이 글과 아는 사람 소개로만 파는 계산입니다. <button type="button" class="link" data-act="setads" data-id="300000">월 30만원 넣어 보기</button></li>` : a.margin > 0 ? h`<li>광고비 ${won(o.ads)}을 메우려면 한 달에 ${int(a.adsNeed)}개를 팔아야 합니다. 지금 조건이면 보통 <b class="${a.pace < a.adsNeed ? 'neg' : ''}">${int(a.pace)}개</b> 나갑니다. ${a.pace < a.adsNeed && !sunk ? h`<button type="button" class="link" data-act="setads" data-id="0">광고 없이 계산하기</button>` : ''}</li>` : ''}
  ${top ? h`<li>손님이 AI에게 "${seat.text}"라고 물으면 가장 많이 나오는 이름은 ${top}, 답변 ${asked}번 중 <b>${said}번</b>입니다. ${said * 2 < asked ? h`<b>${said + 1}번</b> 불리면 그 자리를 넘습니다.` : '이미 답이 굳은 질문이라, AI 추천보다 다른 길로 팔 계획이 필요합니다.'} ${tag('real')} ${src('q', seat.slug, `${O.said(seat.week)} 주 원본`)}</li>` : ''}</ul>
  <p class="tiny sub">혼자 주 35시간 일하는 새 가게가 한국에서 파는 경우를 게임과 같은 식으로 계산했습니다. 실제 판매를 보장하지 않습니다. <button type="button" class="link" data-act="assume">쓰인 가정값</button></p>`;
}

const field = (o, k, t, unit, step) => h`<div class="f"><label for="o-${k}">${t}</label><div class="unit"><input id="o-${k}" data-ord="${k}" type="number" inputmode="numeric" min="${O.LIMIT[k][0]}" max="${O.LIMIT[k][1]}" step="${step}" value="${o[k]}"><span>${unit}</span></div></div>`;
export const orderSum = o => `광고비 월 ${won(o.ads)}, 비슷한 물건 ${won(o.ref)}으로 계산 중. 바꾸기`;
export function form(st) {
  const s = solve(st); if (!s) return ''; const { o } = s, cats = [...new Map(st.seats.map(x => [x.key, x.cat]))];
  return h`<form class="ord-f" id="orderform" novalidate><div class="f"><label for="o-ask">무엇을 주문하나요?</label><select id="o-ask" data-ord="ask">${cats.map(([k, name]) => h`<optgroup label="${name}">${st.seats.filter(x => x.key === k).map(x => h`<option value="${x.slug}" ${x.slug === o.ask ? 'selected' : ''}>${O.thing(x.text)}</option>`)}</optgroup>`)}</select></div>
  <div class="f"><label for="o-n">몇 개를 생각하고 있나요?</label><div class="qty"><button type="button" data-act="addn" data-id="-10" aria-label="10개 줄이기">-</button><input id="o-n" data-ord="n" type="number" inputmode="numeric" min="1" max="5000" value="${o.n}"><button type="button" data-act="addn" data-id="10" aria-label="10개 늘리기">+</button></div></div>
  <div class="pairs">${field(o, 'cost', '한 개 사 오는 값', '원', 100)}${field(o, 'price', '한 개 파는 값', '원', 100)}</div><p class="hint">적힌 값은 출발값입니다. 내 값으로 바꾸세요. ${tag('guess')}</p>
  <details data-keep="more" ${st.more ? 'open' : ''}><summary id="ordsum">${orderSum(o)}</summary><div class="pairs">${field(o, 'ads', '한 달 광고비', '원', 10000)}${field(o, 'ref', '비슷한 물건의 보통 값', '원', 100)}</div></details></form>`;
}

// 보관한 계산서: 주문한 뒤 다시 와서 볼 것
function sheet(x, st) {
  const t = O.track(x), id = O.idOf(x), now = (st.seats || []).find(s => s.slug === x.ask), fresh = now && now.week > x.week, [name, said, asked] = x.top, w = now?.top[0];
  const pace = { early: '아직 견주기 이릅니다', fast: '계산보다 빠릅니다', slow: '계산보다 느립니다', same: '계산과 비슷합니다' };
  return h`<article class="kept"><h3>${x.name} ${int(x.n)}개 <span class="sub">${O.said(x.at)}에 계산</span></h3>
  ${t ? h`<p><b>${t.d}일 동안 ${int(x.sold)}개, ${pace[t.pace]}.</b> ${t.left <= 0 ? '다 나갔습니다.' : t.late ? h`이 속도라면 <b>${O.said(t.out)}</b>쯤 다 떨어졌을 때입니다. 지금까지 팔린 수를 다시 적어 주세요.` : t.out ? h`지금 속도면 남은 ${int(t.left)}개는 <b>${O.said(t.out)}</b>쯤 떨어집니다.` : `아직 나간 것이 없어 ${int(t.left)}개가 그대로 있습니다. 파는 값이나 광고를 바꿔 볼 때입니다.`}</p>${t.again && t.rate && now ? h`<p class="now">다시 주문할 때입니다. 이 속도의 석 달 치는 <b>${int(t.next)}개</b>입니다.<br><button type="button" class="btn small" data-act="reorder" data-id="${id}">${int(t.next)}개로 새 계산서</button></p>` : ''}` : h`<p>주문했다면 팔린 수를 적어 보세요. 재고가 떨어질 날과 다시 주문할 때를 알려 드립니다.</p>`}
  <form class="soldf" data-id="${id}" novalidate><div class="f"><label for="s-${id}">지금까지 팔린 수</label><input id="s-${id}" name="sold" type="number" inputmode="numeric" min="0" max="${x.n}" value="${x.sold ?? ''}"></div><div class="f"><label for="d-${id}">팔기 시작한 날</label><input id="d-${id}" name="from" type="date" max="${O.today()}" value="${x.from}"></div><button class="btn">적기</button></form>
  ${name ? h`<p class="tiny">${fresh && w ? h`<b>AI 답변의 첫 자리가 새로 측정됐습니다.</b> ${O.said(x.week)} 주 ${name} ${said}/${asked}, ${O.said(now.week)} 주 ${w[0]} ${w[2]}/${w[3]}.` : h`AI 답변의 첫 자리는 ${name} ${said}/${asked} (${O.said(x.week)} 주). 새 측정은 ${O.said(O.sunday(O.today()))} 일요일부터 나옵니다. <a href="${page('sunday.ics')}">달력에 넣기</a>`} ${tag('real')} ${src('q', x.ask, '원본')}</p>` : ''}
  <button type="button" class="link tiny" data-act="droporder" data-id="${id}" aria-label="${x.name} ${x.n}개 계산서 지우기">지우기</button></article>`;
}
export function book(st) { const L = st.sheets || []; return L.length ? h`<section class="book1" id="orders"><h2>내 계산서</h2>${L.slice(0, 3).map(x => sheet(x, st))}${L.length > 3 ? h`<details data-keep="olds" ${st.olds ? 'open' : ''}><summary>지난 계산서 ${L.length - 3}개 더 보기</summary><div class="book1">${L.slice(3).map(x => sheet(x, st))}</div></details>` : ''}</section>` : ''; }

export function order(st, main = true) { // main: 이 화면의 제목인가
  if (!solve(st)) return ''; const t = 'ord-t', head = raw('내일 첫 재고, <br>몇 개 주문할까?');
  return h`<section class="ord" id="order" aria-labelledby="${t}"><div class="ord-l"><div class="ord-h">${main ? h`<h1 id="${t}">${head}</h1>` : h`<h2 class="h1" id="${t}">${head}</h2>`}<p>석 달 안에 다 나갈 수량을 바로 계산합니다.</p></div>${form(st)}</div><div class="slip" id="slip" aria-live="polite">${slip(st)}</div></section>`;
}

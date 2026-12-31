// 미래 우체국 화면: 편지가 오고, 열고, 과거로 돌아가 하나를 바꾸고, 두 미래를 견준다. 계산과 글은 future.js
import { h, raw, won, int, tag, lineChart } from './ui.js';
import { josa } from './fmt.js';
import { link } from './genrank.js';
import { CEO } from './quiz.js';
import { ANIMALS } from './animals.js';
import { personSvg } from './pixel.js';
import { solve } from './sheet.js';
import { turn } from './ceo.js';
import * as O from './order.js';
import * as F from './future.js';

const CODES = Object.keys(F.TONE), INK = '#1d2b38', pic = s => raw(String(s)), px = L => L.map(([x, y, w, k, c]) => `<path d="M${x} ${y}h${w}v${k}h-${w}z" fill="${c}"/>`).join('');
// 직접 그린 픽셀 우편함. 편지가 오면 깃발이 선다
export const mailbox = up => raw(`<svg class="mbox ${up ? 'up' : ''}" viewBox="0 0 40 42" shape-rendering="crispEdges" role="img" aria-label="${up ? '편지가 온 우편함' : '빈 우편함'}">${px([[17, 26, 6, 14, '#8a5a33'], [17, 26, 1, 14, INK], [22, 26, 1, 14, INK], [10, 39, 20, 2, '#5b8c4a'], [5, 8, 28, 19, INK], [6, 9, 26, 17, '#efa6b3'], [6, 9, 26, 3, '#f8cbd3'], [6, 22, 26, 4, '#d98795'], [8, 13, 12, 9, INK], [9, 14, 10, 7, '#5a3d4c'], ...(up ? [[10, 11, 12, 8, INK], [11, 12, 10, 6, '#fffdf8'], [12, 13, 2, 1, INK], [14, 14, 4, 1, INK], [18, 13, 2, 1, INK]] : [])])}<g class="flg">${px(up ? [[33, 3, 2, 14, INK], [35, 3, 5, 5, '#d9481c']] : [[33, 14, 2, 8, INK], [35, 17, 5, 5, '#d9481c']])}</g></svg>`);
const envelope = raw(`<svg class="env" viewBox="0 0 32 22" shape-rendering="crispEdges" aria-hidden="true">${px([[0, 0, 32, 22, INK], [1, 1, 30, 20, '#fffdf8'], ...Array.from({ length: 10 }, (_, i) => [[2 + i * 1.4 | 0, 2 + i, 2, 1, INK], [29 - i * 1.4 | 0, 2 + i, 2, 1, INK]]).flat(), [14, 10, 4, 4, '#d9481c'], [1, 19, 3, 2, '#efa6b3'], [7, 19, 3, 2, '#7fb9a4'], [13, 19, 3, 2, '#efa6b3'], [19, 19, 3, 2, '#7fb9a4'], [25, 19, 3, 2, '#efa6b3']])}</svg>`);

const later = at => { const [y, m] = at.split('-'); return `${+y + 2}년 ${+m}월`; }, src = (k, slug, t) => h`<a class="src" href="${link('ko', k, slug)}" target="_blank" rel="noopener">${t}</a>`;
const name = r => `${O.thing(r.seat.text)} ${int(r.o.n)}개`, by = (st, id) => (st.mail || []).find(r => r.id === id);
const thing = seat => O.thing(seat.text);
export const capOf = st => Number.isFinite(st.cap) ? Math.min(F.CAPS[1], Math.max(F.CAPS[0], st.cap)) : F.CAP;
// 처음 편지와 견줄 만한 변화인가. 물건도 바꾸고 값도 바꿨으면 새 편지를 받는 편이 맞다
export const kindred = w => !!w.a && w.diff.length > 0 && (w.diff.length === 1 || !w.diff.some(d => d.k === 'ask'));
export function where(st) { // 지금 우체국에 놓인 것: 처음 편지 a, 바꾼 편지 b, 그리고 지금 계산서
  const s = solve(st); if (!s) return null; const p = st.post || {}, a = by(st, p.a), b = a && by(st, p.b), cap = capOf(st), kr = F.ruleOf(st.params), now = { o: s.o, seat: s.seat, cap, kr }, on = b || a;
  return { ...s, cap, now, a, b, on, view: a ? p.view === 'two' && !b ? 'letter' : p.view || 'box' : 'none', same: !!on && F.samePlan(on, s.o, cap, kr), diff: a ? F.diff(a, now) : [] };
}

const measured = (seat) => { const [n, slug, said, asked] = seat.top[0] || [], [one, many, all] = seat.field[0] || []; return h`<ul class="lines">
  ${n ? h`<li>"${seat.text}"에 대한 AI 답변 ${asked}번 중 <b>${n} ${said}번</b> ${src('q', seat.slug, '질문 원본')}</li>` : ''}<li>월 검색 <b>${seat.volume ? int(seat.volume) : '자료 없음'}</b>${seat.volume ? '번 (네이버와 구글)' : '. 수요를 가장 낮게 잡았습니다'}</li>
  ${one ? h`<li>분야 1위 ${one}, 답변 ${all}번 중 ${many}번 ${src('c', seat.key, '분야 원본')}</li>` : ''}<li>${O.said(seat.week)} 주까지 4주 측정${seat.fw && seat.fw !== seat.week ? ` (분야는 ${O.said(seat.fw)} 주까지)` : ''}, 출처 GenRank.com</li></ul>`; };
const basis = seat => h`<div class="bss"><div><h3>실제로 잰 것 ${tag('real')}</h3>${measured(seat)}</div><div><h3>계산으로 지어낸 것 ${tag('calc')}</h3><ul class="lines"><li>편지, 매출, 통장, 재고, 만족도는 모두 가상입니다. 실제 판매를 보장하지 않습니다.</li><li>처음 적혀 있는 값과 생활비 월 160만원, 다른 수입 월 100만원, 주 35시간은 가정입니다 ${tag('guess')}</li></ul></div></div>`;
const rules = st => h`<details class="how" data-keep="howto" ${st.howto ? 'open' : ''}><summary>24개월은 어떤 규칙으로 살았나요?</summary><ul class="why"><li>같은 주문으로 가게를 ${F.LIVES}번 열고, 남은 돈이 딱 한가운데인 미래에서 편지가 옵니다.</li>${F.RULE.map(t => h`<li>${t}.</li>`)}</ul></details>`;

function letter(r, st, before, who = '') { // who: 친구가 보낸 편지면 그 이름
  const x = r.sum, t = F.write(r, r.code, before), c = CEO[r.code] || CEO.TCW;
  return h`<article class="paper1" id="${who ? 'giftletter' : 'letter'}" tabindex="-1" aria-label="2년 뒤의 ${who || '내'}${who ? '' : '가'} 보낸 편지"><header><div class="frm">${pic(personSvg(r.code, ANIMALS[r.code].name))}</div><p><b>2년 뒤의 ${who || '나'}</b>, ${c.name}<br><span class="sub">${r.kind === 'play' ? `${x.months}개월을 직접 살아 본 뒤` : `${later(r.at)}에서 보냄`} ${tag('calc')}</span></p>${envelope}</header>
  ${r.kind === 'play' || r.rule ? '' : h`<p class="warn tiny">경쟁이 세지는 규칙이 생기기 전에 받은 편지입니다. 계산서에서 편지를 다시 받으면 지금 규칙으로 계산합니다.</p>`}<div class="ink" data-ink="${r.id}">${t.map(p => h`<p>${p}</p>`)}</div><button type="button" class="link skip" data-act="skip" hidden>한 번에 읽기</button>
  <dl class="ends"><div><dt>마지막 통장</dt><dd class="${x.gain < 0 ? 'neg' : 'pos'}">${won(x.own)}</dd></div><div><dt>${x.months}개월 매출</dt><dd>${won(x.revenue)}</dd></div>${x.goods === false ? '' : h`<div><dt>남은 재고</dt><dd>${int(x.stock)}개</dd></div>`}<div><dt>고객 만족도</dt><dd>${x.joy}점</dd></div></dl></article>`;
}
const odds = r => h`<p class="odds">이 주문으로 100번 살아 보면 시작한 돈보다 늘어난 미래가 <b>${r.odds.grew}번</b>, 도중에 문을 닫은 미래가 <b class="${r.odds.dead ? 'neg' : ''}">${r.odds.dead}번</b>입니다. 이 편지는 그 가운데 하나입니다. ${tag('calc')}</p>${r.kind === 'play' ? '' : h`<p class="odds"><b>홍보도 과제도 하지 않은 미래입니다.</b> 직접 운영하면 달라질까요? <button type="button" class="btn small" data-act="orderplay" data-id="${r.id}">이 미래 뒤집으러 가기</button></p>`}`;
// 편지를 남에게: 링크는 같은 미래를 다시 살려 열고, 그림은 어디에나 올린다
const pass = r => h`<div class="row sendrow">${F.canSend(r) ? h`<button type="button" class="btn" data-act="sendmail" data-id="${r.id}">친구에게 편지 보내기</button>` : ''}<button type="button" class="btn" data-act="mailcard" data-id="${r.id}">편지를 그림으로 저장</button></div>`;
// 친구가 보낸 편지. 첫 화면 맨 위에 놓인다
export function gift(st) {
  const x = F.unwrap(st.gift); if (!x) return ''; const seat = (st.seats || []).find(s => s.slug === x.o.ask), r = st.opened, mine = h`<button type="button" class="pbtn go" data-act="mymail">내 주문으로 편지 받기</button>`, shut = h`<button type="button" class="link" data-act="shutgift">닫기</button>`;
  if (!seat || st.giftbad) return h`<section class="newsm" id="gift" tabindex="-1">${mailbox(false)}<div><h2>${josa(x.name, '이', '가')} 보낸 편지를 열 수 없습니다</h2><p>${seat ? '편지를 되살리다가 멈췄습니다.' : '편지를 쓴 질문이 이번 주 젠랭크 자료에 없습니다.'} 대신 내 주문으로 한 통 받아 보세요.</p><div class="row">${mine}${shut}</div></div></section>`;
  const what = h`<b>${thing(seat)} ${int(x.o.n)}개</b>`; if (!r) return h`<section class="newsm" id="gift" tabindex="-1">${mailbox(true)}<div><h2>${x.name}의 2년 뒤에서 편지가 왔습니다</h2><p>${what}를 주문하고 24개월을 살아 본 ${josa(x.name, '이', '가')} 보냈습니다. 잘됐을까요, 문을 닫았을까요?</p><div class="row"><button type="button" class="pbtn go" data-act="opengift" ${st.busy ? 'disabled' : ''}>${st.busy ? '편지를 가져오는 중' : '편지 열기'}</button>${shut}</div></div></section>`;
  return h`<section class="win giftw" id="gift" tabindex="-1"><div class="slip-h"><h2>${x.name}의 2년 뒤에서 온 편지</h2><span>가상 결과</span></div><p>${what}, 사 오는 값 ${won(x.o.cost)}, 파는 값 ${won(x.o.price)}, ${x.o.ads ? `광고비 월 ${won(x.o.ads)}으로` : '광고 없이'} 24개월을 살았습니다.</p>${letter(r, st, null, x.name)}
  ${r.same ? '' : h`<p class="warn tiny">편지를 보낸 뒤 젠랭크 측정이나 게임 규칙이 바뀌어, ${josa(x.name, '이', '가')} 본 숫자와 다를 수 있습니다.</p>`}<p><b>나라면 몇 개를 주문했을까요?</b> 내 물건과 값을 적으면 2년 뒤의 내가 답장합니다.</p><div class="row">${mine}<button type="button" class="pbtn" data-act="takegift">이 주문을 내 계산서에 넣기</button>${shut}</div><p class="tiny sub">난이도와 수요는 GenRank.com이 ${O.said(seat.week)} 주까지 잰 값을 썼습니다. ${src('q', seat.slug, '질문 원본')} ${tag('real')}</p></section>`;
}
const voice = r => h`<div class="f vce"><label for="voice">누구 말투로 읽을까요?</label><select id="voice" data-voice="${r.id}">${CODES.map(c => h`<option value="${c}" ${c === r.code ? 'selected' : ''}>${ANIMALS[c].name}, ${CEO[c].name}</option>`)}</select><small>말투만 바뀌고 숫자는 같습니다.</small></div>`;
const chips = d => h`<ul class="chg">${d.map(x => h`<li><b>${x.name}</b> ${x.from} <span aria-label="에서">→</span> ${x.to}</li>`)}</ul>`;

function back(w, st) { // 과거로 돌아온 자리
  const list = F.turns(w.a.o, w.a.seat, st.seats, w.a0 || 0);
  return h`<section class="back" id="back" tabindex="-1" aria-labelledby="back-t"><h3 id="back-t">주문하기 전날 밤으로 돌아왔습니다</h3><p>하나만 바꿔 보세요. 나머지 조건과 24개월의 운은 그대로 둡니다. 그래야 무엇 때문에 달라졌는지 알 수 있습니다.</p>
  <div class="turns">${list.map(t => h`<button type="button" class="pbtn" data-act="turn" data-id="${t.id}">${t.text}</button>`)}</div><button type="button" class="link" data-act="toform">계산서에서 직접 바꾸기</button></section>`;
}

const memo = { key: '' };
export function duel(a, b) { const key = `${a.id}|${b.id}`; if (memo.key !== key) Object.assign(memo, { key, v: F.versus(a, b) }); return memo.v; }
const after = (r, end) => `${r.left ? `${int(r.left)}개가 남고` : '다 나가고'} ${josa(won(Math.abs(r.money)), '이', '가')} ${r.money < 0 ? end ? '모자랍니다' : '모자라고' : end ? '남습니다' : '남고'}`;
const sign = (v, f) => v ? `${v > 0 ? '+' : '-'}${f(Math.abs(v))}` : '같음';
export function two(w, st) {
  const { a, b } = w, v = duel(a, b), x = v.a, y = v.b, cut = x.months !== y.months, d = F.diff(a, b), how = F.verdict(v), week = d.some(q => q.k === 'week'), one = d.length === 1, side = week && one ? '이번 측정' : '바꾼', L = F.why(x, y).slice(0, 5), pad = c => Array.from({ length: 24 }, (_, i) => c[i] ?? 0);
  const rows = [['매출', 'revenue', won, 1], ['순이익', 'gain', won, 1], ['적자였던 달', 'red', n => `${int(n)}달`, cut ? 0 : -1], ['남은 재고', 'stock', n => `${int(n)}개`, 0], ['고객 만족도', 'joy', n => `${int(n)}점`, 1], ['놓친 주문', 'lost', n => `${int(n)}건`, cut ? 0 : -1]]; // 산 기간이 다르면 적은 쪽이 나은 것이 아니다
  return h`<div class="win twof" id="two" tabindex="-1" aria-labelledby="two-t"><div class="slip-h"><h2 id="two-t">두 미래 비교</h2><span>${b.kind === 'week' ? '지난 측정과 이번 측정' : '처음 선택과 바꾼 선택'}</span></div>
  ${a.near && b.near && a.o.n !== b.o.n ? h`<p><b>첫 주문이 바로 정하는 것은 처음 석 달입니다.</b> ${int(a.o.n)}개를 받으면 석 달 뒤 ${after(a.near.mine)}, ${int(b.o.n)}개를 받으면 ${after(b.near.mine, true)}. ${a.o.cost === b.o.cost && b.o.n < a.o.n ? `내일 낼 돈은 ${won((a.o.n - b.o.n) * a.o.cost)} 줄어듭니다. ` : ''}그 뒤로는 달마다 팔린 만큼 다시 주문하므로, 24개월 뒤는 따로 셉니다. ${tag('calc')}</p>` : ''}
  <p class="vsay ${how}">${how === 'better' ? h`${side} 쪽이 100번 중 <b>${v.wins}번</b> 더 남았습니다.` : how === 'worse' ? h`${side} 쪽이 100번 중 <b>${v.n - v.wins - v.ties}번</b> 덜 남았습니다.` : v.ties === v.n ? '두 미래의 통장이 똑같습니다.' : h`24개월 뒤 통장은 어느 쪽이 낫다고 말하기 어렵습니다. ${side} 쪽이 더 남은 것은 100번 중 <b>${v.wins}번</b>입니다.`}${v.ties === v.n ? '' : v.med ? h` 남은 돈의 차이는 가운데 값으로 <b class="${v.med < 0 ? 'neg' : 'pos'}">${sign(v.med, won)}</b>입니다.` : ' 남은 돈의 가운데 값은 같습니다.'} ${tag('calc')}</p>
  ${chips(d)}<p class="sub">${week && one ? '계획은 그대로 두고 새 측정값만 넣었습니다.' : one ? '바꾼 것이 하나뿐이고 달마다 같은 운을 썼으므로, 차이는 여기에서 나왔습니다.' : `${d.length}가지가 함께 달라졌습니다. 복합 변경이라 어느 하나 때문이라고 말할 수 없습니다.`}</p>
  ${week ? h`<div class="mv1"><h3>새로 측정된 것 ${tag('real')}</h3><ul class="why">${F.moved(a.seat, b.seat).map(t => h`<li>${t}</li>`)}</ul><p class="tiny">${O.said(F.dayOf(a.seat))} 주와 ${O.said(F.dayOf(b.seat))} 주를 견주었습니다. ${src('q', b.seat.slug, '질문 원본')}</p></div>` : ''}
  <div class="duo"><div><table class="vs"><caption class="sub">편지가 온 미래 한 판을 같은 운으로 다시 살아 본 결과</caption><thead><tr><th scope="col">24개월 뒤</th><th scope="col">${week && one ? '지난 측정' : '처음'}</th><th scope="col">${week && one ? '이번 측정' : '바꾼 뒤'}</th><th scope="col">차이</th></tr></thead><tbody>
  ${x.dead || y.dead ? h`<tr><th scope="row">버틴 기간</th><td>${x.dead ? `${x.months}달에 폐업` : '24달'}</td><td>${y.dead ? `${y.months}달에 폐업` : '24달'}</td><td>${sign(y.months - x.months, n => `${n}달`)}</td></tr>` : ''}
  ${rows.map(([t, k, f, up]) => { const g = y[k] - x[k]; return h`<tr><th scope="row">${t}</th><td>${f(x[k])}</td><td>${f(y[k])}</td><td class="${g && up ? g * up > 0 ? 'pos' : 'neg' : ''}">${sign(g, f)}</td></tr>`; })}</tbody></table></div>
  <div>${lineChart({ months: Array.from({ length: 24 }, (_, i) => i + 1), series: [{ name: week && one ? '지난 측정' : '처음 선택', color: '#6f6878', v: pad(x.cash) }, { name: week && one ? '이번 측정' : '바꾼 선택', color: '#d9481c', v: pad(y.cash) }], label: '두 미래의 달마다 통장 잔고', height: 210 })}<p class="tiny sub">달마다 통장에 있던 돈입니다.${x.dead || y.dead ? ' 문을 닫은 뒤는 0원으로 그렸습니다.' : ''}</p></div></div>
  <h3>왜 달라졌나요?</h3>${L.length ? h`<ul class="dwhy">${L.map(q => h`<li><span>${q.name}</span><b class="${q.v < 0 ? 'neg' : 'pos'}">${q.v > 0 ? '+' : '-'}${won(Math.abs(q.v))}</b><i>${q.name === '매출' ? q.v > 0 ? '더 팔았습니다' : '덜 팔았습니다' : q.name === '사건과 그 밖의 일' ? '우연한 일로 생긴 차이' : q.name === '시작하는 돈' ? '처음부터 다릅니다' : q.v > 0 ? '덜 썼습니다' : '더 썼습니다'}</i></li>`)}</ul><p class="tiny sub">통장에 남은 돈의 차이 ${sign(y.own - x.own, won)}을 장부 항목으로 나눈 것입니다. 큰 것부터 ${L.length}가지만 적었습니다.</p>` : h`<p>장부에서 만원 넘게 달라진 항목이 없습니다.${week && one ? ' 24개월 계산에는 월 검색 수, 이 질문의 1위가 나온 횟수, 분야 전체의 순위와 난이도가 들어갑니다. 2위 아래 이름이 나온 횟수는 경쟁자를 볼 때만 씁니다.' : ''}</p>`}
  <p class="tiny">${week ? '' : h`두 미래 모두 ${O.said(b.seat.week)} 주 GenRank 측정값을 썼습니다. ${b.seat.top[0] ? h`AI 답변 ${b.seat.top[0][3]}번 중 ${b.seat.top[0][0]} ${b.seat.top[0][2]}번` : ''} ${src('q', b.seat.slug, '원본')} ${tag('real')} `}통장, 매출, 재고, 만족도는 가상입니다. ${tag('calc')}</p>
  <div class="row"><button type="button" class="pbtn go" data-act="keepnew">${b.kind === 'week' ? '새 측정으로 계산서 저장' : '바꾼 계획으로 계산서 저장'}</button><button type="button" class="pbtn" data-act="rewind">다시 과거로 돌아가기</button><button type="button" class="pbtn" data-act="readmail" data-id="${b.id}">${b.read ? '바꾼 미래의 편지 보기' : '바꾼 미래에서 온 편지 열기'}</button></div>
  <div class="row"><button type="button" class="link" data-act="loadmail" data-id="${a.id}">처음 선택으로 되돌리기</button><button type="button" class="link" data-act="orderplay" data-id="${b.id}">이 계획으로 24개월 직접 운영하기</button></div></div>`;
}

const list = st => { const L = st.mail || []; return L.length ? h`<details class="olds" data-keep="mails" ${st.mails ? 'open' : ''}><summary>편지함 ${L.length}통</summary><ul>${L.map(r => h`<li><div><b>${name(r)}</b> <span class="sub">${O.said(r.at)}, 파는 값 ${won(r.o.price)}, 광고비 월 ${won(r.o.ads)}</span><br>${F.headline(r)}${r.kind === 'week' ? ' (시장 업데이트)' : ''}${r.read ? '' : h` <em class="new1">안 읽음</em>`}</div><div class="row"><button type="button" class="btn small" data-act="readmail" data-id="${r.id}">읽기</button><button type="button" class="btn small" data-act="loadmail" data-id="${r.id}">이 계획 불러오기</button><button type="button" class="link tiny" data-act="tossmail" data-id="${r.id}" aria-label="${name(r)} 편지 지우기">지우기</button></div></li>`)}</ul></details>` : ''; };

export function post(st) {
  const w = where(st); if (!w) return ''; const { a, b, on, view, cap, o, seat } = w, no = F.blocked(o, cap), busy = st.busy, fresh = on && !on.read; if (w.a) w.a0 = w.a.best; if (view === 'none' && !st.pon && !busy && !st.posterr && !st.mail?.length) return h`<div id="post"></div>`; // 편지를 청하기 전에는 자리만 둔다
  const ask = no ? h`<p class="stop1" role="status"><b>아직 편지를 받을 수 없습니다.</b> 첫 주문 ${josa(won(no), '이', '가')} 시작하는 돈 ${won(cap)}보다 많습니다.${cap < o.cost ? ' 한 개도 살 수 없으니 시작하는 돈을 올려 주세요.' : ''}</p>${o.cost && cap >= o.cost ? h`<button type="button" class="btn" data-act="setn" data-id="${Math.floor(cap / o.cost)}">${int(Math.floor(cap / o.cost))}개로 줄이기</button>` : ''}`
    : h`<button type="button" class="pbtn go" data-act="${kindred(w) ? 'two' : 'mail'}" ${busy ? 'disabled' : ''}>${busy ? '24개월을 살아 보는 중' : kindred(w) ? '두 미래 비교하기' : '2년 뒤의 나에게서 편지 받기'}</button>`;
  const money = h`<div class="f cap"><label for="o-cap">시작하는 돈 ${tag('guess')}</label><div class="unit"><input id="o-cap" data-cap type="number" inputmode="numeric" min="0" max="${F.CAPS[1]}" step="100000" value="${cap}"><span>원</span></div></div>`;
  const left = st.posterr ? h`<h3>편지를 만들지 못했습니다</h3><p>${st.posterr}</p>${ask}`
    : view === 'none' ? h`<h3>첫 주문을 넣기 전에, 2년 뒤의 내가 보낸 편지를 먼저 읽어 보세요</h3><p>지금 계산서의 주문으로 24개월을 살아 본 내가 어떻게 됐는지 적어 보냅니다. 잘된 이야기일 수도, 문 닫은 이야기일 수도 있습니다.</p>${money}${ask}`
    : !w.same ? h`<h3>${!w.diff.length && !a.rule ? '게임 규칙이 바뀌었습니다' : `계산서가 ${b ? '또 ' : ''}바뀌었네요`}</h3>${chips(w.diff.length ? w.diff : b ? F.diff(b, w.now) : [])}${w.diff.length ? h`<p>${kindred(w) ? '편지를 보낸 미래와 견줘 볼까요? 같은 운으로 다시 살아 봅니다.' : '다른 물건이니 새 편지를 받아 보세요.'}</p>${ask}` : !a.rule ? h`<p>이 편지를 받은 뒤 경쟁이 세지는 규칙이 생겼습니다. 같은 주문으로 새 편지를 받아 보세요.</p>${ask}` : h`<p>처음 선택과 같은 계획으로 돌아왔습니다.</p><button type="button" class="btn" data-act="readmail" data-id="${a.id}">처음 편지 다시 보기</button>`}${money}`
    : view === 'box' ? h`<h3 role="status">${fresh ? '편지가 도착했습니다' : '받아 둔 편지가 있습니다'}</h3><p>${name(on)}를 주문한 ${later(on.at)}의 내가 보냈습니다.</p><button type="button" class="pbtn go" data-act="readmail" data-id="${on.id}">편지 열기</button>${money}`
    : view === 'two' ? h`<h3>두 미래를 나란히 놓았습니다</h3>${chips(F.diff(a, b))}<p>아래에서 무엇이 왜 달라졌는지 보세요.</p>`
    : view === 'back' ? h`<h3>시계를 2년 앞으로 되돌렸습니다</h3><p>받은 편지는 그대로 있습니다. 다시 읽어 보고 무엇을 바꿀지 정하세요.</p>`
    : h`<h3>${b ? '바꾼 미래에서 온 편지입니다' : '이 미래, 바꾸고 싶다면'}</h3><p>${b ? '처음 편지와 무엇이 달라졌는지 견줘 보세요.' : '아직 주문하지 않았습니다. 하나만 바꾸고 같은 2년을 다시 살아 볼 수 있습니다.'}</p>${b ? h`<button type="button" class="pbtn go" data-act="showtwo">두 미래 비교 보기</button>` : ''}<button type="button" class="pbtn ${b ? '' : 'go'}" data-act="rewind">과거로 돌아가기</button>${pass(on)}${voice(on)}`;
  const right = view === 'letter' || view === 'back' ? h`${letter(on, st, b ? a : null)}${on.odds && w.same ? odds(on) : ''}` : h`<details class="fold1" data-keep="mats" ${st.mats ?? innerWidth > 700 ? 'open' : ''}><summary>실제로 잰 것과 계산한 것 보기</summary>${basis(on && view === 'two' ? on.seat : seat)}</details>`;
  return h`<section class="pof" id="post" aria-label="미래 우체국" aria-busy="${busy ? 'true' : 'false'}"><div class="duo1"><div class="win"><div class="slip-h"><h2>미래 우체국</h2><span>${fresh ? '새 편지 1통' : `편지함 ${(st.mail || []).length}통`}</span></div><div class="mail1"><div class="mb">${mailbox(!!on)}${fresh ? h`<em class="new1" aria-hidden="true">1</em>` : ''}</div><div class="mt">${left}</div></div>${view === 'back' ? back(w, st) : ''}${rules(st)}${list(st)}</div>
  <div class="win"><div class="slip-h"><h2>${view === 'letter' || view === 'back' ? '도착한 편지' : '편지의 재료'}</h2><span>${view === 'letter' || view === 'back' ? '가상 결과' : O.thing(seat.text)}</span></div>${right}${view === 'letter' || view === 'back' ? h`<details class="how" data-keep="basis" ${st.basis ? 'open' : ''}><summary>이 편지의 근거 보기</summary>${basis(on.seat)}</details>` : ''}</div></div>${view === 'two' ? two(w, st) : ''}</section>`;
}

// 다시 왔을 때 맨 위: 새 측정으로 온 편지와 읽지 않은 편지
export function arrived(st) {
  const L = F.news(st.mail || [], st.seats || []), un = (st.mail || []).filter(r => !r.read)[0];
  return h`${L.slice(0, 1).map(({ r, seat }) => h`<section class="newsm">${mailbox(true)}<div><h2>시장 업데이트 편지가 왔습니다</h2><p><b>${O.thing(r.seat.text)}</b>의 AI 추천이 새로 측정됐습니다. ${F.moved(r.seat, seat)[0]} ${tag('real')}</p><button type="button" class="pbtn go" data-act="weekmail" data-id="${r.id}">같은 계획을 새 측정으로 다시 살아 보기</button>${L.length > 1 ? h`<p class="tiny">새로 측정된 다른 물건: ${L.slice(1).map(y => h`<button type="button" class="link" data-act="weekmail" data-id="${y.r.id}">${O.thing(y.r.seat.text)}</button> `)}</p>` : ''}</div></section>`)}${un ? h`<p class="resume">읽지 않은 편지가 우체국에 있습니다: ${name(un)}. <button type="button" class="link" data-act="readmail" data-id="${un.id}">편지 열기</button></p>` : ''}`;
}
// 저장한 계산서 옆에: 그 주문의 편지가 있으면
export function mailOf(x, st) { const r = (st.mail || []).find(y => y.o.ask === x.ask && Object.keys(O.LIMIT).every(k => y.o[k] === x[k])); return r ? h`<p>2년 뒤에서 온 편지: <b>${F.headline(r)}</b> ${tag('calc')} <button type="button" class="link" data-act="readmail" data-id="${r.id}">다시 읽기</button></p>` : ''; }

// 직접 운영한 24개월이 끝났을 때
export function gameLetter(st) {
  const g = st.game; if (!g?.over || !g.ledger.length) return ''; const r = F.fromGame(g, turn(g, st.me?.code).to), open = st.played === r.id;
  return h`<section class="pof fun" id="post"><div class="win"><div class="slip-h"><h2>미래 우체국</h2><span>직접 운영한 ${g.month}개월</span></div>${open ? h`${letter(r, st)}<div class="row"><button type="button" class="pbtn go" data-act="again">새 운으로 다시 살아 보기</button><button type="button" class="pbtn" data-go="compare">다른 전략이었다면?</button></div>${pass(r)}` : h`<div class="mail1"><div class="mb">${mailbox(true)}<em class="new1" aria-hidden="true">1</em></div><div class="mt"><h3>${g.month}개월을 산 내가 편지를 보냈습니다</h3><p>이번 판의 장부에서 확인된 일만 적혀 있습니다. 창업 전날의 나에게 보내는 편지입니다.</p><button type="button" class="pbtn go" data-act="playmail" data-id="${r.id}">편지 열기</button></div></div>`}</div></section>`;
}

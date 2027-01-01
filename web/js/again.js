// AI에게 다시 물으면: 이번 주에 부른 이름을 그 AI가 지난 3주 동안에도 불렀는지 맞춰 본다. 센 값은 서버(market.py의 again)가 주고, 여기서는 이름표를 떼어 보인다
import { h, raw, int, tag } from './ui.js';
import { josa } from './fmt.js';
import { link } from './genrank.js';
import { page } from './places.js';
import { ask, crowd, noun, rare } from './seen.js';
import * as O from './order.js';
import { solve, digits } from './sheet.js';

// 자리마다 re = [이번 주에 부른 이름, 지난 3주에 없던 것, 4주 내내 부른 것, 측정 주, 내내 부른 이름, 처음 부른 이름, 비슷한 이름까지 묶어도 없던 것]
export function whole(seats) { // 물건을 모두 합친 값. 열 개가 안 되면 전체를 두고 말하지 않는다
  const L = (seats || []).filter(x => x.re), sum = k => L.reduce((a, x) => a + x.re[k], 0); return L.length < 10 ? null : { q: L.length, n: sum(0), fresh: sum(1), stay: sum(2), kin: sum(6) };
}
// AI들은 무엇에 모이나: 물건마다 나온 이름 가운데 한 곳만 부른 것, 답한 AI가 모두 부른 이름이 있는 물건 수, 모두 말한 조건이 있는 물건 수.
// 넷 넘게 답한 물건만 센다 (서버의 market.agree 와 같은 셈). nn = [서로 다른 이름 수, 가장 많이 겹친 이름을 부른 AI 수, 한 곳만 부른 이름 수]
export function meet(seats) {
  const L = (seats || []).filter(x => x.of >= 4 && x.nn?.length === 3 && x.needs?.length), add = i => L.reduce((a, x) => a + x.nn[i], 0), of = L.map(x => x.of);
  return L.length < 10 ? null : { q: L.length, name: L.filter(x => x.nn[1] === x.of).length, need: L.filter(x => x.needs[0][1] === x.of).length, all: add(0), alone: add(2), of: [Math.min(...of), Math.max(...of)], week: L.map(x => x.nw).sort().at(-1) };
}
export const share = (a, n) => { const p = a / n; return p >= 0.45 && p <= 0.55 ? '절반쯤' : `10개 중 ${Math.round(p * 10)}개`; };
export const pct = (a, n) => `${Math.round(a / n * 100)}%`;
const names = L => L.map(([n, ai], i) => h`${i ? ', ' : ''}<b>${n}</b> <small>${ai}</small>`);
const NEXT = ['지난 3주에도 부른 이름만 남기기', '4주 내내 부른 이름만 남기기', '처음부터 다시 보기'];

// 이름 하나가 네모 하나. 채운 것은 한 곳만 부른 이름
const COLS = 33, area = n => `M0 0h${COLS * 10}v${Math.floor(n / COLS) * 10}h-${COLS * 10}z${n % COLS ? `M0 ${Math.floor(n / COLS) * 10}h${n % COLS * 10}v10h-${n % COLS * 10}z` : ''}`;
const wall = (alone, all, say) => raw(`<svg class="wall" viewBox="0 0 ${COLS * 10} ${Math.ceil(all / COLS) * 10}" role="img" aria-label="${say}"><defs><pattern id="w0" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M1.5 1.5h7v7h-7z" fill="#cdeadb" stroke="#1d2b38"/></pattern><pattern id="w1" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0h10v10H0z" fill="#cdeadb"/><path d="M1 1h8v8H1z" fill="#1d2b38"/></pattern></defs><path d="${area(all)}" fill="url(#w0)"/><path d="${area(alone)}" fill="url(#w1)"/></svg>`);
// 답변 원문에서 찾은 조건. 물건 이름을 누르면 첫 화면이 그 물건으로 바뀐다. AI끼리 견준 이름은 까닭으로만, 접어서 둔다.
// 이름이 갈리지 않는 주에는 이름 이야기를 하지 않고, 함께 말한 조건이 드문 주에는 이 구역을 비운다
const FIRST = 6;
export const LOOSE = ['크기 선택', '밝기 조절', '갓 크기', '길이 선택', '작은 용기', '단백질 함량', '노트북 크기', '종이 두께']; // 찾는 말(shared/needs.json)이 숫자만으로도 걸릴 수 있는 조건. 이것만 있는 물건은 따로 센다
// 모두가 부른 이름이 없는 물건 가운데, 모두가 말한 조건은 있는 물건과 그중 숫자로 걸린 조건을 빼도 남는 물건
export function split(seats) {
  const L = (seats || []).filter(x => x.of >= 4 && x.nn?.length === 3 && x.needs?.length && x.nn[1] < x.of), all = x => x.needs.filter(n => n[1] === x.of);
  return { no: L.length, need: L.filter(x => all(x).length).length, firm: L.filter(x => all(x).some(n => !LOOSE.includes(n[0]))).length };
}
// 지금 고른 물건 하나로 먼저 보여 준다: 가장 많이 겹친 이름과, 함께 말한 조건. 이름도 모두 모인 물건이거나 모두 말한 조건이 없으면 쓰지 않는다
const row = (t, n, of, on) => h`<div class="${on ? 'on' : ''}"><dt>${t}</dt><dd><span class="six" aria-hidden="true">${Array.from({ length: of }, (_, i) => h`<b class="${i < n ? 'y' : ''}"></b>`)}</span>${of}곳 중 ${n}곳</dd></div>`;
const rerun = st => { const x = whole(st.seats); return x && x.fresh / x.n >= 0.4 ? h`이름은 다시 물으면 또 바뀝니다. 이번 주에 부른 이름 ${int(x.n)}번 중 <b>${int(x.fresh)}번(${pct(x.fresh, x.n)})</b>은 그 AI가 지난 3주에 안 부르던 이름입니다. ` : ''; }; // 같은 AI에게 다시 물었을 때
// 찾은 것의 첫머리: 찾는 횟수와 AI가 부른 이름 수를 맞댄다. 네모 하나가 이름 하나이고, 검은 네모는 한 달 검색 수만큼이다.
// 그런 물건이 절반보다 적은 주에는 이 말을 앞세우지 않고 조건 이야기를 제목으로 올린다
function lead3(st, s) {
  const { seat, o } = s || {}, c = crowd(st.seats); if (!seat || !c?.most) return ''; const r = rare(seat), v = O.hits(seat), it = noun(seat.text), week = O.said(seat.week), all = `검색 수가 잡힌 물건 ${c.q}개 중 <b>${c.n}개</b>`;
  const how = h`이름은 ${week} 주까지 4주 치 답변에서, 검색은 이 질문의 월 검색 수에서 왔습니다(${ask(seat, 'GenRank.com의 이 질문')}). <b>판매량이 아닙니다.</b>`;
  if (!r) return h`<h2 id="fact-t">물건 ${c.q}개 중 ${c.n}개는 찾는 횟수보다 AI가 부른 이름이 많습니다</h2><p>${seat.volume ? `이 ${josa(it, '은', '는')} 아닙니다. 한 달에 ${int(seat.volume)}번 찾고, AI가 부른 이름은 ${int(seat.found)}개입니다.` : `이 ${josa(it, '은', '는')} 검색 수가 잡히지 않아 세지 않았습니다. AI가 부른 이름은 ${int(seat.found)}개입니다.`} ${how}</p>`;
  return h`<h2 id="fact-t">${r[0]} ${r[1]}입니다</h2>
  <figure>${wall(seat.volume, seat.found, `AI가 부른 이름 ${int(seat.found)}개 가운데 한 달 검색 수만큼인 ${int(seat.volume)}개만 검게 칠한 그림`)}<figcaption>검은 네모 ${int(seat.volume)}개는 한 달 검색, 전체 ${int(seat.found)}개는 부른 이름입니다.</figcaption></figure>
  <p>${v >= o.n ? `석 달 동안 찾은 ${int(v)}번 중 ${int(o.n)}번은 내 것을 사야 ${int(o.n)}개가 나갑니다.` : `석 달 동안 찾은 ${int(v)}번이 모두 내 것을 사도 ${int(o.n)}개를 못 비웁니다.`} ${raw(all)}가 찾는 횟수보다 이름이 많았습니다. ${how}</p>`;
}
const placed = m => { const [lo, hi] = m.of; return lo === hi ? `${['네', '다섯', '여섯', '일곱', '여덟'][hi - 4] || hi} 곳` : `${lo}~${hi}곳`; }; // 답한 AI가 몇 곳인가
export function factHead(st) {
  const s = solve(st), seat = s?.seat, m = meet(st.seats); if (!m) return ''; const where = placed(m), apart = m.alone / m.all >= 0.6 && m.need >= m.name * 2, d = split(st.seats), told = apart && d.no >= 5 && d.need >= d.no * 0.6, every = d.need === d.no;
  const lead = lead3(st, s), H = t => lead ? h`<h3>${t}</h3>` : h`<h2 id="fact-t">${t}</h2>`; // 검색과 이름 수가 제목이고, AI끼리 모이는 조건은 그다음이다
  if (!told) return h`${lead}${H(`공급처에 먼저 물을 조건, 물건 ${m.q}개 중 ${m.need}개에서 찾았습니다`)}<p>GenRank.com이 잰 답변 원문을 물건마다 읽고, 답한 AI ${where}이 <b>모두 말한 조건</b>만 남겼습니다. 주문하기 전에 되는지 물어볼 만합니다.</p>`;
  const one = seat?.of >= 4 && seat.nn?.length === 3 && seat.needs?.length, same = one && seat.nn[1] === seat.of, top = one && seat.needs[0][0], had = one && seat.needs[0][1], full = one && had === seat.of, all = `AI ${where}이 이름은 하나로 못 모은 물건 ${d.no}개, 조건은 ${every ? `${d.no}개 모두에서` : `그중 ${d.need}개에서`} 모았습니다`;
  return h`${lead}${one ? h`${H(h`${lead ? '그런데 조건은 모입니다. ' : `${O.thing(seat.text)}, `}${same ? `${seat.of}곳이 모두 부른 이름이 있는 드문 물건입니다.` : `같은 이름을 부른 AI는 많아야 ${seat.nn[1]}곳,`} ${josa(top, '은', '는')} ${full ? `${seat.of}곳이 모두` : `${had}곳이`} 말했습니다`)}<dl class="sixes">${row('가장 많이 겹친 이름', seat.nn[1], seat.of)}${seat.needs.map(([t, n]) => row(t, n, seat.of, true))}</dl><p>` : h`${H(all)}<p>`}${lead ? '' : `${where}이 모두 부른 이름이 있는 물건은 ${m.q}개 중 ${m.name}개뿐입니다. `}${lead ? '' : rerun(st)}그래서 이름 대신 <b>${seat ? ask(seat, '함께 말한 조건') : '함께 말한 조건'}</b>을 공장에 묻습니다.</p>`;
}
export function fact(st) {
  const m = meet(st.seats); if (!m || m.need < m.q * 0.6) return ''; const apart = m.alone / m.all >= 0.6 && m.need >= m.name * 2, d = split(st.seats), told = apart && d.no >= 5 && d.need >= d.no * 0.6;
  const L = st.seats.filter(x => x.of >= 4 && x.nn?.length === 3 && x.needs?.[0]?.[1] === x.of).sort((a, b) => (b.volume || 0) - (a.volume || 0)).slice(0, FIRST);
  const every = d.need === d.no;
  return h`<section class="fact" id="fact" aria-labelledby="fact-t"><div class="fact-h" id="fact-h">${factHead(st)}</div>
  <details class="fold1 more1" data-keep="whyn" ${st.whyn ? 'open' : ''}><summary>다른 물건과 센 방법 보기</summary>
  ${told ? h`<p><b>AI ${placed(m)}이 이름은 하나로 못 모은 물건 ${d.no}개, 조건은 ${every ? `${d.no}개 모두에서` : `그중 ${d.need}개에서`} 모았습니다.</b> 조건 낱말은 저희가 답변을 읽고 골랐습니다. 숫자만으로도 걸리는 낱말을 빼면 ${d.no}개 중 ${d.firm}개입니다. 더 팔린다는 뜻은 아닙니다.</p>` : ''}
  ${rerun(st) ? h`<p>${rerun(st)}</p>` : ''}
  <div class="fact-l"><h3>물건을 누르면 그 물건으로 다시 계산합니다</h3><ul>${L.map(x => h`<li><button type="button" class="ln" data-act="askpick" data-id="${x.slug}">${O.thing(x.text)}</button><span>${x.needs.filter(n => n[1] === x.of).map(n => n[0]).join(', ')}</span><a class="ln" href="${link('ko', 'q', x.slug)}" target="_blank" rel="noopener" aria-label="${O.thing(x.text)} 답변 원본">원본</a></li>`)}</ul><a class="ln" href="${page('supplier-questions')}">물건 ${m.q}개의 조건 모두 보기</a></div>
  <div class="fact-n">${apart ? h`<h3>왜 유명한 이름을 달라고 하지 않나요?</h3><div class="why1"><p>같은 답변에서 나온 이름 ${int(m.all)}가지 가운데 <b>${int(m.alone)}가지(${pct(m.alone, m.all)})</b>는 한 곳만 불렀습니다. 모두가 부른 이름이 있는 물건은 ${m.q}개 중 ${m.name}개뿐입니다.</p><figure>${wall(m.alone, m.all, `이름 ${m.all}가지 가운데 ${m.alone}가지는 AI 한 곳만 불렀습니다`)}<figcaption>검은 네모는 한 곳만 부른 이름입니다.</figcaption></figure></div>` : ''}
  <p class="small1">${O.said(m.week)} 주까지의 답변을 Launch Lab이 셌습니다. ${told ? `이름까지 모인 물건을 더하면 ${m.q}개 중 ${m.need}개입니다. ` : ''}${told ? '' : '많이 말한 조건을 갖추면 추천되거나 더 팔린다는 뜻은 아닙니다. '}<a href="${page('supplier-questions')}">센 방법</a></p></div></details></section>`;
}

export function again(st) {
  const s = solve(st), re = s?.seat.re; if (!re) return h`<div id="again"></div>`; const { seat } = s, [n, fresh, stay, week, kept, gone] = re, k = st.peel?.ask === seat.slug ? st.peel.k : 0, left = [n, n - fresh, stay][k], all = whole(st.seats);
  const kind = Array.from({ length: n }, (_, i) => i < stay ? 2 : i < n - fresh ? 1 : 0), mix = kind.map((v, i) => [v, (i * 37 + 11) % 101, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
  const say = k === 0 ? h`이번 주 AI 답변에 나온 이름입니다. 같은 이름도 AI마다 따로 셉니다. 지난 3주에도 불렀던 이름은 몇 개일까요?`
    : k === 1 ? fresh ? h`<b>${fresh}개가 떨어졌습니다.</b> 그 AI가 지난 3주 동안 한 번도 부르지 않은 이름입니다. ${gone.length ? h`예: ${names(gone)}` : ''}` : h`<b>하나도 떨어지지 않았습니다.</b> 모두 지난 3주에도 한 번은 부른 이름입니다.`
    : stay ? h`<b>${stay}개만 남았습니다.</b> 4주 내내 부른 이름: ${names(kept)}${stay > kept.length ? h` 등` : ''}` : h`<b>하나도 남지 않았습니다.</b> 이 질문에는 4주 내내 부른 이름이 없습니다.`;
  return h`<section class="ag" id="again" aria-labelledby="again-t"><div class="ag-h"><h2 id="again-t">${all ? h`AI가 이번 주에 부른 이름, <em>${share(all.fresh, all.n)}</em>${josa(share(all.fresh, all.n), '은', '는').slice(share(all.fresh, all.n).length)} 지난 3주에 안 부르던 이름입니다` : h`AI가 부른 ${n}번 중 <em>${fresh}번</em>은 그 AI가 지난 3주에 안 부르던 이름입니다`}</h2>
  <p>${all ? h`같은 AI의 4주 답변을 물건 ${all.q}개에서 맞춰 보니, 이름 ${int(all.n)}번 중 <b>${int(all.fresh)}번(${pct(all.fresh, all.n)})</b>은 그 AI가 지난 3주에 부르지 않은 이름이고, 4주 내내 부른 이름은 ${int(all.stay)}번(${pct(all.stay, all.n)})뿐입니다. ` : ''}오늘 AI가 부른 이름을 따라 주문하면, 물건이 도착할 때는 부르지 않는 이름일 수 있습니다. 그래서 한 번 묻고 끝내지 않고 매주 다시 잰 값을 봅니다.</p></div>
  <details class="fold2" data-keep="agn" ${st.agn ? 'open' : ''}><summary>${O.thing(seat.text)}, 이름표 ${n}개를 직접 떼어 보기</summary><div class="ag-b"><p class="ag-q">${tag('real')} "${seat.text}"</p><div class="ag-n" aria-live="polite">${digits(left)}<span>${['개 불렀습니다', '개는 전에도 불렀습니다', '개는 4주 내내 불렀습니다'][k]}</span></div>
  <div class="tgs" aria-hidden="true">${mix.map(v => h`<i class="${v >= k ? '' : 'off'}"></i>`)}</div><p class="ag-s">${say}</p><button type="button" class="pbtn" data-act="peel">${NEXT[k]}</button></div>
  <p class="tiny sub">${O.said(week)} 주까지 4주, AI마다 한 주에 한 번씩 물은 답입니다. 젠랭크 질문 페이지에는 합친 횟수와 이번 주 답변이 따로 있어, 둘을 이름마다 이어 센 것은 Launch Lab입니다 ${tag('calc')}. ${all ? `비슷해 보이는 이름을 모두 같은 것으로 쳐도 ${pct(all.kin, all.n)}입니다. ` : ''}</p><p class="lns"><a class="ln" href="${page(`questions/${seat.slug}`)}">이 물건 페이지</a><a class="ln" href="${page('ask-again')}">물건별로 모두 보기</a><a class="ln" href="${link('ko', 'q', seat.slug)}" target="_blank" rel="noopener">답변 원본</a></p></details></section>`;
}

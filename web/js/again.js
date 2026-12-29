// AI에게 다시 물으면: 이번 주에 부른 이름을 그 AI가 지난 3주 동안에도 불렀는지 맞춰 본다. 센 값은 서버(market.py의 again)가 주고, 여기서는 이름표를 떼어 보인다
import { h, raw, int, tag } from './ui.js';
import { josa } from './fmt.js';
import { link } from './genrank.js';
import { page } from './places.js';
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
const row24 = (t, a, n) => h`<li><span>${t}</span><i aria-hidden="true">${Array.from({ length: n }, (_, i) => i < a ? h`<i class="on"></i>` : h`<i></i>`)}</i><b>${n}개 중 ${a}개</b></li>`;
export const share = (a, n) => { const p = a / n; return p >= 0.45 && p <= 0.55 ? '절반쯤' : `10개 중 ${Math.round(p * 10)}개`; };
export const pct = (a, n) => `${Math.round(a / n * 100)}%`;
const part = p => p >= 0.72 && p <= 0.78 ? '넷\u00a0중\u00a0셋' : p >= 0.64 && p < 0.7 ? '셋\u00a0중\u00a0둘' : share(p * 100, 100);
const names = L => L.map(([n, ai], i) => h`${i ? ', ' : ''}<b>${n}</b> <small>${ai}</small>`);
const NEXT = ['지난 3주에도 부른 이름만 남기기', '4주 내내 부른 이름만 남기기', '처음부터 다시 보기'];

// 이름 하나가 네모 하나. 채운 것은 한 곳만 부른 이름
const COLS = 33, area = n => `M0 0h${COLS * 10}v${Math.floor(n / COLS) * 10}h-${COLS * 10}z${n % COLS ? `M0 ${Math.floor(n / COLS) * 10}h${n % COLS * 10}v10h-${n % COLS * 10}z` : ''}`;
const wall = (alone, all) => raw(`<svg class="wall" viewBox="0 0 ${COLS * 10} ${Math.ceil(all / COLS) * 10}" role="img" aria-label="이름 ${all}가지 가운데 ${alone}가지는 AI 한 곳만 불렀습니다"><defs><pattern id="w0" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M1.5 1.5h7v7h-7z" fill="#cdeadb" stroke="#1d2b38"/></pattern><pattern id="w1" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 0h10v10H0z" fill="#cdeadb"/><path d="M1 1h8v8H1z" fill="#1d2b38"/></pattern></defs><path d="${area(all)}" fill="url(#w0)"/><path d="${area(alone)}" fill="url(#w1)"/></svg>`);
// 젠랭크의 답변 원문을 물건마다 견주어야 보이는 것. 이름이 갈리지 않는 주에는 이 말을 하지 않는다
export function fact(st) {
  const m = meet(st.seats); if (!m || m.alone / m.all < 0.6 || m.need < m.name * 2) return ''; const [lo, hi] = m.of, where = lo === hi ? `${['네', '다섯', '여섯', '일곱', '여덟'][hi - 4] || hi} 곳` : `${lo}~${hi}곳`, how = part(m.alone / m.all);
  return h`<section class="fact" id="fact" aria-labelledby="fact-t"><div><h2 id="fact-t">AI ${where}이 추천한 이름, ${how}${josa(how, '은', '는').slice(how.length)} 한 곳만 불렀습니다</h2><p>물건 ${m.q}개를 AI 서비스 ${where}에 똑같이 물었습니다. 나온 이름 ${int(m.all)}가지 가운데 <b>${int(m.alone)}가지(${pct(m.alone, m.all)})</b>는 나머지 AI가 부르지 않았습니다. AI 한 곳에만 물어보고 따라 주문하면, 다른 AI를 쓰는 손님은 못 들어 본 이름일 수 있습니다.</p></div>
  <figure>${wall(m.alone, m.all)}<figcaption>네모 하나가 이름 하나. 검은 네모는 한 곳만 부른 이름입니다.</figcaption></figure>
  <div class="fact-n"><h3>조건은 달랐습니다</h3><ul class="prf">${row24('모두 부른 이름이 있는 물건', m.name, m.q)}${row24('모두 말한 조건이 있는 물건', m.need, m.q)}</ul><p>그래서 답장에는 유명한 이름을 닮은 물건을 달라고 하지 않고, 함께 말한 조건이 되는지를 묻습니다.</p>
  <p class="small1">${O.said(m.week)} 주까지 GenRank.com이 잰 답변 원문을 Launch Lab이 셌습니다. 젠랭크 화면에는 없는 값입니다. 이름은 물건마다 따로 셌고 같은 회사로 보이면 하나로 묶었습니다. 조건은 이름보다 넓은 말이라 겹치기 쉽습니다. <a href="${page('supplier-questions')}">물건별 조건표와 센 방법</a></p></div></section>`;
}

export function again(st) {
  const s = solve(st), re = s?.seat.re; if (!re) return h`<div id="again"></div>`; const { seat } = s, [n, fresh, stay, week, kept, gone] = re, k = st.peel?.ask === seat.slug ? st.peel.k : 0, left = [n, n - fresh, stay][k], all = whole(st.seats);
  const kind = Array.from({ length: n }, (_, i) => i < stay ? 2 : i < n - fresh ? 1 : 0), mix = kind.map((v, i) => [v, (i * 37 + 11) % 101, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]);
  const say = k === 0 ? h`이번 주 AI 답변에 나온 이름입니다. 같은 이름도 AI마다 따로 셉니다. 지난 3주에도 불렀던 이름은 몇 개일까요?`
    : k === 1 ? fresh ? h`<b>${fresh}개가 떨어졌습니다.</b> 그 AI가 지난 3주 동안 한 번도 부르지 않은 이름입니다. ${gone.length ? h`예: ${names(gone)}` : ''}` : h`<b>하나도 떨어지지 않았습니다.</b> 모두 지난 3주에도 한 번은 부른 이름입니다.`
    : stay ? h`<b>${stay}개만 남았습니다.</b> 4주 내내 부른 이름: ${names(kept)}${stay > kept.length ? h` 등` : ''}` : h`<b>하나도 남지 않았습니다.</b> 이 질문에는 4주 내내 부른 이름이 없습니다.`;
  return h`<section class="ag" id="again" aria-labelledby="again-t"><div class="ag-h"><h2 id="again-t">${all ? h`AI가 이번 주에 부른 이름, <em>${share(all.fresh, all.n)}</em>${josa(share(all.fresh, all.n), '은', '는').slice(share(all.fresh, all.n).length)} 지난 3주에 안 부르던 이름입니다` : h`이번 주에 부른 이름 ${n}개 중 <em>${fresh}개</em>는 지난 3주에 안 부르던 이름입니다`}</h2>
  <p>${all ? h`같은 AI의 4주 답변을 물건 ${all.q}개에서 맞춰 보니, 이름 ${int(all.n)}번 중 <b>${int(all.fresh)}번(${pct(all.fresh, all.n)})</b>은 그 AI가 지난 3주에 부르지 않은 이름이고, 4주 내내 부른 이름은 ${int(all.stay)}번(${pct(all.stay, all.n)})뿐입니다. ` : ''}오늘 AI가 부른 이름을 따라 주문하면, 물건이 도착할 때는 부르지 않는 이름일 수 있습니다.</p></div>
  <div class="ag-b"><p class="ag-q">${tag('real')} "${seat.text}"</p><div class="ag-n" aria-live="polite">${digits(left)}<span>${['개 불렀습니다', '개는 전에도 불렀습니다', '개는 4주 내내 불렀습니다'][k]}</span></div>
  <div class="tgs" aria-hidden="true">${mix.map(v => h`<i class="${v >= k ? '' : 'off'}"></i>`)}</div><p class="ag-s">${say}</p><button type="button" class="pbtn" data-act="peel">${NEXT[k]}</button></div>
  <p class="tiny sub">${O.said(week)} 주까지 4주, AI마다 한 주에 한 번씩 물은 답입니다. 젠랭크 질문 페이지에는 합친 횟수와 이번 주 답변이 따로 있어, 둘을 이름마다 이어 센 것은 Launch Lab입니다 ${tag('calc')}. ${all ? `비슷해 보이는 이름을 모두 같은 것으로 쳐도 ${pct(all.kin, all.n)}입니다. ` : ''}<a href="${page(`questions/${seat.slug}`)}">이 물건 페이지</a> <a href="${page('ask-again')}">물건별로 모두 보기</a> <a class="src" href="${link('ko', 'q', seat.slug)}" target="_blank" rel="noopener">답변 원본</a></p></section>`;
}

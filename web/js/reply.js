// 첫 화면의 세 장면. 밤 11:40에 공장에서 "몇 개 보낼까요?"가 오고, 답하려는 순간 2년 뒤의 내가 말리고, 고친 답을 보낸다.
// 수량과 돈은 계산서(sheet.js solve)가 센 값을 그대로 쓴다. 여기서는 새로 계산하지 않는다.
import { h, raw, won, int } from './ui.js';
import { josa } from './fmt.js';
import { ask, cat, rare } from './seen.js';
import { page } from './places.js';
import { personSvg } from './pixel.js';
import { ANIMALS } from './animals.js';
import { duskSvg, nightSvg } from './night.js';
import { friends, goalOf, solve, refSay } from './sheet.js';
import { pile } from './pile.js';
import { asking, noted, risk, wantOf, wondered } from './pour.js';
import * as O from './order.js';

const pic = s => raw(String(s));
const COUNT = ['', '한', '두', '세', '네', '다섯', '여섯', '일곱', '여덟'], said = n => COUNT[n] || int(n);
const spend = o => (o.ads ? '물건값과 광고비' : '물건값'); // 석 달 돈에서 뺀 것. 광고비도 뺐으면 광고비까지 말한다
const money = r => `${r.money < 0 ? '-' : r.money > 0 ? '+' : ''}${won(Math.abs(r.money))}`;

// 지금 적은 수량을 어떻게 볼 것인가
//   loss 팔수록 손해, thin 다섯 개도 어려움, short 다 팔아도 돈이 빔, ok 권하는 수량 이하, tight 조금 남아도 돈은 더 남음, over 남고 돈도 줄어듦
export function plan(st) {
  const s = solve(st); if (!s) return null; const { o, a } = s, pal = friends(st, s), goal = goalOf(st, s), b = a.row(Math.max(1, goal)), m = a.mine; // goal: 계산이 권하는 수 + 친구가 산다는 수
  const kind = a.loss ? 'loss' : a.best < 5 ? 'thin' : b.money < 0 ? 'short' : o.n <= goal ? 'ok' : m.money >= b.money ? 'tight' : 'over';
  const firm = st.firm === `${o.ask}|${o.n}`, open = ['loss', 'thin', 'short'].includes(kind);
  return { ...s, b, m, kind, open, pal, goal, say: kind === 'over' && !firm ? goal : o.n }; // say: 셋째 장면에서 보낼 수량
}

// ---- 첫째 장면: 밤 11:40. 답을 보내기도 전에, 석 달 뒤 안 팔릴 물건이 내 가게를 파묻고 있다
export const heap = st => { const p = plan(st); return p ? pile('eve', p.m.left, p.seat, O.thing(p.seat.text)) : ''; };
// 돈만 보면 더 시키는 편이 나을 때: 권하는 수량보다 돈이 더 남는 수량이 있으면 숨기지 않고 적는다
export function peak({ o, a, b }) {
  if (a.loss || a.best < 5) return null; let top = b; for (let n = a.best + 5; n <= Math.min(o.n, a.best * 6); n += 5) { const r = a.row(n); if (r.money > top.money) top = r; }
  return top.money > b.money * 1.1 ? top : null;
}
export const night = (st, title, text) => h`<div class="n1-h">${raw(nightSvg())}${title}${text}${heap(st)}${st.fix ? h`<p class="fixd">고정 조건 (시드 ${st.fix.seed}, ${st.seats?.[0]?.week || st.seats?.[0]?.fw} 주 측정값)</p>` : ''}</div>`;
export const ring = () => h`<div class="msg">${pic(personSvg('maker', '', { prop: false }))}<p><span>박 공장장, 밤 11:40</span>사장님, 내일 첫 물건 몇 개 보낼까요?</p></div>`;
// 석 달 동안 이 질문을 찾은 횟수와 내 재고를 나란히. 검색 수는 판매량이 아니므로 계산에서 수량을 자르는 데 쓰지 않고, 견주어 보이기만 한다
const seek = (o, seat) => { const v = O.hits(seat); return h`<div class="seek"><span>석 달 검색 <b>${v ? `${int(v)}번` : '자료 없음'}</b></span><span>내 재고 <b>${int(o.n)}개</b></span>${v ? h`<i aria-hidden="true"><b style="width:${(v / (v + o.n) * 100).toFixed(1)}%"></b></i>` : ''}</div>`; };
const seekSay = seat => `${seat.volume ? '석 달 검색은 이 질문의 월 검색에 3을 곱한 값이며 판매량이 아닙니다. ' : '이 질문은 검색 수가 잡히지 않았습니다. '}글이나 소개로 오는 손님도 있다고 보고 계산합니다(가정).`;
// 더미 바로 아래: 이대로 주문하면 몇 개가 남는지와, 색을 채운 단추 하나. 값을 바꿀 때마다 바로 바뀐다
export function quick(st) {
  const p = plan(st); if (!p) return ''; const { o, seat, a, m, kind } = p, loss = kind === 'loss';
  return h`<p class="for1">${josa(`${O.thing(seat.text)} ${int(o.n)}개`, '을', '를')} 주문하면</p>
  <p class="now1">${loss ? h`<strong>한 개 팔 때마다 ${won(-a.margin)} 손해</strong>` : m.left ? h`<span>석 달 뒤 창고에</span> <b>${int(m.left)}</b> <span>개 남음</span>` : h`<strong>석 달 안에 ${int(o.n)}개 다 나감</strong>`}</p>
  <div class="go1">${m.left && !loss ? h`<button type="button" class="cta" data-act="pour">친구 폰에 ${int(m.left)}개 쏟기</button><p>친구가 살 것만 남기고 돌려줍니다. 혼자도 됩니다.</p>` : h`<p>${loss ? `수수료, 세금, 배송비까지 내려면 ${won(a.floor)}에는 팔아야 합니다. 아래에서 파는 값을 바꿔 보세요.` : '친구 폰에 쏟을 재고가 없습니다. 아래에서 그대로 답장하면 됩니다.'}</p>`}</div>`;
}
// 단추 바로 아래의 초록 칸: GenRank가 잰 것 세 줄. 잰 값이 없는 줄은 적지 않는다
export function seen(st) {
  const p = plan(st), fw = p?.seat.fw || p?.seat.week; if (!fw) return ''; const { o, seat } = p, r = rare(seat), v = O.hits(seat), [n, all, before] = seat.shift || [], last = before && O.days(before, fw) === 7 ? '지난주' : before && `${O.said(before)} 주`, late = !st.ssr && O.late(fw);
  const one = r ? h`${r[0]} <b>${r[1]}</b>입니다.` : v >= o.n ? h`석 달 동안 찾은 ${int(v)}번 중 <b>${int(o.n)}번</b>은 내 것을 사야 다 나갑니다.` : v ? h`석 달 동안 찾은 ${int(v)}번이 모두 내 것을 사도 <b>${int(o.n)}개</b>를 못 비웁니다.` : '';
  return h`<p><b>GenRank가 ${O.said(fw)} 주에 잰 것</b></p>${one ? h`<p>${one} ${ask(seat, '이 질문의 답변')}${seat.week !== fw ? ` (${O.said(seat.week)} 주)` : ''}</p>` : ''}
  ${all ? h`<p>${n ? h`${last}와 견주어 ${seat.cat} 상위 이름 ${int(all)}개 중 <b>${int(n)}개</b>의 순위가 바뀌었습니다.` : `${seat.cat} 상위 이름 ${int(all)}개의 순위는 ${last}와 같습니다.`} ${cat(seat, '분야 순위')}</p>` : ''}
  <p>${late ? h`${O.said(late)} 주 측정을 기다리는 중입니다. 지금은 ${O.said(fw)} 주 값입니다.` : '일요일마다 새로 잽니다.'} <a href="${page('sunday.ics')}">달력에 넣기</a></p>`;
}
// 물건과 수량 칸 아래: 답장 단추와, 그 수가 나온 까닭
export function below(st) {
  const p = plan(st); if (!p) return ''; const { o, seat, m, kind } = p, asked = noted(st.poll, seat, O.said), ask1 = wondered(st.poll, seat);
  return h`<button type="button" class="${m.left && kind !== 'loss' ? 'line2' : 'cta'}" data-act="waitup">이대로 답장하기</button>
  ${seek(o, seat)}${kind === 'loss' ? '' : h`<p>${m.left ? `석 달 뒤 ${int(m.left)}개가 남고, ` : ''}${josa(spend(o), '을', '를')} 빼면 <b>${josa(won(Math.abs(m.money)), '이', '가')} ${m.money < 0 ? '빕니다' : '남습니다'}</b>.</p>`}
  <div class="nx">${asked ? h`<p><b>${asked}${risk(st.poll, seat) ? ` ${risk(st.poll, seat)}` : ''}</b> 산다는 말이고 실제 판매는 아닙니다.${ask1 ? ` ${ask1} 공장에 물어보세요.` : ''}</p>` : ''}${seat.needs?.length ? h`<p>공장에 먼저 물을 것: <b>${asking(st.poll, seat).needs.map(x => x[0]).join(', ')}</b> (${ask(seat, `AI들의 ${O.said(seat.nw)} 주 답변`)})</p><p>공장 답을 받았다면 <button type="button" class="ln" data-act="paste">붙여 넣기</button></p>` : ''}<p>상자가 내 방에 들어갈까요? <button type="button" class="ln" data-act="room">내 방에 쌓아 보기</button></p></div><button type="button" class="ln peek" data-act="sheetup">계산서부터 보기</button>
  <p class="small1">${seekSay(seat)} 100번 돌린 가운데 값, ${refSay(st)}. 측정값: ${ask(seat, '이 질문')}의 월 검색${seat.volume ? ` ${int(seat.volume)}번` : ' 자료 없음'}${seat.field.length ? h`, ${cat(seat, `${seat.cat} 분야`)}의 추천 횟수` : ''}.</p>`;
}

// ---- 둘째 장면: 노을 속 2년 뒤의 내가 끼어든다. 더미는 바로 앞에서 봤으므로 다시 그리지 않고, 두 수량의 돈만 크게 견준다
const WORD = {
  over: p => ['잠깐,', '아직 보내지 마.', p.first ? h`${int(p.first.n)}개에서 ${int(p.o.n)}개로 바꿨네. 그래도 석 달 뒤, ${int(p.m.left)}개가 아직 여기 있어.` : h`나도 그날 밤 ${int(p.o.n)}개라고 답했어. 석 달 뒤, ${int(p.m.left)}개가 아직 여기 있어.`],
  tight: p => [...(!p.m.left ? ['괜찮아.', '남을 수도 있어.'] : p.m.left * 3 <= p.o.n ? ['괜찮아.', '조금 남을 거야.'] : ['돈은 남는데,', '물건도 많이 남아.']), h`석 달 안에 다 나간 건 100번 중 ${Math.round(p.m.soon * 100)}번이야. 다 나가는 게 먼저면 ${int(p.goal)}개야.`],
  ok: p => ['그래,', '그렇게 보내.', h`${p.pal && p.o.n > p.a.best ? `계산이 권하는 ${int(p.a.best)}개에 친구가 산다는 ${int(p.o.n - p.a.best)}개를 더했네. ` : ''}${p.first?.left ? `${int(p.first.n)}개라고 답했으면 ${int(p.first.left)}개가 남았을 거야. ` : ''}${int(p.o.n)}개는 석 달 안에 100번 중 ${Math.round(p.m.soon * 100)}번 다 나갔어.${p.o.n < p.a.best ? ` ${int(p.a.best)}개까지는 100번 중 80번 이상 다 나갔어.` : ''}`],
  loss: p => ['잠깐,', '아직 보내지 마.', h`${won(p.o.price)}에 팔았더니 하나 나갈 때마다 ${won(-p.a.margin)}씩 잃었어. 수량을 줄여도 그대로야.`],
  thin: () => ['잠깐,', '쌓아 두지 마.', h`100번 중 20번은 석 달에 다섯 개도 못 팔았어. 파는 값이나 물건을 다시 골라.`],
  short: p => ['잠깐,', '돈이 비어.', h`${int(p.b.n)}개를 다 팔아도 ${won(-p.b.money)}이 모자랐어.${p.o.ads ? ` 석 달 광고비가 ${won(p.o.ads * O.SOON)}이었어.` : ''}`],
};
const reason = p => { const t = peak(p), f = r => `100번 중 ${Math.round(r.soon * 100)}번`; return h`<p class="whyn"><b>왜 ${int(p.b.n)}개일까?</b> 돈만 보면 ${int(t.n)}개가 더 남아(${money(t)}). 그런데 석 달 안에 다 나간 건 ${f(t)}뿐이고, ${int(p.b.n)}개는 ${f(p.b)}이야. 첫 주문이라 안 남는 쪽을 골랐어.</p>`; };
// 권하는 수량이 검색보다 많으면 그 까닭과, 덜 시킬 때를 말한다
const sought = ({ o, seat, a, kind }) => {
  const v = O.hits(seat); if (kind === 'loss' || kind === 'thin' || !v) return ''; const more = a.best > v;
  return more ? h`<p class="whyn"><b>이 질문을 찾는 건 석 달에 ${int(v)}번뿐이야.</b> ${int(a.best)}개는 글을 쓰고 아는 사람에게 소개해서 오는 손님까지 넣은 수야. 그럴 자신이 없으면 ${int(v)}개보다 적게 시켜.</p>` : '';
};
export function wait(st) {
  const p = plan(st); if (!p) return ''; const { o, seat, a, b, m, kind } = p, was = st.first; p.first = was?.ask === o.ask && was.n !== o.n ? a.row(was.n) : null; // 더미 위에서 바꾸기 전에 적었던 수량
  const [one, two, why] = WORD[kind](p), [y, mon] = O.today().split('-'), code = st.me?.code && ANIMALS[st.me.code] ? st.me.code : 'TCW';
  const rows = kind === 'loss' ? [] : kind === 'thin' ? [m] : p.first && ['ok', 'tight'].includes(kind) ? [p.first, m] : o.n === b.n ? [m] : [m, b];
  const again = h`<button type="button" class="ln" data-act="toqty">수량 다시 고르기</button>`, send = (n, t) => h`<button type="button" class="cta" data-act="agree" data-id="${n}">${t}</button>`;
  const act = kind === 'over' ? h`${send(p.goal, `${int(p.goal)}개로 바꿔서 답장하기`)}<button type="button" class="ln" data-act="agree" data-id="${o.n}">그래도 ${int(o.n)}개로 답장하기</button>`
    : kind === 'tight' ? h`${send(o.n, `${int(o.n)}개로 답장하기`)}<button type="button" class="ln" data-act="agree" data-id="${p.goal}">${int(p.goal)}개로 줄여서 답장하기</button>`
    : kind === 'ok' ? h`${send(o.n, `${int(o.n)}개로 답장하기`)}${again}`
    : h`${kind === 'loss' ? h`<button type="button" class="cta" data-act="setprice" data-id="${a.floor}">파는 값을 ${won(a.floor)}으로 올리기</button>${again}`
    : kind === 'short' && o.ads ? h`<button type="button" class="cta" data-act="setads" data-id="0">광고 없이 다시 계산하기</button>${again}` : h`<button type="button" class="cta" data-act="toqty">값을 다시 고르기</button>`}<button type="button" class="ln" data-act="askfirst">수량은 미루고 조건부터 묻기</button>`;
  return h`<div class="y1-h"><p class="sender"><b>2년 뒤의 나</b> ${st.ssr ? '아직 오지 않은 밤' : `${+y + 2}년 ${+mon}월`}에서 보냄</p><h2 id="wait-t">${one}<br>${two}</h2><p class="why2">${why}</p></div>
  <div class="dusk">${raw(duskSvg())}${pic(personSvg(code, `2년 뒤의 나, ${ANIMALS[code].name}`))}</div>
  <div class="y1-b">${rows.length ? h`<dl class="two">${rows.map(r => h`<div><dt>${int(r.n)}개면 ${r.left ? `${int(r.left)}개 남고` : '다 나가고'}</dt><dd>${money(r)}</dd></div>`)}</dl>` : ''}<button type="button" class="line2" data-act="room">도착하는 날 ${int(o.n)}개, 내 방에 쌓아 보기</button>${sought(p)}${kind === 'over' && peak(p) ? reason(p) : ''}<div class="acts">${act}<button type="button" class="ln" data-act="tomail">24개월 이야기를 편지로 받기</button></div>
  <p class="small1">실제 판매를 보장하지 않습니다. ${rows.length ? `돈은 석 달 동안 판 돈에서 수수료, 세금, 배송비와 ${josa(spend(o), '을', '를')} 뺀 값입니다. 24개월 뒤 통장은 편지에서 따로 셉니다. ` : ''}${ask(seat, '이 질문')}의 검색 수와 ${cat(seat, `${seat.cat} 분야`)}의 추천 횟수는 GenRank.com이 ${O.said(seat.fw || seat.week)} 주까지 잰 값입니다.</p></div>`;
}

// ---- 셋째 장면: 보낼 답장과, 왜 그 조건을 묻는지
export function reply(st) {
  const p = plan(st); if (!p) return ''; const { o, open, say } = p, seat = asking(st.poll, p.seat), want = wantOf(st.poll, p.seat) >= 0 && (st.poll.asked ? '친구가 꼽은 조건' : '내가 꼽은 조건'), L = seat.needs || [], n = L.length, name = O.thing(seat.text), least = n && Math.min(...L.map(x => x[1])), most = seat.nn?.[1], now = O.today();
  return h`<div class="n2-l"><p class="clock"><span>박 공장장</span> 밤 11:42</p>
  <div class="mymsg"><h2 id="said-t">${open ? '수량은 내일 정할게요.' : `${int(say)}개요.`}</h2>${n ? h`<p>그 전에 ${said(n)} 가지만 확인할게요.</p><ol>${L.map((x, i) => h`<li>${x[2]}${want && !i ? h` <small>${want}</small>` : ''}</li>`)}</ol>` : h`<p>그 전에 한 개 값, 최소 수량, 받는 날, 불량 교환을 알려 주세요.</p>`}</div>
  <button type="button" class="cta" data-act="copyreply" data-id="${open ? o.n : say}">답장 복사하기</button><p class="small1">최소 수량, 받는 날, 불량 교환까지 질문 ${4 + n}개를 공급처에 그대로 보낼 글로 복사합니다.</p>
  <button type="button" class="line2" data-act="orderplay">이 주문으로 24개월 버텨 보기</button></div>
  ${n ? h`<div class="n2-r"><h3>왜 이 ${said(n)} 가지를 물을까요?</h3>${wondered(st.poll, p.seat) ? h`<p><b>${wondered(st.poll, p.seat)}</b></p>` : ''}<p>${most < seat.of ? h`${said(seat.of)} 곳이 모두 부른 ${josa(name, '은', '는')} 없었어요. 그런데 ` : ''}<b>이 ${said(n)} 가지는 ${least === seat.of ? `${said(seat.of)} 곳이 모두` : `${said(least)} 곳 이상이 함께`} 말했어요.</b></p>
  <p class="small1">AI ${seat.of}곳 가운데 ${L.map(([t, c]) => `${t} ${c}곳`).join(', ')}. ${O.said(seat.nw)} 주 답변을 Launch Lab이 셌습니다. 많이 말한 조건이 더 팔린다는 뜻은 아닙니다. 출처: ${ask(seat, 'GenRank.com의 이 질문 답변')}</p></div>` : ''}
  <div class="next3"><h3>다음에 다시 열 때</h3><ol>${n ? h`<li><b>공장 답이 오면</b><span>받은 설명을 붙여 넣으면 빠진 조건을 찾습니다.</span><button type="button" class="ln" data-act="paste">붙여 넣기</button></li>` : ''}
  <li><b>${st.ssr ? '다음' : O.said(O.sunday(now))} 일요일</b><span>이 물건에서 달라진 것을 맨 위에 적어 둡니다.</span><a class="ln" href="${page('sunday.ics')}">달력에 넣기</a></li>
  <li><b>${st.ssr ? '한 달 뒤' : O.said(O.plus(now, 30))}</b><span>한 달 동안 팔린 수를 적으면 다시 주문할 날을 계산합니다.</span><button type="button" class="ln" data-act="keeporder">계산서 저장하기</button></li></ol></div>`;
}

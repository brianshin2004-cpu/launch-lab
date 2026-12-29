// 첫 주문 계산서: jsc -m tests/order.test.js
const none = () => {}; globalThis.document = { addEventListener: none, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener = none; globalThis.innerWidth = 1200; globalThis.navigator = {}; globalThis.matchMedia = () => ({ matches: false, addEventListener: none }); globalThis.location = { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const O = await import('../web/js/order.js'), V = await import('../web/js/screens.js'), H = await import('../web/js/sheet.js');
let n = 0, bad = 0; const ok = (t, x, more = '') => { n++; if (!x) { bad++; print('실패:', t, more); } };
const ask = (slug, text, volume, a = 6) => ({ slug, text, volume, week: '2026-12-27', top: [['<b>가</b>', 'b-1', a, 24], ['나', 'b-2', 2, 24]] });
const cats = [{ key: 'products-home-lighting', name: '조명', hard: 0.24, types: [['shopping', 0.4], ['portal', 0.3]], field: [['가', 18, 192], ['나', 12, 192]], asks: [ask('q1', '침실 무드등 괜찮은 거 추천해 줘', 226), ask('q2', '식탁 조명 추천해 줘', 0, 20)] }, { key: 'products-food-snacks', name: '과자', hard: 0.21, types: [['shopping', 0.4]], field: [['다', 24, 192]], asks: [ask('q3', '사무실 간식으로 인기 있는 과자 추천해 줘', 28, 22)] }];
const seats = O.seatsOf(cats), s = seats[0], o = O.fresh(s), a = O.answer(o, s);

for (const [t, w] of [['침실 무드등 괜찮은 거 추천해 줘', '침실 무드등'], ['거실 러그 예쁜 브랜드 추천해 줘', '거실 러그'], ['가성비 좋은 T5 LED 간접조명 뭐 있어?', '가성비 좋은 T5 LED 간접조명'], ['가장 좋은 노트와 다이어리는?', '가장 좋은 노트와 다이어리'], ['추천해 줘', '추천해 줘']]) ok('물건 이름 ' + t, O.thing(t) === w, O.thing(t));
ok('질문마다 한 자리', seats.length === 3 && s.type === 'home' && seats[2].type === 'food'); ok('가장 많이 찾는 질문부터', O.first(seats).slug === 'q1');
{ // 계산
  const C = O.curves(o, s), again = O.curves(o, s); ok('같은 조건이면 같은 답', JSON.stringify(C) === JSON.stringify(again)); ok('100번, 열두 달', C.length === O.RUNS && C.every(c => c.length === O.SPAN && c.every((x, i) => Number.isInteger(x) && x >= (c[i - 1] || 0))));
  ok('판마다 운이 다름', new Set(C.map(c => c[2])).size > 10); const sure = C.filter(c => c[O.SOON - 1] >= a.best).length; ok('권하는 수량은 100번 중 80번 안에 다 나감', sure >= 80, sure); ok('조금만 더 늘려도 80번 아래', C.filter(c => c[O.SOON - 1] >= a.best + 15).length < 80);
  ok('많이 주문할수록 오래 걸림', a.row(30).months <= a.row(100).months && a.row(100).months <= a.row(300).months && a.row(300).left > a.row(100).left); ok('내일 낼 돈', a.row(40).pay === 40 * o.cost);
  const best = x => O.answer({ ...o, ...x }, s).best; ok('광고를 늘리면 더 팔림', o.ads === 0 && a.best < best({ ads: 300000 }) && best({ ads: 300000 }) < best({ ads: 900000 })); ok('비싸면 덜 팔림', best({ price: 40000 }) < a.best && a.best < best({ price: 20000 }));
  const u = a.unit; ok('한 개 남는 돈', Math.abs(u.price - u.tax - u.fee - u.back - o.cost - u.ship - a.margin) < 1e-6); ok('물건값이 돌아오는 개수', a.back * (a.margin + o.cost) >= o.n * o.cost && (a.back - 1) * (a.margin + o.cost) < o.n * o.cost);
  const x = O.answer({ ...o, cost: 19000, price: 20000 }, s), y = O.answer({ ...o, cost: 19000, price: x.floor }, s); ok('손해면 손해라고 함', x.loss && x.margin < 0 && !y.loss); ok('백 원만 내려도 손해', O.answer({ ...o, cost: 19000, price: x.floor - 100 }, s).loss);
  const sold = Math.min(40, [...C.map(c => Math.min(40, c[2]))].sort((p, q) => p - q)[50]); ok('석 달 뒤 남는 돈', Math.abs(a.row(40).money - (sold * (a.margin + o.cost) - 40 * o.cost - 3 * o.ads)) < 1e-6);
  ok('검색이 없으면 수요를 가장 낮게', O.signalOf(seats[1]).demandMult === 0.5 && O.signalOf(s).demandMult > 0.5); ok('비율은 받은 그대로', O.signalOf(s).comp[0].rate === 18 / 192);
}
{ // 적는 값
  for (const [k, v, w] of [['n', 0, 1], ['n', 99999, 5000], ['n', 'x', 1], ['price', -5, 100], ['ads', '300000', 300000], ['cost', 12.6, 13]]) ok(`한도 ${k} ${v}`, O.fix(k, v) === w, O.fix(k, v));
  for (const x of [null, undefined, 'x', {}, { ask: '없는 질문', n: 5 }]) ok('못 쓰는 저장은 처음 값', JSON.stringify(O.mend(x, seats)) === JSON.stringify(o)); ok('빠진 칸만 채움', O.mend({ ask: 'q3', n: 7, price: 'x' }, seats).n === 7 && O.mend({ ask: 'q3', n: 7, price: 'x' }, seats).price === O.fresh(seats[2]).price);
}
{ // 화면
  const st = { seats, sheets: [], key: true, screen: 'home' }, t = String(V.home(st)), z = x => String(H.slip({ ...st, order: { ...o, ...x } })) + String(H.heard({ ...st, order: { ...o, ...x } }));
  ok('첫 화면 제목은 하나', t.split('<h1').length === 2 && /몇 개 주문할까/.test(t)); ok('설명보다 계산이 먼저', t.indexOf('id="orderform"') < t.indexOf('class="hero"')); ok('답이 바로 보임', new RegExp(`aria-label="${a.best}"`).test(t)); ok('빈 값이 새지 않음', !/undefined|NaN|Infinity|\[object/.test(t));
  ok('받은 글자를 그대로 넣지 않음', !t.includes('<b>가</b>')); for (const x of [{}, { n: 1 }, { n: 5000 }, { cost: 0 }, { cost: 1e7 }, { price: 100 }, { ads: 0 }, { ads: 1e7 }, { ref: 100 }, { ask: 'q2' }, { ask: 'q3' }]) ok('끝값 ' + JSON.stringify(x), !/undefined|NaN|Infinity/.test(z(x)));
  ok('손해면 수량을 권하지 않음', /팔수록 손해/.test(z({ cost: 19000, price: 20000 })) && !/개까지/.test(z({ cost: 19000, price: 20000 })) && !/권하는 수량/.test(z({ cost: 19000, price: 20000 })));
  ok('원본과 주', /ko-kr\/q\/q1/.test(z({})) && /12월 27일 주/.test(z({}))); ok('답이 굳은 질문은 다르게 말함', /이미 답이 굳은/.test(z({ ask: 'q3' })) && /1회 많은 것은/.test(z({})) && !/1회 많은 것은/.test(z({ ask: 'q3' })) && !/불리면/.test(z({}))); ok('자료가 없어도 열림', /재질일까/.test(String(V.home({ key: false, screen: 'home' }))) && !/orderform/.test(String(V.home({ key: false, screen: 'home' }))));
  ok('광고비 때문에 비면 먼저 말함', a.row(a.best).money >= 0 || /다 팔아도 .*이 빕니다/.test(z({}))); ok('광고비가 없으면 광고 탓을 하지 않음', !/광고비 .*남는 돈보다 큽니다/.test(z({ ads: 0 })));
  const guest = String(V.home({ ...st, invite: 'vs', rival: { name: '가나', brand: '모루', months: 24, cash: 5 } })); ok('초대는 초대가 먼저', guest.indexOf('class="hero"') < guest.indexOf('id="orderform"') && guest.split('<h1').length === 2);
  ok('숫자 그림', /viewBox="0 0 17 7"/.test(String(H.digits(100))) && /aria-label="100"/.test(String(H.digits(100)))); const L = O.letter({ ...o, n: 40 }, s); ok('물어볼 글', /침실 무드등 40개/.test(L) && /9,000원/.test(L) && L.split('\n').length === 6);
}
{ // 보관과 다시 오기
  const box = (m => ({ getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } }))({}), small = { ...o, n: 40 }, r = O.answer(small, s);
  ok('저장', O.keep(small, s, r, box, '2026-12-28') && O.sheets(box).length === 1); O.keep({ ...small, n: 50 }, s, r, box, '2026-12-28'); ok('같은 날 같은 물건은 고쳐 씀', O.sheets(box).length === 1 && O.sheets(box)[0].n === 50); O.keep(small, s, r, box, '2026-12-28');
  const id = O.idOf(O.sheets(box)[0]); ok('적기 전에는 말하지 않음', O.track(O.sheets(box)[0]) === null); O.mark(id, 10, '2026-12-28', box, '2027-01-07'); let x = O.sheets(box)[0], t = O.track(x); ok('열흘에 열 개', t.d === 10 && t.rate === 1 && t.left === 30 && t.out === '2027-02-06' && !t.again, JSON.stringify(t));
  O.mark(id, 30, '2026-12-28', box, '2027-01-07'); t = O.track(O.sheets(box)[0]); ok('빨리 팔리면 다시 주문', t.pace === 'fast' && t.again && t.next === 273, JSON.stringify(t)); O.mark(id, 0, '2026-12-28', box, '2027-01-28'); t = O.track(O.sheets(box)[0]); ok('하나도 안 나감', t.out === null && t.pace === 'slow' && !t.again); O.mark(id, 999, '2027-03-01', box, '2027-01-07'); ok('더 팔 수 없고 앞날은 받지 않음', O.sheets(box)[0].sold === 40 && O.sheets(box)[0].from === '2026-12-28'); ok('다 나감', O.track(O.sheets(box)[0]).left === 0);
  const seat2 = { ...s, week: '2027-01-03', top: [['다', 'b-3', 9, 24]] }, page = (q, seen) => { O.mark(id, q, '2026-12-28', box, seen); return String(H.book({ seats: [seat2], sheets: O.sheets(box) })); }; ok('새 측정과 견줌', /새로 측정/.test(page(10, '2027-01-07')) && /6\/24/.test(page(10, '2027-01-07')) && /9\/24/.test(page(10, '2027-01-07'))); ok('같은 주면 다음 날짜', /달력에 넣기/.test(String(H.book({ seats, sheets: O.sheets(box) })))); ok('보관함 글자', !/undefined|NaN|<b>가<\/b>/.test(page(10, '2027-01-07')));
  for (let i = 1; i < 12; i++) O.keep(small, s, r, box, `2027-01-${String(i).padStart(2, '0')}`); ok('개수 한도', O.sheets(box).length === O.MOST); O.drop(O.idOf(O.sheets(box)[0]), box); ok('지우기', O.sheets(box).length === O.MOST - 1); box.setItem(O.KEY, '[{"at":"어제"},null,5]'); ok('깨진 저장도 열림', O.sheets(box).length === 0); box.setItem(O.KEY, '{깨짐'); ok('읽을 수 없어도 열림', O.sheets(box).length === 0);
  ok('저장 공간이 없을 때', O.keep(small, s, r, { getItem: () => null, setItem: () => { throw 0; } }) === false); ok('다음 일요일', O.sunday('2026-12-28') === '2027-01-03' && O.sunday('2027-01-03') === '2027-01-10' && O.sunday('2027-01-02') === '2027-01-03'); ok('한국 날짜', O.today(Date.UTC(2026, 11, 28, 15, 0)) === '2026-12-29' && O.today(Date.UTC(2026, 11, 28, 14, 59)) === '2026-12-28');
}
{ // 디버깅에서 나온 것
  const mk = (m => ({ getItem: k => m[k] ?? null, setItem: (k, v) => { m[k] = v; } })), box = mk({}), small = { ...o, n: 40 }, r = O.answer(small, s), id = `2026-12-28|${s.slug}`; const view = (b, L = seats) => String(H.book({ seats: L, sheets: O.sheets(b) }));
  O.keep(small, s, r, box, '2026-12-28'); O.mark(id, 19, '2026-12-14', box, '2026-12-28'); O.keep(small, s, r, box, '2026-12-28'); let x = O.sheets(box)[0]; ok('같은 날 다시 저장해도 팔린 수가 남음', x.sold === 19 && x.from === '2026-12-14' && x.seen === '2026-12-28'); O.keep({ ...small, n: 10 }, s, r, box, '2026-12-28'); ok('수량을 줄이면 팔린 수도 그 안에서', O.sheets(box)[0].sold === 10);
  O.keep(small, s, r, box, '2026-12-28'); O.mark(id, 19, '2026-12-14', box, '2026-12-28'); x = O.sheets(box)[0]; ok('떨어질 날이 지났으면 지났다고 함', !O.track(x, '2026-12-28').late && O.track(x, '2027-02-01').late && O.track(x, '2027-02-01').again); O.mark(id, 0, '2026-12-14', box, '2026-12-28'); ok('안 팔렸으면 늦었다고 하지 않음', !O.track(O.sheets(box)[0], '2028-01-01').late);
  O.mark(id, 19, O.plus(O.today(), -14), box); ok('질문이 있으면 새 계산서', /data-act="reorder"/.test(view(box))); ok('질문이 사라지면 엉뚱한 물건으로 열지 않음', !/data-act="reorder"/.test(view(box, seats.slice(1))));
  const many = mk({}); for (let i = 1; i <= O.MOST; i++) O.keep(small, s, r, many, `2026-12-0${i}`); ok('저장한 것은 모두 볼 수 있음', view(many).split('class="kept"').length - 1 === O.MOST);
  { const one = mk({}); O.keep(small, s, r, one, '2026-12-01'); const y = O.sheets(one)[0], put = k => { one.setItem(O.KEY, JSON.stringify([{ ...y, ...k }])); return O.sheets(one).length; }; ok('쓴 그대로는 남김', put({}) === 1 && put({ sold: 3, seen: '2026-12-05' }) === 1); for (const k of [{ sold: 3, seen: 'x' }, { sold: -2, seen: '2026-12-05' }, { top: ['가', {}, 24] }, { top: [] }]) ok('망가진 칸이 있으면 버림 ' + JSON.stringify(k), put(k) === 0); }
  many.setItem(O.KEY, JSON.stringify(O.sheets(many).map((y, i) => i ? y : { ...y, from: '2026-13-99' }))); ok('없는 날짜는 버림', O.sheets(many).length === O.MOST - 1);
}
{ // 처음 보이는 답: 저장한 물건 모두 권하는 수량이 있고 돈이 남는다. 월 30만원 광고를 넣으면 모두 적자가 된다
  const all = O.seatsOf(JSON.parse(read('web/index.html').match(/<script[^>]*id="?seats"?[^>]*>([\s\S]*?)<\/script>/)[1])), money = (x, ads) => { const p = { ...O.fresh(x), ads }, r = O.answer(p, x); return r.best >= 5 && r.row(r.best).money; };
  ok('물건 스물네 개', all.length === 24, all.length); ok('처음 값이면 모두 남음', all.every(x => money(x, O.fresh(x).ads) > 0)); ok('광고 30만원이면 모두 적자', all.every(x => money(x, 300000) < 0));
  const q = x => String(H.quick({ seats, order: { ...o, ...x } })); ok('짧은 답: 수량, 근거, 다음 할 일', new RegExp(`aria-label="${a.best}"`).test(q({})) && /답변 24번 중/.test(q({})) && /출처 GenRank\.com/.test(q({})) && /data-act="tomail"/.test(q({})) && !q({}).includes('<b>가</b></b>'));
  ok('짧은 답도 손해면 권하지 않음', /팔수록 손해/.test(q({ cost: 19000, price: 20000 })) && !/개까지/.test(q({ cost: 19000, price: 20000 }))); for (const x of [{}, { n: 1 }, { n: 5000 }, { cost: 0 }, { price: 100 }, { ask: 'q2' }, { ask: 'q3' }]) ok('짧은 답에 빈 값이 없음', !/undefined|NaN|Infinity|null/.test(q(x)));
  const T = k => String(V.top({ key: true, screen: 'home', ...k })); ok('연결 표시', /연결됨/.test(T({})) && !/연결됨/.test(T({ kept: true })) && /저장본/.test(T({ kept: true })) && /class="key "/.test(T({ kept: true })));
}
{ // 공급처에 확인할 조건: 화면, 보낼 글, 표시한 것. 판매량 계산은 그대로다
  const all = O.seatsOf(JSON.parse(read('web/index.html').match(/<script[^>]*id="?seats"?[^>]*>([\s\S]*?)<\/script>/)[1])), has = all.filter(x => x.needs);
  ok('조건이 있는 물건', has.length >= 20 && has.every(x => x.needs.length <= 3 && x.needs.every(([t, c, ask]) => t && ask && c * 3 >= x.of * 2 && c <= x.of)), has.length);
  for (const x of has) { const p = O.fresh(x), st = { seats: all, order: p }, t = String(H.slip(st)), L = O.letter(p, x), lines = L.split('\n').filter(y => /^\d+\. /.test(y));
    ok(`${x.text}: 조건과 글`, (t.match(/data-need=/g) || []).length === x.needs.length && (t.match(/data-act="letter"/g) || []).length === 1 && /더 팔린다는 뜻은 아니/.test(t) && lines.length === 4 + x.needs.length && lines.every((y, i) => y.startsWith(`${i + 1}. `)) && x.needs.every(y => L.includes(y[2])) && L.includes(`아래 ${['다섯', '여섯', '일곱'][x.needs.length - 1]} 가지`) && !/undefined|NaN|null/.test(t + L));
    const { needs, of, nw, nn, ...bare } = x; ok('조건이 계산을 바꾸지 않음', JSON.stringify(O.answer(p, x)) === JSON.stringify(O.answer(p, bare))); }
  const x = has[0], [t0] = x.needs[0], V1 = st => String(H.slip({ seats: all, order: O.fresh(x), ...st })); ok('표시한 조건이 남음', /checked/.test(V1({ had: { [x.slug]: [t0, '없어진 조건'] } })) && V1({ had: { [x.slug]: [t0, '없어진 조건'] } }).includes(`${x.needs.length}개 중 1개 확인`)); for (const had of [null, {}, 3, { [x.slug]: 'x' }, { [x.slug]: null }]) ok('깨진 표시도 열림', !/checked/.test(V1({ had })));
  const none = String(H.slip({ seats, order: O.fresh(seats[0]) })); ok('조건이 없으면 말하지 않고 글 단추는 남음', !/class="needs"/.test(none) && /data-act="letter"/.test(none) && /아래 네 가지/.test(O.letter(o, s)));
}
{ // 다시 올 이유: 실제로 견준 값만 말하고, 재고를 셀 날을 달력에 넣는다
  const W = x => String(H.weekly({ ...s, ...x })); ok('견줄 측정이 없으면 다음 날짜만', !/순위|바뀌었/.test(W({})) && /다음 측정은/.test(W({})) && /sunday\.ics/.test(W({})));
  ok('달라진 수', /조명 상위 이름 10개 중 <b>5개<\/b>의 순위가 12월 20일 주와 달라졌습니다/.test(W({ shift: [5, 10, '2026-12-20'] })), W({ shift: [5, 10, '2026-12-20'] })); ok('그대로면 그대로라고', /조명 상위 이름 10개의 순위는 12월 20일 주와 같습니다/.test(W({ shift: [0, 10, '2026-12-20'] })));
  const c = W({ was: ['2026-12-20', ['나', 'b-2', 9, 24]] }), k = W({ was: ['2026-12-20', [s.top[0][0], 'b-1', 3, 24]] }); ok('질문의 1위가 바뀜', /1위가 <b>나<\/b>에서/.test(c) && /9\/24/.test(c) && !/<b>가<\/b><\/b>/.test(c), c); ok('1위가 같으면 횟수만', !/바뀌었/.test(k) && /3\/24/.test(k), k);
  const day = O.today(), base = { ...o, at: day, from: day, name: '무드등', best: 40, months: 3, mid: Array.from({ length: O.SPAN }, (_, i) => (i + 1) * 10), week: '2026-12-27', top: ['가', 6, 24], sold: null, seen: null, n: 100 }, B = x => String(V.book({ seats, sheets: [{ ...base, ...x }] })), on = t => /again\.ics\?on=(\d{4}-\d\d-\d\d)/.exec(t)?.[1];
  ok('아직 적지 않았으면 한 달 뒤', on(B({})) === O.plus(day, 30)); ok('시작한 지 오래면 내일', on(B({ from: O.plus(day, -200) })) === O.plus(day, 1));
  const run = { from: O.plus(day, -10), sold: 10, seen: day }, t = O.track({ ...base, ...run }); ok('떨어지기 세 주 전', on(B(run)) === O.plus(t.out, -21) && !t.again, [on(B(run)), t.out]); ok('이미 다시 주문할 때면 달력 대신 지금', !on(B({ ...run, sold: 60 })) && /다시 주문할 때입니다/.test(B({ ...run, sold: 60 }))); ok('다 나갔거나 하나도 못 팔았으면 날짜를 지어내지 않음', !on(B({ ...run, sold: 100 })) && !on(B({ ...run, sold: 0 })));
  const q = String(H.quick({ seats, order: o })), l = String(H.slip({ seats, order: o })); ok('짧은 답과 계산서가 같은 단추를 갖고, 좁은 화면에서 한쪽을 숨긴다', /data-act="tomail"/.test(q) && /next1"><button[^>]*data-act="tomail"/.test(l) && /class="weekly"/.test(q) && /class="weekly"/.test(l));
}
print(`order.js ${n}개 검사, 실패 ${bad}`); if (bad) throw new Error('실패');

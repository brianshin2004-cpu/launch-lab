// 친구 폰에 쏟기: 셈, 글, 벽이 열리는 쌓기, QR: node tests/run.mjs tests/pour.test.js
const none = () => {}; globalThis.document = { addEventListener: none, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener = none; globalThis.innerWidth = 1200; globalThis.navigator = {}; globalThis.matchMedia = () => ({ matches: false, addEventListener: none }); globalThis.location = { hostname: 'localhost', origin: 'https://launch-lab-x0og.onrender.com', pathname: '/', host: 'localhost', hash: '' };
const U = await import('../web/js/pour.js'), Q = await import('../web/js/qr.js'), B = await import('../web/js/bury.js'), O = await import('../web/js/order.js'), R = await import('../web/js/reply.js');
let n = 0, bad = 0; const ok = (t, x, more = '') => { n++; if (!x) { bad++; print('실패:', t, more); } };
const html = read('web/index.html'), seats = O.seatsOf(JSON.parse(html.match(/<script[^>]*id="?seats"?[^>]*>([\s\S]*?)<\/script>/)[1])), s = seats.find(x => x.slug === 'home-lighting-best-mood-light'), main = read('web/js/main.js'), src = read('web/js/pour.js');
const room = (stock, guests, hold = -1) => ({ o: [100, 9000, 27000, 0, 27000], all: 64, stock, hold, side: 1, guests }), G = (kept, on = true) => ({ kept, on });

{ // 셈: 돌아온 수는 내가 떠안을 재고, 새 주문은 처음 주문에서 돌아온 수를 뺀 것과 같다
  const t = U.tally(room(61, [G(3), G(0), G(null)])); ok('물어본 친구와 산다는 수', t.asked === 2 && t.yes === 1 && t.kept === 3); ok('계산으로 팔릴 수에 친구 몫을 더함', t.sells === 36 && t.to === 39 && t.to === 100 - 61);
  ok('보내는 것은 물건과 숫자뿐', JSON.stringify(U.wrap(R.plan({ seats, order: O.fresh(s) }))) === '{"q":"home-lighting-best-mood-light","o":[100,9000,27000,0,27000],"left":64}');
  const S = (r, x) => U.stepOf(r, x); ok('순서', S(null) === 'wait' && S(room(64, [])) === 'wait' && S(room(64, [G(null)])) === 'ready' && S(room(64, [G(null, false)])) === 'wait' && S(room(64, [G(null)], 0)) === 'away' && S(room(62, [G(2)])) === 'back' && S(room(62, [G(2)]), { next: true }) === 'wait' && S(room(62, [G(2), G(null)])) === 'ready'); ok('혼자일 때', S(room(64, []), { solo: { hold: true } }) === 'pick' && S(null, { solo: { hold: false } }) === 'tried');
}
{ // 글: 혼자 해 본 수를 살 사람으로 말하지 않고, 산다는 말을 판매라고 하지 않는다
  for (const k of ['wait', 'ready', 'away', 'back', 'pick', 'tried', 'hello', 'queue', 'mine', 'gave', 'lost']) for (const keep of [0, 2]) { const [a, b] = U.words(k, { name: '침실 무드등', price: 27000, n: 64 - keep, keep, t: U.tally(room(64 - keep, [G(keep)])) }); ok(`${k} ${keep}`, a && b && !/undefined|NaN|null|\$\{/.test(a + b), a + b); }
  ok('혼자 연습', U.words('tried', { n: 60, keep: 4 })[1].includes('살 사람으로 세지 않습니다')); ok('산다는 사람이 없을 때', U.words('back', { n: 64, t: U.tally(room(64, [G(0), G(0)])) })[1] === '친구 2명 가운데 산다는 사람이 없었습니다. 64개는 내가 떠안을 재고입니다.'); ok('친구 한 명', U.words('back', { n: 62, t: U.tally(room(62, [G(2)])) })[1].startsWith('친구가 2개를 산다고 했습니다.'));
  ok('새 수량의 까닭', U.toSay(U.tally(room(62, [G(2)]))) === '38개는 석 달 안에 팔릴 36개(게임이 계산한 수)에 친구가 산다는 2개를 더한 수입니다. 산다는 말이고 실제 판매는 아닙니다.' && !U.toSay(U.tally(room(64, [G(0)]))).includes('더한'));
  const p = { ask: s.slug, asked: 3, kept: 2, day: '2027-01-01' }; ok('첫 화면의 한 줄', U.noted(p, s, O.said) === '1월 1일에 친구 3명에게 쏟아 보니 2개를 산다고 했습니다.' && U.noted(p, { slug: 'x' }, O.said) === '' && U.noted(undefined, s, O.said) === '');
  const q = x => String(R.quick({ seats, order: { ...O.fresh(s), ...x } })); ok('남을 때만 쏟는 단추', /class="cta" data-act="pour">64개, 친구 폰에 쏟기/.test(q({})) && q({}).split('class="cta"').length === 2 && /data-act="waitup"/.test(q({})) && !/data-act="pour"/.test(q({ n: 20 })) && !/data-act="pour"/.test(q({ price: 9000 })));
}
{ // 벽: 기울인 쪽으로 모두 나가고, 살 것은 선반에 남고, 옆에서 들어온 것은 칸 안에 쌓인다
  for (const [w, y] of [[165, 280], [390, 420], [640, 500]]) for (const k of [1, 20, 64, 100]) for (const side of [1, -1]) {
    const o = B.world(k, w, y, y * 0.3, 12); B.settle(o); const keep = Math.min(2, k - 1); o.L.slice(0, keep).forEach((b, i) => { b.held = true; b.k = i; }); U.leave(o, side); let t = 0, out = 0; for (; t < 200 && o.L.some(b => !b.held); t++) { B.step(o); U.shelve(o); out += U.gone(o); }
    ok(`쏟기 ${w} ${k} ${side}`, out >= (k - keep) * 0.97 && o.L.filter(b => b.held).length === keep, [t, out, o.L.length]); ok('선반은 위쪽', o.L.filter(b => b.held).every(b => b.y < o.d * 1.2 && b.x > 0 && b.x < w));
    const c = B.world(k, w, y, y * 0.3, 12); c.L = []; for (let i = 0, left = k; i < 420; i++) { if (left) { const m = Math.min(left, 2); left -= m; U.enter(c, m, side); } B.step(c); } ok(`들어오기 ${w} ${k} ${side}`, c.L.length === k && c.L.every(b => !b.in && b.x >= c.r - 1 && b.x <= w - c.r + 1 && b.y <= y - c.r + 1), c.L.filter(b => b.in).length);
  }
}
{ // QR: 맥의 판독기로 읽어 확인한 그림과 같은가, 너무 길면 그리지 않는가
  const m = Q.qr('https://launch-lab-x0og.onrender.com/#pour=AbC_12-xYz'), sum = m.flat().reduce((a, x) => (a * 33 + x + 1) % 4294967291, 7); ok('QR 그림', m.length === 33 && sum === 2819125679, [m.length, sum]); ok('세 모서리', [[0, 0], [0, 26], [26, 0]].every(([r, c]) => m[r].slice(c, c + 7).join('') === '1111111' && m[r + 1].slice(c, c + 7).join('') === '1000001')); ok('길면 없음', Q.qr('x'.repeat(107)) === null && Q.qrSvg('x'.repeat(107)) === '' && Q.qr('x'.repeat(106)).length === 41);
  ok('QR에 담기는 주소', U.urlOf('AbC_12-xYz') === 'https://launch-lab-x0og.onrender.com/#pour=AbC_12-xYz' && U.codeOf('#pour=AbC_12-xYz') === 'AbC_12-xYz'); for (const x of ['', '#pour=', '#pour=short', '#pour=AbC_12-xYz9', '#pour=AbC_12<xYz', '#bury=AbC_12-xYz']) ok(`이상한 주소 ${x}`, U.codeOf(x) === null);
}
ok('아이폰은 누른 순간에 허락을 먼저 묻는다', /T\.locked\(\)\) await T\.ask\(\)/.test(src) && /function pouring\(\) \{[\s\S]{0,120}Tilt\.locked\(\)\) Tilt\.ask\(\)/.test(main)); ok('기울이지 못해도 단추로', /btn\('pour'/.test(src) && /btn\('give'/.test(src)); ok('젠랭크를 부르지 않음', !/api\/gr|genrank\.com/i.test(src + read('server/pour.py'))); ok('뒤로 가기', /if \(Pour\.open\(\)\)/.test(main));
print(`pour.js ${n}개 검사, 실패 ${bad}`); if (bad) throw new Error('실패');

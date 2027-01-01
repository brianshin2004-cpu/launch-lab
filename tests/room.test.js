// 내 방에 쌓아 보기: node tests/run.mjs tests/room.test.js
const none = () => {}; globalThis.document = { addEventListener: none, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener = none; globalThis.innerWidth = 1200; globalThis.navigator = {}; globalThis.matchMedia = () => ({ matches: false, addEventListener: none }); globalThis.location = { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const M = await import('../web/js/room.js'), O = await import('../web/js/order.js'), R = await import('../web/js/reply.js');
let n = 0, bad = 0; const ok = (t, x, more = '') => { n++; if (!x) { bad++; print('실패:', t, JSON.stringify(more)); } };
const html = read('web/index.html'), seats = O.seatsOf(JSON.parse(html.match(/<script[^>]*id="?seats"?[^>]*>([\s\S]*?)<\/script>/)[1])), src = read('web/js/room.js');

for (const b of [...seats.map(M.boxOf), [1, 1, 1], [250, 250, 250], [250, 1, 250]]) for (const k of [1, 2, 7, 20, 64, 100, 999, 5000]) { // 모두 담고, 한 줄도 남기지 않고, 손이 닿는 높이와 벽 너비 안에 있다
  const s = M.stack(k, b), cap = s.across * s.layers; ok('모두 담김', cap * s.rows >= k && cap * (s.rows - 1) < k, [b, k, s]); ok('높이', s.h <= Math.max(M.HIGH, b[2]), [b, k, s]); ok('너비', s.w <= Math.max(M.WALL, b[0]), [b, k, s]);
  const f = { n: 0, drawImage() {}, beginPath() {}, moveTo() {}, lineTo() {}, closePath() {}, fill() { this.n++; }, stroke() {} }; if (k <= 100) { M.boxes(f, s, b, 0, 700, 2.7, null); const rows = Math.min(s.rows, Math.ceil(300 / b[1])); ok('그린 상자 수', f.n / 3 <= k && (rows < s.rows || f.n / 3 === k || b[0] > 200 || b[2] * 2.7 * s.layers > 700), [b, k, f.n / 3]); }
}
const say = (k, b) => String(M.verdict(M.stack(k, b))); ok('작으면 종이로, 크면 침대로, 넘치면 창고', /A4 종이/.test(say(20, [7, 7, 3])) && /1인용 침대/.test(say(100, [42, 14, 32])) && /방을 넘칩니다/.test(say(5000, [42, 14, 32])));
const all = seats.map(s => say(100, M.boxOf(s))); ok('물건마다 다른 답', new Set(all).size >= 15, new Set(all).size); ok('말이 온전함', all.every(t => !/NaN|undefined|Infinity/.test(t)), all);
ok('크기는 범위 안으로', M.fixSize('') === 1 && M.fixSize(-5) === 1 && M.fixSize(9999) === 250 && M.fixSize('12.4') === 12 && M.fixSize('가') === 1);
for (const s of seats) { const p = R.plan({ seats, order: O.fresh(s) }), L = M.counts(p), t = String(M.roomBox(p)); ok(s.text, L[0][1] === 100 && L[1][1] === p.m.left && L[2][1] === p.a.best && t.includes('(가정)') && t.includes('보내거나 저장하지 않습니다') && t.includes('실제 판매 예측이 아닙니다'), L); }
{ const p = R.plan({ seats, order: { ...O.fresh(seats[0]), n: 10 } }); ok('같은 수는 한 번, 0개는 빼고', M.counts(p).every(([, k], i, L) => k > 0 && L.findIndex(x => x[1] === k) === i), M.counts(p)); }
ok('사진은 밖으로 나가지 않음', !/fetch|XMLHttp|sendBeacon|localStorage|createObjectURL|toDataURL/.test(src)); ok('들어가는 길', html.split('data-act="room"').length - 1 === 2 && /\broom: \(\) =>/.test(read('web/js/main.js')));
print(`room.js ${n}개 검사, 실패 ${bad}`); if (bad) throw new Error('실패');

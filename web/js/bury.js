// 재고에 파묻히는 사이트. 답장을 누르면 석 달 뒤 안 팔린 수만큼 물건이 쏟아져 보내기 단추를 깔고 앉는다. 띠에서 수량을 줄이면 더미가 바로 준다.
// 개수는 계산서가 센 "석 달 뒤 남는 수"(reply.js plan 의 m.left)를 받아 쓴다. 여기서는 새로 계산하지 않고 GenRank도 부르지 않는다
import { h, int, raw } from './ui.js';
import { paint } from './pixel.js';
import { text, unb } from './quiz.js';
import { LIMIT, thing, said as said1 } from './order.js';
import { SIDE, keyOf, lines, rects, whose } from './goods.js';
import { sound } from './sound.js';
import * as T from './tilt.js';

export const MOST = 100; // 화면에 그리는 수. 글자에는 진짜 개수를 적는다

// ---- 글. covered: 보내기 단추가 정말 가려졌나
const who = from => from ? `${from} 님` : '친구'; // 친구가 받은 더미. first: 처음에 받은 수량
export const title = ({ name, n, left, from, first = n, covered }) => from != null && n !== first ? h`${who(from)}의 ${int(first)}개를 <b>${int(n)}개</b>로 바꾸면 ${left ? h`<b>${int(left)}개</b> 남음` : '다 나갑니다'}` : from != null ? h`${from ? `${from} 님이` : '친구가'} 재고 <b>${int(left)}개</b>를 떠넘겼습니다` : !left ? h`<b>${int(n)}개</b>면 다 나갑니다` : covered ? h`석 달 뒤, 안 팔린 ${name} <b>${int(left)}개</b>가 보내기 단추를 깔고 앉았습니다` : h`석 달 뒤, 안 팔린 ${name} <b>${int(left)}개</b>`;
export const note = ({ name, n, left, from, first = n, soon }) => `${from != null ? `친구가 주문하려던 ${name} ${int(first)}개를 이 화면에서 다시 계산했습니다. ` : left ? '' : `100번 돌려 ${Math.round(soon * 100)}번은 석 달 안에 다 나갔습니다. `}게임이 계산한 수이고 실제 판매 예측이 아닙니다.${left > MOST ? ` 그림은 ${MOST}개만 그렸습니다.` : ''}`;
export const giveback = ({ n, first = n }) => n === first ? '그대로 돌려주기' : `${int(n)}개로 ${n < first ? '줄여' : '늘려'} 돌려주기`; // 친구가 대신 정해 준 수량을 링크로 되돌려 보낸다
export const advice = x => x.from == null && x.left && x.best >= 5 && x.best < x.n ? x.best : 0; // 색을 채운 단추는 하나. 권하는 수량이 있으면 그것, 없으면 계속하기
export const band = x => h`<div class="bury-h"><h2 id="bury-t" aria-live="polite">${title(x)}</h2>
  <div class="bury-q"><button type="button" data-bury="less" aria-label="주문 줄이기">−</button><p><b>${int(x.n)}</b>개 주문</p><button type="button" data-bury="more" aria-label="주문 늘리기">+</button></div>
  <div class="bury-a">${x.from == null ? h`<button type="button" class="cta" data-bury="best" ${advice(x) ? '' : raw('hidden')}>${int(x.best || x.n)}개로 줄이기</button><button type="button" class="${advice(x) ? 'ln' : 'cta'}" data-bury="clear">${x.left ? '다 치우기' : '계속하기'}</button><button type="button" class="ln" data-bury="pour">친구 폰에 쏟기</button><button type="button" class="ln" data-bury="pass">링크로 떠넘기기</button>` : h`<button type="button" class="cta dark" data-bury="back">${giveback(x)}</button><button type="button" class="ln" data-bury="pass">다른 친구에게 넘기기</button><button type="button" class="ln" data-bury="clear">나도 몇 개 남나 보기</button>`}${T.locked() ? h`<button type="button" class="ln" data-bury="tilt">기울여 보기</button>` : ''}</div>
  <p class="bury-n" role="status">${note(x)}</p></div>`;
export function near(n, up, best = 0) { // 한 번 누르면: 20개씩, 적으면 5개씩, 많으면 크게. 권하는 수량은 건너뛰지 않는다
  const big = up ? n : n - 1, s = big >= 1000 ? 500 : big >= 200 ? 100 : big >= 20 ? 20 : big >= 5 ? 5 : 1, to = up ? Math.floor(n / s) * s + s : Math.ceil(n / s) * s - s;
  return Math.max(LIMIT.n[0], Math.min(LIMIT.n[1], best && (up ? n < best && best < to : to < best && best < n) ? best : to));
}

// ---- 링크: 별명과 주문값만. 남는 수는 친구 화면에서 다시 계산한다. 주소의 # 뒤라서 서버로 가지 않는다
export const wrap = (nick, o, was) => ({ n: text(nick, 10), q: o.ask, o: Object.keys(LIMIT).map(k => o[k]), ...(was ? { b: was } : {}) }); // b: 친구가 고쳐서 돌려준 링크라면 처음 수량
export function unwrap(hash, seats) { // 받은 값은 모두 확인하고 쓴다. 범위를 벗어나면 고치지 않고 열지 않는다
  const m = /^#bury=([A-Za-z0-9_-]{8,400})$/.exec(hash || ''); if (!m) return null;
  try { const d = JSON.parse(unb(m[1])), seat = typeof d.q === 'string' && (seats || []).find(s => s.slug === d.q), K = Object.entries(LIMIT); return seat && Array.isArray(d.o) && d.o.length === K.length && K.every(([, [lo, hi]], i) => Number.isInteger(d.o[i]) && d.o[i] >= lo && d.o[i] <= hi) && (d.n == null || typeof d.n === 'string') && (d.b == null || Number.isInteger(d.b) && d.b >= LIMIT.n[0] && d.b <= LIMIT.n[1]) ? { from: text(d.n, 10), order: { ask: d.q, ...Object.fromEntries(K.map(([k], i) => [k, d.o[i]])) }, ...(d.b ? { was: d.b } : {}) } : null; } catch { return null; }
}

// ---- 쌓기: 동그라미끼리 밀어내는 간단한 셈. 화면 없이도 돌아서 tests/bury.test.js 가 확인한다
export const size = (n, w, y, lo = 24) => Math.max(lo, Math.min(118, Math.sqrt(w * y * 0.92 / Math.max(64, Math.min(n, MOST))))); // 64개부터 화면을 다 덮고, 적으면 적은 만큼만
export function world(n, w, y, top = 0, lo = 24) { const o = { w, y, top, lo, g: { x: 0, y: 1 }, out: false, s: 7, L: [], G: [] }; // g: 중력의 방향. 휴대폰을 기울이면 바뀐다
  fit(o, n); pour(o, Math.min(n, MOST)); return o; }
const luck = o => (o.s = o.s * 16807 % 2147483647) / 2147483647;
export function fit(o, n) { const d = size(n, o.w, o.y - o.top, o.lo); if (Math.abs(d - (o.d || 0)) < 1) return false; o.d = d; o.r = d / 2; return true; }
export function pour(o, k) { const { r, d, w } = o, cols = Math.max(1, Math.floor(w / d)); for (let i = 0; i < k; i++) o.L.push({ x: r + (i % cols + 0.2 + luck(o) * 0.6) * (w - d) / cols, y: -r - Math.floor(i / cols) * d * 1.15 - luck(o) * r, vx: 0, vy: 0, a: (luck(o) - 0.5) * 5 }); } // 비스듬히 제멋대로
export function lift(o, k) { o.L.sort((a, b) => a.y - b.y); for (const b of o.L.splice(0, k)) { b.held = false; b.vy = -o.y / 60 * (0.8 + luck(o) * 0.5); b.vx = (b.x < o.w / 2 ? -1 : 1) * o.w / 50 * (0.6 + luck(o)); o.G.push(b); } } // 팔린 것은 위에서부터 튀어 나간다
export const hides = (o, q) => { let on = 0, all = 0; for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) { const x = q.left + q.width * (i + 0.5) / 9, y = q.top + q.height * (j + 0.5) / 3; all++; if (o.L.some(b => Math.hypot(b.x - x, b.y - y) < o.r * 1.1)) on++; } return on / all; }; // 단추가 얼마나 가려졌나
export function step(o) { // 한 칸 = 1/60초. 가장 빠른 것의 속도를 돌려준다
  const { L, d, r, w, y } = o, cap = r * 0.9; let top = 0;
  for (const b of o.G) { b.vy += d * 0.02; b.x += b.vx; b.y += b.vy; b.a += b.vx / r * 0.4; } if (o.G.length) o.G = o.G.filter(b => b.y < y + d && b.x > -d && b.x < w + d);
  for (const b of L) { b.px = b.x; b.py = b.y; if (b.held) continue; b.vx = Math.max(-cap, Math.min(cap, b.vx + d * 0.02 * o.g.x)); b.vy = Math.min(cap, b.vy + d * 0.02 * o.g.y); b.x += b.vx; b.y += b.vy; }
  if (o.out) { for (const b of L) b.a += b.vx / r * 0.4; return cap; }
  const cell = new Map(), key = (i, j) => i * 4096 + j + 2048; L.forEach(b => { const k = key(b.i = Math.floor(b.x / d), b.j = Math.floor(b.y / d)); cell.has(k) ? cell.get(k).push(b) : cell.set(k, [b]); });
  const pairs = []; L.forEach((b, n) => { b.n = n; }); for (const b of L) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of cell.get(key(b.i + i, b.j + j)) || []) if (c.n > b.n) pairs.push([b, c]);
  for (let k = 0; k < 6; k++) {
    for (const [b, c] of pairs) { let x = c.x - b.x, v = c.y - b.y, q = Math.hypot(x, v); if (q >= d) continue; if (q < 0.01) { x = 0.01 * (b.n % 2 ? 1 : -1); v = 0.01; q = 0.014; } const f = (d - q) / q, m = b.held ? 0 : c.held ? 1 : 0.5; b.x -= x * f * m; b.y -= v * f * m; c.x += x * f * (1 - m); c.y += v * f * (1 - m); }
    for (const b of L) { if (b.in && (b.x > r && b.x < w - r || (b.out = (b.out || 0) + 1) > 180)) b.in = b.out = 0; /* 밀려서 못 들어오면 안으로 당긴다. 한 칸에 여섯 번 세므로 30칸 */ /* gate: 열린 벽, in: 옆에서 들어오는 중 (pour.js) */ b.x = Math.max(o.gate < 0 || b.in > 0 ? -1e6 : r, Math.min(o.gate > 0 || b.in < 0 ? 1e6 : w - r, b.x)); b.y = Math.min(y - r, b.y); }
  }
  for (const b of L) { const lim = v => Math.max(-cap, Math.min(cap, v)); b.vx = lim(b.x - b.px) * 0.96; b.vy = lim(b.y - b.py) * 0.98; if (Math.abs(b.vx) > d * 0.004) b.a += b.vx / r * 0.4; if (!b.held) top = Math.max(top, Math.hypot(b.vx, b.vy)); }
  return Math.max(top, o.G.length ? cap : 0);
}
export const settle = o => { o.G = []; for (let i = 0; i < 420 && (step(o) > o.d * 0.006 || i < 40); i++); return o; }; // 이미 쌓인 모습

// ---- 화면. 띠와 더미는 페이지 위에 떠 있을 뿐이라, 가려지지 않은 단추는 그대로 누를 수 있다. 단추가 가려진 동안에는 뒤 화면을 잠근다
// on: { now 지금 주문(n, left, soon, best, seat, had, from, first), set 수량 바꾸기, pass 떠넘기기, flow 친구 폰에 쏟기, give 돌려주기, done 치운 뒤, still 동작 줄이기, title 되돌릴 제목, target 보내기 단추 }
const IDLE = { sync() {}, shut() {}, sweep() {}, open: false }; let live = IDLE;
export const open = () => live.open, sync = () => live.sync(), shut = () => live.shut(), sweep = () => live.sweep(); // shut: 뒤로 가기처럼 화면을 떠날 때. 다음 장면으로 잇지 않는다
export function bury({ now, set, pass, flow, give, done, still, title: back, target }) {
  live.shut(); let x = now(), covered = null; /* 아직 모름 */ const view = () => ({ ...x, name: thing(x.seat.text), covered });
  const d = document.createElement('dialog'), page = ['#top', '#app', '#spot', '#foot'].map(q => document.querySelector(q)).filter(Boolean); d.className = 'bury'; d.setAttribute('aria-labelledby', 'bury-t');
  d.innerHTML = `<canvas role="img"></canvas>${band(view())}<p class="bury-s" role="status" hidden></p>`; document.body.prepend(d); d.show();
  const $ = q => d.querySelector(q), c = $('canvas'), g = c.getContext('2d'), say = $('.bury-s'), head = $('.bury-h'), less = $('[data-bury="less"]'), clear = $('[data-bury="clear"]');
  let o, pic, dpr, raf = 0, at = 0, owe = 0, calm = 0, age = 0, held = null, miss = false, said = null, turn = 0, over = false, quiet = false;
  const lock = on => { for (const e of page) e.inert = on; if (on && !d.contains(document.activeElement) && !document.querySelector('dialog[open]:not(.bury)')) (less || clear).focus({ preventScroll: true }); };
  const tell = () => { const v = view(), t = String(title(v)), n = $('.bury-n'), w = note(v), b = $('.bury-q b'); if ($('h2').innerHTML !== t) $('h2').innerHTML = t; if (n.dataset.was !== w) { n.textContent = w; n.dataset.was = w; } if (b) b.textContent = int(x.n); for (const e of d.querySelectorAll('[data-bury="pass"],[data-bury="pour"]')) e.hidden = !x.left; /* 0개는 떠넘길 것이 없다 */ if (x.from == null) { const to = advice(x), b = $('[data-bury="best"]'); clear.textContent = x.left ? '다 치우기' : '계속하기'; clear.className = to ? 'ln' : 'cta'; if (!to && document.activeElement === b) clear.focus({ preventScroll: true }); b.hidden = !to; if (to) b.textContent = `${int(to)}개로 줄이기`; } else { $('[data-bury="back"]').textContent = giveback(x); } c.classList.toggle('none', !x.left); c.setAttribute('aria-label', x.left ? `${v.name} ${int(x.left)}개가 화면에 쌓여 있습니다` : ''); document.title = x.left ? `(${int(x.left)}) 재고 있음` : back(); };
  const look = () => { const b = target(), was = covered; covered = x.from != null || !!(x.left && b && hides(o, b.getBoundingClientRect()) > 0.5); if (covered !== was) { lock(covered); tell(); } };
  const ink = () => { const k = Math.max(1, Math.round(o.d * 1.48 * dpr / SIDE)); pic = document.createElement('canvas'); pic.width = pic.height = SIDE * k; paint(pic.getContext('2d'), rects(keyOf(x.seat)), 0, 0, k); };
  const lay = piled => { const w = d.clientWidth, y = d.clientHeight; /* innerWidth 는 스크롤 막대까지 센다 */ dpr = Math.min(2, devicePixelRatio || 1); c.width = w * dpr; c.height = y * dpr; const pull = o?.g; o = world(x.left, w, y, head.offsetHeight); if (pull) o.g = pull; if (piled) settle(o); ink(); held = null; hush(); };
  const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; const w = o.d * 1.48; for (const b of [...o.L, ...o.G]) { if (b.y < -o.d || b.y > o.y + o.d) continue; const s = Math.sin(b.a) * dpr, q = Math.cos(b.a) * dpr; g.setTransform(q, s, -s, q, b.x * dpr, b.y * dpr); g.drawImage(pic, -w / 2, -w / 2, w, w); } place(); };
  const place = () => { if (!said) return; const w = say.offsetWidth, y = say.offsetHeight; say.style.left = `${Math.max(8, Math.min(o.w - w - 8, said.x - w / 2))}px`; say.style.top = `${Math.max(head.offsetHeight + 8, Math.min(o.y - y - 8, said.y - o.r - y - 6))}px`; }, hush = () => { said = null; say.hidden = true; };
  const loop = t => { raf = 0; owe = Math.min(3, owe + (t - at) / 16.67); at = t; let v = 0; while (owe >= 1) { owe--; v = step(o); age++; calm = v < o.d * 0.006 ? calm + 1 : 0; } draw(); if (!over && age % 12 < 2) look(); if (over ? age < 48 : held || calm < 12 && age < 480) raf = requestAnimationFrame(loop); else if (over) d.close(); else look(); }; // 가라앉으면 멈춘다
  let unlean = () => {}; const wake = () => { calm = age = 0; if (still && !over) { if (!held) settle(o); draw(); return look(); } if (!raf) { at = performance.now(); owe = 1; raf = requestAnimationFrame(loop); } };
  const off = () => { if (over) return; over = true; hush(); held = null; lock(false); if (still || !o.L.length) return d.close(); sound('door'); o.out = true; for (const b of o.L) { b.held = false; const k = (b.x - o.w / 2) / (o.w / 2) || 0.1; b.vx = (k + Math.sign(k) * 0.6) * o.w / 30; b.vy = -o.y / 34 * (0.7 + b.y / o.y * 0.6); } wake(); };
  const change = () => { if (over) return; const was = x, type = x.seat; x = now(); if (x.n === was.n && x.left === was.left && x.seat === type && x.soon === was.soon) return; hush(); held = null; const k = Math.min(x.left, MOST) - o.L.length; if (fit(o, x.left) || x.seat !== type) ink(); if (k > 0) { pour(o, k); sound('down'); } else if (k < 0) { lift(o, -k); sound('up'); } tell(); wake(); };
  const over1 = e => o.L.reduce((m, b) => { const q = Math.hypot(b.x - e.clientX, b.y - e.clientY); return q < o.r * 1.15 && (!m || q < m[1]) ? [b, q] : m; }, null)?.[0];
  c.onpointerdown = e => { const b = !over && !held && over1(e); miss = !b && !over; if (!b) return; held = b; b.held = true; b.from = [e.clientX, e.clientY]; b.far = 0; try { c.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } wake(); };
  c.onpointermove = e => { if (!held) { if (e.pointerType === 'mouse') c.style.cursor = over1(e) ? 'grab' : 'default'; return; } const b = held; b.far = Math.max(b.far, Math.hypot(e.clientX - b.from[0], e.clientY - b.from[1])); if (b.far < 8) return; b.x = Math.max(o.r, Math.min(o.w - o.r, e.clientX)); b.y = Math.min(o.y - o.r, e.clientY); const t = e.timeStamp - (b.t || e.timeStamp - 16) || 16; b.t = e.timeStamp; b.fx = (e.clientX - (b.lx ?? e.clientX)) / t * 16.67; b.fy = (e.clientY - (b.ly ?? e.clientY)) / t * 16.67; b.lx = e.clientX; b.ly = e.clientY; if (still) draw(); };
  c.onpointerup = c.onpointercancel = e => { const b = held; if (!b) return; held = null; b.held = false; if (b.far < 8) { const say1 = lap => lines({ left: x.left, needs: x.needs, covered: x.from == null && covered, lap }), k = say1(0).length; said = b; const line = say1(Math.floor(turn / k))[turn++ % k], need = whose(line, x.needs); say.textContent = line; if (need) { const s = document.createElement('small'); s.textContent = `AI ${x.seat.of}곳 중 ${need[1]}곳이 말한 조건. GenRank.com ${said1(x.seat.nw)} 주`; say.append(s); } say.hidden = false; sound('pop'); place(); clearTimeout(bury.t); bury.t = setTimeout(hush, 3600); } else if (e.timeStamp - b.t < 90) { b.vx = b.fx || 0; b.vy = b.fy || 0; } b.t = b.lx = b.ly = undefined; wake(); };
  c.onclick = e => { if (!miss) return; c.style.pointerEvents = 'none'; const b = document.elementFromPoint(e.clientX, e.clientY)?.closest('button,a,summary,input,select'); c.style.pointerEvents = ''; b?.focus({ preventScroll: true }); if (b && !b.matches('input,select')) b.click(); }; // 물건 사이로 보이는 단추는 눌린다
  const again = () => { if (!over) { lay(true); draw(); look(); } }, keys = e => { if (e.key === 'Escape' && !document.querySelector('dialog[open]:not(.bury)')) { e.preventDefault(); off(); } }; addEventListener('resize', again); document.addEventListener('keydown', keys);
  d.addEventListener('click', e => { const k = e.target.closest('[data-bury]')?.dataset.bury; if (!k || over) return; if (k === 'pass') pass(); else if (k === 'pour') flow(); else if (k === 'best') { sound('tap'); set(x.best); } else if (k === 'back') give(); else if (k === 'tilt') T.ask().then(ok => { e.target.closest('[data-bury]').hidden = true; if (ok) lean(); }); else if (k === 'clear') off(); else { sound('tap'); set(near(x.n, k === 'more', x.best)); } });
  d.addEventListener('close', () => { over = true; cancelAnimationFrame(raf); clearTimeout(bury.t); unlean(); removeEventListener('resize', again); document.removeEventListener('keydown', keys); lock(false); d.remove(); live = IDLE; document.title = back(); if (!quiet) done(); });
  live = { open: true, sync: change, sweep: off, shut: () => { quiet = true; d.close(); } };
  const lean = () => { unlean(); unlean = T.lean(v => { if (over) return; o.g = v; if (T.felt && !still) wake(); }); };
  lay(still); lean(); lock(true); tell(); (less || clear).focus({ preventScroll: true }); if (still) { draw(); look(); } else { sound('down'); wake(); }
}

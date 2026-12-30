// 재고에 파묻히는 사이트. 답장을 누르면 석 달 뒤 안 팔린 수만큼 물건들이 쏟아져 제목과 칸과 단추를 덮고, 그 재고를 친구에게 떠넘길 수 있다.
// 개수는 계산서가 센 "석 달 뒤 남는 수"를 받아 쓴다(reply.js plan 의 m.left). 여기서는 새로 계산하지 않고 GenRank도 부르지 않는다
import { h, int } from './ui.js';
import { INK, grid, outline, paint } from './pixel.js';
import { text, unb } from './quiz.js';
import { thing } from './order.js';
import { sound } from './sound.js';

export const MOST = 160; // 화면에 그리는 수. 글자에는 진짜 개수를 적는다
const HAND = { K: INK, W: '#ffffff', P: '#ee9a86', C: '#8d98a3', B: '#c9803b', T: '#f3d9a4', D: '#a5642a', Y: '#ffe27a', S: '#e4572e', L: '#f2b3b8', M: '#d9737f', G: '#e8eef0', R: '#d9481c', O: '#ffc23d', N: '#2a9d8f', E: '#1f7a70', H: '#8a5a33' };
const ART = { // 물건 종류(order.js KIND)마다 하나. 한 글자 = 네모 하나, 직접 그린 그림이다
  home: ['......SSSS......', '....SSSSSSSS....', '...SSSSSSSSSS...', '..SSSSSSSSSSSS..', '.SSSSSSSSSSSSSS.', '...YYYYYYYYYY...', '..YYYYYYYYYYYY..', '..YYKYYYYYYKYY..', '..YYKYYYYYYKYY..', '..YPPYYKKYYPPY..', '...YYYYYYYYYY...', '.....BBBBBB.....', '...BBBBBBBBBB...', '...BB......BB...'],
  scent: ['......CCCC......', '......CCCC......', '.......GG.......', '....LLLLLLLL....', '...LLLLLLLLLL...', '..LWWLLLLLLLLL..', '..LWLLLLLLLLLL..', '..LLLKLLLLKLLL..', '..LLLKLLLLKLLL..', '..LPPLLKKLLPPL..', '..MMMMMMMMMMMM..', '..MMMMMMMMMMMM..', '...MMMMMMMMMM...', '...MM......MM...'],
  food: ['..ROROROROROROR.', '..RRRRRRRRRRRR..', '...RRRRRRRRRR...', '...RROOOOOORR...', '..RRROOOOOORRR..', '..RRRRRRRRRRRR..', '..RRKRRRRRRKRR..', '..RRKRRRRRRKRR..', '..RPPRRKKRRPPR..', '..RRRRRRRRRRRR..', '..OOOOOOOOOOOO..', '..RRRRRRRRRRRR..', '..RORORORORORO..', '...RR......RR...'],
  fashion: ['.....HHHHHH.....', '....HH....HH....', '....H......H....', '..NNNNNNNNNNNN..', '..NNNNNOONNNNN..', '.NNNNNNOONNNNNN.', '.NNNNNNNNNNNNNN.', '.NNNKNNNNNNKNNN.', '.NNNKNNNNNNKNNN.', '.NNPPNNKKNNPPNN.', '.NNNNNNNNNNNNNN.', '.EEEEEEEEEEEEEE.', '..EEEEEEEEEEEE..', '...EE......EE...'],
  hobby: ['..BBBBBTTBBBBB..', '..BBBBBTTBBBBB..', '.BBBBBBTTBBBBBB.', '.DDDDDDTTDDDDDD.', '.BBBBBBTTBBBBBB.', '.BBBBBBBBBBBBBB.', '.BBBKBBBBBBKBBB.', '.BBBKBBBBBBKBBB.', '.BBPPBBKKBBPPBB.', '.BBBBBBBBBBBBBB.', '.BBBBBBBBBWWWBB.', '.BBBBBBBBBWWWBB.', '..BBBBBBBBBBBB..', '...BB......BB...'],
};
export const TYPES = Object.keys(ART), rects = type => outline(grid(ART[type] || ART.home, HAND, 1, 1)); // 18 x 16 칸

// ---- 글
export const band = ({ name, left, from }) => h`<div class="bury-h"><h2 id="bury-t">${from == null ? h`석 달 뒤, 안 팔린 ${name} <b>${int(left)}개</b>가 이 사이트를 덮었습니다` : h`${from ? `${from} 님이` : '친구가'} 재고 <b>${int(left)}개</b>를 떠넘겼습니다`}</h2>
  <p class="bury-n" role="status">${from == null ? '' : `안 팔린 ${name}입니다. `}게임이 계산한 수이고 실제 판매 예측이 아닙니다.${left > MOST ? ` 그림은 ${MOST}개만 그렸습니다.` : ''}</p>
  <div class="bury-a"><button type="button" class="cta dark" data-bury="pass">${from == null ? '친구에게 떠넘기기' : '나도 떠넘기기'}</button><button type="button" class="line2" data-bury="clear">${from == null ? '치우고 계속하기' : '치우고 내 주문 해 보기'}</button></div></div>`;
export const lines = (left, needs) => ['사장님, 저 언제 나가요?', '주문 버튼이요? 제 밑에 있어요.', ...(left > 1 ? [`밀지 마세요. 뒤에 ${int(left - 1)}명 있어요.`] : []), ...(needs?.length ? [`AI들은 "${needs[0][0]}" 얘기하던데. 저도 그거 돼요?`] : []), '저희 이제 여기 살아요.']; // 조건은 젠랭크 답변에서 찾은 것만(seat.needs)

// ---- 링크: 별명, 물건, 남은 개수만. 주소의 # 뒤라서 서버로 가지 않는다
export const wrap = (nick, x) => ({ n: text(nick, 10), q: x.seat.slug, c: x.left });
export function unwrap(hash, seats) { // 받은 값은 모두 확인하고 쓴다
  const m = /^#bury=([A-Za-z0-9_-]{8,400})$/.exec(hash || ''); if (!m) return null;
  try { const d = JSON.parse(unb(m[1])), seat = typeof d.q === 'string' && (seats || []).find(s => s.slug === d.q); return seat && Number.isInteger(d.c) && d.c >= 1 && d.c <= 5000 && (d.n == null || typeof d.n === 'string') ? { seat, left: d.c, from: text(d.n, 10) } : null; } catch { return null; }
}

// ---- 쌓기: 동그라미끼리 밀어내는 간단한 셈. 화면 없이도 돌아서 tests/bury.test.js 가 확인한다
export const size = (n, w, y) => Math.max(24, Math.min(118, Math.sqrt(w * y * 0.92 / Math.max(64, Math.min(n, MOST))))); // 64개부터 화면을 다 덮고, 적으면 적은 만큼만
export function world(n, w, y, top = 0) {
  const d = size(n, w, y - top), r = d / 2, cols = Math.max(1, Math.floor(w / d)); let s = 7; const luck = () => (s = s * 16807 % 2147483647) / 2147483647;
  return { d, r, w, y, out: false, L: Array.from({ length: Math.min(n, MOST) }, (_, i) => ({ x: r + (i % cols + 0.2 + luck() * 0.6) * (w - d) / cols, y: -r - Math.floor(i / cols) * d * 1.15 - luck() * r, vx: 0, vy: 0, a: (luck() - 0.5) * 0.5 })) };
}
export function step(o) { // 한 칸 = 1/60초. 가장 빠른 것의 속도를 돌려준다
  const { L, d, r, w, y } = o, cap = r * 0.9; let top = 0;
  for (const b of L) { b.px = b.x; b.py = b.y; if (b.held) continue; b.vy = Math.min(cap, b.vy + d * 0.02); b.x += b.vx; b.y += b.vy; }
  if (o.out) { for (const b of L) b.a += b.vx / r * 0.4; return cap; }
  const cell = new Map(), key = (i, j) => i * 4096 + j + 2048; L.forEach(b => { const k = key(b.i = Math.floor(b.x / d), b.j = Math.floor(b.y / d)); cell.has(k) ? cell.get(k).push(b) : cell.set(k, [b]); });
  const pairs = []; L.forEach((b, n) => { b.n = n; }); for (const b of L) for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (const c of cell.get(key(b.i + i, b.j + j)) || []) if (c.n > b.n) pairs.push([b, c]);
  for (let k = 0; k < 6; k++) {
    for (const [b, c] of pairs) { let x = c.x - b.x, v = c.y - b.y, q = Math.hypot(x, v); if (q >= d) continue; if (q < 0.01) { x = 0.01 * (b.n % 2 ? 1 : -1); v = 0.01; q = 0.014; } const f = (d - q) / q, m = b.held ? 0 : c.held ? 1 : 0.5; b.x -= x * f * m; b.y -= v * f * m; c.x += x * f * (1 - m); c.y += v * f * (1 - m); }
    for (const b of L) { b.x = Math.max(r, Math.min(w - r, b.x)); b.y = Math.min(y - r, b.y); }
  }
  for (const b of L) { const lim = v => Math.max(-cap, Math.min(cap, v)); b.vx = lim(b.x - b.px) * 0.96; b.vy = lim(b.y - b.py) * 0.98; b.a = (b.a + b.vx / r * 0.25) * 0.97; if (!b.held) top = Math.max(top, Math.hypot(b.vx, b.vy)); }
  return top;
}
export const settle = o => { for (let i = 0; i < 420 && (step(o) > o.d * 0.006 || i < 40); i++); return o; }; // 이미 쌓인 모습

// ---- 화면. x: { seat, left, from }, on: { pass 떠넘기기, done 치운 뒤, still 동작 줄이기, title 되돌릴 제목 }
export let shut = () => {}; // 뒤로 가기처럼 화면을 떠날 때: 다음 장면으로 잇지 않고 바로 닫는다
export function bury(x, { pass, done, still, title }) {
  document.querySelector('dialog.bury')?.remove(); const name = thing(x.seat.text), d = document.createElement('dialog'); d.className = 'bury'; d.setAttribute('aria-labelledby', 'bury-t');
  d.innerHTML = `${band({ ...x, name })}<canvas role="img"></canvas><p class="bury-s" role="status" hidden></p>`; document.body.append(d); d.showModal(); document.title = `(${int(x.left)}) 재고 있음`;
  const c = d.querySelector('canvas'), g = c.getContext('2d'), say = d.querySelector('.bury-s'), head = d.querySelector('.bury-h'), clear = d.querySelector('[data-bury="clear"]'), talk = lines(x.left, x.seat.needs); c.setAttribute('aria-label', `${name} ${int(x.left)}개가 화면에 쌓여 있습니다`);
  let o, pic, dpr, raf = 0, at = 0, owe = 0, calm = 0, age = 0, held = null, said = null, turn = 0, over = false, quiet = false;
  const set = piled => { const w = d.clientWidth, y = d.clientHeight; /* innerWidth 는 스크롤 막대까지 센다 */ dpr = Math.min(2, devicePixelRatio || 1); c.width = w * dpr; c.height = y * dpr; o = world(x.left, w, y, head.offsetHeight); if (piled) settle(o); const k = Math.max(1, Math.round(o.d * 1.3 * dpr / 18)); pic = document.createElement('canvas'); pic.width = 18 * k; pic.height = 16 * k; paint(pic.getContext('2d'), rects(x.seat.type), 0, 0, k); held = null; hush(); };
  const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; const w = o.d * 1.3, y = w * 16 / 18; for (const b of o.L) { if (b.y < -o.d || b.y > o.y + o.d) continue; const s = Math.sin(b.a) * dpr, q = Math.cos(b.a) * dpr; g.setTransform(q, s, -s, q, b.x * dpr, b.y * dpr); g.drawImage(pic, -w / 2, -y / 2, w, y); } place(); };
  const place = () => { if (!said) return; const w = say.offsetWidth, y = say.offsetHeight; say.style.left = `${Math.max(8, Math.min(o.w - w - 8, said.x - w / 2))}px`; say.style.top = `${Math.max(head.offsetHeight + 8, Math.min(o.y - y - 8, said.y - o.r - y - 6))}px`; }, hush = () => { said = null; say.hidden = true; };
  const loop = t => { raf = 0; owe = Math.min(3, owe + (t - at) / 16.67); at = t; let v = 0; while (owe >= 1) { owe--; v = step(o); age++; calm = v < o.d * 0.006 ? calm + 1 : 0; } draw(); if (over ? age < 48 : held || calm < 12 && age < 480) raf = requestAnimationFrame(loop); else if (over) d.close(); }; // 가라앉으면 멈춘다
  const wake = () => { calm = age = 0; if (still && !over) { if (!held) settle(o); return draw(); } if (!raf) { at = performance.now(); owe = 1; raf = requestAnimationFrame(loop); } };
  const sweep = () => { if (over) return; over = true; hush(); held = null; if (still) return d.close(); sound('door'); o.out = true; for (const b of o.L) { b.held = false; const k = (b.x - o.w / 2) / (o.w / 2) || 0.1; b.vx = (k + Math.sign(k) * 0.6) * o.w / 30; b.vy = -o.y / 34 * (0.7 + b.y / o.y * 0.6); } wake(); };
  const near = e => o.L.reduce((m, b) => { const q = Math.hypot(b.x - e.clientX, b.y - e.clientY); return q < o.r * 1.15 && (!m || q < m[1]) ? [b, q] : m; }, null)?.[0];
  c.onpointerdown = e => { const b = !over && !held && near(e); if (!b) return; held = b; b.held = true; b.from = [e.clientX, e.clientY]; b.far = 0; try { c.setPointerCapture(e.pointerId); } catch { /* 이미 뗀 손가락 */ } wake(); };
  c.onpointermove = e => { if (!held) return; const b = held; b.far = Math.max(b.far, Math.hypot(e.clientX - b.from[0], e.clientY - b.from[1])); if (b.far < 8) return; b.x = Math.max(o.r, Math.min(o.w - o.r, e.clientX)); b.y = Math.min(o.y - o.r, e.clientY); const t = e.timeStamp - (b.t || e.timeStamp - 16) || 16; b.t = e.timeStamp; b.fx = (e.clientX - (b.lx ?? e.clientX)) / t * 16.67; b.fy = (e.clientY - (b.ly ?? e.clientY)) / t * 16.67; b.lx = e.clientX; b.ly = e.clientY; if (still) draw(); };
  c.onpointerup = c.onpointercancel = e => { const b = held; if (!b) return; held = null; b.held = false; if (b.far < 8) { said = b; say.textContent = talk[turn++ % talk.length]; say.hidden = false; sound('pop'); place(); clearTimeout(bury.t); bury.t = setTimeout(hush, 3200); } else if (e.timeStamp - b.t < 90) { b.vx = b.fx || 0; b.vy = b.fy || 0; } b.t = b.lx = b.ly = undefined; wake(); };
  const fit = () => { if (!over) { set(true); draw(); } }; addEventListener('resize', fit);
  shut = () => { over = quiet = true; d.close(); }; d.querySelector('[data-bury="pass"]').onclick = pass; clear.onclick = sweep; d.addEventListener('cancel', e => { if (e.target === d) { e.preventDefault(); sweep(); } });
  d.addEventListener('close', e => { if (e.target !== d) return; over = true; cancelAnimationFrame(raf); clearTimeout(bury.t); removeEventListener('resize', fit); d.remove(); document.title = title(); shut = () => {}; if (!quiet) done(); });
  set(still); clear.focus({ preventScroll: true }); if (still) draw(); else { sound('down'); wake(); }
}

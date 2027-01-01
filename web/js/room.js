// 내 방에 쌓아 보기: 주문한 상자를 실제 크기로 내 방 사진(또는 그려 둔 방)에 쌓는다.
// 사진은 이 브라우저의 캔버스에만 그린다. 서버로 보내거나 저장하지 않고 GenRank도 부르지 않는다. 개수는 계산서의 값을 받아 쓴다
import { h, int } from './ui.js';
import { paint } from './pixel.js';
import { SIDE, keyOf, rects } from './goods.js';
import { thing } from './order.js';

// 한 개를 담은 상자의 가로, 세로(안쪽), 높이 cm. 잰 값이 아니라 Launch Lab의 가정이라 화면에서 고칠 수 있다
export const BOX = {
  'products-home-decor': [30, 30, 20], 'products-home-lighting': [20, 20, 25], 'products-beauty-fragrance': [8, 6, 14], 'products-beauty-bath': [8, 6, 22], 'products-food-snacks': [20, 10, 25], 'products-fashion-bags': [25, 10, 20], 'products-office-notebooks': [16, 3, 22], 'products-pets-toys': [18, 8, 20],
  'home-decor-best-lighting-candle': [10, 10, 12], 'home-decor-best-rug-mat': [160, 18, 18], 'home-decor-best-curtain': [40, 30, 12], 'home-lighting-best-dining-light': [40, 40, 30], 'home-lighting-transactional-indirect-lighting': [120, 8, 8], 'beauty-fragrance-best-solid-perfume': [7, 7, 3], 'beauty-bath-best-body-scrub': [10, 10, 9], 'fashion-bags-best-card-wallets': [13, 3, 11], 'fashion-bags-best-work-bags-2': [42, 14, 32],
};
export const boxOf = seat => [...(BOX[seat.slug] || BOX[seat.key] || [20, 20, 20])];
export const SIZE = [1, 250], HIGH = 160, WALL = 200, DOOR = 200; // HIGH: 손이 닿는 높이까지만 쌓는다. WALL: 벽 2m 안에 늘어놓는다. DOOR: 방문 높이(가정)
export const fixSize = v => Math.max(SIZE[0], Math.min(SIZE[1], Math.round(+v) || SIZE[0]));

// 벽에 붙여 쌓는 모양을 고른다: 너무 넓지도 높지도 않게, 앞으로는 되도록 덜 나오게
export function stack(n, [w, d, t]) {
  const wide = Math.max(1, Math.floor(WALL / w)), high = Math.max(1, Math.floor(HIGH / t)); let best = null;
  for (let a = 1; a <= wide; a++) for (let l = 1; l <= high; l++) { const rows = Math.ceil(n / (a * l)), cost = Math.max(a * w, l * t) + rows * d * 1.5; if (!best || cost < best.cost - 1e-9) best = { across: a, layers: l, rows, cost }; }
  const { across, layers, rows } = best, cols = rows > 1 ? across : Math.min(across, n), up = rows > 1 ? layers : Math.ceil(n / cols); return { n, across: cols, layers: up, rows, w: cols * w, d: rows * d, h: up * t, area: cols * w * rows * d / 1e4 };
}
const m = cm => cm < 100 ? `${Math.round(cm)}cm` : `${(cm / 100).toFixed(1)}m`;
export function verdict(s) { // 얼마나 큰지 아는 물건에 대어 말한다
  const size = `너비 ${m(s.w)}, 높이 ${m(s.h)}, 앞으로 ${m(s.d)}`, bed = s.area / 2;
  return s.d > 300 ? h`<b>방을 넘칩니다.</b> ${size}. 1인용 침대 ${int(Math.round(bed))}개 자리라 창고가 필요합니다.` : s.area >= 0.3 ? h`<b>1인용 침대 ${bed < 10 ? bed.toFixed(1) : int(Math.round(bed))}개 자리</b>가 없어집니다. ${size}.` : h`<b>A4 종이 ${int(Math.max(1, Math.ceil(s.area / 0.0624)))}장 자리</b>면 됩니다. ${size}. ${s.area < 0.1 ? '둘 곳은 걱정하지 않아도 됩니다.' : ''}`;
}
// 견줄 세 수: 공장에서 온 날의 전부, 석 달 뒤 남는 수, 권하는 수. 같은 수는 한 번만
export const counts = p => [['come', p.o.n, '도착하는 날'], ['left', p.m.left, '석 달 뒤'], ['best', p.a.loss ? 0 : p.a.best, '권하는 수량']].filter(([, n], i, L) => n > 0 && L.findIndex(x => x[1] === n) === i);

export const roomBox = (p, L = counts(p), b = boxOf(p.seat)) => h`<div class="room"><h2 id="room-t"></h2>
  <canvas id="room-c" width="1080" height="860" role="img" tabindex="0"></canvas>
  <div id="room-s" hidden><label for="room-k">노란 막대를 사진 속 방문 높이에 맞추세요. 상자가 실제 크기로 바뀝니다.</label><input type="range" id="room-k" min="15" max="130" value="55"><p class="small1">사진을 누른 채 끌면 상자가 움직입니다.</p></div>
  <p id="room-v" aria-live="polite"></p>
  <div class="room-n" role="group" aria-label="쌓을 수량">${L.map(([k, n, t], i) => h`<button type="button" data-room="${k}" aria-pressed="${i === 0}">${t}<b>${int(n)}개</b></button>`)}</div>
  <label class="cta room-p">내 방 사진에 쌓기<input type="file" id="room-f" accept="image/*"></label>
  <div class="room-b" role="group" aria-labelledby="room-l"><p id="room-l">한 개를 담은 상자 크기(가정). 내 물건에 맞게 고치세요.</p>${['가로', '세로', '높이'].map((t, i) => h`<label>${t} cm<input type="number" inputmode="numeric" data-size="${i}" min="${SIZE[0]}" max="${SIZE[1]}" value="${b[i]}"></label>`)}</div>
  <p class="small1">사진은 이 브라우저에서만 쓰고 보내거나 저장하지 않습니다. 방문은 2m로 보고, 상자는 ${m(HIGH)} 높이까지만 쌓습니다. 석 달 뒤 수량은 게임이 계산한 수이고 실제 판매 예측이 아닙니다.</p>
  <div class="room-a"><button type="button" class="line2" data-room="save">그림 저장하기</button><button type="button" class="ln" data-act="close">닫기</button></div></div>`;

// ---- 그리기. s: 1cm가 몇 칸인가
const W = 1080, H = 860, INK = '#1d2b38', FLOOR = 690, S = 2.7;
function room(g) { // 사진이 없을 때의 방. 방문은 2m라 상자와 견줄 수 있다
  const r = (c, ...a) => { g.fillStyle = c; g.fillRect(...a); }; r('#2b3d59', 0, 0, W, FLOOR); r('#16233a', 0, FLOOR, W, H - FLOOR); r('#0f1a2c', 0, FLOOR - 14, W, 14);
  const dw = 90 * S, dh = DOOR * S, x = 50; r('#0f1a2c', x - 10, FLOOR - dh - 10, dw + 20, dh + 10); r('#3c5680', x, FLOOR - dh, dw, dh); r('#2f4569', x + 32, FLOOR - dh + 36, dw - 64, 190); r('#2f4569', x + 32, FLOOR - 240, dw - 64, 200); r('#ffd84d', x + dw - 30, FLOOR - 290, 12, 28);
  r('#0f1a2c', 690, 90, 250, 190); r('#16233a', 702, 102, 226, 166); r('#fffaf0', 860, 130, 30, 30); r('#16233a', 850, 122, 26, 26); r('#0f1a2c', 809, 102, 12, 166);
}
export function boxes(g, s, [w, d, t], x, y, k, pic) { // 뒤 줄부터. 앞줄이 모자라면 아래부터 채운다
  const fw = w * k, fh = t * k, dx = d * k * 0.34, dy = d * k * 0.24, rows = Math.min(s.rows, Math.ceil(300 / d)), line = Math.max(1, Math.min(3, fw / 24)), cap = s.across * s.layers; g.lineWidth = line; g.strokeStyle = INK;
  const face = (c, ...p) => { g.fillStyle = c; g.beginPath(); p.forEach(([a, b], i) => i ? g.lineTo(a, b) : g.moveTo(a, b)); g.closePath(); g.fill(); g.stroke(); };
  for (let r = rows - 1; r >= 0; r--) { const have = r ? cap : s.n - cap * (s.rows - 1); for (let i = 0; i < have; i++) { // 앞줄(r = 0)이 나머지
    const c = i % s.across, l = Math.floor(i / s.across), a = x + c * fw + r * dx, b = y - (l + 1) * fh - r * dy; if (a > W * 2 || b < -fh * 2) continue;
    face('#e2b070', [a, b], [a + dx, b - dy], [a + fw + dx, b - dy], [a + fw, b]); face('#9c6a34', [a + fw, b], [a + fw + dx, b - dy], [a + fw + dx, b + fh - dy], [a + fw, b + fh]); face('#c98a4b', [a, b], [a + fw, b], [a + fw, b + fh], [a, b + fh]);
    const q = Math.min(fw, fh) * 0.8; if (q > 7) g.drawImage(pic, a + (fw - q) / 2, b + (fh - q) / 2, q, q);
  } }
}
export function mount(root, p, say) { // root: 창. p: 지금 계산서(reply.js plan). say(캔버스): 그림 저장
  const $ = q => root.querySelector(q), c = $('#room-c'), g = c.getContext('2d'), L = counts(p), size = boxOf(p.seat), name = thing(p.seat.text), pic = document.createElement('canvas'); pic.width = pic.height = SIDE * 6; paint(pic.getContext('2d'), rects(keyOf(p.seat)), 0, 0, 6);
  let at = L[0], photo = null, x = 340, y = FLOOR + 90, drag = null;
  const draw = () => {
    const s = stack(at[1], size), k = photo ? c.height * $('#room-k').value / 100 / DOOR : S; g.imageSmoothingEnabled = !!photo; photo ? g.drawImage(photo, 0, 0, W, c.height) : room(g); g.imageSmoothingEnabled = false;
    boxes(g, s, size, x, y, k, pic); const font = getComputedStyle(document.body).fontFamily, text = (t, a, b, px, col) => { g.font = `700 ${px}px ${font}`; g.fillStyle = col; g.fillText(t, a, b); };
    if (photo) { const a = x - 34, top = y - DOOR * k; g.fillStyle = INK; g.fillRect(a - 4, top - 4, 20, DOOR * k + 8); g.fillStyle = '#ffd84d'; g.fillRect(a, top, 12, DOOR * k); g.fillStyle = INK; g.fillRect(a - 50, top - 52, 112, 46); text('문 2m', a - 42, top - 19, 32, '#ffd84d'); } else text('문 2m', 62, FLOOR - DOOR * S - 24, 30, '#b9c6d6');
    g.fillStyle = INK; g.fillRect(0, c.height - 62, W, 62); text(`${name} ${int(at[1])}개, ${at[2]}. 상자 ${size.join('x')}cm(가정)`, 24, c.height - 20, 30, '#fffaf0');
    const t = `${name} ${int(at[1])}개를 내 방에 쌓으면`; if ($('#room-t').textContent !== t) $('#room-t').textContent = t; const v = String(verdict(s)); if ($('#room-v').innerHTML !== v) $('#room-v').innerHTML = v; c.setAttribute('aria-label', `${photo ? '내 방 사진' : '그려 둔 방'}에 ${name} 상자 ${int(at[1])}개를 쌓은 그림. ${$('#room-v').textContent}`);
  };
  const move = (a, b) => { x = Math.max(-200, Math.min(W - 60, a)); y = Math.max(120, Math.min(c.height - 62, b)); draw(); };
  root.addEventListener('click', e => { const k = e.target.closest('[data-room]')?.dataset.room; if (!k) return; if (k === 'save') return say(c, `${name}-${at[1]}개`); at = L.find(q => q[0] === k); for (const b of root.querySelectorAll('[aria-pressed]')) b.setAttribute('aria-pressed', b.dataset.room === k); draw(); });
  root.addEventListener('input', e => { const i = e.target.dataset.size; if (i != null) { if (e.target.value === '') return; size[i] = fixSize(e.target.value); draw(); } else if (e.target.id === 'room-k') draw(); });
  root.addEventListener('change', async e => {
    if (e.target.dataset.size != null) { e.target.value = size[e.target.dataset.size]; return; } const f = e.target.id === 'room-f' && e.target.files[0]; if (!f) return; e.target.value = '';
    try { const q = await createImageBitmap(f), y1 = Math.round(Math.max(600, Math.min(1440, W * q.height / q.width))), o = document.createElement('canvas'); o.width = W; o.height = y1; const z = Math.max(W / q.width, y1 / q.height), a = o.getContext('2d'); a.drawImage(q, (W - q.width * z) / 2, (y1 - q.height * z) / 2, q.width * z, q.height * z); q.close?.(); photo = o; c.height = y1; c.classList.add('mine'); $('#room-s').hidden = false; $('.room-p').firstChild.textContent = '다른 사진으로 바꾸기'; move(W * 0.3, y1 * 0.88); c.scrollIntoView({ block: 'nearest' }); }
    catch { $('#room-v').textContent = '이 사진을 읽지 못했습니다. 다른 사진을 골라 주세요.'; }
  });
  const spot = e => { const r = c.getBoundingClientRect(); return [(e.clientX - r.left) * W / r.width, (e.clientY - r.top) * c.height / r.height]; };
  c.onpointerdown = e => { if (!photo) return; const [a, b] = spot(e); drag = [a - x, b - y]; c.setPointerCapture(e.pointerId); }; c.onpointermove = e => { if (!drag) return; const [a, b] = spot(e); move(a - drag[0], b - drag[1]); }; c.onpointerup = c.onpointercancel = () => { drag = null; };
  c.onkeydown = e => { const q = { ArrowLeft: [-20, 0], ArrowRight: [20, 0], ArrowUp: [0, -20], ArrowDown: [0, 20] }[e.key]; if (!q || !photo) return; e.preventDefault(); move(x + q[0], y + q[1]); };
  draw();
}

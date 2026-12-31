// 첫 화면의 더미: 답을 보내기 전부터 석 달 뒤 안 팔릴 물건이 가게를 파묻고 있다. 수량을 바꾸면 바로 늘고 준다.
// 주문한 뒤에는 "내 창고"가 되어, 팔린 수를 적은 만큼 사라진다. 쌓는 셈은 bury.js 와 같고 개수는 계산서의 값을 받아 쓴다
import { h, raw, int } from './ui.js';
import { paint } from './pixel.js';
import { SIDE, keyOf, rects } from './goods.js';
import { MOST, fit, lift, pour, settle, step, world } from './bury.js';
import { sound } from './sound.js';
import { lean } from './tilt.js';

const LOW = 12, W = 390, H = 220, FULL = 1.48, heap = (left, w, y, of) => world(left, w, y, y * (!of ? 0.42 : of > 40 ? 0.1 : -0.7), LOW); // LOW: 가장 작은 물건. W, H: 첫 HTML 에 넣는 그림의 크기. 위쪽은 비워 두어, 많이 쌓여도 파묻힌 가게의 지붕이 보인다. of: 내 창고라면 처음 주문한 수. 적게 주문했으면 크게 그린다
export const label = (name, left, own) => own ? `내 창고에 남은 ${name} ${int(left)}개` : left ? `석 달 뒤 안 팔린 ${name} ${int(left)}개가 내 가게를 파묻은 그림` : `석 달 안에 다 나가서 비어 있는 가게 앞`;
// 스크립트가 돌기 전에도 보이는 그림. 물건 하나를 한 번 그려 두고 자리와 기울기만 바꿔 놓는다
export function still(left, seat, w = W, y = H) {
  if (!left) return ''; const o = settle(heap(left, w, y)), k = o.d * FULL / SIDE, f = v => +v.toFixed(1);
  return `<svg viewBox="0 0 ${w} ${y}" preserveAspectRatio="xMidYMax meet" aria-hidden="true"><defs><g id="unsold" shape-rendering="crispEdges">${rects(keyOf(seat)).map(([a, b, c, e, t]) => `<path fill="${t}" d="M${a - SIDE / 2} ${b - SIDE / 2}h${c}v${e}h-${c}z"/>`).join('')}</g></defs>${o.L.map(b => `<use href="#unsold" transform="translate(${f(b.x)} ${f(b.y)})rotate(${Math.round(b.a * 57.3) % 360})scale(${k.toFixed(2)})"/>`).join('')}</svg>`;
}
const live = () => typeof requestAnimationFrame === 'function' && typeof document.createElement === 'function';
export const pile = (id, left, seat, name, own) => h`<div class="pile" data-pile="${id}" data-of="${own || ''}" data-left="${left}" data-key="${seat.key}" data-slug="${seat.slug}" role="img" aria-label="${label(name, left, own)}">${live() ? '' : raw(still(left, seat))}</div>`;

const last = {}, box = new WeakMap(); // last: 다시 그려도 이어지게, 자리마다 마지막 개수
function start(e) {
  const id = e.dataset.pile, seat = { key: e.dataset.key, slug: e.dataset.slug }, c = document.createElement('canvas'), g = c.getContext('2d'), calmly = matchMedia('(prefers-reduced-motion:reduce)').matches; e.replaceChildren(c);
  let o, pic, dpr = 1, raf = 0, at = 0, owe = 0, calm = 0, age = 0, was = '', gone = false, off = () => {};
  const kind = () => { const k = Math.max(1, Math.round(o.d * FULL * dpr / SIDE)); pic = document.createElement('canvas'); pic.width = pic.height = SIDE * k; paint(pic.getContext('2d'), rects(keyOf(seat)), 0, 0, k); };
  const draw = () => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; const w = o.d * FULL; for (const b of [...o.L, ...o.G]) { const s = Math.sin(b.a) * dpr, q = Math.cos(b.a) * dpr; g.setTransform(q, s, -s, q, b.x * dpr, b.y * dpr); g.drawImage(pic, -w / 2, -w / 2, w, w); } };
  const lay = left => { const w = e.clientWidth, y = e.clientHeight; was = `${w}x${y}`; if (!w || !y) return false; dpr = Math.min(2, devicePixelRatio || 1); c.width = w * dpr; c.height = y * dpr; const pull = o?.g; o = settle(heap(left, w, y, +e.dataset.of)); if (pull) o.g = pull; kind(); draw(); return true; };
  const stop = () => { gone = true; cancelAnimationFrame(raf); raf = 0; off(); watch.disconnect(); };
  const loop = t => { raf = 0; if (!e.isConnected) return stop(); owe = Math.min(3, owe + (t - at) / 16.67); at = t; let v = 0; while (owe >= 1) { owe--; v = step(o); age++; calm = v < o.d * 0.01 ? calm + 1 : 0; } draw(); if (calm < 12 && age < 420) raf = requestAnimationFrame(loop); };
  const wake = () => { if (gone || !o) return; calm = age = 0; if (calmly) { settle(o); return draw(); } if (!raf) { at = performance.now(); owe = 1; raf = requestAnimationFrame(loop); } };
  const set = (left, next) => { // 늘면 위에서 떨어지고, 줄면 위에서부터 튀어 나간다
    e.dataset.left = last[id] = left; const type = next && keyOf(next) !== keyOf(seat); if (next) Object.assign(seat, { key: next.key, slug: next.slug }); if (!o && !lay(left)) return; const k = Math.min(left, MOST) - o.L.length; if (fit(o, left) || type) kind(); if (k > 0) pour(o, k); else if (k < 0) lift(o, -k); if (k || type) wake();
  };
  const watch = new ResizeObserver(() => { if (`${e.clientWidth}x${e.clientHeight}` !== was) lay(+e.dataset.left); }); watch.observe(e);
  const left = +e.dataset.left, from = last[id]; lay(from ?? left); if (from != null && from !== left) set(left); last[id] = left;
  c.onpointerdown = ev => { if (!o) return; const r = c.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top; let hit = 0; for (const b of o.L) { const q = Math.hypot(b.x - x, b.y - y); if (q < o.d * 1.6) { hit++; b.vy -= o.d * 0.42; b.vx += (b.x - x) / (q || 1) * o.d * 0.16; } } if (hit) { sound('pop'); wake(); } }; // 누르면 그 둘레가 튀어 오른다
  off = lean(v => { if (!o) return; o.g = { x: v.x * 0.5, y: Math.max(0.7, v.y) }; wake(); }); /* 칸이 낮아서 덜 쏠리게 한다. 끝까지 쏟는 것은 bury.js 의 화면에서 */ return { set, stop };
}
export function mount() { if (!live()) return; for (const e of document.querySelectorAll('[data-pile]')) if (!box.has(e)) box.set(e, start(e)); }
export function change(id, left, seat, name) { const e = document.querySelector(`[data-pile="${id}"]`), p = e && box.get(e); if (!p) return; if (+e.dataset.left === left && e.dataset.slug === seat.slug) return; e.setAttribute('aria-label', label(name, left)); e.dataset.slug = seat.slug; p.set(left, seat); }

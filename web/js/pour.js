// 안 팔릴 재고를 친구 폰에 쏟아 보기. 내 폰을 기울이면 재고가 친구 폰으로 가고, 친구는 진짜 살 것만 남기고 기울여 돌려준다.
// 쏟는 수는 계산서의 "석 달 뒤 남는 수"이고, 돌아온 수가 내가 떠안을 재고다. 두 폰은 server/pour.py 의 방으로 잇는다. 젠랭크는 부르지 않는다.
// 혼자 열면 한 화면에 두 폰이 나란히 서고, 그때 남긴 수는 살 사람으로 세지 않는다
import { h, raw, won, int } from './ui.js';
import { josa } from './fmt.js';
import { paint } from './pixel.js';
import { SIDE, keyOf, rects } from './goods.js';
import { LIMIT, thing } from './order.js';
import { MOST, settle, step, world } from './bury.js';
import { qrSvg } from './qr.js';
import { root, served, SITE } from './places.js';
import { sound } from './sound.js';
import * as T from './tilt.js';
import { shopSvg } from './night.js';
import { ask, counted, rare } from './seen.js';

const CODE = /^#pour=([A-Za-z0-9_-]{10})$/, HARD = 0.5, FLOW = 70; // HARD: 이만큼 기울이면 쏟는다. FLOW: 몇 칸(1/60초)에 걸쳐 넘어오나
export const codeOf = hash => CODE.exec(hash || '')?.[1] || null;
export const urlOf = id => `${location.origin}${root()}#pour=${id}`;
export const wrap = p => ({ q: p.seat.slug, o: Object.keys(LIMIT).map(k => p.o[k]), left: p.m.left }); // 서버에 보내는 것은 이것뿐이다

// ---- 셈과 글. 화면 없이도 돌아서 tests/pour.test.js 가 확인한다
// r: 방의 모습 { o 주문, all 처음 쏟은 수, stock 남은 재고, hold, guests }, best: 계산이 권하는 수(reply.js). to: 권하는 수 + 친구가 산다는 수. 처음 주문보다 늘리지는 않는다
// why: 조건마다 꼽은 친구 수(한 친구는 한 번), cut: 그 조건이 안 되면 빠질 수
export function tally(r, best) {
  const L = r.guests.filter(g => g.kept != null), kept = L.reduce((a, g) => a + g.kept, 0), why = {}, cut = {};
  for (const g of L) { for (const i of new Set([...(g.why || []), ...(g.must == null ? [] : [g.must])])) why[i] = (why[i] || 0) + 1; if (g.must != null && g.kept) cut[g.must] = (cut[g.must] || 0) + g.kept; }
  return { asked: L.length, yes: L.filter(g => g.kept).length, kept, best, why, cut, to: Math.min(r.o[0], best + kept) };
}
// 조건 0~2는 GenRank가 잰 AI 답변에서 센 것(seat.needs: [이름, 말한 AI 수, 공장에 물을 말])이고, 8과 9는 조건과 상관없는 까닭이다
export const PRICE = 8, NONE = 9, conds = seat => (seat.needs || []).slice(0, 3), among = (n, of) => n === of ? `AI ${n}곳 모두` : `AI ${of}곳 중 ${n}곳`;
export const whys = seat => [...conds(seat).map(([t, n], i) => [i, t, among(n, seat.of)]), [PRICE, '값이 비싸서'], [NONE, '필요 없어서']];
// "밝기 조절이 안 되면", "노트북 크기가 안 맞으면", "바다 향이 없으면". 조건의 끝말로 고른다
const tail = t => { const w = t.replace(/\([^)]*\)$/, ''); return josa(w, '이', '가').slice(w.length); }; // 괄호 앞 낱말에 맞춘다
export const unless = t => `${t}${tail(t)} ${/(위험|풀림)$/.test(t) ? '있으면' : /(크기|무게|길이|수|함량|농도.*|구성|방법|종류|차단율|칼로리|소재|가죽|종이|품질)$/.test(t) ? '안 맞으면' : /(칸|향|잔향|지퍼.*|잠금|용기|만년형|대용량|맛|식감|성분|보습|빛|단모.*)\)?$/.test(t) ? '없으면' : '안 되면'}`;
const top = o => { const L = Object.entries(o || {}).filter(([i, n]) => +i < 3 && n > 0).sort((a, b) => b[1] - a[1] || a[0] - b[0]); return L.length ? +L[0][0] : -1; };
export const wantOf = (p, seat) => !p || p.ask && p.ask !== seat.slug ? -1 : top(p.why) < conds(seat).length ? top(p.why) : -1; // 가장 많이 꼽은 조건의 차례
export const asking = (p, seat) => { const i = wantOf(p, seat); return i < 1 ? seat : { ...seat, needs: [seat.needs[i], ...seat.needs.filter((_, k) => k !== i)] }; }; // 친구가 꼽은 조건을 공장에 먼저 묻는다
export function wondered(p, seat) { // 가장 많이 꼽은 조건 한두 가지
  if (!p?.asked || wantOf(p, seat) < 0) return ''; const L = conds(seat).map((x, i) => [x, p.why[i] || 0]), most = Math.max(...L.map(x => x[1])), T = L.filter(x => x[1] === most).slice(0, 2).map(x => x[0]);
  return `${p.asked > 1 && T.length > 1 ? `${T.map(x => `${x[0]} ${int(most)}명`).join(', ')}이 꼽았습니다` : `친구 ${p.asked > 1 ? `${int(p.asked)}명 중 ${int(most)}명이` : '1명이'} ${josa(T.map(x => x[0]).join(', '), '을', '를')} 꼽았습니다`}(${T.length > 1 ? `AI ${seat.of}곳 중 ${T.map(x => `${x[1]}곳`).join(', ')}` : among(T[0][1], seat.of)}).`;
}
export const risk = (p, seat) => { const i = p && (!p.ask || p.ask === seat.slug) ? top(p.cut) : -1, c = conds(seat)[i], n = c && p.cut[i]; return !c ? '' : n >= p.kept ? `${unless(c[0])} 0개입니다.` : `${unless(c[0])} ${int(p.kept)}개 중 ${int(n)}개가 빠집니다.`; };
export const quiz = (p, seat) => { const c = conds(seat)[Math.max(0, wantOf(p, seat))]; return c ? `공장에 물을 것: "${c[2]}"` : ''; };
export const whySay = (t, seat) => { const w = wondered(t, seat), c = i => t.why[i] || 0, who = n => t.asked > 1 ? `친구 ${int(t.asked)}명 중 ${int(n)}명이` : '친구가'; return w ? `${w} ${quiz(t, seat)}` : c(PRICE) ? `${who(c(PRICE))} 값이 비싸다고 했습니다. 파는 값을 다시 보세요.` : c(NONE) ? `${who(c(NONE))} 지금은 필요 없다고 했습니다.` : `친구가 고른 조건이 없습니다. ${quiz(t, seat)}`.trim(); };
export const free = r => r.guests.some(g => g.kept == null && g.on);
export const stepOf = (r, { solo, next } = {}) => solo ? (solo.hold ? 'pick' : 'tried') : !r ? 'wait' : r.hold >= 0 ? (r.guests[r.hold]?.on === false ? 'cut' : 'away') : free(r) ? 'ready' : r.guests.some(g => g.kept != null) && !next ? 'back' : 'wait';
export function words(step, x) { // x: { name, price, n 쏟을(돌아온) 수, keep, t: tally }. [제목, 설명]
  const { name, n, keep = 0, t } = x;
  return {
    wait: ['친구 폰으로 QR을 찍으세요', `두 폰을 나란히 놓고 기울이면 안 팔릴 ${name} ${int(n)}개가 친구 폰에 쏟아집니다. 친구는 진짜 살 것만 남기고 돌려줍니다.`],
    ready: ['친구 폰이 이어졌습니다', '친구 폰이 있는 쪽으로 내 폰을 기울이거나 단추를 누르세요.'],
    away: ['친구가 고르고 있습니다', `${int(n)}개가 친구 폰에 있습니다. 살 것만 남기고 돌아옵니다.`],
    cut: ['친구 폰의 소식이 끊겼습니다', `${int(n)}개를 도로 가져온 뒤, 친구에게 QR을 다시 찍어 달라고 하세요.`],
    back: [n ? `${int(n)}개가 돌아왔습니다` : '친구들이 모두 가져갔습니다', t && `${!t.yes ? `친구 ${int(t.asked)}명 가운데 산다는 사람이 없었습니다.` : t.asked === 1 ? `친구가 ${int(t.kept)}개를 산다고 했습니다.` : `친구 ${int(t.asked)}명 가운데 ${int(t.yes)}명이 모두 ${int(t.kept)}개를 산다고 했습니다.`}${x.risk ? ` ${x.risk}` : ''}${n ? ` 그대로 시키면 ${josa(`${int(n)}개`, '은', '는')} 내가 떠안을 재고입니다.` : ''}`],
    pick: ['친구라면 몇 개 살까요?', `오른쪽이 친구 폰입니다. 한 개 ${won(x.price)}, 살 것만 누르세요. 진짜 친구는 왼쪽 QR을 찍으면 이어집니다.`],
    tried: [`${int(n)}개가 돌아왔습니다`, `${keep ? `${int(keep)}개를 남겼습니다. ` : ''}${x.risk ? `${x.risk} ` : ''}혼자 해 본 것이라 살 사람으로 세지 않습니다.`],
    hello: [`친구가 ${name} ${int(n)}개를 쏟으려고 합니다`, `안 팔릴까 걱정하는 재고입니다. 한 개 ${won(x.price)}이면 진짜 살 것만 남기고, 나머지는 돌려주세요.`],
    queue: ['두 폰을 나란히 놓고 기다리세요', '친구가 폰을 기울이면 이 화면으로 재고가 쏟아집니다.'],
    mine: [`${name} ${int(n)}개가 왔습니다`, `한 개 ${won(x.price)}. 진짜 살 것만 누르세요.${keep ? ' 다 골랐으면 친구 폰 쪽으로 기울이거나 단추를 누르세요.' : ''}`],
    gave: [keep ? `${int(keep)}개를 남기고 ${int(n)}개를 돌려줬습니다` : `${int(n)}개를 모두 돌려줬습니다`, x.must && keep ? `"${x.must} 안 사요"도 함께 전했습니다. 친구가 공장에 물어볼 조건입니다.` : n ? '왜 안 샀나요? 누르면 친구 폰에 바로 나오고, 공장에 물을 것이 됩니다.' : '친구 화면에 내가 살 수가 적혔습니다. 친구는 이 수를 보고 첫 주문을 정합니다.'],
    lost: ['연결이 끊겼습니다', '친구가 재고를 도로 가져갔거나 방이 닫혔습니다. 친구 폰의 QR을 다시 찍어 주세요.'],
  }[step];
}
export const giveSay = (keep, n) => keep && !n ? `${int(keep)}개 모두 살게요` : keep ? `${int(keep)}개만 남기고 돌려주기` : `안 사고 ${int(n)}개 모두 돌려주기`;
export const toSay = ({ best, kept, to }) => !kept ? `${int(to)}개는 계산이 권하는 수입니다. 산다는 친구가 없어 더하지 않았습니다.` : to < best + kept ? '친구가 산다는 수까지 더하면 처음 주문만큼 됩니다. 산다는 말이고 실제 판매는 아닙니다.' : `계산이 권하는 ${int(best)}개 + 친구가 산다는 ${int(kept)}개 = ${int(to)}개. 산다는 말이고 실제 판매는 아닙니다.`;
export const noted = (p, seat, day) => p?.ask === seat.slug && p.asked > 0 && /^\d{4}-\d\d-\d\d$/.test(p.day) ? `${day(p.day)}에 친구 ${int(p.asked)}명에게 쏟아 보니 ${p.kept ? `${int(p.kept)}개를 산다고 했습니다` : '산다는 사람이 없었습니다'}.` : ''; // 첫 화면에 남는 한 줄

// ---- 쏟아지는 칸. 셈은 bury.js 와 같고, 기울인 쪽 벽이 열린다
export function leave(o, side) { o.gate = side; o.g = { x: side, y: 0.35 }; } // 그쪽 벽을 연다
export function gone(o) { const was = o.L.length; o.L = o.L.filter(b => b.held || b.x > -o.r && b.x < o.w + o.r); return was - o.L.length; } // 벽을 넘어간 것
export function enter(o, k, side) { for (let i = 0; i < k; i++) o.L.push({ x: side > 0 ? -o.r : o.w + o.r, y: o.r + (o.y * 0.55 - o.r) * ((o.s = o.s * 16807 % 2147483647) / 2147483647), vx: side * o.d * 0.5, vy: 0, a: o.s % 7 - 3, in: side }); } // side: 어느 쪽으로 움직이며 들어오나
export function shelve(o) { const L = o.L.filter(b => b.held).sort((a, b) => a.k - b.k), gap = Math.min(o.d * 1.1, (o.w - o.d * 1.3) / Math.max(1, L.length - 1)); L.forEach((b, i) => { b.x += (o.d * 0.65 + i * gap - b.x) * 0.25; b.y += (o.d * 0.75 - b.y) * 0.25; b.a *= 0.8; b.vx = b.vy = 0; }); return L.length; } // 살 것은 위 선반으로
export function refit(o, all, w, y) { // 쏟아지는 도중에 칸의 크기가 바뀌면 지우지 않고 새 칸에 맞춰 옮긴다. 단계가 바뀔 때마다 칸의 높이가 달라진다
  const n = world(all, w, y, y * 0.3, 12), k = n.d / o.d; for (const b of o.L) { b.x *= w / o.w; b.y *= y / o.y; b.vx *= k; b.vy *= k; } return Object.assign(n, { L: o.L, g: o.g, s: o.s }, o.gate ? { gate: o.gate } : {});
}
export function tray(e, seat, all, still, tapped) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); e.replaceChildren(c); let o, pic, dpr = 1, raf = 0, at = 0, owe = 0, calm = 0, age = 0, size = '', want = 0, pins = 0, due = 0, from = 1, tick = 0, dead = false, pull = { x: 0, y: 1 };
  const draw = () => { if (!o) return; g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height); g.imageSmoothingEnabled = false; if (pins) { g.fillStyle = '#fffaf0'; g.fillRect(0, 0, c.width, o.d * 1.5 * dpr); } const w = o.d * 1.48; for (const b of o.L) { const s = Math.sin(b.a) * dpr, q = Math.cos(b.a) * dpr; g.setTransform(q, s, -s, q, b.x * dpr, b.y * dpr); g.drawImage(pic, -w / 2, -w / 2, w, w); } };
  const lay = moving => { const w = e.clientWidth, y = e.clientHeight, flow = moving && raf && o; size = `${w}x${y}`; if (!w || !y) return; dpr = Math.min(2, devicePixelRatio || 1); c.width = w * dpr; c.height = y * dpr; if (flow) o = refit(o, all, w, y); else { o = world(all, w, y, y * 0.3, 12); o.L.splice(Math.min(want, MOST)); o.g = { ...pull }; due = 0; settle(o); } const k = Math.max(1, Math.round(o.d * 1.48 * dpr / SIDE)); pic = document.createElement('canvas'); pic.width = pic.height = SIDE * k; paint(pic.getContext('2d'), rects(keyOf(seat)), 0, 0, k); if (!flow) { pin(pins); for (let i = 0; i < 40; i++) shelve(o); } draw(); };
  const loop = t => { raf = 0; if (dead || !o) return; owe = Math.min(3, owe + (t - at) / 16.67); at = t; let v = 0; while (owe >= 1) { owe--; tick++; if (due) { const k = Math.min(due, Math.ceil(Math.min(want, MOST) / FLOW)); due -= k; enter(o, k, from); } v = step(o); shelve(o); age++; if (o.gate) { gone(o); if (age > 200) o.L = o.L.filter(b => b.held); /* 끝까지 걸린 것 */ if (!o.L.some(b => !b.held)) { o.gate = 0; o.g = { ...pull }; } } calm = v < o.d * 0.01 && !due && !o.gate ? calm + 1 : 0; } draw(); if (due || o.gate || calm < 14 && age < 900) raf = requestAnimationFrame(loop); };
  const wake = () => { if (dead || !o) return; calm = age = 0; if (!raf) { at = performance.now(); owe = 1; raf = requestAnimationFrame(loop); } };
  const pin = (k, b) => { pins = k; if (!o) return; const L = o.L.filter(x => x.held).sort((x, y) => x.k - y.k); while (L.length > k) { const x = L.pop(); x.held = false; } while (L.length < k) { const x = b && !b.held ? b : o.L.filter(y => !y.held).sort((y, z) => y.y - z.y)[0]; b = null; if (!x) break; x.held = true; x.k = ++tray.k; L.push(x); } };
  const watch = new ResizeObserver(() => { if (`${e.clientWidth}x${e.clientHeight}` !== size) lay(true); }); watch.observe(e);
  let down = null; c.onpointerdown = ev => { down = [ev.clientX, ev.clientY]; }; c.onpointercancel = () => { down = null; };
  c.onpointerup = ev => { const d = down; down = null; if (!o || !tapped || !d || Math.hypot(ev.clientX - d[0], ev.clientY - d[1]) > 12) return; /* click 을 기다리면 아이폰이 바쁠 때 한 번이 빠진다 */ const r = c.getBoundingClientRect(), x = ev.clientX - r.left, y = ev.clientY - r.top, b = o.L.reduce((m, q) => { const d = Math.hypot(q.x - x, q.y - y); return d < o.r * 1.3 && (!m || d < m[1]) ? [q, d] : m; }, null)?.[0]; if (b) tapped(b.held ? -1 : 1, b); };
  return {
    show(n, side) { // 칸에 있을 수. 늘면 옆에서 밀려 들어오고, 비면 옆으로 쏟아져 나간다
      const was = want; want = n; if (n === was) return; if (still || !o || !side) return o && lay(); if (n > was) { from = side; due = Math.min(n, MOST) - o.L.length; if (o.gate) { o.gate = 0; o.L = []; due = Math.min(n, MOST); } o.g = { ...pull }; } else { due = 0; leave(o, side); } wake();
    },
    pins(k, b) { pin(k, b); if (still && o) { for (let i = 0; i < 40; i++) shelve(o); settle(o); return draw(); } wake(); },
    lean(v) { pull = { x: v.x * 0.8, y: Math.max(0.35, v.y) }; if (o && !o.gate) { o.g = { ...pull }; if (!still) wake(); } },
    stop() { dead = true; cancelAnimationFrame(raf); watch.disconnect(); },
  };
}
tray.k = 0;

const one = seat => `<svg viewBox="0 0 ${SIDE} ${SIDE}" aria-hidden="true" shape-rendering="crispEdges">${rects(keyOf(seat)).map(([a, b, c, e, t]) => `<path fill="${t}" d="M${a} ${b}h${c}v${e}h-${c}z"/>`).join('')}</svg>`;

// ---- 서버의 방
const sleep = ms => new Promise(r => setTimeout(r, ms));
async function call(path, body, signal) { let r, d; try { r = await fetch(`api/pour${path}`, body ? { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), signal } : { signal, cache: 'no-store' }); d = await r.json(); } catch { return { code: signal?.aborted ? 'STOP' : 'OFFLINE', error: '서버에 연결하지 못했습니다. 인터넷을 확인해 주세요.' }; } return r.ok ? d : { code: 'SERVER', error: '잠시 뒤 다시 해 주세요.', ...d }; }
async function listen(id, k, signal, got, lost) { // 달라진 것이 생길 때까지 서버가 붙들고 있다가 답한다
  let v = 0, bad = 0; while (!signal.aborted) { const t = Date.now(), r = await call(`/${id}?k=${encodeURIComponent(k)}&v=${v}`, null, signal); if (signal.aborted) return; if (r.code === 'GONE') return lost(); if (r.code) { bad++; if (bad > 1) got(null, r.error); await sleep(Math.min(5000, 700 * bad)); continue; } const same = v === r.v; bad = 0; v = r.v; got(r); if (same && Date.now() - t < 900) await sleep(900); }
}

// ---- 화면
let live = null; export const open = () => !!live, shut = () => live?.shut();
const phone = (k, t) => h`<section class="ph ${k}" aria-label="${t}"><p>${t} <b></b></p><div class="tray"></div><div class="pour-qr"></div><div class="pour-why"></div></section>`;
function stage({ cls, seat, all, still, done, tapped, tilted }) { // 두 쪽이 같이 쓰는 틀
  live?.shut(); const d = document.createElement('dialog'), stop = new AbortController(); d.className = `pour ${cls}`; d.setAttribute('aria-labelledby', 'pour-t');
  d.innerHTML = h`<header class="pour-h"><h2 id="pour-t" tabindex="-1"></h2><button type="button" class="ln" data-pour="close">닫기</button><p class="pour-s" aria-live="polite"></p></header><div class="pour-two">${phone('mine', '내 폰')}${phone('pal', '친구 폰')}</div><div class="pour-b"><div class="pour-a"></div><p class="pour-m" role="status"></p></div>`;
  document.body.append(d); d.showModal(); const $ = q => d.querySelector(q), A = tray($('.mine .tray'), seat, all, still, cls === 'guest' ? tapped : null), B = cls === 'guest' ? null : tray($('.pal .tray'), seat, all, still, tapped);
  let armed = false, t = 0, quiet = false, lock = null; const un = T.lean(v => { A.lean(v); B?.lean(v); if (Math.abs(v.x) < 0.3) armed = true; if (!armed || Math.abs(v.x) < HARD) { clearTimeout(t); t = 0; return; } if (!t) t = setTimeout(() => { t = 0; if (tilted(Math.sign(v.x))) armed = false; }, 220); });
  const awake = () => { if (document.visibilityState === 'visible') navigator.wakeLock?.request('screen').then(x => { if (stop.signal.aborted) x.release(); else lock = x; }, () => {}); }; awake(); document.addEventListener('visibilitychange', awake); // 기다리는 동안 화면이 꺼지지 않게
  d.addEventListener('close', () => { stop.abort(); clearTimeout(t); un(); A.stop(); B?.stop(); document.removeEventListener('visibilitychange', awake); lock?.release().catch(() => {}); d.remove(); live = null; done(quiet); });
  live = { shut() { quiet = true; d.close(); } };
  let was = ''; const put = (q, html) => { const e = $(q), s = String(html); if (e.dataset.was === s) return; const f = e.contains(document.activeElement) ? document.activeElement.dataset.pour : ''; e.dataset.was = s; e.innerHTML = s; if (f) (e.querySelector(`[data-pour="${f}"]`) || $('#pour-t')).focus({ preventScroll: true }); };
  const say = (k, x, acts) => { const [a, b] = words(k, x); d.dataset.step = k; put('#pour-t', h`${a}`); put('.pour-s', h`${b || ''}`); if (!same($('.pour-a'), acts)) put('.pour-a', acts); if (was !== k) { was = k; note(''); } }, note = t => { $('.pour-m').textContent = t; }, counts = (a, b) => { put('.mine b', h`${int(a)}개`); put('.pal b', h`${int(b)}개`); };
  return { d, $, A, B, put, say, note, counts, signal: stop.signal };
}
const btn = (k, t, c = 'ln') => h`<button type="button" class="${c}" data-pour="${k}">${t}</button>`;
// 같은 단추면 글자만 바꾼다. 새로 만들면 빠르게 이어 누를 때 누르던 단추가 사라져 한 번이 빠진다
function same(box, acts) {
  const t = document.createElement('div'); t.innerHTML = String(acts); const Q = e => [...e.querySelectorAll('[data-pour],[data-must],.must p,.pour-q b,.small1,.whyy')], a = Q(box), b = Q(t), id = e => e.dataset.pour || (e.dataset.must ? `m${e.dataset.must}` : 'b');
  if (!a.length || box.querySelectorAll('*').length !== t.querySelectorAll('*').length || a.map(id).join() !== b.map(id).join()) return false;
  a.forEach((e, i) => { if (e.textContent !== b[i].textContent) e.textContent = b[i].textContent; if ('disabled' in e && e.disabled !== b[i].disabled) e.disabled = b[i].disabled; const on = b[i].getAttribute('aria-pressed'); if (on != null) e.setAttribute('aria-pressed', on); }); return true;
}
const chooser = keep => h`<div class="pour-q"><button type="button" data-pour="less" aria-label="살 것 줄이기" ${keep ? '' : 'disabled'}>−</button><p>살 것 <b>${int(keep)}</b>개</p><button type="button" data-pour="more" aria-label="살 것 늘리기">+</button></div>`;

// 고르는 동안 누르는 조건 하나: "노트북 크기가 안 맞으면 안 사요". AI가 많이 말한 조건에서 나온다
const mustBar = (seat, must) => { const L = conds(seat); return L.length ? h`<div class="must"><p>${must == null ? '이게 안 되면 안 사요 (GenRank가 잰 AI 답변의 조건)' : `${unless(L[must][0])} 안 사요 (${among(L[must][1], seat.of)})`}</p>${L.map(([t], i) => h`<button type="button" data-must="${i}" aria-pressed="${must === i}" aria-label="${unless(t)} 안 사요">${t}</button>`)}</div>` : ''; };
const onMust = (X, then) => X.d.addEventListener('click', e => { const b = e.target.closest('[data-must]'); if (b) { sound('tap'); then(+b.dataset.must); } });
// 안 산 까닭 고르기. 눌린 모습은 누른 단추에만 바로 적어, 다시 그리느라 누름이 빠지지 않게 한다
const whyBox = (seat, on) => h`<p>${seat.needs?.length ? '무엇이 궁금해서 안 샀나요?' : '왜 안 샀나요?'}</p>${whys(seat).map(([i, t, n]) => h`<button type="button" data-why="${i}" aria-pressed="${on === i}" class="${n ? 'cond' : ''}">${t}${n ? h` <small>${n}</small>` : ''}</button>`)}${seat.needs?.length ? h`<p class="src">초록은 GenRank.com이 잰 AI 답변에서 함께 말한 조건</p>` : ''}`;
const onWhy = (X, set, then) => X.d.addEventListener('click', e => { const b = e.target.closest('[data-why]'); if (!b) return; const i = +b.dataset.why, on = !set.has(i); if (on) set.add(i); else set.delete(i); b.setAttribute('aria-pressed', on); sound('tap'); then(); });

// 내 폰. on: { p 지금 계산(reply.js plan), still, set(n) 주문 바꾸기, keep(tally) 물어본 결과 남기기, share(url) 링크 보내기, done(quiet) 닫은 뒤 }
export function host({ p, still, set, keep: save, share, done }) {
  const seat = p.seat, name = thing(seat.text), w = wrap(p), all = w.left, net = served(); let r = null, id = null, k = null, solo = { hold: true, keep: 0, must: null }, spilt = still, clear = still, next = false, busy = false, why = '', told = '', fell = false; const best = !p.a.loss && p.a.best >= 5 && p.a.best < p.o.n ? p.a.best : 0, alone = new Set();
  const X = stage({ cls: 'host', seat, all, still, done, tapped: (n, b) => pick((solo?.keep || 0) + n, b), tilted: side => { const s = now(); if (s === 'ready') { pour(side); return true; } if (s === 'pick' && solo.keep && side < 0) { give(); return true; } return false; } });
  const now = () => stepOf(r, { solo, next }), rest = () => r ? r.stock : all;
  const view = () => {
    const s = now(), t = r && tally(r, p.a.best), i = s === 'back' ? wantOf({ why: t.cut }, seat) : -1, lost = i >= 0 ? t.cut[i] : 0, n = solo && s === 'tried' ? all - solo.keep : rest(), q = s === 'tried' ? mock() : t, x = { name, price: p.o.price, n, keep: solo?.keep, t, risk: q && risk(q, seat) };
    if (fell && lost) { X.A.show(r.stock + lost, r.side); X.A.pins(0); X.counts(r.stock + lost, 0); X.say('back', x, h`<p class="whyy">${quiz(t, seat)}</p>${btn('copy', '공장에 이것부터 묻기', 'cta')}${btn('drop', `공장이 맞출 수 있다면`, 'line2')}<p class="small1">산다던 ${int(lost)}개를 뺀 주문은 ${int(Math.max(0, t.to - lost))}개입니다. 산다는 말이고 실제 판매는 아닙니다.</p>${counted(seat)}`); X.put('#pour-t', h`산다던 ${int(lost)}개도 돌아왔습니다`); X.put('.pour-s', h`${unless(conds(seat)[i][0])} 친구는 안 산다고 했습니다. 그대로 시키면 ${int(r.stock + lost)}개가 모두 내가 떠안을 재고입니다.`); return; }
    X.say(s, x, s === 'wait' ? h`${btn('solo', '친구 없이 먼저 해 보기', 'cta')}${id ? btn('share', '옆에 없는 친구에게 링크 보내기') : ''}` : s === 'ready' ? btn('pour', `${int(n)}개 쏟기`, 'cta') : s === 'away' ? btn('recall', '도로 가져오기', 'line2') : s === 'cut' ? btn('recall', `${int(n)}개 도로 가져오기`, 'cta')
      : s === 'pick' ? h`${mustBar(seat, solo.must)}${chooser(solo.keep)}${btn('give', giveSay(solo.keep, all - solo.keep), 'cta')}${conds(seat).length ? counted(seat) : ''}` : s === 'tried' ? h`<p class="whyy">${quiz(q, seat)}</p>${best ? btn('set', `계산이 권하는 ${int(best)}개로 바꾸기`, 'cta') : ''}${btn('link', '친구 폰 잇기', best ? 'line2' : 'cta')}${conds(seat).length ? h`${btn('copy', '이 질문 복사하기')}${counted(seat)}` : ''}`
      : h`${n ? h`<p class="whyy">${whySay(t, seat)}</p>` : ''}${t.to > 0 && t.to !== p.o.n ? btn('set', `${int(t.to)}개로 주문 바꾸기`, 'cta') : btn('close', t.to > 0 ? '이 수량 그대로 두기' : '물건을 다시 고르기', 'cta')}${lost ? btn('drop', `${unless(conds(seat)[i][0]).replace(/면$/, '면?')}`, 'line2') : ''}${n ? btn('next', '다음 친구에게 쏟기') : ''}<p class="small1">${toSay(t)}</p>${n && conds(seat).length ? counted(seat) : ''}`);
    const code = id ? raw(qrSvg(urlOf(id), '친구 폰으로 찍을 QR')) : !net ? h`<p>이 체험판에는 서버가 없어 두 폰을 잇지 못합니다.</p><a class="ln" href="${SITE}/">실제 사이트에서 잇기</a>` : why ? h`<p>${why}</p>${btn('retry', '다시 잇기')}` : h`<p>QR을 만드는 중</p>`; X.put('.pal .pour-qr', s === 'wait' ? code : ''); X.put('.mine .pour-qr', s === 'pick' && clear ? h`${code}${id ? btn('share', '링크 보내기') : ''}` : '');
    X.put('.pal .pour-why', s === 'tried' && n && !(solo.keep && solo.must != null) ? whyBox(seat, solo.pre) : '');
    if (solo && !spilt) { X.A.show(all, 0); X.counts(all, 0); } else if (solo) { X.A.show(solo.hold ? 0 : all - solo.keep, solo.hold ? 1 : -1); X.B.show(solo.hold ? all : solo.keep, solo.hold ? 1 : -1); X.B.pins(solo.keep); X.counts(solo.hold ? 0 : all - solo.keep, solo.hold ? all : solo.keep); }
    else { const a = r?.hold >= 0 ? 0 : rest(); X.A.show(a + lost, r?.side ? r.side : 0); X.A.pins(lost); X.B.pins(0); X.B.show(0, 0); X.counts(a, 0); }
  };
  const mock = () => { const why = {}, cut = {}; for (const i of alone) why[i] = 1; if (solo.must != null) { why[solo.must] = 1; if (solo.keep) cut[solo.must] = solo.keep; } return { asked: 1, kept: solo.keep, why, cut }; }; // 혼자 해 본 것
  const jot = () => { const q = mock(); if (wantOf(q, seat) >= 0) save({ ask: seat.slug, asked: 0, kept: 0, why: q.why, cut: {} }); }; // 물을 것만 남기고, 살 사람으로는 세지 않는다
  const got = (a, err) => { if (!a) return X.note(err); if (r && a.v < r.v) return; const was = r; r = a; X.note(''); if (solo && (free(r) || r.hold >= 0)) solo = null; /* 진짜 친구가 들어왔다 */ const t = tally(r, p.a.best), sig = JSON.stringify([t.asked, t.kept, t.why, t.cut]); if (t.asked && sig !== told) { if (told === '' || JSON.parse(told)[0] < t.asked) sound('down'); told = sig; setTimeout(() => { if (!X.signal.aborted) view(); }, 2200); save({ ask: seat.slug, asked: t.asked, kept: t.kept, why: t.why, cut: t.cut }); } else if (was && r.guests.length > was.guests.length) sound('pick'); view(); };
  const link = async () => { if (!net) return; why = ''; view(); const a = await call('', w, X.signal); if (X.signal.aborted) return; if (a.code) { why = a.error; return view(); } id = a.id; k = a.k; r = a; told = ''; view(); listen(id, k, X.signal, got, () => { id = null; r = null; why = '방이 닫혔습니다.'; view(); }); };
  const act = async (body, name1) => { if (busy) return; busy = true; const a = await call(`/${id}`, { k, ...body }, X.signal); busy = false; if (X.signal.aborted) return; if (a.v) got(a); if (a.code && a.code !== 'TURN') X.note(a.error); else if (name1) sound(name1); };
  const pour = side => { next = false; act({ do: 'pour', side }, 'door'); }, pick = (n, b) => { if (!solo?.hold) return; n = Math.max(0, Math.min(all, n)); if (n === solo.keep) return; solo.keep = n; sound('pop'); X.B.pins(n, b); view(); }, give = () => { solo.hold = false; solo.pre = solo.keep ? null : solo.must; if (!solo.keep && solo.must != null) alone.add(solo.must); jot(); sound('door'); view(); };
  const DO = { close: () => X.d.close(), solo: () => { solo = { hold: true, keep: 0, must: null }; spilt = clear = true; alone.clear(); sound('door'); view(); }, pour: () => pour(1), recall: () => act({ do: 'recall' }), drop: () => { fell = !fell; if (fell) sound('down'); view(); }, next: () => { fell = false; next = true; view(); }, less: () => pick(solo.keep - 1), more: () => pick(solo.keep + 1), give, link: () => { solo = null; view(); }, retry: link, copy: async () => { const c = conds(seat)[Math.max(0, wantOf(solo ? mock() : tally(r, p.a.best), seat))], t = `안녕하세요. ${name}, 주문하기 전에 확인할 것이 있습니다. ${c[2]}`; try { await navigator.clipboard.writeText(t); X.note('질문을 복사했습니다. 공장에 그대로 보내면 됩니다.'); } catch { X.note(t); } }, share: () => share(urlOf(id), name, rest(), X.note), set: () => { const n = solo ? best : tally(r, p.a.best).to; X.d.close(); set(n); } };
  X.d.addEventListener('click', e => { const q = e.target.closest('[data-pour]')?.dataset.pour; if (q) { if (!['pour', 'solo', 'give'].includes(q)) sound('tap'); DO[q]?.(); } });
  onWhy(X, alone, () => { if (!solo) return; if (!alone.has(solo.must)) solo.must = null; jot(); view(); }); onMust(X, i => { if (!solo?.hold) return; solo.must = solo.must === i ? null : i; view(); });
  if (!still) { const later = (ms, f) => setTimeout(() => { if (!X.signal.aborted) { f(); view(); } }, ms); later(350, () => { if (!spilt && solo) sound('door'); spilt = true; }); later(1500, () => { clear = true; }); } // 꽉 찬 모습을 잠깐 보여 준 뒤 쏟고, 다 비워지면 그 자리에 QR
  X.$('.mine').insertAdjacentHTML('beforeend', `<div class="pour-home">${shopSvg()}</div>`);
  view(); link(); X.$('#pour-t').focus({ preventScroll: true });
}

// 친구 폰. QR을 찍고 들어온 사람
export async function guest({ id, seats, still, done, fail }) {
  const first = await call(`/${id}`); if (first.code) return fail(first.code === 'GONE' ? '친구의 방이 닫혔습니다. QR을 새로 띄워 달라고 해 주세요' : first.error); const seat = seats.find(s => s.slug === first.q); if (!seat) return fail('이 물건은 지금 자료에 없어 열 수 없습니다');
  let r = first, k = null, s = 'hello', keep = 0, back = 0, must = null, busy = false; const name = thing(seat.text);
  const X = stage({ cls: 'guest', seat, all: first.all, still, done, tapped: (n, b) => pick(keep + n, b), tilted: side => { if (s !== 'mine' || !keep) return false; give(side); return true; } });
  const view = () => { X.say(s, { name, price: r.o[2], n: s === 'gave' ? back : r.stock, keep, must: must != null && unless(conds(seat)[must][0]) }, s === 'hello' ? btn('join', '받을 준비 됐어요', 'cta') : s === 'mine' ? h`${mustBar(seat, must)}${chooser(keep)}${btn('give', giveSay(keep, r.stock - keep), 'cta')}${conds(seat).length ? counted(seat) : ''}` : s === 'gave' || s === 'lost' ? h`${btn('close', '내가 팔 물건도 계산해 보기', 'cta')}${s === 'gave' && conds(seat).length ? counted(seat) : ''}${s === 'gave' && rare(seat) ? h`<p class="small1">${rare(seat)[0]} ${rare(seat)[1]}입니다(4주 동안). ${ask(seat, '이 질문의 답변')}</p>` : ''}` : ''); X.put('.mine .pour-why', s === 'gave' && back && !(keep && must != null) ? whyBox(seat, must) : ''); };
  const got = (a, err) => { if (!a) return X.note(err); if (a.v < r.v) return; r = a; X.note(''); if (s === 'queue' && r.hold === r.i) { s = 'mine'; X.A.show(r.stock, r.side); sound('down'); } view(); };
  const pick = (n, b) => { if (s !== 'mine') return; n = Math.max(0, Math.min(r.stock, n)); if (n === keep) return; keep = n; sound('pop'); X.A.pins(n, b); view(); };
  const give = async (side = -r.side || -1) => { if (busy || s !== 'mine') return; busy = true; const n = r.stock, a = await call(`/${id}`, { k, do: 'back', keep, side, must }, X.signal); busy = false; if (X.signal.aborted) return; if (a.code) return a.code === 'GONE' || a.code === 'BAD' ? lost() : X.note(a.error); back = n - keep; r = a; s = 'gave'; if (!keep && must != null) mine.add(must); sound('door'); X.A.show(keep, side); view(); };
  const lost = () => { if (s === 'gave') return; s = 'lost'; X.A.pins(0); X.A.show(0, -r.side || -1); view(); };
  const join = async () => { if (busy) return; busy = true; if (T.locked()) await T.ask(); /* 아이폰은 누른 순간에만 허락을 물을 수 있다 */ const a = await call(`/${id}`, { do: 'join' }, X.signal); busy = false; if (X.signal.aborted) return; if (a.code) return a.code === 'GONE' ? lost() : X.note(a.error); k = a.k; r = a; s = 'queue'; view(); listen(id, k, X.signal, got, lost); };
  const DO = { close: () => X.d.close(), join, give: () => give(), less: () => pick(keep - 1), more: () => pick(keep + 1) };
  X.d.addEventListener('click', e => { const q = e.target.closest('[data-pour]')?.dataset.pour; if (q) { if (q !== 'give') sound('tap'); DO[q]?.(); } });
  const mine = new Set(); let sent = Promise.resolve(); onWhy(X, mine, () => { sent = sent.then(async () => { const a = await call(`/${id}`, { k, do: 'why', why: [...mine] }, X.signal); if (a.code && !X.signal.aborted) X.note(a.code === 'GONE' ? '방이 닫혀 전하지 못했습니다.' : a.error); }); }); // 누른 차례대로 보낸다
  onMust(X, i => { if (s !== 'mine') return; must = must === i ? null : i; view(); });
  X.$('.mine').insertAdjacentHTML('beforeend', `<div class="pour-one">${String(raw(one(seat)))}</div>`); // 쏟아지기 전에는 무엇인지 크게 보여 준다
  view(); X.$('#pour-t').focus({ preventScroll: true });
}

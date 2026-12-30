// 답장을 누르면, 석 달 뒤에 안 팔리고 남은 상자가 화면으로 쏟아져 보내기 단추를 덮는다. 하나씩 밀어 치우거나 한꺼번에 치운다.
// 상자 수는 계산서가 센 "석 달 뒤 남는 수" 그대로다(reply.js plan). 여기서는 새로 계산하지 않는다
import { h, int } from './ui.js';
import { sound } from './sound.js';

export const MOST = 100; // 이보다 많으면 상자 하나가 물건 여러 개다
export const heap = left => { const k = Math.max(1, Math.ceil(left / MOST)); return { k, n: Math.ceil(left / k) }; };
// 상자 크기는 화면 크기로만 정한다. 그래야 덜 남으면 덜 쌓인다. 70개면 화면의 절반쯤
export const box = (w, y) => { const s = Math.max(34, Math.min(96, Math.sqrt(w * y / 140))), cols = Math.max(4, Math.floor(w / s)); return { cols, w: w / cols, h: w / cols * 0.78 }; };
const ART = '<svg viewBox="0 0 18 14" preserveAspectRatio="none" shape-rendering="crispEdges" aria-hidden="true"><path d="M0 0h18v14H0z" fill="#1d2b38"/><path d="M1 1h16v12H1z" fill="#c9803b"/><path d="M8 1h2v12H8z" fill="#f3d9a4"/><path d="M12 9h3v2h-3z" fill="#1d2b38"/></svg>';
export const words = (p, name) => { const { k } = heap(p.m.left); return h`<div class="pour-h"><p class="pour-t" id="pour-t">석 달 뒤, 안 팔린 ${name} <b>${int(p.m.left)}개</b></p><p>단추가 덮였습니다. 상자를 밀어서 치워 보세요.</p><p class="pour-n" aria-live="off">남은 상자 <b>${int(heap(p.m.left).n)}</b>개${k > 1 ? ` (상자 하나에 물건 ${int(k)}개)` : ''}</p><button type="button" class="cta dark">한꺼번에 치우기</button></div>`; };

export function pour(p, name, done) {
  const d = document.createElement('dialog'), { n } = heap(p.m.left); d.className = 'pour'; d.setAttribute('aria-labelledby', 'pour-t'); d.innerHTML = `${words(p, name)}<div class="pile" aria-hidden="true"></div>`; document.body.append(d); d.showModal();
  const pile = d.querySelector('.pile'), say = d.querySelector('.pour-n b'), all = d.querySelector('.cta'), g = box(innerWidth, innerHeight), stacks = Array.from({ length: g.cols }, () => []); let left = n, swept = false, rang = 0;
  const seat = (e, i, y) => { e.style.left = `${i * g.w}px`; e.style.bottom = `${y * g.h}px`; };
  pile.innerHTML = Array.from({ length: n }, () => `<i>${ART}</i>`).join('');
  [...pile.children].forEach((e, i) => { const top = n - Math.floor(i / g.cols) * g.cols, col = top < g.cols ? Math.floor((i % g.cols + 0.5) * g.cols / top) : i % g.cols; /* 맨 윗줄은 띄엄띄엄 */ e.style.width = `${g.w}px`; e.style.height = `${g.h}px`; e.style.setProperty('--wait', `${Math.round(i / n * 900 + i * 37 % 90)}ms`); e.at = col; seat(e, col, stacks[col].length); stacks[col].push(e); });
  const ping = () => { const t = performance.now(); if (t - rang > 70) { rang = t; sound('pop'); } };
  const sweep = () => { if (swept) return; swept = true; pile.classList.add('gone'); sound('door'); setTimeout(() => d.close(), 420); };
  const toss = (e, dx) => { if (swept || !e || e.classList.contains('off')) return; const s = stacks[e.at]; s.splice(s.indexOf(e), 1); s.forEach((x, y) => { x.classList.add('sat'); seat(x, x.at, y); }); e.style.setProperty('--dx', dx < 0 ? '-60vw' : '60vw'); e.classList.add('off'); setTimeout(() => e.remove(), 380); ping(); say.textContent = int(--left); if (!left) sweep(); };
  let was = null; const hit = ev => { const x = ev.clientX, y = ev.clientY, [u, v] = was || [x, y], k = Math.ceil(Math.hypot(x - u, y - v) / (g.h / 2)) || 1; was = [x, y]; // 빨리 밀면 사이가 비므로 지나온 길을 모두 짚는다
    const L = new Set(Array.from({ length: k }, (_, i) => document.elementFromPoint(u + (x - u) * (i + 1) / k, v + (y - v) * (i + 1) / k)?.closest('.pile i'))); for (const e of L) toss(e, x - u || x - innerWidth / 2); };
  pile.addEventListener('pointerdown', ev => { pile.on = true; was = null; try { ev.target.releasePointerCapture(ev.pointerId); } catch { /* 잡힌 것이 없으면 그만 */ } hit(ev); }); pile.addEventListener('pointermove', ev => { if (pile.on) hit(ev); }); for (const t of ['pointerup', 'pointercancel', 'pointerleave']) pile.addEventListener(t, () => { pile.on = false; });
  all.onclick = sweep; all.focus({ preventScroll: true }); d.addEventListener('close', () => { d.remove(); done(); }, { once: true }); sound('down');
}

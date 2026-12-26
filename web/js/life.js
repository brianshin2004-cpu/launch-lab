// 가게 앞의 생기: 말풍선, 캐릭터의 작은 행동, 떠오르는 숫자. 화면을 새로 그리면 사라지는 장식이라 저장하지 않는다
import { VOICE, PASS, STATE } from './quips.js';
import { showN } from './month.js';
import { openIds } from './state.js';
import { helped } from './cards.js';

const $ = s => document.querySelector(s), calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, any = L => L[Math.floor(Math.random() * L.length)];
export function moodOf(g) { // 주인 머리 위의 표시. 형편이 이어지는 동안 떠 있다
  const x = g.ledger.at(-1); if (!x) return null; if (g.energy < 32) return 'tired'; if (g.cash < Math.max(1e6, g.cfg.founder.capital * 0.15)) return 'worry'; if (x.buzz?.viral) return 'wow'; return x.profit > 0 && x.profit >= (g.ledger.at(-2)?.profit ?? 0) ? 'happy' : null;
}
export function lineOf(g, code) { // 지금 형편에서 할 법한 혼잣말
  const v = VOICE[code] || VOICE.TGW, x = g.ledger.at(-1), L = [...v.idle, ...v.idle]; if (g.energy < 32) return helped(g) && /직원은 없/.test(v.tired) ? '보고드립니다. 방전입니다.' : v.tired; if (!x) return any(v.idle);
  if (g.cash < Math.max(1e6, g.cfg.founder.capital * 0.15)) L.push(...STATE.broke, ...STATE.broke); if (x.lost >= 3) L.push(...STATE[x.limit === 'stock' ? 'stock' : 'lost']); if (g.cash > g.cfg.founder.capital * 1.5) L.push(...STATE.rich); if (openIds(g).length > 1) L.push(...STATE.sea);
  return any(L);
}
export function say(text, who = '.own', ms = 3600) { // 말하는 캐릭터 머리 위에 붙인다
  const box = $('.scene'), e = box?.querySelector(who); if (!e) return; box.querySelector('.say')?.remove();
  const a = box.getBoundingClientRect(), b = e.getBoundingClientRect(), d = document.createElement('p'); d.className = 'say'; d.setAttribute('aria-hidden', 'true'); d.textContent = text; box.append(d);
  const w = d.offsetWidth, x = b.left + b.width / 2 - a.left, left = Math.max(8, Math.min(a.width - w - 8, x - w / 2)); d.style.left = `${left}px`; d.style.bottom = `${Math.min(a.bottom - b.top + 6, a.height - d.offsetHeight - 4)}px`; d.style.setProperty('--tip', `${Math.max(14, Math.min(w - 14, x - left))}px`); setTimeout(() => d.remove(), ms);
}
const ACTS = ['jump', 'turn', 'dance', 'nap', 'run'];
export function act(name) { const e = $('.scene .own>g'); if (!e || calm()) return; e.classList.remove(...ACTS); void e.getBoundingClientRect(); e.classList.add(name); setTimeout(() => e.classList.remove(name), 2600); }
export function floats(items) { // 가게 위로 떠오르는 숫자
  const box = $('.scene'); if (!box || calm()) return; items.filter(Boolean).slice(0, 4).forEach(([t, good], i) => { const d = document.createElement('b'); d.className = `flt ${good ? '' : 'dn'}`; d.setAttribute('aria-hidden', 'true'); d.textContent = t; d.style.animationDelay = `${i * 0.5}s`; box.append(d); setTimeout(() => d.remove(), 2100 + i * 500); });
}
let timer;
export function wake(st) { // 가끔 혼잣말을 하거나 엉뚱한 행동을 한다
  clearTimeout(timer); if (st.screen !== 'play' || st.game?.over) return;
  timer = setTimeout(() => {
    if (!document.hidden && !$('#dlg').open && st.screen === 'play') { const pass = $('.scene .walk') && Math.random() < 0.3; if (pass) say(any(PASS), '.walk'); else { say(lineOf(st.game, st.me?.code || 'TGW')); if (Math.random() < 0.6) act(st.game.energy < 32 ? 'nap' : any(ACTS)); } }
    wake(st);
  }, 7000 + Math.random() * 6000);
}
export function countUp(root) { // 결과창의 숫자를 0에서 끌어올린다. 0.6초면 끝난다
  if (calm()) return; for (const e of root.querySelectorAll('[data-n]')) { const n = +e.dataset.n, f = showN(e), end = e.textContent; if (!n) continue; let k = 0; const go = () => { if (!e.isConnected) return; if (++k >= 13) { e.textContent = end; return; } e.textContent = f(n * (1 - (1 - k / 13) ** 2)); setTimeout(go, 45); }; go(); }
}

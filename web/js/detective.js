// 서버가 그린 자료 페이지에서 도는 부분: 시장과 분야 고르기, 창업 노트
import { keepNumbers } from './ui.js';
import * as N from './notes.js';
const $ = s => document.querySelector(s), at = p => `/${p}`;
const toast = t => { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); };
function notes(r) {
  const box = $('#notes'); if (!box) return; let el = box.querySelector('[data-notes]'); if (!el) { el = document.createElement('div'); el.dataset.notes = ''; box.append(el); }
  N.mount(el, { at, empty: '<p>아직 저장한 분석이 없어요.</p>' }); if (r && $('#noted')) $('#noted').textContent = N.SAID[r];
}
let turn = 0;
async function jump(to, focus) { // 고른 시장으로. 늦거나 끊겨도 지금 보던 분석은 남겨 둔다
  const my = ++turn, say = t => { const s = $('#state'); if (s) s.textContent = t; }, desk = $('.desk'); desk?.setAttribute('aria-busy', 'true'); say('고른 시장의 측정값을 불러오는 중입니다.');
  const slow = setTimeout(() => my === turn && say('응답이 늦습니다. 무료 서버가 깨어나는 데 1분쯤 걸릴 수 있습니다. 그대로 기다려 주세요.'), 4000);
  try {
    const r = await fetch(to), next = r.ok && new DOMParser().parseFromString(await r.text(), 'text/html').querySelector('main'); if (my !== turn) return; if (!next?.querySelector('.desk')) throw 0;
    const title = next.querySelector('h1').textContent; $('main').replaceWith(document.importNode(next, true)); document.title = `${title} | Launch Lab`; if (location.pathname !== to) history.pushState(null, '', to); notes(); document.getElementById(focus)?.focus({ preventScroll: true });
  } catch { if (my === turn) { say('불러오지 못했습니다. 아래는 조금 전까지 보던 시장입니다. 연결을 확인하고 다시 골라 주세요.'); desk?.removeAttribute('aria-busy'); reset(); } } finally { clearTimeout(slow); }
}
const reset = () => document.querySelectorAll('[data-jump]').forEach(s => { s.selectedIndex = Math.max(0, [...s.options].findIndex(o => o.defaultSelected)); });
document.addEventListener('change', e => { if (e.target.matches('[data-jump]')) jump(e.target.value, e.target.id); });
addEventListener('popstate', () => $('.desk') ? jump(location.pathname) : location.reload());
addEventListener('pageshow', reset);
keepNumbers(document.body); N.listen(notes, toast); notes();

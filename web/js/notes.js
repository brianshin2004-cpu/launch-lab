// 나의 창업 노트: 시장 탐정에서 담은 비교를 이 브라우저에 남기고, 새 측정이 나오면 그때와 견준다
import { h, raw } from './ui.js';
import { link } from './genrank.js';
import { store } from './fmt.js';
export const KEY = 'launchlab.notes', MOST = 30;
const LAND = { ko: ['한국', ''], en: ['북미', 'US'], ja: ['일본', 'JP'] }, str = x => typeof x === 'string' && x.length > 0 && x.length < 300, num = x => Number.isInteger(x) && x >= 0;
const side = x => Array.isArray(x) && str(x[0]) && str(x[1]) && num(x[2]) && num(x[3]) && x[3] > 0 && x[2] <= x[3];
const fine = x => x && Object.hasOwn(LAND, x.lang) && str(x.key) && str(x.cat) && /^\d{4}-\d\d-\d\d$/.test(x.week) && Array.isArray(x.brand) && x.brand.every(str) && x.brand.length === 2 && side(x.a) && side(x.b);
export const idOf = n => [n.lang, n.key, n.brand[0], n.a[0], n.b[0], n.week].join('|');
export function list(box = store()) { try { const L = JSON.parse(box.getItem(KEY)); return Array.isArray(L) ? L.filter(fine) : []; } catch { return []; } }
function put(L, box) { try { box.setItem(KEY, JSON.stringify(L)); return true; } catch { return false; } }
export function add(n, box = store()) { // 담은 결과: new, same, full, fail
  if (!fine(n)) return 'fail'; const L = list(box); if (L.some(x => idOf(x) === idOf(n))) return 'same'; if (L.length >= MOST) return 'full';
  return put([n, ...L], box) ? 'new' : 'fail';
}
export const drop = (id, box = store()) => put(list(box).filter(x => idOf(x) !== id), box);
export const SAID = { new: '창업 노트에 저장했습니다', same: '이미 저장한 분석입니다', full: `노트는 ${MOST}개까지 저장됩니다. 안 쓰는 것을 지워 주세요`, fail: '이 브라우저에 저장하지 못했습니다. 비공개 창이거나 저장 공간이 없을 수 있습니다' };

const rate = ([, , a, n]) => a / n * 100, gap = (a, b) => a - b;
// 저장한 값과 지금 값. 같은 조건으로 잰 것이 아니면 비교하지 않는다
export function compare(n, f) {
  if (!f) return { state: 'error' };
  const week = Object.fromEntries(f.qs), w = week[n.a[0]], x = f.brands[n.brand[0]], a = x?.[n.a[0]], b = x?.[n.b[0]];
  if (w === n.week && week[n.b[0]] === n.week) return { state: f.old ? 'late' : 'same' };
  if (!w || !week[n.b[0]] || !a || !b || w !== week[n.b[0]] || a[1] !== b[1] || !a[1]) return { state: 'none' };
  const now = gap(a[0] / a[1] * 100, b[0] / b[1] * 100);
  return { state: 'new', week: w, a, b, now, move: now - gap(rate(n.a), rate(n.b)) };
}
const pt = v => `${v > 0 ? '+' : ''}${v.toFixed(1)}%p`;
export function status(n, c) {
  if (!c) return h`<p class="tiny sub">최신 측정과 비교하는 중입니다</p>`;
  if (c.state === 'error') return h`<p class="tiny warn">지금 값을 불러오지 못했습니다. 저장한 값은 그대로 있습니다.</p>`;
  if (c.state === 'none') return h`<p class="tiny warn">분석 불가: 최신 측정에는 이 브랜드와 두 질문을 같은 조건으로 견줄 값이 없습니다.</p>`;
  if (c.state === 'late') return h`<p class="tiny sub">서버에 있는 값도 아직 ${n.week} 주입니다.</p>`;
  if (c.state === 'same') return h`<p class="tiny sub">지금도 이 값이 최신입니다. ${n.lang === 'ko' ? '한국 지수는 매주' : '이 지수는 매달'} 새로 나옵니다.</p>`;
  return h`<p class="tiny now"><b>최신 ${c.week} 주</b> 질문 1은 ${c.a[0]}/${c.a[1]}, 질문 2는 ${c.b[0]}/${c.b[1]}. 차이 ${pt(c.now).replace('+', '')} (저장 때보다 ${pt(c.move)})</p>`;
}
export const goTo = n => `simulation?cat=${encodeURIComponent(n.key)}${n.lang === 'ko' ? `&ask=${encodeURIComponent(n.b[0])}` : `&to=${LAND[n.lang][1]}`}`;
export function memo(n, c, at) {
  const src = (k, s, t) => h`<a class="src" href="${link(n.lang, k, s)}" target="_blank" rel="noopener">${t}</a> `;
  return h`<article class="memo"><p class="tiny sub">${LAND[n.lang][0]}, ${n.cat}. ${n.week} 주 측정${n.a[3] < 20 ? `, 답변이 질문마다 ${n.a[3]}개라 참고만` : ''}</p><h3>${n.brand[1]} <span class="num">${gap(rate(n.a), rate(n.b)).toFixed(1)}%p</span></h3>
  <ol><li>${n.a[1]} <b class="num">${n.a[2]}/${n.a[3]}</b></li><li>${n.b[1]} <b class="num">${n.b[2]}/${n.b[3]}</b></li></ol>${status(n, c)}
  <p class="tiny">출처: GenRank.com ${src('e', n.brand[0], '브랜드')}${src('q', n.a[0], '질문 1')}${src('q', n.b[0], '질문 2')}</p>
  <div class="row"><a class="pbtn" href="${at(goTo(n))}">이 시장에서 창업 실험하기</a><button type="button" class="link" data-forget="${idOf(n)}" aria-label="${n.brand[1]} 분석 지우기">지우기</button></div></article>`;
}

const seen = new Map(); // 분야마다 한 번만 읽는다
const facts = (lang, key) => { const k = `${lang}/${key}`; if (!seen.has(k)) seen.set(k, fetch(`/facts/${lang}/${encodeURIComponent(key)}.json`).then(r => r.ok ? r.json() : null).catch(() => null).then(f => { if (!f) seen.delete(k); return f; })); return seen.get(k); };
// 노트를 그릴 자리. at: 우리 페이지 주소를 만드는 함수, empty: 비었을 때 보일 말 (없으면 자리를 비워 둔다), most: 몇 개까지 보일지
export async function mount(el, { at, empty = '', most = MOST, head = '' }) {
  if (!el) return; const L = list(), show = L.slice(0, most), got = new Map(), turn = el.turn = (el.turn || 0) + 1;
  const paint = () => { el.innerHTML = L.length ? h`${raw(head)}${show.map(n => memo(n, got.get(n), at))}${L.length > most ? h`<p><a href="${at('market')}#notes">노트 ${L.length}개 모두 보기</a></p>` : ''}` : empty; };
  paint(); if (!show.length) return;
  await Promise.all(show.map(async n => got.set(n, compare(n, await facts(n.lang, n.key))))); if (el.turn === turn) paint();
}
const askFirst = yes => { if (window.confirm('이 분석을 노트에서 지울까요? 지운 뒤에는 되돌릴 수 없습니다.')) yes(); };
export function listen(redraw, toast, ask = askFirst) { // 저장, 지우기 단추. 화면이 몇 번 다시 그려져도 한 번만 건다
  document.addEventListener('click', e => {
    const s = e.target.closest('[data-note]'), d = e.target.closest('[data-forget]'); if (!s && !d) return;
    if (d) { const id = d.dataset.forget; return ask(() => { toast(drop(id) ? '노트에서 지웠습니다' : '지우지 못했습니다'); redraw(); document.querySelector('[data-forget]')?.focus(); }); }
    let r = 'fail'; try { r = add(JSON.parse(s.dataset.note)); } catch { /* 읽을 수 없는 값은 담지 않는다 */ } toast(SAID[r]); redraw(r);
  });
}

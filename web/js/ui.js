// 화면 도우미: 자동으로 글자를 안전하게 바꾸는 템플릿, 숫자 표기, 차트
import { int, won, pct } from './fmt.js';
export { int, won, pct };
class Raw { constructor(s) { this.s = s; } toString() { return this.s; } }
export const esc = x => String(x).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const put = v => v == null || v === false ? '' : v instanceof Raw ? v.s : Array.isArray(v) ? v.map(put).join('') : esc(v);
export const raw = s => new Raw(s); // 이 코드가 만든 그림에만 쓴다
export const h = (a, ...v) => new Raw(a.reduce((o, s, i) => o + s + (i < v.length ? v[i] === false && s.endsWith('aria-pressed="') ? 'false' : put(v[i]) : ''), '')); // 눌리지 않은 단추도 상태를 읽어 주게 false를 적는다

export const tag = k => h`<span class="tag ${{ real: 'real', calc: 'calc', guess: 'guess', demo: 'demo' }[k]}">${{ real: '젠랭크', calc: '계산', guess: '가정', demo: '예시' }[k]}</span>`;

export function hbars(items, max = Math.max(...items.map(i => i.v), 1e-9), fmt = x => pct(x)) {
  return items.map(i => h`<div class="hb ${i.me ? 'me' : ''}" title="${i.name}: ${fmt(i.v)}"><span>${i.url ? h`<a href="${i.url}" target="_blank" rel="noopener">${i.name}</a>` : i.name}</span><span class="t"><i style="width:${Math.max(0, Math.min(100, i.v / max * 100)).toFixed(1)}%"></i></span><span class="n">${fmt(i.v)}</span></div>`);
}

const charts = new Map(); let seq = 0;
function nice(lo, hi) { const raw = (hi - lo || 1) / 4, p = 10 ** Math.floor(Math.log10(raw)), st = [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= raw); const a = Math.floor(lo / st) * st, t = []; for (let v = a; v < hi + st * 0.999; v += st) t.push(Math.abs(v) < st / 1e6 ? 0 : v); return t; }

// series: [{name, color, v:[...]}], band: [{color, lo:[], hi:[]}]
export function lineChart({ months, series, band = [], fmt = won, height = 230, label, wide }) {
  const id = `c${++seq}`, W = Math.max(290, Math.min(innerWidth - 84, wide ? 1150 : 540)), H = height, L = 66, R = 14, T = 12, B = 26;
  const vals = [0, ...series.flatMap(s => s.v), ...band.flatMap(b => [...b.lo, ...b.hi])].filter(Number.isFinite);
  const ticks = nice(Math.min(...vals), Math.max(...vals)), y0 = ticks[0], y1 = ticks[ticks.length - 1];
  const x = i => L + (W - L - R) * (months.length > 1 ? i / (months.length - 1) : 0.5), y = v => T + (H - T - B) * (1 - (v - y0) / (y1 - y0 || 1));
  const path = v => v.map((z, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(z).toFixed(1)}`).join('');
  charts.set(id, { months, series, fmt, x, y, W, H });
  if (charts.size > 60) charts.delete(charts.keys().next().value);
  const every = Math.max(1, Math.ceil(months.length * 62 / (W - L - R)));
  return h`<div class="chart" data-chart="${id}">
  ${series.length > 1 ? h`<div class="leg">${series.map(s => h`<span><i style="background:${s.color}"></i>${s.name}</span>`)}${band.length ? h`<span class="sub">옅은 띠: 100번 중 80번이 들어가는 범위</span>` : ''}</div>` : ''}
  <svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${label}">
  ${ticks.map(t => h`<line x1="${L}" x2="${W - R}" y1="${y(t)}" y2="${y(t)}" stroke="${t === 0 ? '#7f908c' : '#e3e9e6'}"/><text x="${L - 8}" y="${y(t) + 4}" text-anchor="end">${fmt(t)}</text>`)}
  ${months.map((m, i) => i % every === 0 ? h`<text x="${x(i)}" y="${H - 6}" text-anchor="middle">${m}월차</text>` : '')}
  ${band.map(b => h`<path d="${path(b.hi)}${b.lo.map((_, i) => { const j = b.lo.length - 1 - i; return `L${x(j).toFixed(1)} ${y(b.lo[j]).toFixed(1)}`; }).join('')}Z" fill="${b.color}" opacity=".13"/>`)}
  ${series.map(s => h`<path d="${path(s.v)}" fill="none" stroke="${s.color}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${s.v.length === 1 ? h`<circle cx="${x(0)}" cy="${y(s.v[0])}" r="4" fill="${s.color}"/>` : ''}`)}
  <g class="cur" style="display:none"><line y1="${T}" y2="${H - B}" stroke="#566562"/>${series.map(s => h`<circle r="4.5" fill="${s.color}" stroke="#fff" stroke-width="2"/>`)}</g>
  </svg><div class="tip"></div></div>`;
}
document.addEventListener('pointermove', e => {
  const el = e.target.closest?.('.chart');
  document.querySelectorAll('.chart .tip').forEach(t => { if (!el || !el.contains(t)) { t.style.display = 'none'; const c = t.parentNode.querySelector('.cur'); if (c) c.style.display = 'none'; } });
  const c = el && charts.get(el.dataset.chart); if (!c) return;
  const svg = el.querySelector('svg'), b = svg.getBoundingClientRect(), px = (e.clientX - b.left) / b.width * c.W;
  let i = 0; c.months.forEach((_, j) => { if (Math.abs(c.x(j) - px) < Math.abs(c.x(i) - px)) i = j; });
  const g = el.querySelector('.cur'); g.style.display = '';
  g.querySelector('line').setAttribute('x1', c.x(i)); g.querySelector('line').setAttribute('x2', c.x(i));
  g.querySelectorAll('circle').forEach((o, k) => { const v = c.series[k].v[i]; o.style.display = v == null ? 'none' : ''; if (v != null) { o.setAttribute('cx', c.x(i)); o.setAttribute('cy', c.y(v)); } });
  const t = el.querySelector('.tip'); t.innerHTML = put(h`<b>${c.months[i]}월차</b>${c.series.map(s => h`<br>${s.name} ${s.v[i] == null ? '-' : c.fmt(s.v[i])}`)}`);
  t.style.display = 'block';
  const half = t.offsetWidth / 2, X = c.x(i) / c.W * b.width;
  t.style.left = `${Math.min(b.width - half, Math.max(half, X))}px`; t.style.top = `${svg.offsetTop + 6 + t.offsetHeight}px`;
});

// 사파리는 낱말을 붙여 두는 규칙(keep-all)에서 "1,500만원"을 쉼표 뒤에서 끊는다. 사파리에서만 숫자를 <num-b>로 감싸 한 줄에 둔다
export const pieces = t => t.split(/(\d+(?:[,.]\d+)+)/); // 홀수 번째가 숫자
const wrap = n => {
  const p = n.parentElement, L = pieces(n.data); if (L.length < 2 || !p || p instanceof SVGElement || /^(NUM-B|OPTION|TEXTAREA|SCRIPT|STYLE)$/.test(p.tagName) || /flex|grid/.test(getComputedStyle(p).display)) return;
  n.replaceWith(...L.map((t, i) => i % 2 ? Object.assign(document.createElement('num-b'), { textContent: t }) : t).filter(x => x !== ''));
};
export function keepNumbers(root) {
  if (!/AppleWebKit/.test(navigator.userAgent) || /Chrom(e|ium)\//.test(navigator.userAgent)) return;
  const fix = n => n.nodeType === 3 ? wrap(n) : n.nodeType === 1 && [...n.childNodes].forEach(fix);
  fix(root); new MutationObserver(list => list.forEach(m => m.addedNodes.forEach(n => n.isConnected && fix(n)))).observe(root, { childList: true, subtree: true });
}

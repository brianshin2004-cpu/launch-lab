import { h, won } from './ui.js';
import { LAND, STEP, LON0, LAT0 } from './land.js';
import { MARKETS } from './markets.js';
const X = lon => ((lon < LON0 ? lon + 360 : lon) - LON0) / STEP, Y = lat => (LAT0 - lat) / STEP;
let dots = '';
LAND.forEach((r, y) => { for (let x = 0; x < r.length; x++) if (r[x] === '#') dots += `M${x - 0.31} ${y}a.31 .31 0 1 0 .62 0a.31 .31 0 1 0-.62 0`; });
const SIDE = { KR: 'end', JP: 'start', GB: 'end', DE: 'start' };
export function worldMap(home, open = [], rev = {}, labels = true) {
  const at = id => [X(MARKETS[id].lon), Y(MARKETS[id].lat)], max = Math.max(1, ...Object.values(rev)), [hx, hy] = at(home);
  return h`<div class="map"><svg viewBox="-1 -1 146 54" role="img" aria-label="세계 지도. 판매 중: ${open.map(id => MARKETS[id].name).join(', ')}"><path class="land" d="${dots}"/>
  ${open.filter(id => id !== home).map(id => { const [x, y] = at(id), w = 0.35 + 0.9 * (rev[id] || 0) / max; return h`<path class="arc" style="stroke-width:${w.toFixed(2)}" d="M${hx} ${hy}Q${(hx + x) / 2} ${Math.min(hy, y) - 5 - Math.abs(hx - x) * 0.13} ${x} ${y}"/>`; })}
  ${Object.keys(MARKETS).map(id => { const [x, y] = at(id), on = open.includes(id), a = SIDE[id] || 'start', r = on ? 1 + 1.1 * Math.sqrt((rev[id] || 0) / max) : 0.7; return h`<g><title>${MARKETS[id].name}${on ? ` ${won(rev[id] || 0)}` : ''}</title><circle class="${id === home ? 'home' : on ? 'on' : 'pin'}" cx="${x}" cy="${y}" r="${r.toFixed(2)}"/>${labels ? h`<text class="${on ? '' : 'off'}" x="${x + (a === 'end' ? -r - 0.9 : r + 0.9)}" y="${y + 1}" text-anchor="${a}">${MARKETS[id].name}</text>` : ''}</g>`; })}
  </svg></div>`;
}

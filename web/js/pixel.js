// 픽셀 그림. 가게, 손님, 등장인물은 이 코드로 그린 원본이고 창업가 유형 여덟은 animals.js의 동물이다. 한 칸 = 사각형 하나, [x, y, 너비, 높이, 색]
import { ANIMALS, animalImg, animalIn } from './animals.js';
export const INK = '#1d2b38';
export const LOOKS = ['#e4572e', '#2a9d8f', '#3a6ea5', '#e0a11b', '#b0507a']; // 가게 색
const SKIN = '#f6c9a0', BLUSH = '#ee9a86';

function grid(rows, map, ox = 0, oy = 0) { // 글자 그림 -> 사각형. 같은 색이 이어지면 하나로
  const out = [];
  rows.forEach((r, y) => { for (let x = 0; x < r.length;) { const c = map[r[x]]; let n = 1; while (x + n < r.length && r[x + n] === r[x]) n++; if (c) out.push([ox + x, oy + y, n, 1, c]); x += n; } });
  return out;
}
function outline(rects, color = INK) { // 둘레에 진한 선
  const on = new Set(), edge = new Set(); for (const [x, y, w, h] of rects) for (let i = 0; i < w; i++) for (let j = 0; j < h; j++) on.add(`${x + i},${y + j}`);
  for (const k of on) { const [x, y] = k.split(',').map(Number); for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = `${x + a},${y + b}`; if (!on.has(n)) edge.add(n); } }
  return [...[...edge].map(k => { const [x, y] = k.split(',').map(Number); return [x, y, 1, 1, color]; }), ...rects];
}
const move = (r, dx, dy) => r.map(([x, y, w, h, c]) => [x + dx, y + dy, w, h, c]);

const BODY = [
  '....HHHHHH....', '..HHHHHHHHHH..', '..HHHHHHHHHH..', '..HHSSSSSSHH..', '..HSSSSSSSSH..', '..SSESSSSESS..', '..SSESSSSESS..', '..SMSSSSSSMS..', '...SSSLLSSS...', '.....SSSS.....',
  '...CCCCCCCC...', '..CCCCCCCCCC..', '..CCCCCCCCCC..', '..CCCCCCCCCC..', '..SCCCCCCCCS..', '...PPPPPPPP...', '...PPP..PPP...', '...BBB..BBB...'];
const TOP = { // 머리와 모자 (맨 위 세 줄 위에 겹친다)
  band: ['..............', '..............', '..............', '..RRRRRRRRRR..', '..............'],
  cap: ['...RRRRRRRR...', '..RRRRRRRRRR..', '..RRRRRRRRRRRR', '..............'],
  bun: ['.....HHHH.....', '.....HHHH.....', '......HH......', '....HHHHHH....'],
  beanie: ['......WW......', '....RRRRRR....', '...RRRRRRRR...', '..WWWWWWWWWW..', '..............'],
  beret: ['.....RRRRRRR..', '...RRRRRRRRRR.', '..RRRRRRRRR...', '..............'],
  chef: ['...WWWWWWWW...', '..WWWWWWWWWW..', '...WWWWWWWW...', '...WWWWWWWW...'],
};
const FACE = { glasses: ['.KKK..KKK.', '.KEKKKKEK.', '.KKK..KKK.'], goggles: ['.KKKKKKKK.', '.KAAKKAAK.', '.KKKKKKKK.'] };
const WEAR = { apron: ['..AAAAAA..', '..AAAAAA..', '..AAAAAA..', '..AAAAAA..'], tie: ['....RR....', '....RR....', '...RRRR...', '....RR....'], coat: ['WWW....WWW', 'WWW....WWW', 'WWW....WWW', 'WWW....WWW'], heart: ['..RR.RR...', '..RRRRR...', '...RRR....', '....R.....'] };
const PROP = {
  hammer: ['KKKKK', 'KKKKK', '..Y..', '..Y..', '..Y..', '..Y..'], rocket: ['..R..', '.WWW.', '.WAW.', '.WWW.', 'RWWWR', '..Y..'], lens: ['.KKK..', 'KAAAK.', 'KAAAK.', '.KKKK.', '....KK', '.....K'],
  globe: ['.AAA..', 'AGGAA.', 'AAGGA.', 'AGAAA.', '.AAA..', '.YYY..'], horn: ['....R.', '..RRR.', 'WRRRR.', 'WRRRR.', '..RRR.', '....R.'], phone: ['KKKKK', 'KRRRK', 'KRWRK', 'KRRRK', 'KKKKK', 'KKWKK'],
  cup: ['.WWWW..', '.WWWWW.', '.WWWW.W', '.WWWWW.', '.WWWW..'], parcel: ['YYYYYY', 'YYWWYY', 'YYWWYY', 'YYYYYY', 'YYYYYY'], film: ['RWRWRW', 'KKKKKK', 'KAAAAK', 'KAAAAK', 'KKKKKK'],
  card: ['WWWWWW', 'WRWRWR', 'WWWWWW', 'WRWRWW', 'WWWWWW'], chart: ['WWWWWW', 'WWWWGW', 'WWGWGW', 'WGGWGW', 'WWWWWW'],
};
const WHO = { // 가게 앞 손님들. 동물 그림을 불러오지 못했을 때도 쓴다
  PGF: { hair: '#5b3a29', cloth: '#c97b36', pants: '#4b5a6a', top: 'band', wear: 'apron', prop: 'hammer', a: '#8a5a33', r: '#e4572e' },
  PGW: { hair: '#2e2a33', cloth: '#e0a11b', pants: '#39506b', top: 'cap', prop: 'rocket', r: '#e4572e' },
  PCF: { hair: '#6d6f7b', cloth: '#7fb7be', pants: '#4b5a6a', face: 'glasses', wear: 'coat', prop: 'lens', r: '#e4572e' },
  PCW: { hair: '#3b2b23', cloth: '#364f6b', pants: '#26313d', top: 'beret', prop: 'globe', r: '#2a9d8f' },
  TGF: { hair: '#8c3b2a', cloth: '#2a9d8f', pants: '#4b5a6a', top: 'chef', wear: 'apron', prop: 'horn', a: '#fff4d9', r: '#e4572e' },
  TGW: { hair: '#4a2f5b', cloth: '#b0507a', pants: '#26313d', top: 'beanie', prop: 'phone', r: '#e4572e' },
  TCF: { hair: '#a4622c', cloth: '#f0b7a4', pants: '#7a4b5b', top: 'bun', wear: 'heart', prop: 'card', r: '#d8405b' },
  TCW: { hair: '#1f2a36', cloth: '#dfe7ea', pants: '#26313d', face: 'glasses', wear: 'tie', prop: 'chart', r: '#3a6ea5' },
};
const NPC = { // 이야기에 나오는 사람들
  maker: { hair: '#8a8f98', cloth: '#5b7f9e', pants: '#39506b', top: 'cap', wear: 'apron', prop: 'hammer', a: '#7a99b3', r: '#e0a11b' },
  fan: { hair: '#7b4a2d', cloth: '#c9a7e0', pants: '#6b5b8a', top: 'bun', wear: 'heart', prop: 'phone', r: '#d8405b' },
  star: { hair: '#e08aa6', cloth: '#f2c84b', pants: '#4b5a6a', top: 'beret', prop: 'film', r: '#d8405b' },
  rival: { hair: '#26252b', cloth: '#7d2f3f', pants: '#26313d', wear: 'tie', prop: 'chart', r: '#f0c04a' },
  yujin: { hair: '#23303a', cloth: '#8d7cc0', pants: '#4a4560', top: 'bun', face: 'glasses', prop: 'lens', r: '#d8405b' },
  post: { hair: '#3b2b23', cloth: '#3a6ea5', pants: '#2c4a6b', top: 'cap', prop: 'parcel', r: '#2a5b8f' },
  senior: { hair: '#5a4638', cloth: '#8a9a6b', pants: '#4a4238', face: 'glasses', wear: 'coat', prop: 'cup', r: '#e4572e' },
};
const MORI = [['.....RR.......', '......K.......', '..WWWWWWWWWW..', '.WWWWWWWWWWWW.', '.WDDDDDDDDDDW.', '.WDDADDDDADDW.', '.WDDADDDDADDW.', '.WDDDDAADDDDW.', '.WWWWWWWWWWWW.', '..WWWWWWWWWW..', '.....GGGG.....', '..CCCCCCCCCC..', '.WCCCYYYYCCCW.', '.WCCCYYYYCCCW.', '..CCCCCCCCCC..', '...GG....GG...', '..GGG....GGG..'], { R: '#e4572e', K: INK, W: '#eef4f6', D: '#24404f', A: '#7fe0d0', G: '#8fa3ad', C: '#2a9d8f', Y: '#f0c04a' }];
const MOOD = { // 얼굴 위에 겹친다 (10 x 6)
  wow: ['..K....K..', '.WW....WW.', '.WE....EW.', '..........', '...KKKK...', '...KRRK...'], worry: ['...K..K...', '..K....K..', '..E....E..', '..E....E..', '..........', '...KKKK...'], happy: ['..........', '..EE..EE..', '.E......E.', '..........', '...LLLL...', '....LL....'],
};
export const PERSON = { w: 24, h: 24 };
export function person(code, { prop = true, mood } = {}) {
  if (code === 'mori') return outline(grid(MORI[0], MORI[1], 1, 6));
  const p = WHO[code] || NPC[code] || WHO.TGW, map = { H: p.hair, S: SKIN, E: INK, M: BLUSH, L: '#b5533c', C: p.cloth, P: p.pants, B: '#4a3328', R: p.r, W: '#ffffff', K: INK, A: p.a || '#8fd3ee', G: '#5fa845', Y: '#d9a441' };
  let r = grid(BODY, map, 1, 4);
  if (p.wear) r.push(...grid(WEAR[p.wear], map, 3, 14));
  if (p.top) r.push(...grid(TOP[p.top], map, 1, p.top === 'band' ? 4 : 2));
  if (MOOD[mood]) { r.push([5, 9, 6, 2, SKIN], [6, 12, 4, 1, SKIN], ...grid(MOOD[mood], { ...map, R: '#d8405b' }, 3, 8)); }
  if (p.face && mood !== 'wow') r.push(...grid(FACE[p.face], map, 3, 8));
  r = outline(r);
  if (prop && p.prop) r.push(...outline(grid(PROP[p.prop], { ...map, A: '#8fd3ee' }, 17, 13)));
  return r;
}

const ICONS = {
  goods: [['..YYYYYYYY..', '.YYYYWWYYYY.', '.OOOOWWOOOO.', '.OOOOWWOOOO.', '.OOOOOOOOOO.', '.OOOOOOOOOO.', '.OOOOOOOOOO.', '.OOOOOOOOOO.'], { Y: '#e6b566', O: '#c98d3e', W: '#fff4d9' }],
  digital: [['.BBBBBBBBB..', '.BBWWWWWBBB.', '.BBWWWWWBBB.', '.BBBBBBBBBB.', '.BWWWWWWWWB.', '.BWKKKKKKWB.', '.BWWWWWWWWB.', '.BWKKKKWWWB.'], { B: '#3a6ea5', W: '#ffffff', K: '#9fb3c4' }],
  saas: [['...KKKKKK...', '...KAAAAK...', '...KAWAAK...', '...KAAAAK...', '...KARRAK...', '...KAAAAK...', '...KKKKKK...', '...KKWWKK...'], { K: '#39434f', A: '#8fd3ee', W: '#ffffff', R: '#e4572e' }],
  service: [['.WWWWWWWWW..', '.WWWWWWWWWW.', '.WKWKWKWWWW.', '.WWWWWWWWWW.', '.WWWWWWWWWW.', '..WW........', '..W.........'], { W: '#ffffff', K: '#2a9d8f' }],
  reels: [['.KKKKKKKKKK.', '.KRRRRRRRRK.', '.KRRWWRRRRK.', '.KRRWWWWRRK.', '.KRRWWWWRRK.', '.KRRWWRRRRK.', '.KRRRRRRRRK.', '.KKKKKKKKKK.'], { K: '#39434f', R: '#d8405b', W: '#ffffff' }],
  collab: [['..RR....RR..', '.RRRR..RRRR.', '.RRRRRRRRRR.', '.RRRRRRRRRR.', '..RRRRRRRR..', '...RRRRRR...', '....RRRR....', '.....RR.....'], { R: '#d8405b' }],
  live: [['...KKKKKK...', '...KWWWWK...', '...KWWWWK...', '...KKKKKK...', '....KKKK....', '.....YY.....', '.....YY.....', '...YYYYYY...'], { K: '#5a6b7a', W: '#cdd8df', Y: '#d9a441' }],
  popup: [['.RRWWRRWWRR.', '.RRWWRRWWRR.', '.R.W.RR.W.R.', '..Y......Y..', '..Y......Y..', '.OOOOOOOOOO.', '.OOOOOOOOOO.', '..O......O..'], { R: '#e4572e', W: '#ffffff', Y: '#a87b3c', O: '#c98d3e' }],
  cup: [['..YYYYYYYY..', '.YYYYWYYYYY.', '.Y.YYWYYY.Y.', '.YYYYYYYYYY.', '...YYYYYY...', '....YYYY....', '.....YY.....', '...OOOOOO...'], { Y: '#f0c04a', W: '#fff4d9', O: '#a87b3c' }],
  heart: [['..RR....RR..', '.RRRR..RRRR.', '.RWRRRRRRRR.', '.RRRRRRRRRR.', '..RRRRRRRR..', '...RRRRRR...', '....RRRR....', '.....RR.....'], { R: '#d8405b', W: '#f7b8c4' }],
  cash: [['............', '.GGGGGGGGGG.', '.GWGGYYGGWG.', '.GGGYYYYGGG.', '.GGGYYYYGGG.', '.GWGGYYGGWG.', '.GGGGGGGGGG.', '............'], { G: '#4f9a63', W: '#d6efd9', Y: '#f0c04a' }],
  bolt: [['.....YYYY...', '....YYYY....', '...YYYY.....', '..YYYYYYY...', '.....YYY....', '....YYY.....', '...YY.......', '..Y.........'], { Y: '#f0a81b' }],
  gem: [['...AAAAAA...', '..AWWAAAAA..', '.AWWAAAAAAA.', '.AAAAAAAAAA.', '..AAAAAAAA..', '...AAAAAA...', '....AAAA....', '.....AA.....'], { A: '#5bb7d6', W: '#e4f6fc' }],
  shield: [['.BBBBBBBBBB.', '.BWWBBBBBBB.', '.BWBBBBBBBB.', '.BBBBBBBBBB.', '..BBBBBBBB..', '..BBBBBBBB..', '...BBBBBB...', '.....BB.....'], { B: '#3a6ea5', W: '#bcd6ee' }],
  people: [['..HH....HH..', '.HSSH..HSSH.', '..SS....SS..', '.CCCC..DDDD.', '.CCCC..DDDD.', '.CCCC..DDDD.', '.C..C..D..D.', '............'], { H: '#4a3328', S: SKIN, C: '#2a9d8f', D: '#b0507a' }],
  badge: [['...YYYYYY...', '..YYWWYYYY..', '..YWYYYYYY..', '..YYYYYYYY..', '..YYYYYYYY..', '...YYYYYY...', '..RR....RR..', '..RR....RR..'], { Y: '#f0c04a', W: '#fff4d9', R: '#d8405b' }],
};
export const icon = name => outline(grid(ICONS[name][0], ICONS[name][1], 1, 1));
export const ICON = { w: 14, h: 11 };

const win = (x, y, w = 5, h = 5) => [[x, y, w, h, INK], [x + 1, y + 1, w - 2, h - 2, '#ffe08a'], [x + 1, y + 1, 1, h - 2, '#fff4c8']];
function awning(x, y, w, c) { const o = [[x - 1, y - 1, w + 2, 1, INK]]; for (let i = 0; i < w; i += 4) { const k = (i / 4) % 2 ? '#ffffff' : c, n = Math.min(4, w - i); o.push([x + i, y, n, 4, k], [x + i, y + 4, n, 1, INK]); if (n > 2) o.push([x + i + 1, y + 4, n - 2, 1, k], [x + i + 1, y + 5, n - 2, 1, INK]); } return o; }
const box = (x, y, w, h, c) => [[x - 1, y - 1, w + 2, h + 2, INK], [x, y, w, h, c]];
export const SHOP = { w: 48, h: 60 };
export function shop(level, look = 0) { // 바닥은 y=60. sign = 간판 자리
  const c = LOOKS[look % LOOKS.length], o = []; let sign;
  if (level <= 0) { o.push(...box(7, 34, 2, 26, '#a87b3c'), ...box(39, 34, 2, 26, '#a87b3c'), ...box(5, 49, 38, 11, '#c98d3e'), [5, 52, 38, 1, '#a87034'], [5, 56, 38, 1, '#a87034'], ...box(10, 45, 6, 3, '#e6b566'), ...box(19, 44, 5, 4, '#8fd3ee'), ...box(28, 45, 8, 3, '#f0b7a4'), ...awning(4, 30, 40, c)); sign = [8, 21, 32, 7]; }
  else if (level === 1) { o.push(...box(4, 32, 40, 28, '#fff1d6'), ...box(30, 44, 9, 16, '#8a5a33'), [37, 52, 1, 2, '#f0c04a'], ...box(8, 44, 18, 9, '#8fd3ee'), [9, 45, 5, 1, '#e4f6fc'], [9, 46, 2, 2, '#e4f6fc'], ...box(8, 55, 18, 2, '#c98d3e'), ...awning(4, 35, 40, c)); sign = [8, 23, 32, 8]; }
  else if (level === 2) { o.push(...box(3, 16, 42, 44, '#ffe3c2'), ...win(8, 20, 7, 8), ...win(20, 20, 7, 8), ...win(32, 20, 7, 8), ...box(20, 46, 9, 14, '#8a5a33'), [27, 53, 1, 2, '#f0c04a'], ...box(6, 46, 11, 9, '#8fd3ee'), ...box(32, 46, 10, 9, '#8fd3ee'), [7, 47, 3, 1, '#e4f6fc'], [33, 47, 3, 1, '#e4f6fc'], ...awning(3, 38, 42, c)); sign = [7, 30, 34, 7]; }
  else if (level === 3) { o.push(...box(5, 10, 38, 50, '#d5dfe6'), [5, 10, 4, 50, '#b9c7d1']); for (let y = 21; y < 46; y += 8) for (let x = 11; x < 40; x += 8) o.push(...win(x, y, 6, 6)); o.push(...box(18, 49, 13, 11, '#8fd3ee'), [24, 49, 1, 11, INK], ...awning(14, 45, 21, c)); sign = [9, 11, 30, 7]; }
  else { o.push([23, 0, 2, 6, INK], ...box(24, 1, 7, 3, c), ...box(12, 6, 24, 54, '#3f6f8f'), [12, 6, 3, 54, '#5d93b5'], ...box(3, 30, 9, 30, '#d5dfe6'), ...box(37, 24, 9, 36, '#d5dfe6')); for (let y = 18; y < 48; y += 6) for (let x = 16; x < 34; x += 6) o.push(...win(x, y, 5, 5)); for (let y = 33; y < 56; y += 7) o.push(...win(5, y, 5, 5)); for (let y = 27; y < 56; y += 7) o.push(...win(39, y, 5, 5)); o.push(...box(19, 50, 11, 10, '#8fd3ee'), [24, 50, 1, 10, INK]); sign = [13, 8, 22, 7]; }
  return { rects: o, sign };
}

const raw = r => r.map(([x, y, w, h, c]) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`).join('');
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const signText = (s, name, c) => { const [x, y, w, h] = s, t = [...String(name || '')].slice(0, 12).join(''), wide = [...t].reduce((a, k) => a + (k.charCodeAt(0) > 255 ? 1 : 0.58), 0) || 1, z = Math.min(h - 2, (w - 3) / wide); return `${raw([...box(x, y, w, h, c)])}<text x="${x + w / 2}" y="${(y + h / 2 + z * 0.36).toFixed(2)}" font-size="${z.toFixed(2)}" text-anchor="middle" fill="#fff" font-weight="800">${esc(t)}</text>`; };
const svg = (w, h, body, label, cls = '', extra = '') => `<svg class="px ${cls}" viewBox="0 0 ${w} ${h}" shape-rendering="crispEdges" ${label ? `role="img" aria-label="${esc(label)}"` : 'aria-hidden="true"'} ${extra}>${body}</svg>`;
export const personSvg = (code, label, o) => ANIMALS[code] ? animalImg(code, label ? esc(label) : '') : svg(o?.prop === false ? 16 : PERSON.w, PERSON.h, raw(person(code, o)), label, 'who');
export const iconSvg = name => svg(ICON.w, ICON.h, raw(icon(name)), '', 'ic');
export function shopSvg(level, look, name, label) { const s = shop(level, look); return svg(SHOP.w, SHOP.h + 2, `${raw([[0, 60, 48, 2, '#5b8c4a']])}${raw(s.rects)}${signText(s.sign, name, LOOKS[look % LOOKS.length])}`, label, 'shop'); }

const cloud = (x, y) => [[x + 3, y, 8, 2, '#fff'], [x, y + 2, 15, 3, '#fff'], [x + 6, y - 2, 5, 2, '#fff']];
const tree = (x, y = 60) => [...box(x + 3, y - 6, 2, 6, '#8a5a33'), ...box(x, y - 14, 8, 8, '#5fa845'), [x + 1, y - 13, 3, 2, '#86c96a']];
export function townSvg(w = 300, walkers = ['TGW', 'PCF', 'TGF']) { // 노점에서 본사까지 자라는 동네
  const H = 84, o = [...cloud(20, 14), ...cloud(118, 8), ...cloud(206, 18), ...cloud(270, 9)], far = [[0, 22], [24, 30], [46, 18], [70, 26], [98, 34], [126, 22], [150, 38], [178, 28], [204, 40], [232, 26], [258, 36], [282, 24]];
  for (const [x, h] of far) o.push([x, 66 - h, 20, h, '#a9dcea']);
  o.push([0, 66, w, 3, '#79b85c'], [0, 69, w, 1, INK], [0, 70, w, 14, '#d9c7a0'], [0, 70, w, 1, '#efe2c2']); for (let x = 4; x < w; x += 16) o.push([x, 77, 8, 1, '#b9a57c']);
  const spots = [[4, 0, 0, '노점'], [60, 1, 1, '작은 가게'], [118, 2, 3, '인기 매장'], [178, 3, 2, '본사'], [240, 4, 0, '글로벌']];
  const shops = spots.map(([x, lv, look, t]) => { const s = shop(lv, look); return `<g transform="translate(${x} 9)">${raw(s.rects)}${signText(s.sign, t, LOOKS[look])}</g>`; }).join('');
  const people = walkers.map((c, i) => animalIn(c, [42, 162, 247][i], 80, 27)).join('');
  return svg(w, H, raw(o) + raw([...tree(52, 69), ...tree(109, 69), ...tree(168, 69), ...tree(230, 69)]) + shops + people, '노점이 작은 가게, 인기 매장, 본사, 글로벌 본사로 커지는 동네', 'town', 'preserveAspectRatio="xMidYMax slice"');
}

const SIGN = { happy: [['.R.R.', 'RRRRR', '.RRR.', '..R..'], { R: '#e4572e' }], wow: [['Y.Y.Y', '.YYY.', 'YYYYY', '.YYY.', 'Y.Y.Y'], { Y: '#f0c04a' }], worry: [['..A..', '.AAA.', 'AAAAA', '.AAA.'], { A: '#5bb7d6' }], tired: [['ZZZZ.', '..Z..', '.Z...', 'ZZZZ.'], { Z: '#8f7bb5' }] };
export function sceneSvg(level, look, name, code, crowd = 0, label = '', mood = null) { // 내 가게 앞: 주인과 손님, 지나가는 사람
  const W = 190, s = shop(level, look), far = [[0, 24], [22, 34], [44, 20], [118, 30], [140, 22], [162, 38], [180, 26]], o = [...cloud(12, 12), ...cloud(96, 9), ...cloud(158, 20)];
  for (const [x, k] of far) o.push([x, 69 - k, 21, k, '#a9dcea']);
  o.push([0, 66, W, 3, '#79b85c'], [0, 69, W, 1, INK], [0, 70, W, 14, '#d9c7a0'], [0, 70, W, 1, '#efe2c2'], ...tree(8, 69), ...tree(150, 69), ...tree(172, 69)); for (let x = 4; x < W; x += 16) o.push([x, 80, 8, 1, '#b9a57c']);
  const who = Object.keys(WHO).filter(c => c !== code), people = Array.from({ length: crowd }, (_, i) => `<g class="walk w${i % 3}"><g transform="translate(${102 + i * 14} ${i % 2 ? 53 : 56})">${raw(person(who[(i * 3 + level) % 7], { prop: false }))}</g></g>`).join('');
  const at = ANIMALS[code]?.head || [186, 60], sign = SIGN[mood] ? `<g class="sgn" transform="translate(${(88 + (at[0] - 186) * 27 / 320 + 4).toFixed(1)} ${(80 - (318 - at[1]) * 27 / 320 - 5).toFixed(1)})">${raw(outline(grid(SIGN[mood][0], SIGN[mood][1], 0, 0)))}</g>` : '';
  const pass = crowd ? [0, 1].map(i => `<g class="pass p${i}"><g class="walk w${i}"><g transform="translate(0 59)">${raw(person(who[(level + i * 4 + 2) % 7], { prop: false }))}</g></g></g>`).join('') : '';
  return svg(W, 84, `${raw([[0, 0, W, 84, '#cfeaf3']])}${raw(o)}<g transform="translate(26 9)">${raw(s.rects)}${signText(s.sign, name, LOOKS[look % LOOKS.length])}</g>${people}<g class="own"><g>${animalIn(code, 88, 80, 27)}</g>${sign}</g>${pass}`, label, 'scn', 'preserveAspectRatio="xMidYMax slice"');
}

export function paint(ctx, rects, x, y, k) { for (const [a, b, w, h, c] of rects) { ctx.fillStyle = c; ctx.fillRect(Math.round(x + a * k), Math.round(y + b * k), Math.ceil(w * k), Math.ceil(h * k)); } }

// 사건 장면: 등장인물의 표정과 이야기의 물건
const parcel = (x, y, w = 15, h = 11) => [...box(x, y, w, h, '#dba75f'), [x, y, w, 3, '#e9bd7c'], [x + Math.floor(w / 2) - 1, y, 3, h, '#fff1d6'], [x + 2, y + h - 4, 3, 2, '#a87034']];
const ART = {
  box: () => [...box(4, 20, 34, 22, '#dba75f'), [4, 20, 34, 2, '#b98341'], ...box(0, 15, 11, 5, '#e9bd7c'), ...box(31, 15, 11, 5, '#e9bd7c'), ...box(9, 10, 8, 10, '#5fa845'), [11, 7, 4, 3, '#86c96a'], ...box(19, 13, 11, 7, '#e4572e'), [21, 15, 7, 1, '#ffd9cc'], [9, 28, 12, 7, '#fff1d6'], [11, 30, 8, 1, '#a87034'], [11, 32, 5, 1, '#a87034']],
  pile: () => [...parcel(0, 31), ...parcel(17, 31), ...parcel(34, 31, 11), ...parcel(7, 18), ...parcel(24, 18), ...parcel(15, 5)],
  phone: () => [...box(10, 1, 24, 41, '#39434f'), [12, 4, 20, 34, '#fff6ee'], [13, 5, 18, 17, '#ffd1dc'], ...grid(['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'], { R: '#d8405b' }, 18, 10), [14, 25, 12, 2, '#9fb3c4'], [14, 29, 15, 2, '#d3dcd8'], [14, 33, 9, 2, '#d3dcd8'], ...outline(grid(['.RR.RR.', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'], { R: '#e4572e' }, 36, 4)), ...outline(grid(['.R.R.', 'RRRRR', '.RRR.', '..R..'], { R: '#e08aa6' }, 2, 14))],
  tag: () => [...box(8, 8, 28, 30, '#fff1d6'), [19, 4, 6, 5, INK], [20, 5, 4, 3, '#cfeaf3'], ...grid(['RR...R', 'RR..R.', '...R..', '..R...', '.R..RR', 'R...RR'], { R: '#d8405b' }, 13, 14), ...grid(['RR...R', 'RR..R.', '...R..', '..R...', '.R..RR', 'R...RR'], { R: '#d8405b' }, 13, 14).map(([x, y, w, h, c]) => [x + 9, y, w, h, c]), [13, 26, 18, 2, INK], [13, 31, 11, 2, '#9fb3c4']],
  cargo: () => [...box(2, 26, 40, 14, '#e4572e'), ...[6, 12, 18, 24, 30, 36].map(x => [x, 28, 2, 10, '#b9402a']), ...box(9, 11, 28, 14, '#3a6ea5'), ...[13, 19, 25, 31].map(x => [x, 13, 2, 10, '#2c5580'])],
  gift: () => [...box(6, 18, 32, 24, '#e08aa6'), [6, 18, 32, 5, '#f0a9bf'], [20, 18, 4, 24, '#fff6ee'], ...outline(grid(['.WWW..WWW.', 'WWWWWWWWWW', 'WWWWRRWWWW', '.WWWRRWWW.', '...WWWW...'], { W: '#d8405b', R: '#f7b8c4' }, 17, 12))],
  coin: () => [[4, 34, 14, 4, 0], [4, 28, 14, 4, 0], [24, 34, 14, 4, 0], [24, 28, 14, 4, 0], [24, 22, 14, 4, 0], [24, 16, 14, 4, 0]].flatMap(([x, y, w, h]) => [...box(x, y, w, h, '#f0c04a'), [x + 2, y + 1, 6, 1, '#fff4d9']]),
  paper: () => [...box(8, 4, 27, 37, '#ffffff'), [12, 9, 14, 2, INK], ...[14, 18, 22].map(y => [12, y, 19, 1, '#9fb3c4']), [12, 26, 12, 1, '#9fb3c4'], ...outline(grid(['.RRRRR.', 'RR...RR', 'R..R..R', 'RR...RR', '.RRRRR.'], { R: '#d8405b' }, 23, 30), '#f7c9d2')],
  food: () => [...box(4, 20, 36, 20, '#b0507a'), [4, 20, 36, 4, '#c9729a'], ...box(9, 10, 26, 9, '#fff1d6'), [12, 12, 7, 5, '#5fa845'], [21, 12, 5, 5, '#e4572e'], [28, 12, 5, 5, '#f0c04a'], ...grid(['.W.W.', 'WWWWW', '.WWW.', '..W..'], { W: '#fff6ee' }, 20, 29)],
  screen: () => [...box(2, 6, 40, 27, '#39434f'), [4, 8, 36, 23, '#24404f'], [17, 34, 10, 4, INK], ...box(12, 38, 20, 3, '#8fa3ad'), ...grid(['....YY....', '...YYYY...', '...YKKY...', '..YYKKYY..', '..YYKKYY..', '.YYYYYYYY.', '.YYYKKYYY.', 'YYYYYYYYYY'], { Y: '#f0c04a', K: INK }, 17, 13)],
  star: () => [...box(2, 6, 40, 24, '#ffffff'), [10, 31, 5, 3, INK], [10, 30, 4, 3, '#ffffff'], ...[0, 1, 2, 3, 4].flatMap(i => grid(['..Y..', '.YYY.', 'YYYYY', '.YYY.', '.Y.Y.'], { Y: i ? '#d3dcd8' : '#f0a81b' }, 5 + i * 7, 11)), [6, 20, 24, 2, '#9fb3c4'], [6, 24, 16, 2, '#9fb3c4']],
};
const WALL = { wow: ['#ffd97a', '#f9b85a'], worry: ['#c9dcea', '#a9c4d8'], happy: ['#ffd3c2', '#f6b7a2'], calm: ['#cfe8d8', '#aed3bd'] };
export const mark = mood => mood === 'wow' ? [[58, 5, 14], [65, 2, 15], [72, 6, 13]].flatMap(([x, y, h]) => [...box(x, y, 3, h - 6, '#e4572e'), ...box(x, y + h - 3, 3, 3, '#e4572e')]) : mood === 'worry' ? outline(grid(['..A..', '.AAA.', 'AAAAA', 'AWAAA', '.AAA.'], { A: '#5bb7d6', W: '#ffffff' }, 60, 9)) : mood === 'happy' ? outline(grid(['.R.R.', 'RRRRR', 'RRRRR', '.RRR.', '..R..'], { R: '#e4572e' }, 60, 8)) : [];
export function eventSvg(e, label = '') {
  const [a, b] = WALL[e.mood] || WALL.calm, W = 184, H = 58, o = [[0, 0, W, H, a]];
  for (let x = 0; x < W; x += 22) o.push([x, 0, 11, H - 10, b]);
  o.push([0, H - 10, W, 1, INK], [0, H - 9, W, 9, '#e8d6b0'], [0, H - 9, W, 1, '#f6e9cb']);
  return svg(W, H, `${raw(o)}<g transform="translate(26 0)"><g transform="translate(14 -1) scale(2)">${raw(person(e.who, { prop: false, mood: e.mood }))}</g>${raw(mark(e.mood))}<g transform="translate(82 9)">${raw(ART[e.art]?.() || ART.box())}</g></g>`, label, 'evs', 'preserveAspectRatio="xMidYMax slice"');
}
export const faceSvg = (code, mood) => svg(16, 15, `<g transform="translate(0 -1)">${raw(person(code, { prop: false, mood }).filter(r => r[1] < 17))}</g>`, '', 'face');

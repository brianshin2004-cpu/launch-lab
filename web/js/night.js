// 첫 화면 위쪽의 밤 풍경. 이 파일이 직접 그린 픽셀 그림이다. 한 칸 = 사각형 하나, [x, y, 너비, 높이, 색]
// 노란 불은 화면에서 "2년 뒤의 나"에게만 쓰는 색(--future)과 같다. 불 켜진 내 가게에서 이야기가 시작된다
const W = 200, H = 84, INK = '#0f1a2c', LIT = '#ffd84d', FAR = '#1f304e', NEAR = '#27395a', DIM = '#8d7f45', BOX = '#c9803b', TAPE = '#f3d9a4';
const STARS = [[6, 6], [19, 30], [31, 3], [37, 21], [60, 24], [66, 9], [71, 33]], FAINT = [[11, 40], [44, 36], [73, 39], [112, 36], [150, 34], [193, 36]];
const HOUSES = [[0, 52, 17], [18, 45, 13], [32, 56, 19], [52, 48, 12], [65, 58, 15], [81, 50, 14], [96, 55, 11], [168, 50, 14], [183, 43, 17]]; // [x, 지붕 높이, 너비]
const ON = [[4, 58], [23, 51], [57, 54], [86, 64], [188, 50], [173, 63]]; // 멀리 켜진 창
const crate = (x, y) => [[x, y, 11, 9, BOX], [x, y, 11, 1, INK], [x, y + 8, 11, 1, INK], [x, y, 1, 9, INK], [x + 10, y, 1, 9, INK], [x + 5, y + 1, 1, 7, TAPE], [x + 2, y + 6, 2, 1, INK]];
const shop = () => { // 내 가게: 줄무늬 차양, 불 켜진 창, 안에서 휴대폰을 보는 사람
  const x = 116, r = [[x, 40, 44, 38, NEAR], [x + 2, 36, 40, 4, FAR], [x, 40, 44, 1, INK]];
  for (let i = 0; i < 11; i++) r.push([x - 2 + i * 4.4 | 0, 44, 5, i % 2 ? 6 : 7, i % 2 ? '#fffaf0' : '#c93f15']);
  r.push([x + 3, 53, 25, 17, INK], [x + 4, 54, 23, 15, LIT], [x + 15, 54, 1, 15, INK], [x + 31, 53, 10, 25, INK], [x + 32, 54, 8, 24, '#3a4f74'], [x + 38, 66, 1, 2, LIT]);
  r.push([x + 7, 58, 5, 5, INK], [x + 6, 63, 7, 6, INK], [x + 13, 63, 1, 2, INK], [x + 13, 60, 2, 3, '#ffffff'], [x + 18, 65, 7, 1, INK], [x + 19, 62, 2, 3, BOX], [x + 22, 61, 2, 4, BOX]); // 사람, 휴대폰, 탁자 위 견본
  r.push([x + 3, 70, 25, 2, INK], [x + 2, 78, 30, 1, '#6b6440'], [x + 5, 79, 24, 1, '#4c4b3c']); return r; // 바닥에 비친 불빛
};
const RECTS = [
  [0, 40, W, 12, '#1a2943'], [0, 52, W, 32, '#1d2e4b'], ...FAINT.map(([x, y]) => [x, y, 1, 1, '#8fa3c0']),
  ...HOUSES.flatMap(([x, y, w]) => [[x, y, w, H - y - 6, FAR], [x + 2, y - 2, w - 6, 2, FAR]]), ...ON.map(([x, y]) => [x, y, 3, 3, DIM]),
  [0, 78, W, 6, INK], ...shop(), ...crate(92, 69), ...crate(103, 69), ...crate(97, 60),
  [99, 55, 7, 5, INK], [98, 53, 2, 3, INK], [103, 53, 2, 3, INK], [100, 57, 1, 1, LIT], [103, 57, 1, 1, LIT], [106, 58, 4, 1, INK], [109, 55, 1, 4, INK], // 상자 위의 고양이
];
const REST = [[0, 40, W, 12, '#1a2943'], [0, 52, W, 32, '#1d2e4b'], ...HOUSES.map(([x, y, w]) => [x, y, w, H - y - 6, FAR]), [0, 78, W, 6, INK]]; // 넓은 화면에서 입력칸 뒤로 이어지는 거리
const MOON = ['..XXX....', '.XXX.....', 'XXX......', 'XXX......', 'XXX......', 'XXX....X.', '.XXX..XX.', '.XXXXXX..', '..XXXX...'].flatMap((r, y) => [...r.matchAll(/X+/g)].map(m => [48 + m.index, 8 + y, m[0].length, 1, '#fffaf0']));
const draw = (cls, x, y, w, h, L) => `<svg class="px ${cls}" viewBox="${x} ${y} ${w} ${h}" shape-rendering="crispEdges" aria-hidden="true">${L.map(([x, y, w, h, c]) => `<path fill="${c}" d="M${x} ${y}h${w}v${h}h-${w}z"/>`).join('')}</svg>`;
// 달과 별은 제목 오른쪽 위에, 거리는 제목 아래에. 글자 뒤로 그림이 지나가지 않는다
export const nightSvg = () => draw('moon', 0, 0, 80, 40, [...STARS.map(([x, y], i) => [x, y, 1, 1, i % 2 ? '#8fa3c0' : '#fffaf0']), ...MOON]) + draw('sky', 0, 34, W, H - 34, RECTS) + draw('sky far', 0, 34, W, H - 34, REST);

// 2년 뒤: 같은 가게가 노을 속에 있다. 하늘은 세 띠이고 가운데 가게를 두고 양옆으로 거리가 이어진다. 폭이 달라도 한 칸은 3px 그대로다
const EVE = '#ffd84d', AMBER = '#f9ad3c', EMBER = '#e8742c', ROOF = '#c93f15', LAND = '#16233a', L = -182, WIDE = 640;
const ROW = [-1, 0, 1, 2].flatMap(k => HOUSES.map(([x, y, w]) => [x + k * W - (k < 0 ? 4 : 0), y, w])).concat([[108, 52, 9], [308, 52, 9]]).filter(([x, , w]) => x + w > L && x < L + WIDE);
const DUSK = [[L, 4, WIDE, 30, EVE], [L, 34, WIDE, 20, AMBER], [L, 54, WIDE, 24, EMBER], ...ROW.flatMap(([x, y, w]) => [[x, y, w, 78 - y, ROOF], [x + 2, y - 2, w - 6, 2, ROOF]]), [L, 78, WIDE, 6, LAND], ...shop().filter(([, y]) => y < 78),
  [170, 73, 7, 5, INK], [169, 71, 2, 3, INK], [174, 71, 2, 3, INK], [171, 75, 1, 1, LIT], [174, 75, 1, 1, LIT], [177, 76, 4, 1, INK], [180, 73, 1, 4, INK]]; // 고양이는 이제 문 앞에 앉아 있다
export const duskSvg = () => draw('eve2', L, 4, WIDE, 80, DUSK).replace('<svg ', '<svg preserveAspectRatio="xMidYMax slice" ');

// 재고가 친구 폰으로 다 넘어간 동안 내 폰에 드러나는 가게와 고양이. 한 칸은 폭 390에서 5px
export const shopSvg = () => draw('shop', 91, 34, 78, 50, RECTS.filter(r => r[0] !== 0 || r[2] !== W || r[1] > 70));

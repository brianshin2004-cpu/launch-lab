// 창업가 유형 여덟의 동물 캐릭터. 팀에서 그린 그림이다 (web/img). 화면에는 움직이는 gif, 공유 이미지에는 멈춘 png를 쓴다.
// 모든 그림은 372 x 320 칸이고 발이 바닥에서 2칸 위에 온다. head: 왕관을 얹을 머리 위 가운데
export const BOX = { w: 372, h: 320, foot: 318 };
export const ANIMALS = {
  PGF: { file: 'beaver', name: '비버', head: [192, 66] },
  PGW: { file: 'squirrel', name: '다람쥐', head: [220, 110] },
  PCF: { file: 'owl', name: '부엉이', head: [161, 72] },
  PCW: { file: 'cat', name: '고양이', head: [159, 128] },
  TGF: { file: 'dog', name: '강아지', head: [182, 40] },
  TGW: { file: 'fox', name: '여우', head: [195, 104] },
  TCF: { file: 'rabbit', name: '토끼', head: [156, 104] },
  TCW: { file: 'bear', name: '곰', head: [182, 84] },
};
const still = () => !!globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches; // 움직임을 줄인 기기에는 멈춘 그림
export const srcOf = (code, stop = still()) => `img/${ANIMALS[code].file}.${stop ? 'png' : 'gif'}`;
export const animalImg = (code, label = '') => `<img class="who" src="${srcOf(code)}" width="${BOX.w}" height="${BOX.h}" alt="${label}">`;
// 픽셀 장면(svg) 안에 세운다. x: 가운데, foot: 발이 닿는 높이, h: 그림 높이
export const animalIn = (code, x, foot, h) => { const k = h / BOX.h, f = n => +n.toFixed(2); return `<image href="${srcOf(code)}" x="${f(x - BOX.w / 2 * k)}" y="${f(foot - BOX.foot * k)}" width="${f(BOX.w * k)}" height="${f(h)}"/>`; };

const pics = {};
let all;
export function ready() { // 공유 이미지에 그리기 전에 한 번 불러 둔다. 못 불러온 그림은 빠진다
  return all ||= typeof Image === 'undefined' ? Promise.resolve() : Promise.all(Object.keys(ANIMALS).map(c => new Promise(r => { const i = new Image(); i.onload = () => { pics[c] = i; r(); }; i.onerror = r; i.src = srcOf(c, true); })));
}
export function drawAnimal(ctx, code, cx, foot, k) { // 그렸으면 참. 아직 없으면 부르는 쪽이 사람 그림으로 대신한다
  const i = pics[code]; if (!i) return false;
  ctx.drawImage(i, cx - BOX.w / 2 * k, foot - BOX.foot * k, BOX.w * k, BOX.h * k); return true;
}

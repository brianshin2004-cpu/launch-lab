// 친구에게 보내는 링크와 저장용 그림. 링크 정보는 주소의 # 뒤에 있어 서버로 가지 않는다.
import { CEO, STATS, pack } from './quiz.js';
import { person, shop, paint, LOOKS, INK } from './pixel.js';
import { won } from './fmt.js';

export const shareUrl = (kind, o) => `${location.origin}${location.pathname}#${kind}=${pack(o)}`;
export const shareText = (kind, st) => kind === 'ceo' ? `나는 "${CEO[st.me.code].name}"래. 너는 어떤 사장님이야? 우리 창업 궁합 보자.` : `내 가게 "${st.game.cfg.brand.name}", ${st.game.month}개월 뒤 통장에 ${won(Math.max(0, st.game.cash))} 남았어. 이길 수 있어?`;

export async function drawCard(me) { // 1080 x 1350 그림
  const W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), T = CEO[me.code], font = getComputedStyle(document.body).fontFamily; c.width = W; c.height = H;
  const text = (s, px, y, size, weight, color, align = 'center') => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = color; x.textAlign = align; x.fillText(s, px, y); };
  x.fillStyle = '#cfeaf3'; x.fillRect(0, 0, W, H);
  for (const [a, b] of [[70, 210], [760, 150], [860, 400]]) paint(x, [[3, 0, 8, 2, '#fff'], [0, 2, 15, 3, '#fff'], [6, -2, 5, 2, '#fff']], a, b, 11);
  text('나도 CEO 재질일까?', W / 2, 110, 46, 700, '#35566a');
  paint(x, [[0, 0, 108, 2, '#79b85c'], [0, 2, 108, 1, INK], [0, 3, 108, 70, '#d9c7a0']], 0, 640, 10);
  paint(x, shop(1, 0).rects, 90, 140, 8.4); paint(x, person(me.code), 560, 320, 15);
  x.fillStyle = LOOKS[0]; x.fillRect(90 + 8 * 8.4, 140 + 23 * 8.4, 32 * 8.4, 8 * 8.4); text('CEO', 90 + 24 * 8.4, 140 + 29 * 8.4, 44, 800, '#fff');
  x.fillStyle = INK; x.fillRect(54, 724, W - 108, 572); x.fillStyle = '#fffaf0'; x.fillRect(64, 734, W - 128, 552);
  text(T.name, W / 2, 836, 76, 800, INK); text(T.line, W / 2, 900, 36, 500, '#4d5f66');
  STATS.forEach((n, i) => { const y = 950 + i * 56; text(n, 130, y + 32, 34, 700, INK, 'left'); for (let k = 0; k < 10; k++) { x.fillStyle = k < me.stats[i] ? '#e4572e' : '#e8dfc9'; x.fillRect(330 + k * 62, y, 52, 38); } });
  text(/^(localhost|127\.)/.test(location.hostname) ? 'Launch Lab' : (location.host + location.pathname).replace(/\/$/, ''), W / 2, 1264, 30, 600, '#4d5f66');
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = `CEO유형-${T.name}.png`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}

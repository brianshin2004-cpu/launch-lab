// 친구에게 보내는 링크와 저장용 그림. 링크 정보는 주소의 # 뒤에 있어 서버로 가지 않는다.
import { CEO, pack } from './quiz.js';
import { DRAW } from './cards.js';
import { person, shop, paint, LOOKS, INK } from './pixel.js';
import { ready, drawAnimal } from './animals.js';
import { won } from './fmt.js';
import { ownCash, funds } from './state.js';
import { levelOf } from './game.js';
import { grades, styleOf } from './report.js';

export const shareUrl = (kind, o) => `${location.origin}${location.pathname}#${kind}=${pack(o)}`;
export const shareText = (kind, st) => kind === 'ceo' ? `나는 "${CEO[st.me.code].name}"래. 너는 어떤 사장님이야? 우리 창업 궁합 보자.` : `내 가게 "${st.game.cfg.brand.name}", ${st.game.month}개월 뒤 ${won(Math.max(0, ownCash(st.game)))} 남겼어. 이길 수 있어?`;

// 휴대폰에서는 인스타그램이나 카카오톡으로 바로 보낼 수 있게 공유 창을 열고, 컴퓨터에서는 저장한다
async function saveAs(c, name) {
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return 'sent'; } catch (e) { if (e.name === 'AbortError') return 'closed'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'saved';
}
export async function saveCard(kind, st) {
  await ready(); const c = document.createElement('canvas'); DRAW[kind](c, st); const b = (st.game?.cfg.brand.name || '').replace(/[\\/:*?"<>|]/g, '');
  return saveAs(c, `${{ ceo: 'CEO카드', news: 'CEO뉴스', battle: 'CEO대결' }[kind]}${b ? `-${b}` : ''}.png`);
}

export async function drawReport(st) { // 창업 성적표 1080 x 1350
  await ready();
  const g = st.game, W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), font = getComputedStyle(document.body).fontFamily, G = grades(g, st.log), s = styleOf(g), v = levelOf(g.ledger, g.cfg.home), look = (g.cfg.look || 0) % LOOKS.length; c.width = W; c.height = H;
  const text = (t, px, y, size, weight, color, align = 'left', max) => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = color; x.textAlign = align; while (max && size > 18 && x.measureText(t).width > max) x.font = `${weight} ${--size}px ${font}`; x.fillText(t, px, y); };
  x.fillStyle = '#cfeaf3'; x.fillRect(0, 0, W, H);
  for (const [a, b] of [[60, 150], [560, 110], [880, 260]]) paint(x, [[3, 0, 8, 2, '#fff'], [0, 2, 15, 3, '#fff'], [6, -2, 5, 2, '#fff']], a, b, 10);
  paint(x, [[0, 0, 108, 2, '#79b85c'], [0, 2, 108, 1, INK], [0, 3, 108, 80, '#d9c7a0']], 0, 500, 10);
  const p = shop(v.i, look), k = 7; paint(x, p.rects, 90, 510 - 60 * k + 12, k); if (!drawAnimal(x, st.me?.code || 'TGW', 522, 528, 0.56)) paint(x, person(st.me?.code || 'TGW'), 430, 320, 9);
  const [sx, sy, sw, sh] = p.sign; x.fillStyle = INK; x.fillRect(90 + (sx - 1) * k, 102 + (sy - 1) * k, (sw + 2) * k, (sh + 2) * k); x.fillStyle = LOOKS[look]; x.fillRect(90 + sx * k, 102 + sy * k, sw * k, sh * k); text(g.cfg.brand.name, 90 + (sx + sw / 2) * k, 102 + (sy + sh / 2) * k + 12, 36, 800, '#fff', 'center', sw * k - 14);
  text('창업 성적표', W - 70, 150, 40, 700, '#35566a', 'right'); text(`${g.month}개월, ${v.name}`, W - 70, 400, 44, 800, INK, 'right', 420); text(`${funds(g) ? '투자·대출 빼고' : '남은 돈'} ${won(Math.max(0, ownCash(g)))}`, W - 70, 456, 36, 600, '#35566a', 'right', 420);
  x.fillStyle = INK; x.fillRect(54, 590, W - 108, 706); x.fillStyle = '#fffaf0'; x.fillRect(64, 600, W - 128, 686);
  if (s && s.n >= 3) { text(s.name, W / 2, 684, 54, 800, INK, 'center', W - 190); text(s.line, W / 2, 736, 32, 500, '#4d5f66', 'center', W - 190); }
  G.forEach((r, i) => { const y = 776 + i * 86; x.fillStyle = { A: '#2a9d8f', B: '#3a6ea5', C: '#c98a12', D: '#c8432b' }[r.g]; x.fillRect(104, y, 66, 66); text(r.g, 137, y + 50, 46, 800, '#fff', 'center'); text(r.k, 194, y + 30, 32, 800, INK); text(r.t, 194, y + 62, 25, 500, '#4d5f66', 'left', W - 310); });
  text(/^(localhost|127\.)/.test(location.hostname) ? 'Launch Lab' : (location.host + location.pathname).replace(/\/$/, ''), W / 2, 1258, 28, 600, '#4d5f66', 'center');
  return saveAs(c, `창업성적표-${g.cfg.brand.name.replace(/[\\/:*?"<>|]/g, '') || '내 가게'}.png`);
}

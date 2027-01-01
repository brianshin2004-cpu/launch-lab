// 친구에게 보내는 링크와 저장용 그림. 링크 정보는 주소의 # 뒤에 있어 서버로 가지 않는다.
import { CEO, pack } from './quiz.js';
import { root, served } from './places.js';
import { DRAW } from './cards.js';
import { person, shop, paint, LOOKS, INK } from './pixel.js';
import { ready, drawAnimal } from './animals.js';
import { won, int } from './fmt.js';
import { thing } from './order.js';
import { ownCash, funds } from './state.js';
import { grades } from './report.js';
import { overall, turn, growth } from './ceo.js';

export const shareUrl = (kind, o) => `${location.origin}${root()}${kind === 'mail' && served() ? 'letter' : ''}#${kind}=${pack(o)}`;
export const shareText = (kind, st, r) => kind === 'bury' && st.load.was ? `${st.load.name} ${int(st.load.was)}개는 내가 ${int(st.load.order.n)}개로 바꿔 봤어. 석 달 뒤 ${st.load.left ? `${int(st.load.left)}개만 남는대` : '다 나간대'}. 돌려줄게.` : kind === 'bury' ? `내가 주문하려던 ${st.load.name} ${int(st.load.order.n)}개, 석 달 뒤 ${int(st.load.left)}개가 남는대. 네 화면에 쏟아 둘게.` : kind === 'mail' ? `${thing(r.seat.text)} ${int(r.o.n)}개를 주문하기 전에 2년 뒤의 내가 편지를 보냈어. 잘됐는지 망했는지 열어 봐.` : kind === 'ceo' ? `나는 "${CEO[st.me.code].name}"래. 너는 어떤 사장님이야? 우리 창업 궁합 보자.` : `내 가게 "${st.game.cfg.brand.name}", ${st.game.month}개월 뒤 ${won(Math.max(0, ownCash(st.game)))} 남겼어. 이길 수 있어?`;

// 휴대폰에서는 인스타그램이나 카카오톡으로 바로 보낼 수 있게 공유 창을 열고, 컴퓨터에서는 저장한다
export async function saveAs(c, name) {
  const blob = await new Promise(r => c.toBlob(r, 'image/png')), file = new File([blob], name, { type: 'image/png' });
  if (matchMedia('(pointer:coarse)').matches && navigator.canShare?.({ files: [file] })) { try { await navigator.share({ files: [file] }); return 'sent'; } catch (e) { if (e.name === 'AbortError') return 'closed'; } }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); return 'saved';
}
export async function saveCard(kind, st) {
  await ready(); const c = document.createElement('canvas'); DRAW[kind](c, st); const b = (st.game?.cfg.brand.name || '').replace(/[\\/:*?"<>|]/g, '');
  return saveAs(c, `${{ ceo: '사장님도감', news: '창업결과', battle: '창업대결', mail: '2년뒤에서온편지' }[kind]}${b ? `-${b}` : ''}.png`);
}

export async function drawReport(st) { // CEO 성적표 1080 x 1350: 등급, 유형 변화, 올라선 단계, 과목 점수
  await ready();
  const g = st.game, W = 1080, H = 1350, c = document.createElement('canvas'), x = c.getContext('2d'), font = getComputedStyle(document.body).fontFamily, G = grades(g, st.log), o = overall(g, st.log), t = turn(g, st.me?.code), v = growth(g), look = (g.cfg.look || 0) % LOOKS.length, dead = g.over?.kind === 'bankrupt'; c.width = W; c.height = H;
  const HUE = { A: '#1f8377', B: '#3a6ea5', C: '#a36d00', D: '#c8432b' }, text = (s, px, y, size, weight, color, align = 'left', max) => { x.font = `${weight} ${size}px ${font}`; x.fillStyle = color; x.textAlign = align; while (max && size > 18 && x.measureText(s).width > max) x.font = `${weight} ${--size}px ${font}`; x.fillText(s, px, y); };
  const box = (a, b, w, h, fill, k = 6) => { x.fillStyle = INK; x.fillRect(a, b, w, h); x.fillStyle = fill; x.fillRect(a + k, b + k, w - 2 * k, h - 2 * k); };
  x.fillStyle = '#cfeaf3'; x.fillRect(0, 0, W, H); for (const [a, b] of [[610, 150], [70, 250]]) paint(x, [[3, 0, 8, 2, '#fff'], [0, 2, 15, 3, '#fff'], [6, -2, 5, 2, '#fff']], a, b, 9);
  text('나의 CEO 최종 성적표', 54, 104, 54, 800, INK, 'left', 760); text(g.cfg.brand.name, 54, 160, 38, 700, '#35566a', 'left', 700); text(dead ? `${g.month}개월 만에 문 닫음` : `${g.month}개월 완료`, 54, 210, 34, 600, '#35566a');
  box(866, 44, 160, 160, HUE[o.g], 8); text(o.g, 946, 162, 112, 800, '#fff', 'center');
  paint(x, [[0, 0, 108, 2, '#79b85c'], [0, 2, 108, 1, INK], [0, 3, 108, 86, '#d9c7a0']], 0, 496, 10); // 실제로 올라선 단계만 나란히 세운다
  const step = (W - 80) / v.length, k = Math.min(5, Math.floor(step / 50));
  v.forEach((s, i) => { const p = shop(s.i, look), cx = 40 + step * (i + 0.5), sx = Math.round(cx - 24 * k), sy = 506 - 60 * k, [a, b, w, h] = p.sign; paint(x, p.rects, sx, sy, k); x.fillStyle = INK; x.fillRect(sx + (a - 1) * k, sy + (b - 1) * k, (w + 2) * k, (h + 2) * k); x.fillStyle = LOOKS[look]; x.fillRect(sx + a * k, sy + b * k, w * k, h * k); text(g.cfg.brand.name, sx + (a + w / 2) * k, sy + (b + h / 2) * k + 8, 24, 800, '#fff', 'center', w * k - 6); text(s.name, cx, 562, 30, 800, INK, 'center', step - 8); text(s.month ? `${s.month}개월차` : '문 연 날', cx, 596, 25, 600, '#54505c', 'center'); });
  box(40, 618, W - 80, 690, '#fffaf0', 8); const who = (code, ax, label) => { if (!drawAnimal(x, code, ax, 798, 0.44)) paint(x, person(code), ax - 60, 680, 5); text(label, ax + 96, 712, 26, 600, '#54505c'); text(CEO[code].name, ax + 96, 758, 36, 800, INK, 'left', 256); };
  x.fillStyle = '#e5dcf5'; x.fillRect(48, 626, W - 96, 186); if (t.from) { who(t.from, 144, '시작 유형'); text('→', 536, 744, 50, 800, INK, 'center'); who(t.to, 660, '최종 유형'); } else who(t.to, 400, '최종 유형');
  G.forEach((r, i) => { const y = 832 + i * 66; x.fillStyle = HUE[r.g]; x.fillRect(76, y, 54, 54); text(r.g, 103, y + 41, 38, 800, '#fff', 'center'); text(r.k, 150, y + 38, 30, 800, INK); text(r.t, 340, y + 37, 24, 500, '#4d5f66', 'left', 660); });
  [['누적 매출', won(g.ledger.reduce((a, y) => a + y.revenue, 0)), '#cdeadb'], [funds(g) ? '투자·대출 뺀 돈' : '남은 돈', won(Math.max(0, ownCash(g))), '#fff0b8']].forEach(([n, s, fill], i) => { const bx = 72 + i * 476; box(bx, 1168, 460, 78, fill, 5); text(n, bx + 20, 1217, 26, 600, '#4d4756'); text(s, bx + 440, 1220, 38, 800, INK, 'right', 250); });
  text('게임이 계산한 값, 실제 수익 아님', 72, 1284, 24, 600, '#54505c'); text(/^(localhost|127\.)/.test(location.hostname) ? 'Launch Lab' : (location.host + root()).replace(/\/$/, ''), W - 72, 1284, 24, 600, '#54505c', 'right', 480);
  return saveAs(c, `CEO성적표-${g.cfg.brand.name.replace(/[\\/:*?"<>|]/g, '') || '내 가게'}.png`);
}

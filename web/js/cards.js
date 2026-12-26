// SNS 공유용 카드 세 가지: 캐릭터 수집 카드, CEO 뉴스 속보, 친구 대결 결과. 내용은 모두 이 판의 장부에서 계산한다
import { CEO } from './quiz.js';
import { person, shop, paint, mark, LOOKS, INK } from './pixel.js';
import { ANIMALS, BOX, drawAnimal, ready } from './animals.js';
import { won, int, josa } from './fmt.js';
import { topRate, MONTHS } from './engine.js';
import { ownCash, joyOf, openIds, cut } from './state.js';
import { styleOf } from './report.js';
import { rankOf, badgesOf, AWARDS } from './awards.js';
import { levelOf } from './game.js';
import { fansOf } from './buzz.js';

const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);
export const TIERS = [['새내기', '#dff0e4', '#8fc7a3'], ['고급', '#d6eef0', '#6fb7bd'], ['희귀', '#e5dcf5', '#a58ad0'], ['전설', '#fff0b8', '#e3b23c']];
export const SKILL = { product: ['만드는 손', '제품을 만드는 시간이 30% 더 알참'], content: ['퍼뜨리는 감각', '알리는 시간이 30% 더 알참'], support: ['사람을 기억하는 힘', '손님을 돌보는 시간이 30% 더 알참'], sales: ['거래를 트는 눈', '판로를 넓히는 시간이 30% 더 알참'] };

// 테스트에서 나온 유형에서 시작해, 실제로 고른 대로 바뀐다. 결정이 세 번보다 적으면 그대로다
export function grown(g, from) {
  const base = CEO[from] ? from : 'TCF', s = styleOf(g); if (!s || s.n < 3) return base; const n = k => s.by.find(x => x.k === k)?.n || 0;
  const make = n('craft') - n('care'), dare = n('grow') - n('cash') - n('self'), wide = openIds(g).length > 1;
  return (make > 0 ? 'P' : make < 0 ? 'T' : base[0]) + (dare > 0 ? 'G' : dare < 0 ? 'C' : base[1]) + (wide ? 'W' : g.over ? 'F' : base[2]);
}
export function scores(g) { // 0~100
  const L = g.ledger, s = g.signals[g.cfg.home], top = topRate(s) * 0.6 * (1 - 0.5 * s.difficulty), dead = g.over?.kind === 'bankrupt', low = Math.min(...L.map(x => x.cash)) / Math.max(1, g.cfg.founder.capital), l3 = mean(L.slice(-3).map(x => x.profit));
  return { 마케팅: Math.round(cut(20 + 35 * Math.min(1, g.markets[g.cfg.home].ai / top) + 45 * Math.min(1, Math.log1p(fansOf(g)) / Math.log1p(8000)), 0, 100)), 재무: dead ? 12 : Math.round(cut(25 + 30 * cut(low / 0.6, 0, 1) + 45 * cut((l3 + 1e6) / 4e6, 0, 1), 0, 100)), '제품 기획': Math.round(cut(g.quality * 0.65 + joyOf(g) * 0.35, 0, 100)) };
}
export function ceoCard(st) { // 판을 하지 않았으면 테스트 결과로 만든 새내기 카드
  const g = st.game?.ledger.length ? st.game : null, me = st.me;
  if (!g) { const c = CEO[me.code]; return { code: me.code, from: null, name: c.name, line: c.line, tier: 0, scores: { 마케팅: me.stats[1] * 7, 재무: me.stats[3] * 7, '제품 기획': me.stats[0] * 7 }, skill: SKILL[c.strength], badges: 0 }; }
  const code = grown(g, me?.code), sc = scores(g), badges = badgesOf(g).filter(b => b.month).length, power = mean(Object.values(sc)) + badges * 1.2, c = CEO[code];
  return { code, from: me && me.code !== code ? CEO[me.code].name : null, name: c.name, line: c.line, tier: g.over?.kind !== 'done' ? 0 : power >= 98 ? 3 : power >= 88 ? 2 : power >= 74 ? 1 : 0, scores: sc, skill: SKILL[g.cfg.founder.strength] || SKILL.content, badges, brand: g.cfg.brand.name, months: g.month };
}

// 제목 후보마다 얼마나 이 판다운지 점수를 매겨 가장 높은 것을 고른다
export function headline(g) {
  const L = g.ledger, b = g.cfg.brand.name, dead = g.over?.kind === 'bankrupt', l3 = mean(L.slice(-3).map(x => x.profit)), rev = L.reduce((a, x) => a + x.revenue, 0), lost = L.reduce((a, x) => a + (x.lost || 0), 0), sold = L.reduce((a, x) => a + x.orders, 0), views = Math.max(0, ...L.map(x => x.buzz?.views || 0)), best = Math.max(...L.map(x => x.revenue)), own = ownCash(g), cap = g.cfg.founder.capital, ev = id => L.find(x => x.event?.id === id)?.event, saved = L.find(x => x.rescue)?.rescue, r = rankOf(g.signals[g.cfg.home], g.markets[g.cfg.home].ai), sea = Object.keys(g.markets).filter(id => g.markets[id].open).length - 1, tired = Math.min(...L.map(x => x.energy)), 만 = x => int(Math.round(x / 1e4)), out = [], add = (w, title, sub) => out.push({ w: w + (w < 90 ? ((g.seed ^ (out.length * 2654435761)) >>> 5) % 17 : 0), title, sub }); // 같은 형편이라도 판마다 다른 기사가 나오게
  if (dead && g.flags.closed) add(100, `"${b}" 문 닫던 날, 대표는 웃었다`, `${g.month}개월 만에 스스로 불을 껐다. "빚보다 경험이 많이 남았어요." 다음 창업 이름은 벌써 정했다고 한다.`);
  else if (dead) add(100, `통장이 먼저 퇴사했다… "${b}" ${g.month}개월 만에 폐업`, `누적 매출 ${won(rev)}. "분명 팔았는데 돈이 없었다"는 대표의 말에 전국의 사장님이 고개를 끄덕였다.`);
  if (saved && !dead) add(90, `망한 줄 알았던 "${b}", "응, 안 망해"`, `${L.find(x => x.rescue).month}개월차에 통장이 바닥났지만 "${saved.choice}" 쪽을 고르고 살아남았다.`);
  if (views >= 2e5 && l3 < 2e5) add(80, `조회수 ${만(views)}만, 알고 보니 ${l3 < 0 ? '통장은 적자' : '남은 돈은 커피값'}`, '화려한 SNS 뒤에 숨은 사장의 현실. 다음 목표는 조회수가 아니라 이익이라고 한다.');
  else if (views >= 2e5) add(52, `조회수 ${만(views)}만의 주인공 "${b}", 진짜로 돈도 벌었다`, `최근 석 달 한 달 평균 이익은 ${won(l3)}. 알고리즘과 통장이 함께 웃는 드문 사례다.`);
  if (ev('typo')?.pick === 1) add(66, `"무료배신" 상표 낸 그 가게, 진짜였다`, `"${b}" 대표는 "오타도 자산"이라며 다음 오타를 준비하고 있다.`);
  if (ev('million')) add(58, '조회수 100만, 판매량 3개… 주인공은 고양이', `"${b}" 대표 "다음 영상에는 제품도 나올 예정"`);
  if (ev('buyout')?.pick === 2) add(64, `대기업 제안 거절한 "${b}", "팔 생각 없어요"`, `단골은 박수를 쳤고 통장은 말이 없었다. 지금 잔고는 ${won(Math.max(0, g.cash))}이다.`);
  if (ev('spy')) add(50, '라이벌 사장, 열한 번 산 단골로 밝혀져', `태오는 "시장 조사였다"고 주장했다. "${b}" 측은 ${ev('spy').pick === 0 ? '고맙다는 손편지를 넣었다' : '"또 오세요"라고 답했다'}.`);
  if (r && !r.out && r.rank <= 5) add(70, `AI에게 물었더니 "${b}" ${r.rank}위`, `${g.cfg.product.category?.name || '같은 분야'} 추천 순위에서 큰 브랜드들과 어깨를 나란히 했다.`);
  if (sea > 0 && !dead) add(56, `혼자서 ${sea + 1}개 나라에… "${b}"의 이상한 확장`, '직원 수는 그대로, 시차만 늘었다. 대표는 "잠은 비행기에서 잔다"고 말했다.');
  if (lost > sold * 0.4 && sold > 30) add(60, `사고 싶어도 못 산다… "${b}" 의도치 않은 한정판`, `판 것은 ${int(sold)}건, 놓친 것은 ${int(lost)}건. 대표는 "손이 두 개뿐"이라고 해명했다.`);
  if (joyOf(g) >= 82 && l3 < 8e5) add(57, '손님은 웃는데 사장님은 웁니다', `만족도 ${Math.round(joyOf(g))}점의 "${b}". 한 달 평균 이익은 ${won(l3)}으로 집계됐다.`);
  if (own > cap * 1.6) add(50, `월 매출 ${만(best)}만원, 비결 묻자 "저도 몰라요"`, `자본금 ${won(cap)}으로 시작한 "${b}", 내 힘으로 남긴 돈만 ${won(own)}이다.`);
  if (tired < 20) add(45, `"쉬는 날이 언제냐" 묻자 "그게 뭐죠"`, `"${b}" 대표의 기력은 한때 ${Math.round(tired)}까지 떨어졌다. 지금은 회복 중이다.`);
  add(20, `"${b}" ${g.month}개월째 영업 중… 본인도 놀라`, `거창한 성공은 아니지만 문은 열려 있다. 통장에는 ${josa(won(Math.max(0, g.cash)), '이', '가')} 있다.`);
  const x = out.sort((a, b) => b.w - a.w)[0];
  return { ...x, facts: [['누적 매출', won(rev)], ['남은 돈', won(Math.max(0, g.cash))], ['고객 만족도', `${Math.round(joyOf(g))}점`]], foot: g.over ? `${g.month}개월간의 나의 창업 이야기` : `${g.month}개월차 중간 속보` };
}

// 친구와 네 가지로 겨룬다. 친구 링크에 없는 값(예전 링크)은 견주지 않는다
export function standing(g) { const r = rankOf(g.signals[g.cfg.home], g.markets[g.cfg.home].ai); return { fans: Math.round(fansOf(g)), cash: Math.round(ownCash(g)), joy: Math.round(joyOf(g)), top: r && !r.out ? Math.max(1, Math.round(r.rank / (r.size + 1) * 100)) : null }; }
const FIELD = [['fans', '팔로워', x => `${int(x)}명`, '마케팅왕'], ['cash', '최종 자산', x => won(Math.max(0, x)), '수익왕'], ['joy', '고객 만족도', x => `${x}점`, '단골왕'], ['top', 'AI 추천 분야 내 순위', x => x == null ? '순위 밖' : `상위 ${x}%`, 'AI왕']];
export function battle(st) {
  const g = st.game, r = st.rival; if (!r || !g?.ledger.length) return null; const a = standing(g), b = { fans: r.fans, cash: r.cash, joy: r.joy, top: r.top }, full = r.fans != null;
  const rows = FIELD.filter(([k]) => k === 'cash' || full).map(([k, name, f, king]) => { const v = k === 'top' ? [-(a.top ?? 999), -(b.top ?? 999)] : [a[k], b[k]], w = v[0] > v[1] ? 1 : v[0] < v[1] ? -1 : 0; return { k, name, a: f(a[k]), b: f(b[k]), w, king, gap: Math.abs(v[0] - v[1]) / Math.max(1, Math.abs(v[0]), Math.abs(v[1])) }; });
  const mine = rows.filter(x => x.w > 0), theirs = rows.filter(x => x.w < 0), win = mine.length - theirs.length || Math.sign(a.cash - b.cash), king = L => [...L].sort((x, y) => y.gap - x.gap)[0]?.king || '도전자', code = grown(g, st.me?.code);
  return { rows, win, score: [mine.length, theirs.length], a: { code, name: '나', type: CEO[code].name, brand: g.cfg.brand.name, king: king(mine), months: g.month }, b: { code: r.code || 'TGF', name: r.name, type: r.code ? CEO[r.code].name : '창업가', brand: r.brand, king: king(theirs), months: r.months } };
}

// 기록실: 판이 끝날 때마다 카드와 업적을 남긴다. 망해도 사라지지 않는다
export function keep(album, st) {
  const g = st.game, A = album || { cards: {}, badges: {}, runs: [] }; if (!g?.over || !g.ledger.length || A.runs.some(x => x.seed === g.seed)) return A;
  const c = ceoCard(st), old = A.cards[c.code], cards = { ...A.cards, [c.code]: { tier: Math.max(c.tier, old?.tier ?? 0), n: (old?.n || 0) + 1 } }, badges = { ...A.badges };
  for (const b of badgesOf(g)) if (b.month) badges[b.id] = (badges[b.id] || 0) + 1;
  return { cards, badges, runs: [{ seed: g.seed, brand: g.cfg.brand.name, code: c.code, tier: c.tier, months: g.month, dead: g.over.kind !== 'done', cash: Math.round(Math.max(0, ownCash(g))), level: levelOf(g.ledger, g.cfg.home).name }, ...A.runs].slice(0, 12) };
}
export const ALL = AWARDS.length;

// ---- 그림 (1080 x 1350)
const W = 1080, H = 1350, CREAM = '#fff9ec', CHAR = '#3b3643';
export const site = () => /^(localhost|127\.)/.test(location.hostname) ? 'Launch Lab' : (location.host + location.pathname).replace(/\/$/, '');
function pen(c) {
  c.width = W; c.height = H; const x = c.getContext('2d'), font = getComputedStyle(document.body).fontFamily;
  const set = (size, weight) => { x.font = `${weight} ${size}px ${font}`; };
  const box = (a, b, w, h, fill, line = CHAR, t = 6) => { x.fillStyle = line; x.fillRect(a, b, w, h); x.fillStyle = fill; x.fillRect(a + t, b + t, w - 2 * t, h - 2 * t); };
  const text = (s, px, y, size, weight = 600, color = CHAR, align = 'left', max) => { set(size, weight); while (max && size > 18 && x.measureText(s).width > max) set(--size, weight); x.fillStyle = color; x.textAlign = align; x.fillText(s, px, y); return size; };
  const wrap = (s, max, size, weight) => { set(size, weight); const out = []; let line = ''; for (const w of String(s).split(' ')) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width <= max) { line = t; continue; } if (line) out.push(line); line = w; while (x.measureText(line).width > max) { let k = line.length - 1; while (k > 1 && x.measureText(line.slice(0, k)).width > max) k--; out.push(line.slice(0, k)); line = line.slice(k); } } if (line) out.push(line); return out; };
  const para = (s, px, y, max, size, weight, color, lines, align = 'left', gap = 1.32) => { let L = wrap(s, max, size, weight); while (L.length > lines && size > 24) L = wrap(s, max, size -= 2, weight); set(size, weight); x.fillStyle = color; x.textAlign = align; L.slice(0, lines).forEach((l, i) => x.fillText(l, px, y + i * size * gap)); return y + (Math.min(L.length, lines) - 1) * size * gap; };
  return { x, box, text, para };
}
const CROWN = [[0, 2, 1, 4, '#f0c04a'], [3, 1, 2, 5, '#f0c04a'], [7, 2, 1, 4, '#f0c04a'], [0, 4, 8, 3, '#f0c04a'], [1, 5, 1, 1, '#d8405b'], [4, 5, 1, 1, '#5bb7d6'], [6, 5, 1, 1, '#d8405b'], [0, 7, 8, 1, INK]];
function figure(x, code, cx, foot, k, tier = 0) { // 받침대 위의 피규어
  const w = 24 * k; x.fillStyle = CHAR; x.fillRect(cx - w * 0.5, foot - 4, w, 46); x.fillStyle = '#d9a86c'; x.fillRect(cx - w * 0.5 + 6, foot + 2, w - 12, 34); x.fillStyle = '#edc491'; x.fillRect(cx - w * 0.5 + 6, foot + 2, w - 12, 8);
  const s = k * 0.0765; if (drawAnimal(x, code, cx, foot, s)) { if (tier >= 2) { const [hx, hy] = ANIMALS[code].head; paint(x, CROWN, cx + (hx - BOX.w / 2 - 32) * s, foot - (BOX.foot - hy + 64) * s, 8 * s); } return; }
  paint(x, person(code), cx - 10 * k, foot - 23 * k, k); if (tier >= 2) paint(x, CROWN, cx - 6 * k, foot - 23 * k - 5 * k, k);
}
const dots = (x, color) => { x.fillStyle = color; for (let j = 0; j < 23; j++) for (let i = 0; i < 18; i++) x.fillRect(30 + i * 62 + (j % 2) * 31, 24 + j * 60, 10, 10); };

export function drawCeo(c, st) {
  const { x, box, text } = pen(c), d = ceoCard(st), [tn, bg, deep] = TIERS[d.tier]; x.fillStyle = bg; x.fillRect(0, 0, W, H); dots(x, '#ffffff99');
  box(44, 44, W - 88, H - 88, CREAM, CHAR, 8); x.fillStyle = deep; x.fillRect(52, 52, W - 104, 92); text('LAUNCH LAB · CEO CARD', 84, 114, 38, 800, '#ffffff'); text(`${'★'.repeat(d.tier + 1)} ${tn}`, W - 84, 114, 38, 800, '#ffffff', 'right');
  box(84, 172, W - 168, 500, bg, CHAR, 6); x.fillStyle = '#ffffffaa'; for (let i = 0; i < 7; i++) x.fillRect(90 + i * 130, 178, 64, 488); figure(x, d.code, W / 2, 606, d.tier >= 2 ? 15 : 17, d.tier);
  text(d.name, W / 2, 762, 76, 800, CHAR, 'center', W - 200); text(d.line, W / 2, 816, 34, 500, '#6b6475', 'center', W - 200);
  if (d.from) text(`시작은 "${d.from}", 고르다 보니 여기까지`, W / 2, 862, 28, 600, '#8a5a9a', 'center', W - 200);
  Object.entries(d.scores).forEach(([n, v], i) => { const y = 892 + i * 72, col = ['#f3a6b8', '#f2cf63', '#8fd0b0'][i]; text(n, 112, y + 40, 36, 700); box(300, y, 580, 52, '#efe7d8', CHAR, 5); x.fillStyle = col; x.fillRect(305, y + 5, 570 * v / 100, 42); text(String(v), W - 112, y + 43, 44, 800, CHAR, 'right'); });
  text(`특화 능력: ${d.skill[0]}`, 112, 1152, 30, 700); text(d.badges ? `업적 ${d.badges} / ${ALL}` : '이제 막 뽑은 카드', W - 112, 1152, 30, 700, '#6b6475', 'right');
  x.fillStyle = CHAR; x.fillRect(84, 1178, W - 168, 4); text('너는 어떤 CEO 재질이야?', W / 2, 1236, 44, 800, CHAR, 'center'); text(site(), W / 2, 1280, 27, 600, '#6b6475', 'center', W - 200);
}

export function drawNews(c, st) {
  const { x, box, text, para } = pen(c), g = st.game, d = headline(g), look = (g.cfg.look || 0) % LOOKS.length, lv = levelOf(g.ledger, g.cfg.home); x.fillStyle = '#ffdfe6'; x.fillRect(0, 0, W, H); dots(x, '#ffffff99');
  box(44, 44, W - 88, H - 88, CREAM, CHAR, 8); text('LAUNCH TIMES', W / 2, 152, 96, 900, CHAR, 'center', W - 180); x.fillStyle = CHAR; x.fillRect(84, 182, W - 168, 6); x.fillRect(84, 194, W - 168, 2);
  text('CEO NEWS', 92, 238, 30, 800); box(W / 2 - 92, 206, 184, 46, '#ff8f8f', '#ff8f8f', 0); text(g.over ? '단독보도' : '중간속보', W / 2, 240, 32, 800, CHAR, 'center'); text(`창업 ${g.month}개월차`, W - 92, 238, 30, 700, CHAR, 'right');
  const end = para(d.title, 92, 338, W - 184, 72, 800, CHAR, 3), py = Math.max(490, end + 44), ph = 1000 - py; box(84, py, W - 168, ph, '#d9efe6', CHAR, 6);
  x.save(); x.beginPath(); x.rect(90, py + 6, W - 180, ph - 12); x.clip(); const ground = py + ph - 60; x.fillStyle = '#b9dcc6'; for (let i = 0; i < 8; i++) x.fillRect(90 + i * 118, ground - 90 - (i * 53) % 90, 100, 300); x.fillStyle = '#e8d6b0'; x.fillRect(90, ground, W - 180, 80); x.fillStyle = CHAR; x.fillRect(90, ground, W - 180, 5);
  const k = Math.min(7.4, (ph - 90) / 62), p = shop(lv.i, look), sx = 210, sy = ground - 60 * k; paint(x, p.rects, sx, sy, k); const [a, b, w, h] = p.sign; x.fillStyle = INK; x.fillRect(sx + (a - 1) * k, sy + (b - 1) * k, (w + 2) * k, (h + 2) * k); x.fillStyle = LOOKS[look]; x.fillRect(sx + a * k, sy + b * k, w * k, h * k); text(g.cfg.brand.name, sx + (a + w / 2) * k, sy + (b + h / 2) * k + 12, 36, 800, '#fff', 'center', w * k - 12);
  const q = Math.min(13, (ph - 80) / 25), code = grown(g, st.me?.code), mood = g.over?.kind === 'bankrupt' ? 'worry' : d.w > 62 ? 'wow' : 'happy';
  if (drawAnimal(x, code, 800, ground + 24, q * 0.08)) paint(x, mark(mood), 800 - 62 * q, ground - 32 * q, q * 0.85); else paint(x, person(code, { prop: false, mood }), 640, ground - 22 * q + 24, q); x.restore();
  para(d.sub, 92, 1054, W - 184, 34, 500, '#54505c', 3);
  d.facts.forEach(([n, v], i) => { const bx = 84 + i * 308; box(bx, 1150, 296, 92, ['#fff0b8', '#d9efe6', '#e5dcf5'][i], CHAR, 4); text(n, bx + 148, 1184, 24, 600, '#6b6475', 'center'); text(v, bx + 148, 1226, 36, 800, CHAR, 'center', 270); });
  text(`${d.foot} · 게임 속 가상 기사`, 92, 1284, 25, 600, '#6b6475', 'left', 520); text(site(), W - 92, 1284, 25, 600, '#6b6475', 'right', 380);
}

export function drawBattle(c, st) {
  const { x, box, text } = pen(c), d = battle(st); if (!d) return; x.fillStyle = '#e5dcf5'; x.fillRect(0, 0, W, H); dots(x, '#ffffff99'); box(44, 44, W - 88, H - 88, CREAM, CHAR, 8);
  text('CEO BATTLE', W / 2, 146, 78, 900, CHAR, 'center'); text(d.win > 0 ? '내가 이겼다!' : d.win < 0 ? `${d.b.name} 승리! 다음 판은 다르다` : '무승부. 한 판 더?', W / 2, 200, 38, 700, '#8a5a9a', 'center', W - 180);
  [[d.a, 84, '#ffdfe6', d.win > 0], [d.b, W / 2 + 24, '#d6eef0', d.win < 0]].forEach(([p, bx, bg, won1]) => { box(bx, 230, W / 2 - 108, 500, bg, CHAR, 6); const cx = bx + (W / 2 - 108) / 2; figure(x, p.code, cx, 534, won1 ? 10 : 11, won1 ? 2 : 0); text(p.name, cx, 624, 40, 800, CHAR, 'center', 380); text(p.type, cx, 662, 28, 600, '#6b6475', 'center', 380); x.fillStyle = CHAR; x.fillRect(cx - 100, 676, 200, 42); text(p.king, cx, 708, 28, 800, '#fff0b8', 'center'); });
  x.fillStyle = CHAR; x.fillRect(W / 2 - 58, 400, 116, 92); text('VS', W / 2, 466, 58, 900, '#fff0b8', 'center');
  text('경쟁 항목', 104, 784, 26, 700, '#6b6475'); text('나', 640, 784, 28, 800, CHAR, 'center'); text(d.b.name, 870, 784, 28, 800, CHAR, 'center', 220);
  d.rows.forEach((r, i) => { const y = 802 + i * 92; box(84, y, W - 168, 80, i % 2 ? '#fffdf6' : '#fff3d0', CHAR, 4); text(r.name, 104, y + 52, 32, 700, CHAR, 'left', 380); for (const [v, cx, on] of [[r.a, 640, r.w > 0], [r.b, 870, r.w < 0]]) { if (on) { x.fillStyle = '#f2cf63'; x.fillRect(cx - 112, y + 12, 224, 56); } text(v, cx, y + 53, 34, on ? 800 : 600, CHAR, 'center', 212); } });
  text(`${d.a.brand} ${d.a.months}개월, ${d.b.brand} ${d.b.months}개월`, W / 2, 1212, 28, 600, '#6b6475', 'center', W - 200); text('친구와 함께 도전하는 나의 첫 창업', W / 2, 1254, 32, 700, CHAR, 'center'); text(site(), W / 2, 1288, 25, 600, '#6b6475', 'center', W - 200);
}
export const DRAW = { ceo: drawCeo, news: drawNews, battle: drawBattle };
export const paintCards = st => { const L = [...document.querySelectorAll('canvas[data-card]')]; if (L.length) ready().then(() => L.forEach(c => c.isConnected && DRAW[c.dataset.card]?.(c, st))); };

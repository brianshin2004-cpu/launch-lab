// SNS 공유용 카드 세 가지: 캐릭터 수집 카드, CEO 뉴스 속보, 친구 대결 결과. 내용은 모두 이 판의 장부에서 계산한다
import { root } from './places.js';
import { CEO } from './quiz.js';
import { person, shop, paint, mark, LOOKS, INK } from './pixel.js';
import { ANIMALS, BOX, drawAnimal, ready } from './animals.js';
import { won, int, josa, recent } from './fmt.js';
import { topRate } from './engine.js';
import { ownCash, joyOf, openIds, cut } from './state.js';
import { styleOf } from './report.js';
import { rankOf, badgesOf, AWARDS } from './awards.js';
import { levelOf } from './game.js';
import { fansOf } from './buzz.js';
import { endingOf } from './ending.js';
import { DEX, pairOf, pickOf } from './quips.js';
import { write } from './future.js';
import { thing, said } from './order.js';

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
  else if (views >= 2e5) add(52, `조회수 ${만(views)}만의 주인공 "${b}", 진짜로 돈도 벌었다`, `${recent(L.length, 3)} ${L.length > 1 ? '한 달 평균 ' : ''}이익은 ${won(l3)}. 알고리즘과 통장이 함께 웃는 드문 사례다.`);
  if (ev('typo')?.pick === 1) add(66, `"무료배신" 상표 낸 그 가게, 진짜였다`, `"${b}" 대표는 "오타도 자산"이라며 다음 오타를 준비하고 있다.`);
  if (ev('million')) add(58, '조회수 100만, 판매량 3개… 주인공은 고양이', `"${b}" 대표 "다음 영상에는 제품도 나올 예정"`);
  if (ev('buyout')?.pick === 2) add(64, `대기업 제안 거절한 "${b}", "팔 생각 없어요"`, `단골은 박수를 쳤고 통장은 말이 없었다. 지금 잔고는 ${won(Math.max(0, g.cash))}이다.`);
  if (ev('spy')) add(50, '라이벌 사장, 열한 번 산 단골로 밝혀져', `태오는 "시장 조사였다"고 주장했다. "${b}" 측은 ${ev('spy').pick === 0 ? '고맙다는 손편지를 넣었다' : '"또 오세요"라고 답했다'}.`);
  if (r && !r.out && r.rank <= 5) add(70, `AI에게 물었더니 "${b}" ${r.rank}위`, `${g.cfg.product.category?.name || '같은 분야'} 추천 순위에서 큰 브랜드들과 어깨를 나란히 했다.`);
  if (sea > 0 && !dead) add(56, `혼자서 ${sea + 1}개 나라에… "${b}"의 이상한 확장`, '책상 수는 그대로, 시차만 늘었다. 대표는 "잠은 비행기에서 잔다"고 말했다.');
  if (lost > sold * 0.4 && sold > 30) add(60, `사고 싶어도 못 산다… "${b}" 의도치 않은 한정판`, `판 것은 ${int(sold)}건, 놓친 것은 ${int(lost)}건. 대표는 "손이 두 개뿐"이라고 해명했다.`);
  if (joyOf(g) >= 82 && l3 < 8e5) add(57, '손님은 웃는데 사장님은 웁니다', `만족도 ${Math.round(joyOf(g))}점의 "${b}". 한 달 평균 이익은 ${won(l3)}으로 집계됐다.`);
  if (own > cap * 1.6) add(50, `월 매출 ${만(best)}만원, 비결 묻자 "저도 몰라요"`, `자본금 ${won(cap)}으로 시작한 "${b}", 내 힘으로 남긴 돈만 ${won(own)}이다.`);
  if (tired < 20) add(45, `"쉬는 날이 언제냐" 묻자 "그게 뭐죠"`, `"${b}" 대표의 기력은 한때 ${Math.round(tired)}까지 떨어졌다. 지금은 회복 중이다.`);
  add(20, `"${b}" ${g.month}개월째 영업 중… 본인도 놀라`, `거창한 성공은 아니지만 문은 열려 있다. 통장에는 ${josa(won(Math.max(0, g.cash)), '이', '가')} 있다.`);
  const x = out.sort((a, b) => b.w - a.w)[0];
  return { ...x, facts: [['누적 매출', won(rev)], ['남은 돈', won(Math.max(0, g.cash))], ['고객 만족도', `${Math.round(joyOf(g))}점`]], foot: g.over ? `${g.month}개월간의 나의 창업 이야기` : `${g.month}개월차 중간 속보` };
}

// 짤 두 칸: 남이 보는 나와 실제의 나. 숫자는 모두 이 판의 장부에서 온다
export const helped = g => g.ledger.some(x => ['hire', 'cofound'].includes(x.event?.id) && x.event.pick < 2); // 직원이나 동업자를 둔 적이 있으면 "혼자" 농담을 하지 않는다
export function memeOf(g) {
  const L = g.ledger, l3 = mean(L.slice(-3).map(x => x.profit)), lost = L.reduce((a, x) => a + (x.lost || 0), 0), sold = L.reduce((a, x) => a + x.orders, 0), views = Math.max(0, ...L.map(x => x.buzz?.views || 0)), best = Math.max(...L.map(x => x.revenue)), cap = g.cfg.founder.capital, left = won(Math.max(0, g.cash)), P = (label, big, line, mood) => ({ label, big, line, mood });
  if (g.over?.kind === 'bankrupt') return { k: 'dead', a: P('창업 첫날의 나', won(cap), '"이번엔 진짜 된다"', 'happy'), b: P(`${g.month}개월 뒤의 나`, left, '"좋은 경험이었다" (안 좋았음)', 'worry') };
  if (views >= 2e5 && l3 < 2e5) return { k: 'viral', a: P('SNS에서 보는 나', `${int(Math.round(views / 1e4))}만 뷰`, '댓글: 사장님 부자 되셨겠다', 'wow'), b: P('통장에서 보는 나', `월 ${won(l3)}`, l3 < 0 ? '조회수는 터졌는데 통장도 터짐' : '조회수로는 월세를 못 냅니다', 'worry') };
  if (l3 > 1e6 && ownCash(g) > cap * 1.6) {
    const list = [{ k: 'rich', a: P('친구들이 보는 나', `한 달 ${won(best)}`, '"야 오늘 밥은 네가 사"', 'wow'), b: P('실제의 나', `남은 돈 ${left}`, '새로고침해도 진짜 있음', 'happy') }, { k: 'office', a: P('회사 다닐 때의 나', '월급날만 기다림', '"퇴사하고 싶다"', 'worry'), b: P('사장이 된 나', `월 ${won(l3)} 남김`, '"퇴근하고 싶다"', 'happy') }], n = openIds(g).length;
    if (n > 1) list.push({ k: 'sea', a: P('글로벌 대표의 하루', `${n}개 나라 판매`, '"Hello, valued customer"', 'wow'), b: P('답장 쓰는 나', `잔고 ${left}`, '번역기 창이 열두 개', 'happy') }, { k: 'sea2', a: P('명함 속의 나', `${n}개국 진출`, '글로벌 브랜드 대표', 'wow'), b: helped(g) ? P('사무실 속의 나', '책상 하나', '그 책상도 원래 식탁입니다', 'worry') : P('사무실 속의 나', '직원 0명', '지사장도 저, 경비도 저', 'worry') });
    if (Math.min(...L.map(x => x.energy)) < 45) list.push({ k: 'tired', a: P('성공 비결을 묻는 사람들', `한 달 ${won(best)}`, '"비결이 뭐예요?"', 'wow'), b: P('비결', `기력 최저 ${Math.round(Math.min(...L.map(x => x.energy)))}`, helped(g) ? '안 잤습니다. 번아웃이 먼저 출근함' : '안 잤습니다. 직원은 없는데 번아웃만 옴', 'worry') });
    if (joyOf(g) >= 76) list.push({ k: 'joy', a: P('손님 후기 속의 나', `만족도 ${Math.round(joyOf(g))}점`, '"사장님이 정말 친절해요"', 'happy'), b: P('그 후기를 읽는 나', `잔고 ${left}`, '열한 번째 읽는 중. 캡처도 함', 'wow') });
    return pickOf(list, g.seed);
  }
  if (lost > sold * 0.4 && sold > 30) return { k: 'lost', a: P('손님이 보는 나', `${int(sold)}건 판매`, '"사장님 인기 많으시네요!"', 'happy'), b: P('택배 싸는 나', `${int(lost)}건 놓침`, '"손이 두 개라 죄송합니다"', 'worry') };
  if (l3 < 0) return { k: 'loss', a: P('매출만 말하는 나', `최고 월 ${won(best)}`, '"요즘 좀 바빠"', 'happy'), b: P('잔고를 보는 나', `월 ${won(l3)}`, '"대표님, 매출 말고 잔고를 보세요"', 'worry') };
  return { k: 'plain', a: P('남들이 아는 나', '대표님', '"오, 사장님이시네요?"', 'wow'), b: P('실제로 하는 일', '포장, 답글, 택배', helped(g) ? `월급날이 제일 무서움, 기력 ${Math.round(g.energy)}` : `직원 0명, 대표 기력 ${Math.round(g.energy)}`, 'worry') };
}

// 친구와 네 가지로 겨룬다. 친구 링크에 없는 값(예전 링크)은 견주지 않는다
export function standing(g) { const r = rankOf(g.signals[g.cfg.home], g.markets[g.cfg.home].ai); return { fans: Math.round(fansOf(g)), cash: Math.round(ownCash(g)), joy: Math.round(joyOf(g)), top: r && !r.out ? Math.max(1, Math.round(r.rank / (r.size + 1) * 100)) : null }; }
const FIELD = [['fans', '팔로워', x => `${int(x)}명`, '마케팅왕'], ['cash', '최종 자산', x => won(Math.max(0, x)), '수익왕'], ['joy', '고객 만족도', x => `${x}점`, '단골왕'], ['top', 'AI 추천 분야 내 순위', x => x == null ? '순위 밖' : `상위 ${x}%`, 'AI왕']];
const part = (a, b) => { const x = Math.max(0, a), y = Math.max(0, b); return x + y ? cut(x / (x + y), 0.06, 0.94) : 0.5; }; // 줄다리기 막대에서 내 몫
export function battle(st) {
  const g = st.game, r = st.rival; if (!r || !g?.ledger.length) return null; const a = standing(g), b = { fans: r.fans, cash: r.cash, joy: r.joy, top: r.top }, full = r.fans != null;
  const rows = FIELD.filter(([k]) => k === 'cash' || full).map(([k, name, f, king]) => { const v = k === 'top' ? [-(a.top ?? 999), -(b.top ?? 999)] : [a[k], b[k]], w = v[0] > v[1] ? 1 : v[0] < v[1] ? -1 : 0; return { k, name, a: f(a[k]), b: f(b[k]), w, king, gap: Math.abs(v[0] - v[1]) / Math.max(1, Math.abs(v[0]), Math.abs(v[1])), part: part(...(k === 'top' ? [101 - (a.top ?? 101), 101 - (b.top ?? 101)] : v)) }; });
  const mine = rows.filter(x => x.w > 0), theirs = rows.filter(x => x.w < 0), win = mine.length - theirs.length || Math.sign(a.cash - b.cash), king = L => [...L].sort((x, y) => y.gap - x.gap)[0]?.king || '도전자', code = grown(g, st.me?.code);
  return { rows, win, score: [mine.length, theirs.length], a: { code, name: '나', type: CEO[code].name, brand: g.cfg.brand.name, king: king(mine), months: g.month }, b: { code: r.code || 'TGF', name: r.name, type: r.code ? CEO[r.code].name : '창업가', brand: r.brand, king: king(theirs), months: r.months } };
}

// 기록실: 판이 끝날 때마다 카드와 업적을 남긴다. 망해도 사라지지 않는다
export function keep(album, st) {
  const g = st.game, A = album || { cards: {}, badges: {}, runs: [] }; if (!g?.over || !g.ledger.length || A.runs.some(x => x.seed === g.seed && (x.run || 0) === (g.run || 0))) return A;
  const c = ceoCard(st), old = A.cards[c.code], cards = { ...A.cards, [c.code]: { tier: Math.max(c.tier, old?.tier ?? 0), n: (old?.n || 0) + 1 } }, badges = { ...A.badges };
  for (const b of badgesOf(g)) if (b.month) badges[b.id] = (badges[b.id] || 0) + 1;
  const e = endingOf(g), ends = { ...A.ends, [e.id]: (A.ends?.[e.id] || 0) + 1 }, own = Math.round(Math.max(0, ownCash(g))), best = g.rule ? Math.max(A.best ?? 0, own) : A.best ?? null, asks = [...new Set([...(A.asks || []), g.cfg.clue?.slug, g.niche?.slug].filter(Boolean))];
  return { cards, badges, ends, asks, best, runs: [{ was: A.best ?? null, seed: g.seed, run: g.run || 0, brand: g.cfg.brand.name, code: c.code, tier: c.tier, months: g.month, dead: g.over.kind !== 'done', cash: Math.round(Math.max(0, ownCash(g))), end: e.title, level: levelOf(g.ledger, g.cfg.home).name }, ...A.runs].slice(0, 12) };
}
export const ALL = AWARDS.length;

// ---- 그림 (1080 x 1350)
const W = 1080, H = 1350, CREAM = '#fff9ec', CHAR = '#3b3643';
export const site = () => /^(localhost|127\.)/.test(location.hostname) ? 'Launch Lab' : (location.host + root()).replace(/\/$/, '');
function pen(c) {
  c.width = W; c.height = H; const x = c.getContext('2d'), font = getComputedStyle(document.body).fontFamily;
  const set = (size, weight) => { x.font = `${weight} ${size}px ${font}`; };
  const box = (a, b, w, h, fill, line = CHAR, t = 6) => { x.fillStyle = line; x.fillRect(a, b, w, h); x.fillStyle = fill; x.fillRect(a + t, b + t, w - 2 * t, h - 2 * t); };
  const text = (s, px, y, size, weight = 600, color = CHAR, align = 'left', max) => { set(size, weight); while (max && size > 18 && x.measureText(s).width > max) set(--size, weight); x.fillStyle = color; x.textAlign = align; x.fillText(s, px, y); return size; };
  const wrap = (s, max, size, weight) => { set(size, weight); const out = []; let line = ''; for (const w of String(s).split(' ')) { const t = line ? `${line} ${w}` : w; if (x.measureText(t).width <= max) { line = t; continue; } if (line) out.push(line); line = w; while (x.measureText(line).width > max) { let k = line.length - 1; while (k > 1 && x.measureText(line.slice(0, k)).width > max) k--; out.push(line.slice(0, k)); line = line.slice(k); } } if (line) out.push(line); return out; };
  const para = (s, px, y, max, size, weight, color, lines, align = 'left', gap = 1.32) => { let L = wrap(s, max, size, weight); while (L.length > lines && size > 24) L = wrap(s, max, size -= 2, weight); if (align === 'center' && L.length > 1) for (let m = max - 20; m > max * 0.5; m -= 20) { const T = wrap(s, m, size, weight); if (T.length > L.length) break; L = T; } /* 마지막 줄에 한 낱말만 남지 않게 */ set(size, weight); x.fillStyle = color; x.textAlign = align; L.slice(0, lines).forEach((l, i) => x.fillText(l, px, y + i * size * gap)); return y + (Math.min(L.length, lines) - 1) * size * gap; };
  return { x, box, text, para, wrap };
}
const CROWN = [[0, 2, 1, 4, '#f0c04a'], [3, 1, 2, 5, '#f0c04a'], [7, 2, 1, 4, '#f0c04a'], [0, 4, 8, 3, '#f0c04a'], [1, 5, 1, 1, '#d8405b'], [4, 5, 1, 1, '#5bb7d6'], [6, 5, 1, 1, '#d8405b'], [0, 7, 8, 1, INK]];
function figure(x, code, cx, foot, k, tier = 0) { // 받침대 위의 피규어
  const w = 24 * k; x.fillStyle = CHAR; x.fillRect(cx - w * 0.5, foot - 4, w, 46); x.fillStyle = '#d9a86c'; x.fillRect(cx - w * 0.5 + 6, foot + 2, w - 12, 34); x.fillStyle = '#edc491'; x.fillRect(cx - w * 0.5 + 6, foot + 2, w - 12, 8);
  const s = k * 0.0765; if (drawAnimal(x, code, cx, foot, s)) { if (tier >= 2) { const [hx, hy] = ANIMALS[code].head; paint(x, CROWN, cx + (hx - BOX.w / 2 - 32) * s, foot - (BOX.foot - hy + 64) * s, 8 * s); } return; }
  paint(x, person(code), cx - 10 * k, foot - 23 * k, k); if (tier >= 2) paint(x, CROWN, cx - 6 * k, foot - 23 * k - 5 * k, k);
}
const dots = (x, color) => { x.fillStyle = color; for (let j = 0; j < 23; j++) for (let i = 0; i < 18; i++) x.fillRect(30 + i * 62 + (j % 2) * 31, 24 + j * 60, 10, 10); };

const AXIS = [['만들기', '알리기', 'P'], ['지르기', '재 보기', 'G'], ['한 우물', '판 키우기', 'F']];
const CODES = Object.keys(CEO), STAT = ['제작력', '말발', '배짱', '꼼꼼함', '야망'], HUE = ['#e4572e', '#e08aa6', '#f0a81b', '#2a9d8f', '#3a6ea5'];
// 1. 유형 도감: 캐릭터, 성격, 스탯, 강점과 약점, 잘 맞는 상대까지 한 장에
export function drawCeo(c, st) {
  const { x, box, text, para } = pen(c), d = ceoCard(st), D = DEX[d.code], [tn, bg, deep] = TIERS[d.tier], no = CODES.indexOf(d.code) + 1, pair = pairOf(d.code); x.fillStyle = bg; x.fillRect(0, 0, W, H); dots(x, '#ffffff99');
  box(30, 30, W - 60, H - 60, CREAM, CHAR, 8); x.fillStyle = CHAR; x.fillRect(38, 38, W - 76, 78); text(`사장님 도감 No.${no}`, 66, 91, 40, 800, '#fff0b8'); text(d.months ? `${'★'.repeat(d.tier + 1)} ${tn}` : `8종 중 ${no}번째`, W - 66, 91, 36, 800, '#ffffff', 'right');
  box(62, 140, 410, 452, bg, CHAR, 6); x.fillStyle = '#ffffffaa'; for (let i = 0; i < 4; i++) x.fillRect(68 + i * 104, 146, 52, 440); figure(x, d.code, 267, 486, d.tier >= 2 ? 11.4 : 12.6, d.tier); x.fillStyle = CHAR; x.fillRect(62, 540, 410, 52); text(`출몰 지역: ${D.spot}`, 267, 576, 28, 700, '#ffffff', 'center', 390);
  const nx = 500, nw = W - 62 - nx, e = para(d.name, nx, 204, nw, 66, 900, CHAR, 2, 'left', 1.15); para(d.line, nx, e + 52, nw, 31, 600, '#6b6475', 2);
  AXIS.forEach(([l, r, k], i) => { const y = 366 + i * 46, on = d.code[i] === k; text(l, nx, y + 29, 28, on ? 800 : 500, on ? CHAR : '#a79fb0'); text(r, W - 62, y + 29, 28, on ? 500 : 800, on ? '#a79fb0' : CHAR, 'right'); box(nx + 122, y + 6, 246, 26, '#efe7d8', CHAR, 4); x.fillStyle = deep; x.fillRect(nx + 126 + (on ? 0 : 119), y + 10, 119, 18); });
  x.fillStyle = CHAR; x.fillRect(nx, 512, nw, 80); text(D.tags[0], nx + 18, 545, 27, 700, '#fff0b8', 'left', nw - 30); text(D.tags[1], nx + 18, 580, 27, 700, '#fff0b8', 'left', nw - 30);
  box(62, 612, W - 124, 72, '#ffffff', CHAR, 5); text('입버릇', 84, 659, 28, 800, '#6b6475'); text(D.quote, 196, 660, 32, 700, CHAR, 'left', W - 124 - 160);
  const S = st.me?.stats || [5, 5, 5, 5, 5];
  if (d.months) { // 한 판을 끝낸 카드는 실제 성적으로
    Object.entries(d.scores).forEach(([n, v], i) => { const y = 706 + i * 52; text(n, 66, y + 33, 30, 700); for (let k = 0; k < 20; k++) { x.fillStyle = CHAR; x.fillRect(236 + k * 34, y + 6, 30, 34); x.fillStyle = k < Math.round(v / 5) ? HUE[i * 2] : '#efe7d8'; x.fillRect(239 + k * 34, y + 9, 24, 28); } text(String(v), W - 62, y + 36, 36, 800, CHAR, 'right'); });
    text(d.from ? `시작은 "${d.from}", 고르다 보니 여기까지` : `특화 능력: ${d.skill[0]}`, 66, 892, 28, 700, '#8a5a9a', 'left', 600); text(`"${d.brand}" ${d.months}개월, 업적 ${d.badges}/${ALL}`, W - 62, 892, 28, 700, '#6b6475', 'right', 340);
  } else STAT.forEach((n, i) => { const y = 700 + i * 42; text(n, 66, y + 30, 30, 700); for (let k = 0; k < 10; k++) { x.fillStyle = CHAR; x.fillRect(204 + k * 72, y + 4, 66, 30); x.fillStyle = k < S[i] ? HUE[i] : '#efe7d8'; x.fillRect(207 + k * 72, y + 7, 60, 24); } text(String(S[i]), W - 62, y + 32, 34, 800, CHAR, 'right'); });
  [['이건 진짜 잘함', D.pros, 62, '#d6efe3', '#0b5a52'], ['이건 좀 심함', D.cons, W / 2 + 10, '#ffdfe6', '#9b2f46']].forEach(([t, L, bx, fill, ink]) => { const w = W / 2 - 72; box(bx, 922, w, 196, fill, CHAR, 5); text(t, bx + 22, 964, 32, 800, ink); L.forEach((l, i) => { x.fillStyle = ink; x.fillRect(bx + 24, 988 + i * 42, 10, 10); text(l, bx + 46, 1003 + i * 42, 30, 600, CHAR, 'left', w - 62); }); });
  [['동업하면 대박', pair.best, 62, '#fff0b8'], ['동업하면 전쟁', pair.worst, W / 2 + 10, '#e5dcf5']].forEach(([t, code, bx, fill]) => { const w = W / 2 - 72; box(bx, 1132, w, 108, fill, CHAR, 5); drawAnimal(x, code, bx + 66, 1232, 0.29); text(t, bx + 134, 1174, 26, 700, '#6b6475'); text(CEO[code].name, bx + 134, 1214, 32, 800, CHAR, 'left', w - 150); });
  text('너는 어떤 사장님이야?', 66, 1294, 36, 800); text(site(), W - 62, 1292, 26, 600, '#6b6475', 'right', 480);
}

const rain = (x, bx, by, w, h) => { x.fillStyle = '#7f9bb8'; for (let i = 0; i < 26; i++) x.fillRect(bx + (i * 137) % (w - 8), by + (i * 71) % (h - 30), 5, 24); };
// 2. 창업 결과 짤: 큰 제목 하나, 겉과 속을 견주는 두 칸
export function drawNews(c, st) {
  const { x, box, text, para } = pen(c), g = st.game, d = headline(g), m = memeOf(g), code = grown(g, st.me?.code), look = (g.cfg.look || 0) % LOOKS.length, lv = levelOf(g.ledger, g.cfg.home); x.fillStyle = CREAM; x.fillRect(0, 0, W, H);
  x.fillStyle = '#d8405b'; x.fillRect(0, 0, W, 92); x.fillStyle = CHAR; x.fillRect(0, 92, W, 8); box(40, 18, 122, 56, '#ffffff', '#ffffff', 0); text('속보', 101, 61, 42, 900, '#d8405b', 'center'); text('LAUNCH TIMES', 188, 60, 38, 900, '#ffffff'); text(`창업 ${g.month}개월차${g.over ? '' : ' (진행 중)'}`, W - 40, 60, 34, 700, '#ffffff', 'right');
  const end = para(d.title, W / 2, 190, W - 90, 72, 900, CHAR, 3, 'center', 1.24), py = Math.max(300, end + 46), ph = Math.floor((1086 - py - 14) / 2);
  [[m.a, py, '#ffe9b8', '#f0c04a', 'a'], [m.b, py + ph + 14, '#c3cfde', '#93a6be', 'b']].forEach(([p, y, wall, floor, side]) => {
    box(40, y, W - 80, ph, wall, CHAR, 8); x.save(); x.beginPath(); x.rect(48, y + 8, W - 96, ph - 16); x.clip(); const gy = y + ph - 54; x.fillStyle = floor; x.fillRect(48, gy, W - 96, 60); x.fillStyle = CHAR; x.fillRect(48, gy, W - 96, 5);
    if (side === 'a') { const k = Math.min(4, (ph - 76) / 60), q = shop(lv.i, look), sx = 660 - 24 * k; x.fillStyle = '#fff6d8'; for (let i = 0; i < 5; i++) x.fillRect(560 + i * 100, y + 8, 50, ph - 62); paint(x, q.rects, sx, gy - 60 * k, k); const [a, b, w, h] = q.sign; x.fillStyle = LOOKS[look]; x.fillRect(sx + a * k, gy - 60 * k + b * k, w * k, h * k); text(g.cfg.brand.name, sx + (a + w / 2) * k, gy - 60 * k + (b + h / 2) * k + 8, 26, 800, '#fff', 'center', w * k - 8); } else if (p.mood === 'worry') rain(x, 560, y + 12, 460, ph - 70);
    const s = Math.min(0.82, (ph - 90) / 290); if (drawAnimal(x, code, 888, gy + 22, s)) { const [hx, hy] = ANIMALS[code].head; paint(x, mark(p.mood).map(([a, b, w, h, col]) => [a - 58, b - 4, w, h, col]), 888 + (hx - BOX.w / 2 - 178) * s, gy + 22 - (BOX.foot - hy + 30) * s, 5 * s); } else paint(x, person(code, { prop: false, mood: p.mood }), 760, gy - 170, 8); x.restore();
    x.fillStyle = CHAR; x.fillRect(48, y + 8, 372, 62); text(p.label, 234, y + 52, 36, 800, '#ffffff', 'center', 350); const mid = y + 70 + (ph - 78) / 2; text(p.big, 74, mid + 6, 84, 900, side === 'a' ? CHAR : p.mood === 'worry' ? '#b3261e' : '#0a6b33', 'left', side === 'a' ? 476 : 600); para(p.line, 76, mid + 62, side === 'a' ? 476 : 600, 35, 700, CHAR, 2);
  });
  para(d.sub, W / 2, 1132, W - 100, 29, 500, '#54505c', 2, 'center');
  d.facts.forEach(([n, v], i) => { const bx = 40 + i * 338; box(bx, 1192, 324, 88, ['#fff0b8', '#d9efe6', '#e5dcf5'][i], CHAR, 5); text(n, bx + 162, 1224, 25, 600, '#6b6475', 'center'); text(v, bx + 162, 1266, 38, 800, CHAR, 'center', 296); });
  text('게임 속 가상 기사', 42, 1324, 25, 600, '#6b6475'); text(site(), W - 42, 1324, 25, 600, '#6b6475', 'right', 640);
}

const TAUNT = { win: ['우정은 남고 통장은 갈렸다', '"친구야, 밥은 내가 살게"', '이겼는데 왜 피곤하지'], lose: ['친구 잘되면 배 아픈 게 정상입니다', '"축하해" (진심 60%)', '졌지만 경험이 쌓였다 (돈은 안 쌓임)'], even: ['둘 다 회사는 못 그만둔다'] };
// 3. 친구 대결: 두 캐릭터와 줄다리기 막대
export function drawBattle(c, st) {
  const { x, box, text } = pen(c), d = battle(st); if (!d) return; const g = st.game; x.fillStyle = '#ffdfe6'; x.fillRect(0, 0, W / 2, H); x.fillStyle = '#cfe4f2'; x.fillRect(W / 2, 0, W / 2, H); dots(x, '#ffffff99');
  x.fillStyle = CHAR; x.fillRect(0, 0, W, 176); text(d.win > 0 ? '내가 이겼다!' : d.win < 0 ? `${d.b.name} 승리…` : '비겼다. 한 판 더?', W / 2, 88, 72, 900, '#ffd84d', 'center', W - 80); text(pickOf(TAUNT[d.win > 0 ? 'win' : d.win < 0 ? 'lose' : 'even'], g.seed), W / 2, 146, 36, 700, '#ffffff', 'center', W - 80);
  [[d.a, 40, '#fff6f8', d.win > 0, d.win < 0, '#d8405b'], [d.b, W / 2 + 20, '#f3f9fd', d.win < 0, d.win > 0, '#3a6ea5']].forEach(([p, bx, bg, won1, lost1, ink]) => { const w = W / 2 - 60, cx = bx + w / 2; box(bx, 204, w, 520, bg, CHAR, 8); if (lost1) rain(x, bx + 14, 216, w - 30, 290); figure(x, p.code, cx, 526, won1 ? 11 : 11.5, won1 ? 2 : 0);
    text(p.name, cx, 620, 46, 900, CHAR, 'center', w - 40); text(p.type, cx, 658, 30, 600, '#6b6475', 'center', w - 40); x.fillStyle = ink; x.fillRect(bx + 8, 674, w - 16, 42); text(p.king, cx, 706, 30, 800, '#ffffff', 'center'); if (won1 || lost1) { box(bx + w - 104, 216, 88, 76, won1 ? '#ffd84d' : '#e4dfe8', CHAR, 5); text(won1 ? '승' : '패', bx + w - 60, 272, 50, 900, CHAR, 'center'); } });
  box(W / 2 - 66, 380, 132, 100, '#ffd84d', CHAR, 8); text('VS', W / 2, 452, 62, 900, CHAR, 'center');
  const n = d.rows.length, h = n > 1 ? 114 : 150; d.rows.forEach((r, i) => { const y = 744 + i * (h + 8); box(40, y, W - 80, h, CREAM, CHAR, 6); text(r.name, W / 2, y + 40, 30, 700, '#6b6475', 'center'); text(r.a, 66, y + 48, 40, r.w > 0 ? 900 : 600, r.w > 0 ? '#c0304c' : CHAR, 'left', 330); text(r.b, W - 66, y + 48, 40, r.w < 0 ? 900 : 600, r.w < 0 ? '#2c5a8a' : CHAR, 'right', 330);
    const by = y + h - 46, bw = W - 132; x.fillStyle = CHAR; x.fillRect(64, by, bw + 4, 30); x.fillStyle = '#e4738a'; x.fillRect(68, by + 4, (bw - 4) * r.part, 22); x.fillStyle = '#6fa3cc'; x.fillRect(68 + (bw - 4) * r.part, by + 4, (bw - 4) * (1 - r.part), 22); x.fillStyle = '#ffffff'; x.fillRect(65 + (bw - 4) * r.part, by - 4, 7, 38); });
  if (n < 2) text('친구의 링크가 예전 것이라 최종 자산으로만 겨뤘습니다', W / 2, 960, 30, 600, CHAR, 'center', W - 100);
  x.fillStyle = CHAR; x.fillRect(0, 1240, W, 110); text(`"${d.a.brand}" ${d.a.months}개월 vs "${d.b.brand}" ${d.b.months}개월`, W / 2, 1284, 32, 800, '#ffffff', 'center', W - 80); text(site(), W / 2, 1326, 26, 600, '#d9d2e2', 'center', W - 80);
}
// 4. 2년 뒤의 내가 보낸 편지. 화면에 나온 글과 숫자를 그대로 옮긴다
export function drawMail(c, st) {
  const { x, box, text, wrap } = pen(c), r = st.letter, s = r.sum, own = r.kind !== 'play', T = write(r), top = own && r.seat.top?.[0], [y, m] = own ? r.at.split('-') : [];
  x.fillStyle = CREAM; x.fillRect(0, 0, W, H); const HUES = ['#d9481c', CREAM, '#3a6ea5', CREAM]; for (const e of [0, H - 28]) for (let i = 0; i < 18; i++) { x.fillStyle = HUES[i % 4]; x.fillRect(i * 60, e, 60, 28); } // 항공 우편 봉투의 띠
  x.fillStyle = '#c9e6d5'; x.fillRect(0, 28, W, 236); x.fillStyle = CHAR; x.fillRect(0, 258, W, 6); x.save(); x.beginPath(); x.rect(0, 28, W, 230); x.clip(); if (!drawAnimal(x, r.code, 146, 256, 0.62)) paint(x, person(r.code), 70, 94, 7); x.restore();
  text('2년 뒤의 나에게서', 290, 98, 34, 700, '#35566a'); text(own ? '편지가 왔습니다' : `${s.months}개월을 살고 왔습니다`, 290, 168, 64, 900, CHAR, 'left', own ? 560 : 740); text(own ? `${thing(r.seat.text)} ${int(r.o.n)}개를 주문한 미래` : `직접 운영한 "${r.name}"`, 290, 222, 34, 700, CHAR, 'left', own ? 560 : 740);
  if (own) { box(880, 58, 150, 166, '#ffffff', CHAR, 5); text(`${+y + 2}`, 955, 132, 50, 900, '#d9481c', 'center'); text(`${+m}월`, 955, 184, 40, 800, CHAR, 'center'); }
  const y0 = 316, y1 = 1026; let size = 38, L; do { L = T.map(t => wrap(t, W - 128, size, 600)); if ((L.flat().length * 1.42 + (L.length - 1) * 0.62) * size <= y1 - y0) break; } while (--size > 22);
  let at = y0 + size; for (const p of L) { for (const line of p) { text(line, 64, at, size, 600); at += size * 1.42; } at += size * 0.62; }
  const ends = [['마지막 통장', won(s.own), s.gain < 0 ? '#fde2d8' : '#cdeadb'], [`${s.months}개월 매출`, won(s.revenue), '#fff0b8'], s.goods === false ? null : ['남은 재고', `${int(s.stock)}개`, '#e5dcf5'], ['고객 만족도', `${s.joy}점`, '#d6e6f5']].filter(Boolean), w = (W - 80 - (ends.length - 1) * 14) / ends.length;
  ends.forEach(([n, v, fill], i) => { const bx = 40 + i * (w + 14); box(bx, 1052, w, 100, fill, CHAR, 5); text(n, bx + w / 2, 1090, 25, 600, '#54505c', 'center'); text(v, bx + w / 2, 1134, 36, 800, CHAR, 'center', w - 24); });
  if (own) text(`같은 주문으로 100번 살아 보니 돈이 는 미래 ${r.odds.grew}번, 문 닫은 미래 ${r.odds.dead}번`, W / 2, 1198, 30, 700, CHAR, 'center', W - 80);
  if (top) text(`"${r.seat.text}" AI 답변 ${top[3]}번 중 ${top[0]} ${top[2]}번 (GenRank.com, ${said(r.seat.week)} 주)`, W / 2, 1242, 25, 600, '#54505c', 'center', W - 80);
  text('게임이 계산한 가상 결과, 실제 판매 보장 아님', 42, 1300, 25, 600, '#54505c'); text(site(), W - 42, 1300, 25, 600, '#54505c', 'right', 460);
}
export const DRAW = { ceo: drawCeo, news: drawNews, battle: drawBattle, mail: drawMail };
export const paintCards = st => { const L = [...document.querySelectorAll('canvas[data-card]')]; if (L.length) ready().then(() => L.forEach(c => c.isConnected && DRAW[c.dataset.card]?.(c, st))); };

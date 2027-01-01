// 미래 우체국: 계산서에 적은 주문으로 24개월을 살아 본 결과를 "2년 뒤의 내가 보낸 편지"로 바꾼다. 화면도 네트워크도 모른다.
// 편지에 적는 숫자와 까닭은 모두 가상 장부(ledger)에서 읽는다. 장부에 없는 까닭은 적지 않는다. 글은 틀에 맞춰 쓰며 AI를 부르지 않는다.
import { newGame, walk } from './engine.js';
import { cfgOf, planOf, signalOf, thing, today, said, answer, LIMIT } from './order.js';
import { MARKETS, RULES } from './markets.js';
import { ownCash, funds, joyOf } from './state.js';
import { won, int, josa, store } from './fmt.js';
import { unb, text as clean } from './quiz.js';

export const LIVES = 100, CAP = 20000000, CAPS = [0, 1e9], SURE = 60; // 100번 가운데 60번 이상 나을 때만 낫다고 말한다
const RULE = ['파는 값과 한 달 광고비는 계산서에 적은 그대로 둡니다', '재고는 한 달 반 치를 남기도록 달마다 다시 주문합니다. 한 번에 통장의 절반까지만 씁니다', '통장에 석 달 치 고정비가 없으면 광고비를 40%로 줄입니다', '사건이 생기면 게임이 정해 둔 기본 선택을 따릅니다', '기력이 30 아래면 한 달 쉽니다. 해외에는 나가지 않습니다', '홍보와 과제는 하지 않습니다. 일곱째 달부터 비슷한 가게가 늘어 구매율이 깎이고(노리는 질문의 1위가 적게 나올수록 덜), 소식 없는 가게는 조금씩 잊힙니다'];
export { RULE };
const seedOf = i => 1000 + i * 7919, mid = a => [...a].sort((x, y) => x - y)[a.length >> 1], total = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0);

// 한 사람의 24개월
export function live(o, seat, i, cap = CAP, params = MARKETS) {
  const c = cfgOf(o, seat); c.founder.capital = cap;
  return walk(newGame(c, { KR: signalOf(seat) }, seedOf(i), params), { plan: planOf(c, o) }, 500 + i * 7919);
}
// 장부 -> 편지와 비교표가 쓰는 숫자. 직접 운영한 판에도 똑같이 쓴다
export function sum(s) {
  const L = s.ledger, g = s.cfg.founder.capital, first = s.cfg.product.kind === 'goods' ? s.cfg.product.firstBatch * s.cfg.product.cost : 0, cost = {}, k3 = L.slice(-3), own = Math.round(ownCash(s));
  for (const x of L) for (const k in x.cost) cost[k] = (cost[k] || 0) + x.cost[k];
  cost.원가 = (cost.원가 || 0) + first; const most = (why) => L.filter(x => x.limit === why).sort((a, b) => b.lost - a.lost)[0];
  const ev = L.flatMap(x => ['event', 'rescue'].map(k => x[k]).filter(Boolean).map(e => ({ month: x.month, title: e.title, choice: e.choice, cash: e.diff?.cash || 0 }))).sort((a, b) => Math.abs(b.cash) - Math.abs(a.cash))[0];
  const avg = a => a.length ? total(a, x => x.orders) / a.length : 0;
  return {
    months: s.month, dead: s.over?.kind === 'bankrupt', cap: g, own, gain: own - g, lent: Math.round(funds(s)), revenue: Math.round(total(L, x => x.revenue)), orders: total(L, x => x.orders),
    cost: Object.fromEntries(Object.entries(cost).map(([k, v]) => [k, Math.round(v)])), stock: s.stock, joy: Math.round(joyOf(s)), last: k3.length ? Math.round(total(k3, x => x.profit) / k3.length) : 0,
    goods: s.cfg.product.kind === 'goods', lost: Math.round(total(L, x => x.lost)), noStock: Math.round(total(L.filter(x => x.limit === 'stock'), x => x.lost)), noTime: Math.round(total(L.filter(x => x.limit === 'time'), x => x.lost)), stockAt: most('stock')?.month || 0, timeAt: most('time')?.month || 0,
    early: avg(L.slice(0, 3)), late: avg(k3), red: L.filter(x => x.profit < 0).length, cash: L.map(x => Math.round(x.cash)), event: ev && Math.abs(ev.cash) >= g * 0.03 ? ev : null,
  };
}
// dead 문을 닫음, down 시작한 돈보다 줄었음, up 시작한 돈의 10% 넘게 늘었고 막판에도 벎, mix 그 사이
export const moodOf = x => x.dead ? 'dead' : x.gain > 0 && x.gain >= x.cap * 0.1 && x.last > 0 ? 'up' : x.gain < 0 && x.last <= 0 ? 'down' : 'mix';

// 같은 주문으로 100번 살아 본다. 편지는 그 가운데 통장이 딱 한가운데인 미래에서 온다
export function lives(o, seat, cap = CAP, params = MARKETS, n = LIVES) {
  const own = [], dead = []; for (let i = 0; i < n; i++) { const s = live(o, seat, i, cap, params); own.push(Math.round(ownCash(s))); dead.push(s.over?.kind === 'bankrupt'); }
  const by = own.map((v, i) => [v, i]).sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  return { own, k: by[n >> 1][1], odds: { grew: own.filter((v, i) => v > cap && !dead[i]).length, dead: dead.filter(Boolean).length, lo: by[Math.floor(n * 0.1)][0], hi: by[Math.floor(n * 0.9)][0], n } };
}
export const blocked = (o, cap = CAP) => o.n * o.cost > cap ? o.n * o.cost : 0; // 가진 돈으로 첫 주문을 낼 수 없으면 편지도 없다

// ---- 바뀐 조건
// 가정값을 고쳐 두고 받은 편지는 그 값을 함께 지닌다. 나중에 값을 되돌려도 편지와 비교표가 같은 숫자를 말한다 (한국에서만 팔므로 한국 값만)
export const ruleOf = params => params?.KR && JSON.stringify(params.KR) !== JSON.stringify(MARKETS.KR) ? { ...params.KR } : undefined;
export const worldOf = r => r.kr ? { ...MARKETS, KR: r.kr } : MARKETS;
export const dayOf = s => s.fw > s.week ? s.fw : s.week; // 질문과 분야는 따로 측정된다. 둘 가운데 새 날짜
export const NAMES = { ask: '물건(질문)', n: '주문 수량', cost: '사 오는 값', price: '파는 값', ads: '한 달 광고비', ref: '비슷한 물건의 값', cap: '시작하는 돈', week: '젠랭크 측정값', kr: '가정값' };
const show = { ask: (v, r) => thing(r.seat.text), n: v => `${int(v)}개`, week: (v, r) => `${said(dayOf(r.seat))} 주` }, core = s => JSON.stringify([s.volume, s.hard, s.field, s.types, s.top]);
export function diff(a, b) {
  const out = []; for (const k of ['ask', ...Object.keys(LIMIT)]) if (a.o[k] !== b.o[k]) out.push(k); if ((a.cap ?? CAP) !== (b.cap ?? CAP)) out.push('cap'); if (a.o.ask === b.o.ask && core(a.seat) !== core(b.seat)) out.push('week'); if (JSON.stringify(a.kr) !== JSON.stringify(b.kr)) out.push('kr');
  return out.map(k => { if (k === 'kr') return { k, name: NAMES[k], from: '편지 때 값', to: '바꾼 값' }; const f = show[k] || won, v = r => k === 'cap' ? r.cap ?? CAP : r.o[k]; return { k, name: NAMES[k], from: f(v(a), a), to: f(v(b), b) }; });
}
const GROUP = { 물건값: ['원가'], 광고비: ['광고'], '수수료와 세금': ['수수료', '세금'], 배송비: ['배송'], 환불: ['환불'] };
// 두 통장의 차이를 장부 항목으로 나눈다. 다 더하면 차이와 같다
export function why(a, b) {
  const used = new Set(), out = [['매출', b.revenue - a.revenue]], spent = ks => ks.reduce((x, k) => { used.add(k); return x + (a.cost[k] || 0) - (b.cost[k] || 0); }, 0);
  for (const g in GROUP) out.push([g, spent(GROUP[g])]);
  out.push(['생활비와 고정비', spent([...new Set([...Object.keys(a.cost), ...Object.keys(b.cost)])].filter(k => !used.has(k)))]);
  if (a.cap !== b.cap) out.push(['시작하는 돈', b.cap - a.cap]);
  out.push(['사건과 그 밖의 일', b.own - a.own - out.reduce((x, y) => x + y[1], 0)]);
  return out.map(([name, v]) => ({ name, v: Math.round(v) })).filter(x => Math.abs(x.v) >= 10000).sort((x, y) => Math.abs(y.v) - Math.abs(x.v));
}
// 두 계획을 같은 운으로 100번씩 살아 본다. 한 판의 차이가 우연인지 여기서 드러난다
export function versus(a, b) {
  const P = worldOf(a), Q = worldOf(b), A = lives(a.o, a.seat, a.cap, P), B = lives(b.o, b.seat, b.cap, Q), d = B.own.map((v, i) => v - A.own[i]);
  return { wins: d.filter(x => x > 0).length, ties: d.filter(x => x === 0).length, med: mid(d), n: d.length, a: sum(live(a.o, a.seat, a.k, a.cap, P)), b: sum(live(b.o, b.seat, a.k, b.cap, Q)) };
}
export const verdict = v => v.wins >= SURE ? 'better' : v.n - v.wins - v.ties >= SURE ? 'worse' : 'even';

// 과거로 돌아가면 바꿔 볼 것. 하나씩만 바꾼다
export function turns(o, seat, seats = [], best = 0) {
  const out = [], add = (id, text, set) => out.push({ id, text, set });
  if (o.ads > 0) add('ads0', '광고비를 0원으로', { ads: 0 }); else add('ads30', '광고비를 월 30만원으로', { ads: 300000 });
  const up = Math.min(LIMIT.price[1], Math.round(o.price * 1.1 / 100) * 100); if (up > o.price) add('up', `파는 값을 ${won(up)}으로`, { price: up });
  const down = Math.round(o.price * 0.9 / 100) * 100; if (o.price > o.ref && down > o.cost) add('down', `파는 값을 ${won(down)}으로`, { price: down });
  const less = Math.max(1, Math.round(o.n / 2)); if (best >= 5 && best !== o.n) add('best', `첫 주문을 ${int(best)}개로`, { n: best }); else if (less < o.n) add('half', `첫 주문을 ${int(less)}개로`, { n: less });
  const other = seats.filter(x => x.key === seat.key && x.slug !== seat.slug).sort((a, b) => b.volume - a.volume)[0]; if (other) add('ask', `같은 분야의 ${josa(thing(other.text), '으로', '로')}`, { ask: other.slug });
  return out;
}
// 편지에 적을 조언: 물건은 그대로 두고 하나씩 바꿔 100번씩 살아 본 뒤 가장 나은 것. 나은 것이 없으면 없다고 한다
export function advice(o, seat, base, cap, params, best) {
  const list = turns(o, seat, [], best).filter(t => !blocked({ ...o, ...t.set }, cap)).map(t => { const L = lives({ ...o, ...t.set }, seat, cap, params), d = L.own.map((v, i) => v - base.own[i]); return { id: t.id, text: t.text, set: t.set, dead: L.odds.dead, wins: d.filter(x => x > 0).length, med: mid(d) }; });
  const top = list.filter(x => x.wins >= SURE && x.med > 0).sort((a, b) => b.med - a.med)[0], one = list.find(x => x.id === 'best'); return { tried: list.length, top: top || null, first: one ? { n: best, med: one.med } : null };
}
// 첫 주문이 바로 정하는 것은 처음 석 달이다. 계산서와 같은 식(order.js)으로 세어, 편지와 계산서가 같은 수량을 두고 다른 말을 하지 않게 한다
export function near(o, seat, params = MARKETS, best = 0) { // best: 친구가 산다는 수까지 더해 권한 수. 없으면 계산이 권하는 수
  const a = answer(o, seat, params), to = Math.max(a.best, best || 0), k = r => ({ n: r.n, left: r.left, money: Math.round(r.money) }); return { mine: k(a.mine), best: !a.loss && a.best >= 5 && to !== o.n ? k(a.row(to)) : null };
}

// ---- 편지
export function send(o, seat, { cap = CAP, code = 'TCW', params = MARKETS, best = 0, k = null, from = null, kind = 'order', now = today() } = {}) {
  const all = lives(o, seat, cap, params), i = k ?? all.k; const { slug, text, key, cat, type, volume, week, fw, hard, field, types, top } = seat, kr = ruleOf(params);
  const r = { kind, rule: RULES, at: now, code, cap, o: { ...o }, seat: { slug, text, key, cat, type, volume, week, fw, hard, field, types, top }, ...(kr && { kr }), k: i, sum: sum(live(o, seat, i, cap, params)), odds: all.odds, tip: advice(o, seat, all, cap, params, best), near: near(o, seat, params, best), best, from, read: false };
  return { ...r, id: idOf(r) };
}
const hash = t => { let x = 5381; for (const c of t) x = (x * 33 ^ c.codePointAt(0)) | 0; return (x >>> 0).toString(36); };
export const idOf = r => `${r.kind}.${hash(JSON.stringify([r.o, r.cap, core(r.seat), r.k, r.from, ...(r.kr ? [r.kr] : [])]))}`;
export const samePlan = (r, o, cap = CAP, kr) => !!r && r.rule === RULES && r.o.ask === o.ask && Object.keys(LIMIT).every(k => r.o[k] === o[k]) && r.cap === cap && JSON.stringify(r.kr) === JSON.stringify(kr);

// 여덟 사장님의 말투. 숫자와 까닭은 누가 써도 같다. 장부로 확인할 수 없는 일(조회수, 재구매, 신상품)은 말하지 않는다
export const TONE = {
  PGF: { hi: '작업대 앞에서 쓴다. 2년 뒤의 나야.', up: '필요한 만큼만 들였더니 가게가 돌아가더라.', mix: '물건은 괜찮았어. 돈 계산이 반만 맞았지.', down: '물건 만지는 재미에 통장 보는 걸 미뤘어.', bye: '포장 테이프는 왼쪽 주머니에 있어. 늘 거기 있어.' },
  PGW: { hi: '안녕! 나야 나, 2년 뒤의 나!', up: '이번엔 진짜로 되더라! 나도 놀랐어!', mix: '반은 신났고 반은 식은땀이었어!', down: '신나서 시작했는데 통장이 먼저 지쳤어.', bye: '일단 이 편지부터 끝까지 읽고 주문해! 약속!' },
  PCF: { hi: '2년 뒤의 나로부터. 오탈자는 세 번 확인했습니다.', up: '시장을 확인하고 정한 보람이 있었습니다.', mix: '가설 중 절반만 맞았습니다. 맞은 쪽도 찜찜합니다.', down: '가설은 많았는데 비용 칸을 비워 뒀습니다.', bye: '이 편지의 여백은 정확히 2cm입니다.' },
  PCW: { hi: '…나야. 2년 뒤.', up: '무리하지 않은 게 버틸 힘이 됐어.', mix: '계획의 반은 조용히 됐어. 나머지 반도 조용히 안 됐어.', down: '큰 그림은 좋았어. 현금이 먼저 바닥을 봤지.', bye: '답장은 안 해도 돼. 어차피 나니까.' },
  TGF: { hi: '안녕하세요! 아니 안녕! 2년 뒤의 나예요!', up: '하루하루 쌓였더니 진짜 가게가 됐어요!', mix: '손님 앞에서는 웃었고 통장 앞에서는 안 웃었어요.', down: '손님이 와도 남는 돈은 별개더라고요.', bye: '밥은 먹고 주문해요! 꼭이요!' },
  TGW: { hi: '2년 뒤의 나다. 이건 저장각.', up: '남는 돈을 먼저 본 게 신의 한 수였음.', mix: '그림은 잘 나왔는데 정산이 애매했음.', down: '통장이 먼저 로그아웃했음.', bye: '이 편지는 공유 말고 실행이 답.' },
  TCF: { hi: '저… 2년 뒤의 나예요. 놀라지 마세요.', up: '작게 시작한 게 도움이 됐어요. 정말로요.', mix: '괜찮은 달도 있었고… 안 괜찮은 달도 있었어요.', down: '조금만 더 기다리면 될 줄 알았어요. 비용은 안 기다려 주더라고요.', bye: '따뜻한 거 마시면서 다시 계산해 봐요.' },
  TCW: { hi: '2년 뒤의 나다. 표부터 보자.', up: '숫자를 확인하고 시작하길 잘했다.', mix: '합계는 맞는데 마음에 안 드는 칸이 있다.', down: '그때 비용부터 다시 계산할걸.', bye: '이상 보고 끝. 결재는 과거의 네가 해라.' },
};
// 장부에서 찾은 까닭. [무게, 글]. 무게는 움직인 돈의 크기다
export function causes(x) {
  const out = [], per = x.orders ? x.revenue / x.orders : 0, ads = x.cost.광고 || 0, need = x.cost.생활비 || 0;
  if (ads > 0 && x.revenue > 0 && ads / x.revenue >= 0.05) out.push([ads, `광고비로 ${josa(won(ads), '을', '를')} 썼어. 매출의 ${Math.round(ads / x.revenue * 100)}%야.`]);
  if (ads > 0 && !x.revenue) out.push([ads, `광고비로 ${josa(won(ads), '을', '를')} 썼는데 매출은 없었어.`]);
  if (x.noStock >= 5) out.push([x.noStock * per, `재고가 없어서 못 받은 주문이 ${int(x.noStock)}건이야. ${x.stockAt}개월째가 가장 심했어.`]);
  if (x.noTime >= 5) out.push([x.noTime * per, `혼자 일하다 보니 손이 모자라 못 보낸 주문이 ${int(x.noTime)}건이야. ${x.timeAt}개월째가 가장 심했어.`]);
  if (x.red > 0 && x.red >= x.months / 3) out.push([Math.abs(x.gain) || 1, `${x.red === x.months ? `${x.months}개월 내내` : `${x.months}개월 가운데 ${x.red}개월은`} 버는 돈보다 나가는 돈이 많았어.`]);
  if (need > 0 && x.gain < 0) out.push([need, `월급으로 다 못 낸 생활비가 통장에서 ${won(need)} 나갔어.`]);
  if (x.event) out.push([Math.abs(x.event.cash), `${x.event.month}개월째에 "${x.event.title}" 일이 있었고, 통장이 ${won(Math.abs(x.event.cash))} ${x.event.cash < 0 ? '줄었어' : '늘었어'}.`]);
  return out.sort((a, b) => b[0] - a[0]).map(c => c[1]);
}
const grew = x => x.early > 0 && x.months >= 6 ? `처음 석 달은 한 달에 ${int(x.early)}건, 마지막 석 달은 ${int(x.late)}건씩 나갔어.` : '';
// 석 달 이야기와 24개월 이야기를 잇는다: 첫 주문은 석 달을 크게 바꾸고, 그 뒤 통장은 달마다 다시 넣는 주문이 바꾼다
export const three = (r, past) => `${r.left ? `${int(r.left)}개가 남` : '다 나가'}${past} ${r.money < 0 ? `${josa(won(-r.money), '이', '가')} 모자랐` : `${josa(won(r.money), '이', '가')} 남았`}`;
const soon = ({ mine, best }, ads) => `첫 주문이 바로 정한 건 처음 석 달이야. ${int(mine.n)}개를 받았더니 석 달 뒤 ${three(mine, `고, 물건값${ads ? '과 광고비를' : '을'} 빼면`)}어.${best ? ` ${int(best.n)}개였다면 ${three(best, '고')}을 거야.` : ''}`;
const far = ({ n, med }, cap, o) => { const gap = Math.abs(Math.round(med / 1000) * 1000); return gap <= cap * 0.05 ? `24개월 뒤 통장에는 첫 주문의 차이가 거의 남지 않았어. 첫 주문만 ${int(n)}개로 바꿔 100번 다시 살아 보니 ${gap ? `통장 차이는 가운데 값으로 ${won(gap)}이었어` : '통장의 가운데 값이 같았어'}. 달마다 팔린 만큼 다시 주문하기 때문이야.${o.n > n && o.cost ? ` 그러니 ${int(n)}개로 시작해도 2년 뒤는 비슷하고, 내일 낼 돈은 ${won((o.n - n) * o.cost)} 줄어들어.` : ''}` : `첫 주문만 ${int(n)}개로 바꿔 100번 다시 살아 보니 24개월 뒤 통장은 가운데 값으로 ${won(gap)} ${med > 0 ? '더 남았어' : '덜 남았어'}.`; };
export function write(r, code = r.code, before = null) { // 편지 글. 문단마다 그냥 글자다
  const x = r.sum, t = TONE[code] || TONE.TCW, mood = moodOf(x), tone = mood === 'dead' ? 'down' : mood, out = [t.hi], say = POLITE.has(code) ? soft : y => y, list = causes(x).map(say), add = y => out.push(say(y));
  const what = r.kind === 'play' ? r.name : `${thing(r.seat.text)} ${int(r.o.n)}개`;
  if (r.kind === 'play') add(`직접 운영한 "${what}" 이야기야.`); else add(`내일 넣으려는 ${what}, 그 주문으로 ${x.dead ? `${x.months}개월을 버텼어` : '24개월을 살아 봤어'}.`);
  if (r.near) add(soon(r.near, r.o.ads));
  add(x.dead ? `${x.months}개월째에 통장이 비어서 문을 닫았어. ${josa(won(x.cap), '으로', '로')} 시작했는데 다 썼어.` : `${josa(won(x.cap), '으로', '로')} 시작한 통장이 지금 ${josa(won(x.own), '이야', '야')}. ${x.gain > 0 ? `${won(x.gain)} 늘었어` : x.gain < 0 ? `${won(-x.gain)} 줄었어` : '시작할 때 그대로야'}.${x.lent ? ` 빌리거나 투자받은 ${josa(won(x.lent), '은', '는')} 뺀 돈이야.` : ''}`);
  if (r.tip?.first && r.tip.top?.id !== 'best') add(far(r.tip.first, x.cap, r.o));
  out.push([t[tone], ...(mood === 'up' ? [say(grew(x)), ...list.slice(0, 1)] : list.slice(0, 2).length ? list.slice(0, 2) : [say(grew(x))])].filter(Boolean).join(' '));
  if (before && before.rule === r.rule) { const up = x.own - before.sum.own, more = x.revenue - before.sum.revenue, d = diff(before, r); add(`지난번 미래와 다른 건 ${d.map(y => y.name).join(', ') || '없음'}. 통장은 ${up ? `${won(Math.abs(up))} ${up > 0 ? '더 남았고' : '덜 남았고'}` : '똑같고'}, 매출은 ${more ? `${josa(won(Math.abs(more)), '이', '가')} ${more > 0 ? '많았어' : '적었어'}` : '같았어'}.`); }
  if (r.tip) add(r.tip.top ? `다시 고를 수 있다면 ${r.tip.top.text} 바꿔 볼 거야. 같은 운으로 100번 다시 살아 보니 ${r.tip.top.wins}번은 통장에 더 남더라.${r.tip.top.dead >= 50 ? ` 그래도 ${r.tip.top.dead}번은 문을 닫았어. 하나만 바꿔서는 모자라.` : ''}` : `하나씩 ${r.tip.tried}가지를 바꿔 100번씩 다시 살아 봤는데, 확실히 더 나은 건 없었어.`);
  out.push(t.bye); return out;
}
const POLITE = new Set(['PCF', 'TGF', 'TCF']); // 존댓말을 쓰는 사장님
const soft = t => t.replace(/어(?=[.])/g, '어요').replace(/더라(?=[.])/g, '더라고요').replace(/모자라(?=[.])/g, '모자라요').replace(/이야(?=[.])/g, '이에요').replace(/야(?=[.])/g, '예요');
export const headline = r => { const x = r.sum; return x.dead ? `${x.months}개월째 폐업` : `통장 ${won(x.own)} (${x.gain >= 0 ? '+' : '-'}${won(Math.abs(x.gain))})`; };

// 직접 운영한 24개월 -> 편지. 다시 돌리지 않고 그 판의 장부만 읽는다
export const fromGame = (g, code) => ({ id: `play.${g.seed}.${g.month}`, kind: 'play', name: g.cfg.brand.name, code: code || 'TCW', sum: sum(g), read: true, tip: null });

// ---- 친구에게 보내는 편지. 글을 보내지 않고 주문과 몇 번째 미래였는지만 보낸다. 받은 쪽에서 같은 운으로 다시 살아 보면 같은 편지가 나온다
export const canSend = r => r.kind !== 'play' && !r.kr && r.rule === RULES; // 직접 운영한 판이나 가정값을 고친 편지는 주문만으로 되살릴 수 없다
export const wrap = (r, name) => ({ n: name, q: r.o.ask, o: Object.keys(LIMIT).map(k => r.o[k]), c: r.cap, t: r.code, k: r.k, b: r.best, d: r.at, y: r.sum.own, v: r.rule });
const whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi ? v : null; // 범위를 벗어난 값을 가까운 값으로 바꾸면 보낸 것과 다른 편지가 된다
export function unwrap(hash) { // 받은 값은 모두 확인하고 쓴다
  const m = /^#mail=([A-Za-z0-9_-]{8,900})$/.exec(hash || ''); if (!m) return null;
  try {
    const d = JSON.parse(unb(m[1])), o = Object.entries(LIMIT).map(([k, [lo, hi]], i) => [k, whole(d.o[i], lo, hi)]), x = { cap: whole(d.c, ...CAPS), k: whole(d.k, 0, LIVES - 1), best: whole(d.b, 0, LIMIT.n[1]), own: whole(d.y, -1e12, 1e12) };
    if (typeof d.q !== 'string' || !/^[a-z0-9-]{3,120}$/.test(d.q) || !Array.isArray(d.o) || o.some(([, v]) => v == null) || Object.values(x).some(v => v == null) || !Object.hasOwn(TONE, d.t) || !/^\d{4}-\d\d-\d\d$/.test(d.d) || !Number.isFinite(Date.parse(d.d))) return null;
    const plan = { ask: d.q, ...Object.fromEntries(o) }; return blocked(plan, x.cap) ? null : { ...x, name: clean(d.n, 10) || '친구', o: plan, code: d.t, at: d.d, rule: d.v };
  } catch { return null; }
}
export function relive(x, seat) { const r = send(x.o, seat, { cap: x.cap, code: x.code, best: x.best, k: x.k, now: x.at }); return { ...r, same: x.rule === RULES && r.sum.own === x.own }; } // same: 보낸 사람이 본 숫자와 같은가

// ---- 편지함: 이 브라우저에만 남는다
export const KEY = 'launchlab.letters', MOST = 8;
const num = Number.isFinite, okSum = x => x && [x.months, x.own, x.gain, x.cap, x.revenue, x.stock, x.joy, x.last, x.orders, x.lost, x.noStock, x.noTime, x.early, x.late, x.red, x.lent].every(num) && Array.isArray(x.cash) && x.cash.every(num) && x.cost && typeof x.cost === 'object' && Object.values(x.cost).every(num) && (!x.event || typeof x.event.title === 'string' && num(x.event.cash));
const okSeat = s => s && typeof s.text === 'string' && typeof s.slug === 'string' && num(s.volume) && num(s.hard) && /^\d{4}-\d\d-\d\d$/.test(s.week) && typeof s.key === 'string' && [['field', 'snn'], ['types', 'sn'], ['top', 's-nn']].every(([k, kinds]) => Array.isArray(s[k]) && s[k].every(row => Array.isArray(row) && [...kinds].every((c, i) => c === '-' || (c === 's' ? typeof row[i] === 'string' : num(row[i])))));
export const good = r => !!(r && typeof r.id === 'string' && /^\d{4}-\d\d-\d\d$/.test(r.at) && Object.hasOwn(TONE, r.code) && num(r.k) && num(r.cap) && (!r.kr || Object.keys(MARKETS.KR).every(k => typeof r.kr[k] === typeof MARKETS.KR[k])) && r.o && typeof r.o.ask === 'string' && Object.keys(LIMIT).every(k => num(r.o[k])) && okSeat(r.seat) && okSum(r.sum) && r.odds && [r.odds.grew, r.odds.dead, r.odds.lo, r.odds.hi].every(num) && r.tip && num(r.tip.tried) && (!r.tip.first || num(r.tip.first.n) && num(r.tip.first.med)) && (!r.near || [r.near.mine, r.near.best || r.near.mine].every(y => y && num(y.n) && num(y.left) && num(y.money))) && (!r.tip.top || typeof r.tip.top.text === 'string' && num(r.tip.top.wins) && num(r.tip.top.dead)));
export function mails(box = store()) { try { const L = JSON.parse(box.getItem(KEY)); return Array.isArray(L) ? L.filter(good) : []; } catch { return []; } }
const put = (L, box) => { try { box.setItem(KEY, JSON.stringify(L)); return true; } catch { return false; } };
// 저장이 막혔거나 가득 차면 편지를 버리지 않고 loose 표시를 달아 이 화면에만 둔다. have: 화면이 들고 있던 편지
const load = (box, have = []) => { const L = mails(box); return [...have.filter(r => r.loose && !L.some(x => x.id === r.id)), ...L]; };
const keep = (L, box) => { if (put(L.map(({ loose, ...r }) => r), box)) return mails(box); const on = new Set(mails(box).map(r => r.id)); return L.map(r => on.has(r.id) ? r : { ...r, loose: true }); };
export function post(r, box = store(), have) { const L = load(box, have), old = L.find(x => x.id === r.id); const all = [{ ...r, at: old?.at || r.at, read: old?.read ?? r.read }, ...L.filter(x => x.id !== r.id)], out = all.slice(0, MOST), base = all.find(x => x.id === r.from); if (base && !out.includes(base)) out[MOST - 1] = base; /* 견줄 처음 편지는 남긴다 */ return keep(out, box); }
export const touch = (id, x, box = store(), have) => keep(load(box, have).map(r => r.id === id ? { ...r, ...x } : r), box);
export const toss = (id, box = store(), have) => keep(load(box, have).filter(r => r.id !== id), box);

// 새 측정: 편지를 받아 둔 질문의 값이 실제로 달라졌을 때만. 질문마다 가장 새 편지 하나, 같은 주에는 한 번만
export function news(L, seats) {
  const seen = new Set(), out = [];
  for (const r of L) { if (seen.has(r.o.ask)) continue; seen.add(r.o.ask); const s = seats.find(x => x.slug === r.o.ask); if (s && dayOf(s) > dayOf(r.seat) && r.told !== dayOf(s) && core(s) !== core(r.seat)) out.push({ r, seat: s }); }
  return out;
}
export function moved(a, b) { // 두 측정에서 달라진 것. 답변 수가 다르면 비율로 견준다
  const [n, , x, y] = a.top[0] || [], [m, , p, q] = b.top[0] || [], out = [], pct = (v, all) => all ? Math.round(v / all * 100) : 0;
  if (n !== m) out.push(`가장 자주 나온 이름이 ${n || '없음'}에서 ${josa(m || '없음', '으로', '로')} 바뀌었습니다 (${x ?? 0}/${y ?? 0}, 지금 ${p ?? 0}/${q ?? 0}).`); else if (x !== p || y !== q) out.push(`${josa(m, '이', '가')} 답변 ${y}번 중 ${x}번(${pct(x, y)}%)에서 ${q}번 중 ${p}번(${pct(p, q)}%)이 됐습니다.`);
  if (a.volume !== b.volume) out.push(`월 검색이 ${int(a.volume)}에서 ${josa(int(b.volume), '으로', '로')} 바뀌었습니다.`);
  if (JSON.stringify(a.field) !== JSON.stringify(b.field)) out.push('분야 전체의 추천 횟수도 달라졌습니다.');
  if (!out.length && JSON.stringify(a.top) !== JSON.stringify(b.top)) out.push('2위와 3위 이름의 횟수가 달라졌습니다.');
  return out.length ? out : ['AI가 참고한 곳의 비율이 달라졌습니다.'];
}

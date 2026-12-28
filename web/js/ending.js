// 엔딩: 새로 계산하는 것은 없다. 끝난 판의 장부에서 가장 뚜렷한 사실 하나를 골라 제목과 해설을 붙인다
import { h, raw, won, int, pct, tag } from './ui.js';
import { ownCash, funds } from './state.js';
import { HARD } from './markets.js';
import { personSvg } from './pixel.js';
import { animalImg } from './animals.js';
import { josa } from './fmt.js';
import { nicheOf } from './scout.js';
import { link } from './genrank.js';
import { thing } from './order.js';

const sum = (L, f) => L.reduce((a, x) => a + (f(x) || 0), 0);
export function facts(g) {
  const L = g.ledger, home = g.cfg.home, l3 = L.slice(-3), rev = sum(L, x => x.revenue);
  return { dead: g.over?.kind === 'bankrupt', closed: !!g.flags.closed, saved: L.some(x => x.rescue && x.rescue.pick < 2), months: g.month, cap: Math.max(1, g.cfg.founder.capital), own: ownCash(g), rev, last: sum(l3, x => x.profit) / Math.max(1, l3.length), ads: sum(L, x => x.cost.광고), views: Math.max(0, ...L.map(x => x.buzz?.views || 0)), viral: L.some(x => x.buzz?.viral), lost: sum(L, x => x.lost), sold: sum(L, x => x.orders), tired: L.filter(x => x.energy < 30).length, moves: L.filter(x => x.buzz || x.project || x.turn).length, turn: L.find(x => x.turn), stock: g.cfg.product.kind === 'goods' ? g.stock * g.cfg.product.cost : 0, sea: sum(L, x => sum(Object.entries(x.markets), ([id, m]) => id === home ? 0 : m.revenue)), red: L.filter(x => x.profit < 0).length, low: Math.min(...L.map(x => x.cash)) };
}
// 위에서부터 먼저 맞는 것. kind: win 성공, live 생존, dead 폐업. fun: 코미디 엔딩
export const ENDINGS = [
  { id: 'exit', kind: 'dead', title: '스스로 불을 끈 사장', on: f => f.dead && f.closed, line: f => `${f.months}개월째에 직접 문을 닫았습니다. 버티는 것만 용기는 아닙니다.` },
  { id: 'views', kind: 'dead', fun: 1, title: '조회수 부자, 통장 가난뱅이', on: f => f.dead && f.viral, line: f => `영상은 ${int(f.views)}회까지 갔고, 통장은 0원까지 갔습니다.` },
  { id: 'adman', kind: 'dead', fun: 1, title: '광고 회사만 웃은 가게', on: f => f.dead && f.ads > f.rev * 0.35, line: f => `매출 ${won(f.rev)}에 광고비가 ${won(f.ads)}이었습니다. 가장 큰 단골은 광고 회사였습니다.` },
  { id: 'boxes', kind: 'dead', fun: 1, title: '재고와 함께 남겨진 사장', on: f => f.dead && f.stock > f.cap * 0.08, line: f => `통장은 비었는데 창고에는 ${won(f.stock)}어치가 남았습니다. 상자는 월세를 안 냅니다.` },
  { id: 'early', kind: 'dead', title: '간판 잉크도 안 마른 가게', on: f => f.dead && f.months <= 10, line: f => `${f.months}개월 만에 통장이 비었습니다. ${f.months <= HARD.calm ? '경쟁이 오기도 전에 비용이 먼저 왔습니다.' : '경쟁이 막 세지려는 때였습니다.'}` },
  { id: 'dead', kind: 'dead', title: '통장이 먼저 퇴사했다', on: f => f.dead, line: f => `${f.months}개월 가운데 ${f.red}개월이 적자였습니다. 판 돈은 ${won(f.rev)}인데 남은 돈이 없습니다.` },
  { id: 'idle', kind: 'live', fun: 1, title: '가만히 있었더니 2년이 지났다', on: f => f.moves <= 3, line: f => `24개월 동안 ${f.moves ? `홍보, 과제, 질문 옮기기를 한 달은 ${f.moves}번뿐입니다` : '홍보나 과제를 한 달이 한 번도 없습니다'}. 가게는 살아 있고, 아무도 모릅니다.` },
  { id: 'queue', kind: 'live', fun: 1, title: '줄만 세운 맛집', on: f => f.lost > f.sold * 0.6 && f.lost > 100, line: f => `${int(f.sold)}건을 팔고 ${int(f.lost)}건을 놓쳤습니다. 손님은 줄을 섰고 사장은 두 손뿐이었습니다.` },
  { id: 'zombie', kind: 'win', fun: 1, title: '성공했는데 잠이 없다', on: f => f.tired >= 5 && f.own >= f.cap, line: f => `기력이 바닥난 달이 ${f.tired}번입니다. 통장은 늘었고 베개는 새것입니다.` },
  { id: 'back', kind: 'win', title: '응, 안 망해', on: f => f.saved && f.last > 0, line: f => `통장이 바닥났던 가게가 마지막 석 달에 한 달 평균 ${won(f.last)}을 남겼습니다.` },
  { id: 'world', kind: 'win', title: '시차에 사는 사장', on: f => f.sea > f.rev * 0.4 && f.own >= f.cap, line: f => `매출의 ${pct(f.sea / f.rev)}가 해외에서 왔습니다. 이제 새벽 세 시가 점심시간입니다.` },
  { id: 'legend', kind: 'win', title: '동네의 전설이 된 사장', on: f => f.own >= f.cap * 2 && f.last > 0, line: f => `${won(f.cap)}으로 시작해 ${josa(won(f.own), '을', '를')} 남겼습니다. ${(f.own / f.cap).toFixed(1)}배입니다.` },
  { id: 'turn', kind: 'win', title: '판을 바꾼 사장', on: f => f.turn && f.own >= f.cap && f.last > 0, line: f => `${f.turn.month}개월차에 노리는 질문을 옮긴 뒤 끝까지 살아남아 원금을 지켰습니다.` },
  { id: 'wage', kind: 'win', title: '내 월급은 내가 주는 사장', on: f => f.own >= f.cap && f.last > 0, line: f => `원금을 지키고, 마지막 석 달에 한 달 평균 ${won(f.last)}을 남겼습니다.` },
  { id: 'dawn', kind: 'live', title: '이제야 해가 뜨는 가게', on: f => f.last > 0, line: f => `원금은 ${won(Math.max(0, f.cap - f.own))} 모자라지만, 마지막 석 달은 한 달 평균 ${won(f.last)}씩 남았습니다.` },
  { id: 'hold', kind: 'live', title: '버티기 장인', on: () => true, line: f => `24개월 가운데 ${f.red}개월이 적자였는데도 문을 닫지 않았습니다. 통장이 가장 얇았을 때 ${won(Math.max(0, f.low))}이었습니다.` },
];
export const endingOf = g => { if (!g?.over || !g.ledger.length) return null; const f = facts(g), e = ENDINGS.find(e => e.on(f)); return { id: e.id, kind: e.kind, fun: !!e.fun, title: e.title, line: e.line(f) }; };
// 다음에 해 볼 질문: 아직 해 보지 않은 것 가운데 1위가 가장 적게 나온 것
export const nextAsk = st => { const done = new Set([st.game?.niche?.slug, st.game?.cfg.clue?.slug, ...(st.album?.asks || [])]), L = (st.seats || []).map(nicheOf).filter(q => q && q.volume > 0); return L.filter(q => !done.has(q.slug)).sort((a, b) => a.share - b.share || b.volume - a.volume)[0] || null; };

export function endingCard(st) {
  const g = st.game, e = endingOf(g); if (!e) return ''; const R = st.album?.runs || [], me = R.find(r => r.seed === g.seed && (r.run || 0) === (g.run || 0)), best = (me ? me.was : st.album?.best) ?? null, easy = best == null && R.some(r => r !== me), mine = funds(g) ? '투자와 대출을 뺀 내 돈' : '남은 돈', own = Math.round(Math.max(0, ownCash(g))), seen = Object.keys(st.album?.ends || {}).length, first = (st.album?.ends?.[e.id] || 0) <= 1, q = nextAsk(st), code = st.me?.code || 'TGW';
  return h`<section class="end e-${e.kind}" id="ending"><div class="end-p">${raw(animalImg(code))}</div><div class="end-t"><p class="end-k">${{ win: '성공', live: '생존', dead: '폐업' }[e.kind]} 엔딩${e.fun ? ', 웃픈 결말' : ''}</p><h1>${e.title}</h1><p>${e.line} ${tag('calc')}</p>
  <p class="end-r">${best == null ? h`${easy ? '난이도가 오른 뒤 첫 기록입니다' : '첫 기록입니다'}. ${mine} <b>${won(own)}</b>` : own > best ? h`<b>기록 갱신!</b> 지난 최고 ${won(best)}에서 ${won(own)}으로` : h`${mine} ${won(own)}, 최고 기록은 <b>${won(best)}</b>`}<span>${first ? '처음 본 엔딩, ' : ''}모은 엔딩 ${Math.max(1, seen)} / ${ENDINGS.length}</span></p></div>
  <div class="end-n"><h2>${e.kind === 'dead' ? '이제 어떻게 할까요?' : '이 가게를 어떻게 할까요?'}</h2><div>
  <button class="pbtn go" data-act="retry">${e.kind === 'dead' ? '같은 조건으로 다시 열기' : '더 잘 키워 보기'}<small>제품, 자본금, 시장 반응이 이번 판과 같음</small></button>
  ${q ? h`<button class="pbtn" data-act="nextlife" data-id="${q.slug}">${e.kind === 'dead' ? '다른 물건으로 창업' : '가게를 넘기고 새 물건으로'}<small>${thing(q.text)}: 1위가 답변 ${q.asked}번 중 ${q.said}번</small></button>` : ''}
  <button class="pbtn" data-act="share" data-id="vs">친구에게 넘겨 보기<small>내 기록에 도전하는 링크</small></button></div>
  <p class="tiny sub">${e.kind === 'dead' ? '' : '가게를 넘긴 값은 계산하지 않습니다. '}${q ? h`새 물건은 아직 해 보지 않은 질문 가운데 답이 가장 덜 굳은 것입니다 ${tag('real')} <a href="${link('ko', 'q', q.slug)}" target="_blank" rel="noopener">원본</a>` : ''}</p></div></section>`;
}
export const endsShelf = st => { const E = st.album?.ends || {}; return h`<ul class="endl">${ENDINGS.map(e => h`<li class="${E[e.id] ? `mine2 e-${e.kind}` : ''}">${E[e.id] ? e.title : '???'}</li>`)}</ul>`; };

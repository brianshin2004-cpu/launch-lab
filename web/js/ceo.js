// CEO 최종 성적표: 종합 등급, 유형 변화, 놓친 기회 TOP 3, 성장 연대기, 경쟁사 배틀. 새로 지어내는 값 없이 장부와 결정 기록에서 읽는다
import { h, raw, won, int, tag, lineChart } from './ui.js';
import { CEO } from './quiz.js';
import { MARKETS, KINDS } from './markets.js';
import { unitEconomics } from './engine.js';
import { ownCash, funds } from './state.js';
import { personSvg, shopSvg } from './pixel.js';
import { levelOf, rankOf, ladder } from './game.js';
import { grades, styleOf, swingText, troubles } from './report.js';
import { grown } from './cards.js';
import { link } from './genrank.js';
import { josa } from './fmt.js';

const STUCK = { '손이 모자람': '손이 모자란', '재고 부족': '재고가 모자란', '기력 바닥': '기력이 바닥난', '적자 석 달': '석 달째 적자인' };
const pic = s => raw(s), sum = (L, f) => L.reduce((a, x) => a + f(x), 0);

// 종합 등급: 과목마다 A 4점 ~ D 1점을 매겨 평균을 낸다. 유형은 등급에 넣지 않는다. 문을 닫은 판은 D
export function overall(g, log) {
  const G = grades(g, log), v = sum(G, x => 5 - 'ABCD'.indexOf(x.g) - 1) / G.length;
  return { g: g.over?.kind === 'bankrupt' ? 'D' : v >= 3.5 ? 'A' : v >= 2.5 ? 'B' : v >= 1.5 ? 'C' : 'D', v, n: G.length };
}

// 시작 유형과 최종 유형. 달라진 글자마다 무엇이 바꿨는지 적는다
export function turn(g, from) {
  const to = grown(g, from), s = styleOf(g), n = s?.n || 0, f = k => s?.by.find(x => x.k === k)?.n || 0, why = [];
  if (from && to !== from) {
    if (to[0] !== from[0]) why.push(`제품 쪽 결정 ${f('craft')}번, 손님 쪽 결정 ${f('care')}번`);
    if (to[1] !== from[1]) why.push(`기회 쪽 결정 ${f('grow')}번, 돈과 쉼을 지킨 결정 ${f('cash') + f('self')}번`);
    if (to[2] !== from[2]) why.push(to[2] === 'W' ? '해외 시장까지 넓힘' : '끝까지 한 시장에서 장사함');
  }
  return { from: from && CEO[from] ? from : null, to, n, why };
}

// 현금이 가장 많이 줄어든 달과 그 까닭
export function worst(g) {
  const L = g.ledger, c = g.cfg, start = c.founder.capital - (c.product.kind === 'goods' ? Math.max(0, Math.round(c.product.firstBatch || 0)) * c.product.cost : 0);
  const x = L.map((x, i) => ({ x, d: x.cash - (i ? L[i - 1].cash : start) })).sort((a, b) => a.d - b.d)[0]; if (!x || x.d >= 0) return null;
  const [name, v] = Object.entries({ ...x.x.cost, '해외 진출': x.x.entry || 0 }).sort((a, b) => b[1] - a[1])[0];
  return { month: x.x.month, d: x.d, revenue: x.x.revenue, name, v, lost: x.x.lost || 0 };
}

// 놓친 기회 후보를 모두 찾아 큰돈부터 세 개. alt는 "다른 선택"을 실제로 돌려 본 경우에만 붙는다
export function chances(g, log, swing) {
  const L = g.ledger, out = [], kind = g.cfg.product.kind, home = g.cfg.home, margin = unitEconomics(g.cfg, home, g.params).margin;
  const lost = sum(L, x => x.lost || 0), time = L.filter(x => x.limit === 'time').length, stock = L.filter(x => x.limit === 'stock').length;
  if (lost >= 1) out.push({ k: 'lost', won: Math.max(0, lost * margin), t: `못 보낸 주문 ${int(lost)}건`, d: `${time >= stock ? `응대하고 보낼 시간이 모자란 달이 ${time}번` : `재고가 모자란 달이 ${stock}번`}이었습니다.${margin > 0 ? ` 한 건에 남는 돈 ${won(margin)}으로 셈하면 ${won(lost * margin)}입니다.` : ''}` });
  const ads = sum(L, x => x.cost.광고 || 0), got = sum(L, x => sum(Object.values(x.markets), m => (m.vis?.ads || 0) * (m.conv || 0))), life = kind === 'saas' ? margin / KINDS.saas.fade : margin;
  if (ads > 0 && ads - got * Math.max(0, life) > 1e5) out.push({ k: 'ads', won: ads - got * Math.max(0, life), t: `${kind === 'saas' ? '구독료' : '첫 구매'}로 못 메운 광고비 ${won(ads - got * Math.max(0, life))}`, d: got >= 1 ? `광고비는 모두 ${won(ads)}입니다. 광고로 온 손님 한 명에 ${won(ads / got)}이 들었는데, ${kind === 'saas' ? '한 구독자가 떠나기 전까지 남기는' : '한 번 팔 때 남는'} 돈은 ${won(Math.max(0, life))}입니다.` : '광고를 보고 산 손님이 거의 없었습니다.' });
  for (const id of Object.keys(g.markets)) if (id !== home && g.markets[id].open) { const v = sum(L, x => x.markets[id]?.profit || 0) - g.params[id].entry; if (v < -1e5) out.push({ k: 'sea', won: -v, t: `${MARKETS[id].name} 진출에서 ${won(-v)} 손실`, d: '들어갈 때 쓴 비용을 24개월 안에 다 벌지 못했습니다.' }); }
  const w = worst(g); if (w && !(w.name === '광고' && out.some(x => x.k === 'ads')) && !(w.name === '해외 진출' && out.some(x => x.k === 'sea'))) out.push({ k: 'cash', won: -w.d, t: `${w.month}개월차에 현금이 ${won(-w.d)} 줄었습니다`, d: `그달 매출은 ${won(w.revenue)}, 가장 큰 지출은 ${w.name} ${won(w.v)}이었습니다.` });
  const b = swing?.done && swing.list.length ? swingText(swing.list).bad : null; if (b) out.push({ k: 'swing', won: -b.lose.cash, t: `${b.month}개월차의 선택, "${b.mine}"`, d: `사건: ${b.title}`, alt: `"${josa(b.lose.label, '"을', '"를')} 골랐다면 끝에 ${won(-b.lose.cash)} 더 남았을 것으로 나옵니다.` });
  const tired = L.filter(x => x.energy < 30).length; if (tired > 1) out.push({ k: 'tired', won: 0, t: `기력이 30 아래였던 달 ${tired}번`, d: '지친 만큼 일한 시간이 줄었습니다.' });
  const stuck = (troubles(g, log) || []).filter(x => x.wait == null && x.n >= 2 && !(x.name === '기력 바닥' && tired > 1) && !(/모자람|부족/.test(x.name) && lost >= 1)).sort((a, z) => z.n - a.n)[0]; if (stuck) out.push({ k: 'stuck', won: 0, t: `${STUCK[stuck.name]} 달 ${stuck.n}번`, d: `${stuck.month}개월차에 시작된 뒤로 이 문제를 풀 계획을 세우지 않았습니다.` });
  return out.sort((a, z) => z.won - a.won).slice(0, 3);
}

// 성장 연대기: 실제로 올라선 단계와 그달만
export function growth(g) {
  const out = [{ i: 0, name: levelOf([], g.cfg.home).name, month: 0, revenue: 0 }];
  g.ledger.forEach((x, k) => { const v = levelOf(g.ledger.slice(0, k + 1), g.cfg.home); if (v.i > out.at(-1).i) out.push({ i: v.i, name: v.name, month: x.month, revenue: x.revenue }); });
  return out;
}

export function chanceCard(st) {
  const g = st.game; if (!g.over) return ''; const C = chances(g, st.log, st.swing), wait = st.swing && !st.swing.done;
  return h`<section class="case paper miss" id="missed"><p class="case-h"><b>놓친 기회${C.length === 3 ? ' TOP 3' : ''}</b>${tag('calc')}</p>${C.length ? h`<ol class="top3">${C.map(x => h`<li><div><h3>${x.t}</h3><p>${x.d}</p>${x.alt ? h`<p class="alt">${x.alt}</p>` : ''}</div></li>`)}</ol>` : h`<p>장부에서 크게 놓친 것을 찾지 못했습니다.</p>`}
  <p class="tiny sub" aria-live="polite">${wait ? '다른 선택을 했을 때도 계산하는 중입니다. 끝나면 순서가 바뀔 수 있습니다.' : `이번 판의 장부와 선택 기록에서 금액이 큰 순서로 뽑았습니다.${C.some(x => x.alt) ? ' "골랐다면"은 같은 달로 돌아가 24번씩 돌린 평균입니다.' : ''}`}</p>
  <div class="row"><button class="btn" data-act="toward" data-id="mine">자세한 분석 보기</button><button class="btn" data-go="compare">다른 전략과 비교</button></div></section>`;
}

export function ceoReport(st) {
  const g = st.game, L = g.ledger; if (!L.length) return ''; const o = overall(g, st.log), t = turn(g, st.me?.code), v = growth(g), rev = sum(L, x => x.revenue), dead = g.over?.kind === 'bankrupt', who = (c, k) => h`<div>${pic(personSvg(c))}<span>${k}</span><b>${CEO[c].name}</b></div>`;
  const change = !t.from ? '유형 테스트를 하지 않아 시작 유형은 없습니다. 실제로 고른 것만 보고 정했습니다.' : t.n < 3 ? `사건에서 고른 것이 ${t.n}번뿐이라 시작 유형을 그대로 둡니다.` : t.to === t.from ? '시작할 때의 유형 그대로 끝까지 갔습니다.' : `바뀐 까닭: ${t.why.join(', ')}.`;
  return h`<div class="ceo"><div><section class="case paper"><p class="case-h"><b>나의 CEO ${g.over ? '최종' : '중간'} 성적표</b><span>${g.cfg.brand.name}</span></p>
  <div class="top1"><b class="all g${o.g}" role="img" aria-label="종합 등급 ${o.g}">${o.g}</b><div><h2>${!g.over ? `${g.month}개월차까지` : dead ? `${g.month}개월 만에 문 닫음` : '24개월 완료'}</h2><p class="tiny sub">종합 등급은 ${o.n}과목 점수의 평균입니다. 사장님 유형은 등급에 넣지 않습니다.${dead ? ' 문을 닫은 판은 D입니다.' : ''}</p></div></div>
  <div class="morph ${t.from ? '' : 'one'}">${t.from ? h`${who(t.from, '시작 유형')}<i aria-hidden="true">→</i>` : ''}${who(t.to, g.over ? '최종 유형' : '지금 유형')}</div><p class="tiny">${change}</p>
  <dl><div class="up"><dt>누적 매출</dt><dd>${won(rev)}</dd></div><div><dt>${funds(g) ? '투자·대출 뺀 돈' : '남은 돈'}</dt><dd>${won(Math.max(0, ownCash(g)))}</dd></div></dl><p class="tiny sub">${tag('calc')} 게임이 계산한 값입니다. 실제 수익이 아닙니다.</p>
  ${g.over ? h`<button class="pbtn go" data-act="cardimg">성적표 공유하기</button><button class="pbtn" data-act="retry">다른 전략으로 재도전</button><p class="tiny sub">재도전은 제품, 자본금, 경쟁 상대, 우리 시장의 반응이 이번 판과 똑같이 시작합니다. 끝나면 두 판을 나란히 보여 드립니다.</p>` : ''}</section></div>
  <div>${chanceCard(st)}<section class="case paper"><p class="case-h"><b>성장 연대기</b><span>${v.length === 1 ? '노점' : `노점에서 ${v.at(-1).name}까지`}</span></p><ol class="years">${v.map(x => h`<li>${pic(shopSvg(x.i, g.cfg.look || 0, g.cfg.brand.name, x.name))}<b>${x.name}</b>${x.month ? `${x.month}개월차` : '문 연 날'}</li>`)}</ol><p class="tiny sub">실제로 올라선 단계만 그렸습니다.${v.length > 1 && v.at(-1).i >= v.length ? ' 한 번에 두 단계를 건너뛴 달은 닿은 단계만 있습니다.' : ''}</p></section></div></div>`;
}

// 경쟁사 배틀: 젠랭크가 잰 실제 브랜드의 값과 게임이 계산한 내 값. 둘은 칸과 꼬리표를 나눠 적는다
export function foes(g) { // 고를 수 있는 상대: 1~3위와 내 순위 둘레
  const s = g.signals[g.cfg.home], r = ladder(s, g.markets[g.cfg.home].ai, 3); if (!r) return null;
  const all = [...s.comp].sort((a, b) => b.rate - a.rate).map((c, i) => ({ ...c, at: i })), near = [...r.up, ...r.down].map(x => x.name), list = all.filter(c => c.at < 3 || near.includes(c.name));
  return { list, first: (r.rival && list.find(c => c.name === r.rival.name)) || list.find(c => c.name === r.down[0]?.name) || list[0] };
}
export function rivalCard(st) {
  const g = st.game, F = g.ledger.length ? foes(g) : null; if (!F) return ''; const home = g.cfg.home, s = g.signals[home], real = s.source === 'genrank', T = real ? tag('real') : tag('demo'), c = F.list.find(x => x.name === st.foe) || F.first, mine = g.markets[home].ai, r = rankOf(s, mine), n = x => (x * 100).toFixed(1);
  const seen = g.ledger.map(x => ({ m: x.month, v: x.markets[home]?.ai || 0 })), beat = seen.find(x => x.v > c.rate), win = mine > c.rate, gap = Math.abs(n(mine) - n(c.rate)).toFixed(1), by = +gap ? `${gap}번 차이로` : '아주 작은 차이로', name = g.cfg.brand.name;
  return h`<section class="card fun" id="foe"><div class="row between"><h2>경쟁사 배틀</h2><label class="foe">상대 <select data-foe>${F.list.map(x => h`<option value="${x.name}" ${x.name === c.name ? 'selected' : ''}>${x.name} (${n(x.rate)}번)</option>`)}</select></label></div>
  <p class="sub tiny">AI에게 ${g.cfg.product.category?.name || '이 분야'} 추천을 100번 물었을 때 이름이 나오는 횟수로 겨룹니다. 매출처럼 재지 않은 것은 견주지 않습니다.</p>
  <div class="duel2"><div><p>${T} ${real ? '실제 측정값' : '지어낸 예시'}</p><h3>${c.name}</h3><p class="big2">100번 중 ${n(c.rate)}번</p><p class="tiny sub">${real ? h`${c.mentions}번 ÷ ${c.trials}번, 젠랭크 순위 ${c.rank}위${s.week ? `, ${s.week} 주` : ''}. ${c.slug ? h`<a href="${link(MARKETS[home].index, 'e', c.slug)}" target="_blank" rel="noopener">젠랭크 원본</a>` : ''}` : '체험판이라 실제 브랜드가 아닙니다.'}</p></div>
  <div class="mine"><p>${tag('calc')} 게임 속 내 브랜드</p><h3>${name}</h3><p class="big2">100번 중 ${n(mine)}번</p><p class="tiny sub">첫 달 ${n(seen[0].v)}번에서 시작했습니다. ${!r || r.out ? '견준 브랜드들보다 적어 순위 밖입니다.' : `나온 횟수로 줄을 세우면 ${r.rank}번째입니다.`}</p></div></div>
  <p><b>${win ? `${josa(c.name, '을', '를')} ${by} 앞섭니다.` : mine === c.rate ? '똑같이 불립니다.' : `${by} ${josa(c.name, '이', '가')} 앞섭니다.`}</b> ${beat ? win ? `${beat.m}개월차에 처음 제쳤습니다.` : `${beat.m}개월차에 한 번 제쳤지만 다시 내려왔습니다.` : '아직 한 번도 제치지 못했습니다.'}</p>
  ${seen.length > 1 ? lineChart({ months: seen.map(x => x.m), series: [{ name: `${name} (계산)`, color: '#d9481c', v: seen.map(x => x.v * 100) }, { name: `${c.name} (${real ? '측정' : '예시'})`, color: '#3a6ea5', v: seen.map(() => c.rate * 100) }], fmt: x => `${+x.toFixed(1)}번`, label: `${name}과 ${c.name}이 AI 추천에 나온 횟수`, wide: true }) : ''}
  <p class="tiny sub">${real ? '젠랭크 순위는 점수로 매겨서 나온 횟수의 순서와 다를 수 있습니다. ' : ''}상대의 선은 한 번 잰 값을 그대로 이은 것입니다. 상대가 달마다 어떻게 변했는지는 재지 않았습니다.</p></section>`;
}

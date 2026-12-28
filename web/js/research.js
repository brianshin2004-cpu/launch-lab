// 시장 조사 화면: 먼저 판단, 그다음 나라 비교, 마지막에 근거
import { h, won, int, pct, tag, hbars } from './ui.js';
import { MARKETS, SOURCE_TYPES } from './markets.js';
import { link, difficultyParts, topCites } from './genrank.js';
import { josa } from './fmt.js';

export const srcTag = s => ({ genrank: tag('real'), sample: tag('demo'), assume: tag('guess') }[s.source]);
export const level = d => d > 0.7 ? '매우 어려움' : d > 0.55 ? '어려움' : d > 0.4 ? '보통' : '쉬운 편';
const signed = v => `${v >= 0 ? '+' : '-'}${won(Math.abs(v))}`;
const cls = v => v > 0 ? 'pos' : v < 0 ? 'neg' : '';

function verdict(st) {
  const a = st.adv, c = st.cfg, H = MARKETS[c.home].name;
  if (!a) return h`<section class="verdict"><h2>판단을 계산하는 중</h2><p>8개 나라의 진출 순서를 바꿔 가며 24개월을 여러 번 돌려 보고 있습니다.</p></section>`;
  const m = a.final, plan = a.order.length ? `${H}에서 시작해 ${a.order.map(o => `${o.month}개월차에 ${MARKETS[o.id].name}`).join(', ')}까지 넓히는 계획` : `${H} 한 곳에 집중하는 계획`;
  return h`<section class="verdict ${a.verdict.id}"><h2>${a.verdict.text}</h2><p>${plan}이 가장 나았습니다. 운을 바꿔 ${a.n}번 돌리면 ${Math.round(m.survive * a.n)}번 살아남고, ${Math.round(m.profitable * a.n)}번 흑자로 끝나며, 통장에는 ${won(m.cash)}쯤 남습니다. ${tag('calc')}</p>
  <div class="row" style="margin-top:8px"><button class="btn go" data-act="start" data-id="advice">추천 계획으로 시작</button><button class="btn" data-act="start">내 방식대로 시작</button><button class="btn" data-go="setup">설정 고치기</button></div></section>`;
}

function route(st) {
  const a = st.adv, c = st.cfg; if (!a) return '';
  const H = a.rows.find(r => r.id === c.home), card = (r, n, when, gain) => h`<li><div class="n">${n}</div><div><h3>${MARKETS[r.id].name} <span class="sub">${when}</span></h3>${gain}${lists(r)}</div></li>`;
  const no = a.rows.filter(r => r.rank < 0 && r.id !== c.home && r.tried).sort((x, y) => y.tried.cash - x.tried.cash)[0];
  return h`<section class="card"><h2>추천 진출 순서</h2><p class="sub tiny" style="margin:4px 0 12px">자본금 ${won(c.founder.capital)}과 지금 제품으로 계산했습니다. 생존 가능성을 5%p 넘게 깎지 않으면서 남는 돈이 늘어나는 나라만 넣었습니다.</p><ol class="route">
  ${card(H, 1, '처음부터', '')}${a.order.map((o, i) => card(a.rows.find(r => r.id === o.id), i + 2, `${o.month}개월차`, h`<p class="tiny">이 나라를 더하면 24개월 뒤 통장 <b class="${cls(o.cash)}">${signed(o.cash)}</b>${Math.abs(o.survive) >= 0.01 ? `, 생존 ${o.survive > 0 ? '+' : '-'}${Math.abs(o.survive * 100).toFixed(0)}%p` : ''}</p>`))}</ol>
  ${!a.order.length && no ? h`<p class="note"><b>지금 설정으로는 해외에 나가지 않는 편이 낫습니다.</b> 가장 나은 ${MARKETS[no.id].name}도 24개월 뒤 통장이 ${won(Math.abs(no.tried.cash))} ${no.tried.cash < 0 ? '줄었습니다' : '늘었지만 위험이 컸습니다'}. ${no.hold}</p>` : ''}${a.unlock ? h`<div class="note" style="margin-top:10px"><b>해외로 나갈 수 있는 조건</b><p><b>${a.unlock.name}</b>. 이렇게 바꾸면 ${a.unlock.order.map(o => `${o.month}개월차 ${MARKETS[o.id].name}`).join(', ')} 진출이 추천으로 바뀝니다. 24개월 뒤 통장은 지금 추천보다 <b class="${cls(a.unlock.cash)}">${signed(a.unlock.cash)}</b>입니다. ${tag('calc')}</p><button class="btn small" data-act="tweak" data-id="unlock">이 조건으로 바꾸기</button></div>` : !a.tweaks && !a.order.length ? h`<p class="sub tiny" style="margin-top:8px">해외로 나갈 수 있는 조건을 찾는 중입니다.</p>` : ''}</section>`;
}

const lists = r => h`<div class="grid2 tight"><div><b class="tiny">추천 이유</b><ul class="why">${r.why.length ? r.why.map(t => h`<li>${t}</li>`) : h`<li>${r.rank >= 0 ? '다른 나라보다 남는 돈이 많았습니다.' : '뚜렷한 장점을 찾지 못했습니다.'}</li>`}</ul></div><div><b class="tiny">위험 요인</b><ul class="why">${r.risk.length ? r.risk.map(t => h`<li class="bad">${t}</li>`) : h`<li>눈에 띄는 위험이 없습니다.</li>`}</ul></div></div>`;
function why(st, id) { // 고른 나라의 판단
  const a = st.adv, r = a?.rows.find(x => x.id === id); if (!r) return '';
  return h`<section class="card"><h2>${id === st.cfg.home ? '여기서 시작합니다' : r.rank >= 0 ? `${a.order[r.rank].month}개월차 진출을 추천합니다` : '지금은 보류를 추천합니다'}</h2>${r.hold ? h`<p style="margin-top:6px">${r.hold}</p>` : ''}${lists(r)}</section>`;
}

function changes(st) {
  const a = st.adv; if (!a?.tweaks) return '';
  return h`<section class="card"><h2>이렇게 바꾸면 더 낫습니다 ${tag('calc')}</h2>${a.tweaks.length ? h`<p class="sub tiny" style="margin:4px 0 6px">하나씩만 바꿔 다시 돌린 결과입니다. 두 개를 같이 바꾸면 효과가 그대로 더해지지는 않습니다.</p><ul class="tw">${a.tweaks.map((t, i) => h`<li><div><b>${t.name}</b><span class="sub tiny">24개월 뒤 통장 <b class="${cls(t.cash)}">${signed(t.cash)}</b>${Math.abs(t.survive) >= 0.01 ? `, 생존 ${t.survive > 0 ? '+' : '-'}${Math.abs(t.survive * 100).toFixed(0)}%p` : ''}</span></div>${t.note ? h`<span class="tiny sub">${t.note}</span>` : h`<button class="btn small" data-act="tweak" data-id="${i}">적용</button>`}</li>`)}</ul>` : h`<p class="sub" style="margin-top:6px">하나만 바꿔서 뚜렷하게 나아지는 것은 찾지 못했습니다.</p>`}</section>`;
}

function table(st, sel) {
  const a = st.adv, c = st.cfg, rows = a ? [...a.rows].sort((x, y) => (y.id === c.home) - (x.id === c.home) || (x.rank < 0 ? 9 : x.rank) - (y.rank < 0 ? 9 : y.rank) || (y.tried?.cash || 0) - (x.tried?.cash || 0)) : Object.keys(MARKETS).map(id => ({ id }));
  return h`<section class="card"><h2>나라별 시장 비교</h2><p class="sub tiny" style="margin:4px 0 10px">나라 이름을 누르면 아래에 경쟁 브랜드와 근거가 나옵니다.</p><div class="scroll"><table class="cmp"><thead><tr><th>나라</th><th>추천</th><th>난이도</th><th>수요</th><th>추천 가격</th><th>하나 팔면</th><th>진출 비용</th><th>비용 회수</th><th>통장 변화</th></tr></thead><tbody>
  ${rows.map(r => { const s = st.signals[r.id], home = r.id === c.home; return h`<tr class="${r.id === sel ? 'sel' : ''}"><td><button class="link" data-act="tab" data-id="${r.id}" aria-pressed="${r.id === sel}">${MARKETS[r.id].name}</button> ${srcTag(s)}</td><td>${!a ? '' : home ? '시작' : r.rank >= 0 ? h`<b class="pos">${a.order[r.rank].month}개월차</b>` : h`<span class="sub">보류</span>`}</td><td>${s.source === 'assume' ? h`<span class="sub">${Math.round(s.difficulty * 100)}?</span>` : Math.round(s.difficulty * 100)}</td><td>${(st.params[r.id].demand * s.demandMult).toFixed(1)}배</td>${a ? h`<td>${won(r.price)}</td><td class="${cls(r.margin)}">${won(r.margin)}</td><td>${home ? '없음' : won(r.entry)}</td><td>${home ? '' : r.even ? `${int(r.even)}개` : '어려움'}</td><td class="${r.tried ? cls(r.tried.cash) : ''}">${home ? '기준' : r.tried ? signed(r.tried.cash) : ''}</td>` : h`<td colspan="5" class="sub">계산 중</td>`}</tr>`; })}</tbody></table></div>
  <p class="sub tiny" style="margin-top:10px">난이도는 100점에 가까울수록 어렵습니다. 물음표는 실제 자료 없이 가정한 값입니다. 통장 변화는 ${MARKETS[c.home].name}에 그 나라 하나만 더했을 때 24개월 뒤의 차이입니다.</p></section>`;
}

function basis(st, id) { // 숫자마다 출처와 계산식
  const s = st.signals[id], P = st.params[id], real = s.source === 'genrank', d = difficultyParts(s.comp), src = srcTag(s), n = x => Math.round(x * 100);
  const trials = Math.max(0, ...s.comp.map(c => c.trials)), url = real && link(MARKETS[id].index, 'c', st.cfg.product.category?.key || '');
  const row = (k, v, t, how) => h`<tr><td><b>${k}</b></td><td>${v}</td><td>${t}</td><td>${how}</td></tr>`;
  return h`<details class="card" ${st.openBasis ? 'open' : ''} data-keep="openBasis"><summary><b>${MARKETS[id].name} 숫자의 출처와 계산 근거</b></summary><div class="scroll"><table class="basis"><thead><tr><th>항목</th><th>값</th><th>출처</th><th>어떻게 나왔나</th></tr></thead><tbody>
  ${row('브랜드 언급', s.comp.length ? `${s.comp.length}개` : '없음', src, s.comp.length ? h`${s.surfaces.length ? `AI 서비스 ${s.surfaces.length}곳(${s.surfaces.join(', ')})` : 'AI 서비스'}의 답변 ${int(trials)}개에서 이름이 나온 비율입니다.${s.week ? ` ${s.week} 주까지 측정했습니다.` : ''}${url ? h` <a href="${url}" target="_blank" rel="noopener">젠랭크에서 보기</a>` : ''}` : '이 시장의 측정 자료가 없습니다.')}
  ${row('진입 난이도', `${n(s.difficulty)}점`, tag(d ? 'calc' : 'guess'), d ? `10 + 60 × 상위 5곳의 평균 언급률 ${n(d.avg)}% + 30 × 상위 5곳이 차지한 몫 ${n(d.conc)}% = ${n(d.value)}점. 식은 Launch Lab이 정했습니다.` : '자료가 없어 평균적인 45점으로 두었습니다.')}
  ${row('고객 질문', s.questionsTotal ? `${int(s.questionsTotal)}개` : '없음', src, s.volume ? `질문별 월 검색량을 더하면 ${int(s.volume)}회입니다.` : '검색량 자료가 없습니다.')}
  ${row('수요 크기', `${(P.demand * s.demandMult).toFixed(1)}배`, tag(s.volume ? 'calc' : 'guess'), `나라 크기 가정 ${P.demand} × 검색량 보정 ${s.demandMult.toFixed(2)}`)}
  ${row('인용 출처', s.types.length ? `${s.types.length}종류` : '없음', src, 'AI가 답할 때 그 종류의 사이트를 인용한 비율입니다.')}
  ${row('배송비, 세금, 광고 단가', `${won(P.ship)}, ${pct(P.tax)}, ${P.cpc}배`, tag('guess'), h`통계가 아니라 정해 둔 값입니다. <button class="link" data-act="assume">보고 고치기</button>`)}
  ${row('추천 순서, 통장 변화', `${st.adv?.n || 100}번`, tag('calc'), '같은 설정으로 24개월을 여러 번 돌려 나온 중간값끼리 뺐습니다. 실제 매출 예측이 아닙니다.')}</tbody></table></div></details>`;
}

export function research(st) {
  const c = st.cfg, id = MARKETS[st.tab] ? st.tab : c.home, s = st.signals[id], idx = MARKETS[id].index, real = s.source === 'genrank', best = topCites(s), name = MARKETS[id].name, demo = Object.values(st.signals).some(x => x.source === 'sample');
  return h`<div class="head"><div><h1>어디서부터 팔까요?</h1><p>${c.brand.name}, ${c.product.name}. 8개 나라를 한 번에 비교하고 순서를 추천합니다.</p></div></div>
  <div class="stack">${verdict(st)}${demo ? h`<p class="warn">${tag('demo')} 한국, 북미, 일본의 경쟁 브랜드와 숫자는 지어낸 예시입니다. ${st.key ? '창업 설정에서 젠랭크 분야를 고르면 실제 데이터로 바뀝니다.' : st.editable ? '키를 연결하고 분야를 고르면 실제 데이터로 바뀝니다.' : ''}</p>` : ''}
  ${table(st, id)}${route(st)}${changes(st)}
  <h2 id="detail" style="margin-top:10px">${name} 자세히 보기</h2>
  ${s.source === 'assume' ? h`<p class="warn">${tag('guess')} ${s.later ? '오늘 새로 조사할 수 있는 횟수를 다 써서 이 시장 자료를 받지 못해' : s.missing ? '젠랭크가 이 시장에서 이 분야를 아직 재지 않아' : '젠랭크가 재지 않는 시장이라'} 난이도와 출처를 평균적인 값으로 가정했습니다.</p>` : s.saved ? h`<p class="warn">오늘 새로 조사할 수 있는 횟수를 다 써서, 저장해 둔 젠랭크 실제 자료를 보여 줍니다. 상위 브랜드 10개와 많이 찾는 질문 3개만 담겨 있습니다.</p>` : s.stale ? h`<p class="warn">젠랭크가 지금 응답하지 않아 이전에 받아 둔 데이터를 보여 줍니다.</p>` : ''}
  ${why(st, id)}
  <div class="grid2"><section class="card"><h2>AI가 추천하는 경쟁 브랜드 ${srcTag(s)}</h2>${s.comp.length ? h`<p class="sub tiny" style="margin:4px 0 10px">AI 답변 100번 중 이름이 나온 횟수${s.week ? `, ${s.week} 주까지` : ''}. 난이도 ${level(s.difficulty)}</p>${hbars(s.comp.slice(0, 10).map(x => ({ name: x.name, v: x.rate, url: real && x.slug ? link(idx, 'e', x.slug) : null })), 1, v => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}번`)}` : h`<p class="sub">이 시장의 실제 경쟁 브랜드 자료가 없습니다.</p>`}</section>
  <section class="card"><h2>AI가 참고하는 곳 ${srcTag(s)}</h2><p class="sub tiny" style="margin:4px 0 10px">${name}에서 이 분야를 물은 AI 답변 가운데 그 종류의 사이트를 인용한 비율. 나라마다 다릅니다</p>${hbars(s.types.map(t => ({ name: SOURCE_TYPES[t.type], v: t.share })), 1)}${best.length ? h`<p style="margin-top:12px"><b>${best.map(t => SOURCE_TYPES[t.type]).join(', ')}</b>에 글을 남기면 AI 추천이 가장 빨리 오릅니다. ${tag('calc')}</p>` : ''}${s.domains.length ? h`<details><summary>많이 인용된 사이트</summary><table><tbody>${s.domains.map(d => h`<tr><td>${d.domain}</td><td>${SOURCE_TYPES[d.type] || d.type}</td><td>${int(d.responses)}회</td></tr>`)}</tbody></table></details>` : ''}</section></div>
  ${basis(st, id)}
  <div class="grid2"><section class="card"><h2>고객이 AI에게 묻는 말 ${srcTag(s)}</h2>${s.questions.length ? h`<ol class="q">${s.questions.slice(0, 8).map(q => h`<li><span>${real && q.slug && link(idx, 'q', q.slug) ? h`<a href="${link(idx, 'q', q.slug)}" target="_blank" rel="noopener">${q.text}</a>` : q.text}</span>${q.volume ? h`<span class="sub num tiny" style="white-space:nowrap">월 검색 ${int(q.volume)}</span>` : ''}</li>`)}</ol>` : h`<p class="sub">자료가 없습니다.</p>`}</section>
  <section class="card stack"><h2>브랜드명 확인</h2><p>"${josa(c.brand.name, '"과', '"와')} 비슷한 이름이 이미 AI 답변에 나오는지 한국, 북미, 일본에서 찾습니다.</p><div class="row"><button class="btn" data-act="namecheck" ${st.key && !st.checking ? '' : 'disabled'}>${st.checking ? '찾는 중' : '비슷한 이름 찾기'}</button>${st.key ? '' : h`<span class="sub tiny">${st.editable ? '키를 연결하면 쓸 수 있습니다.' : '체험판에서는 쓸 수 없습니다.'}</span>`}</div>${st.names?.for === c.brand.name ? (st.names.error ? h`<p class="err">${st.names.error}</p>` : st.names.hits.length ? h`<div class="${c.brand.collision ? 'err' : 'warn'}">${c.brand.collision ? h`<b>같은 이름이 있습니다.</b> AI가 헷갈려 추천이 30% 느려지고, 상표 문제가 생길 확률이 높아집니다.` : h`<b>비슷한 이름이 있습니다.</b> 같은 이름은 아니어서 불이익은 없습니다.`}<ul style="margin:6px 0 0;padding-left:20px">${st.names.hits.map(x => h`<li>${x.name} <span class="sub">(${MARKETS[x.market].name})</span></li>`)}</ul></div>` : h`<p class="pos">젠랭크에 등록된 비슷한 이름이 없습니다. 상표 등록 여부는 따로 확인해야 합니다.</p>`) : ''}</section></div></div>`;
}

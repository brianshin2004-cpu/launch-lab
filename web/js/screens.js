import { h, won, int, pct, tag, hbars, lineChart } from './ui.js';
import { worldMap } from './map.js';
import { MARKETS, MARKET_FIELDS, KINDS, TONES, CHANNELS, SHIPS, STRENGTHS, SOURCE_TYPES } from './markets.js';
import { MONTHS, unitEconomics, fixedCosts, eventOf, priceFit } from './engine.js';
import { sourceFit, peerOf, link } from './genrank.js';
import { PRESETS } from './sample.js';

const S1 = '#257de0', S2 = '#f47230';
export const FACTORS = { price: '가격', quality: '완성도', trust: '신뢰', local: '현지화', ship: '배송', luck: '시장 반응(운)', event: '사건' };
export const VIS = { ads: '광고', ai: 'AI 추천', content: '검색·콘텐츠', partner: '제휴·영업', word: '입소문' };
const srcTag = s => ({ genrank: tag('real'), sample: tag('demo'), assume: tag('guess') }[s.source]);
const opt = (name, id, cur, t, note) => h`<label class="opt"><input type="radio" name="${name}" value="${id}" ${id === cur ? 'checked' : ''}><b>${t}</b>${note ? h`<span>${note}</span>` : ''}</label>`;
const numF = (path, label, v, unit, hint, o = {}) => h`<div class="f"><label for="${path}">${label}</label><div class="unit"><input id="${path}" data-cfg="${path}" type="number" inputmode="numeric" min="${o.min ?? 0}" ${o.max ? h`max="${o.max}"` : ''} step="${o.step || 1000}" value="${v}"><span>${unit}</span></div>${hint ? h`<small>${hint}</small>` : ''}</div>`;

export function top(st) {
  const g = st.game, tabs = [['setup', '창업 설정', !!st.cfg], ['research', '시장 조사', !!st.signals], ['play', '운영', !!g], ['compare', '전략 비교', !!st.signals], ['result', '결과', !!g?.ledger.length]];
  return h`<div class="bar"><button class="logo" data-go="home">Launch Lab</button><nav aria-label="단계">${tabs.map(([id, t, on]) => h`<button data-go="${id}" ${on ? '' : 'disabled'} ${st.screen === id ? h`aria-current="page"` : ''}>${t}</button>`)}</nav><button class="key ${st.key ? 'on' : ''}" data-act="settings"><i></i>${st.key ? '젠랭크 연결됨' : st.editable ? '키 연결' : '예시 데이터'}</button></div>`;
}
export function foot(st) {
  const week = st.signals && Object.values(st.signals).find(s => s.source === 'genrank')?.week;
  return h`<div class="row between"><span>데이터 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a>${week ? ` (측정 주 ${week})` : ''}. 난이도와 매출은 Launch Lab이 계산한 값이며 GenRank.com의 견해가 아닙니다.</span><button class="link" data-act="assume">가정값 보기</button></div>`;
}

export function home(st) {
  return h`<div class="stack"><section class="hero">${worldMap('KR', ['KR', 'US', 'JP', 'GB', 'SG'], { KR: 5, US: 4, JP: 3, GB: 2, SG: 2 })}<div><h1>혼자서 세계에 팔아 보는 24개월</h1><p>브랜드, 가격, 시장, 전략을 직접 정하세요. AI가 실제로 추천하는 경쟁 브랜드가 난이도를 정하고, 매달의 결정이 통장에 남습니다.</p><div class="row"><button class="btn go" data-act="new">새 사업 시작하기</button>${st.game ? h`<button class="btn" data-go="${st.game.over ? 'result' : 'play'}">이어서 하기: ${st.game.cfg.brand.name} ${st.game.month}개월차</button>` : ''}</div></div></section>
  ${st.key ? '' : st.editable ? h`<div class="warn row between"><span>지금은 지어낸 예시 데이터로 돌아갑니다. 젠랭크 키를 넣으면 실제 경쟁 브랜드로 바뀝니다.</span><button class="btn small" data-act="settings">키 연결</button></div>` : h`<p class="warn">${tag('demo')} 이 주소는 체험판입니다. 경쟁 브랜드와 숫자는 지어낸 예시입니다.</p>`}
  <section class="stack"><h2>예시 사업으로 바로 시작</h2><div class="presets">${PRESETS.map(p => h`<button class="preset" data-act="preset" data-id="${p.id}"><b>${p.title}</b><span class="sub">${p.sub}</span><span class="tiny">자본금 ${won(p.cfg.founder.capital)}, 주 ${p.cfg.founder.hours}시간</span></button>`)}</div></section></div>`;
}

export function setup(st) {
  const c = st.cfg, p = c.product, goods = p.kind === 'goods';
  return h`<div class="head"><div><h1>어떤 사업인가요?</h1><p>숫자를 바꾸면 오른쪽에서 한 개 팔 때 남는 돈이 바로 바뀝니다.</p></div></div>
  <form class="two" id="setup" novalidate><div class="stack">
  <fieldset class="card"><legend>브랜드</legend><div class="fields">
    <div class="f"><label for="brand.name">브랜드명</label><input id="brand.name" data-cfg="brand.name" type="text" maxlength="40" value="${c.brand.name}" autocomplete="off"><small>영문이 들어가면 해외에서 읽기 쉽습니다.</small></div>
    <div class="f"><label for="brand.line">한 줄 소개</label><input id="brand.line" data-cfg="brand.line" type="text" maxlength="80" value="${c.brand.line}" autocomplete="off"></div>
    <div class="wide"><span class="lab">자리 잡을 이미지</span><div class="opts">${Object.entries(TONES).map(([k, v]) => opt('brand.tone', k, c.brand.tone, v.name, v.note))}</div></div></div></fieldset>
  <fieldset class="card"><legend>제품</legend><div class="fields">
    <div class="wide"><span class="lab">종류</span><div class="opts">${Object.entries(KINDS).map(([k, v]) => opt('product.kind', k, p.kind, v.name))}</div></div>
    <div class="f wide"><label for="product.name">제품명</label><input id="product.name" data-cfg="product.name" type="text" maxlength="60" value="${p.name}" autocomplete="off"></div>
    <div class="f wide"><label for="cat">젠랭크 분야</label>${st.key ? h`<input id="cat" type="search" placeholder="예: 향수, 예약, 커피" autocomplete="off" value=""><div id="catlist"></div><small>${p.category ? h`고른 분야: <b>${p.category.name}</b>` : '분야를 골라야 실제 경쟁 브랜드를 불러옵니다. 고르지 않으면 예시 데이터를 씁니다.'}</small>` : st.editable ? h`<div class="warn row between"><span>키를 연결하면 실제 분야를 고를 수 있습니다.</span><button type="button" class="btn small" data-act="settings">키 연결</button></div>` : h`<p class="warn">체험판에서는 예시 분야로 진행합니다.</p>`}</div>
    ${numF('product.price', p.kind === 'saas' ? '한 달 가격' : '판매 가격', p.price, '원')}${numF('product.cost', goods ? '한 개 원가' : '한 건에 드는 비용', p.cost, '원', null, { step: 100 })}
    ${numF('product.refPrice', '비슷한 제품의 보통 가격', p.refPrice, '원', '이 가격과 비교해 비싼지 판단합니다.')}
    ${goods ? numF('product.firstBatch', '첫 생산 수량', p.firstBatch, '개', h`첫 비용 <b data-out="batch"></b>`, { step: 10 }) : ''}
    <div class="wide"><label class="lab" for="product.quality">지금 완성도 <b data-out="quality"></b></label><input id="product.quality" data-cfg="product.quality" type="range" min="10" max="90" value="${p.quality}"></div></div></fieldset>
  <fieldset class="card"><legend>나</legend><div class="fields">
    ${numF('founder.capital', '시작 자본금', c.founder.capital, '원', null, { step: 500000 })}${numF('founder.living', '한 달 생활비', c.founder.living, '원', null, { step: 100000 })}
    ${numF('founder.salary', '다른 월수입', c.founder.salary, '원', '본업이나 부업이 있으면 적어 주세요.', { step: 100000 })}
    <div class="f"><label for="founder.hours">일주일에 쓸 시간 <b data-out="hours"></b></label><input id="founder.hours" data-cfg="founder.hours" type="range" min="5" max="80" value="${c.founder.hours}"><small>주 50시간을 넘기면 기력이 줄어듭니다.</small></div>
    <div class="wide"><span class="lab">가장 잘하는 일</span><div class="opts">${Object.entries(STRENGTHS).map(([k, v]) => opt('founder.strength', k, c.founder.strength, v))}</div></div></div></fieldset>
  <fieldset class="card"><legend>시장과 유통</legend><div class="fields">
    <div class="f"><label for="home">시작하는 나라</label><select id="home" data-cfg="home">${Object.entries(MARKETS).map(([k, m]) => h`<option value="${k}" ${k === c.home ? 'selected' : ''}>${m.name}</option>`)}</select></div>
    <div class="wide"><span class="lab">나중에 진출할 나라</span><div class="chips">${Object.entries(MARKETS).filter(([k]) => k !== c.home).map(([k, m]) => h`<button type="button" class="chip" data-act="target" data-id="${k}" aria-pressed="${c.targets.includes(k)}">${m.name}${m.index ? '' : ' (가정)'}</button>`)}</div><small class="hint">한국, 북미, 일본은 젠랭크 실제 데이터가 있습니다. 나머지는 가정값으로 계산합니다.</small></div>
    <div class="wide"><span class="lab">파는 곳</span><div class="opts">${Object.entries(CHANNELS).map(([k, v]) => opt('channel', k, c.channel, v.name, v.note))}</div></div>
    ${goods ? h`<div class="wide"><span class="lab">배송</span><div class="opts">${Object.entries(SHIPS).map(([k, v]) => opt('ship', k, c.ship, v.name, v.note))}</div></div>` : ''}</div></fieldset>
  </div><aside class="card stick stack" id="econ">${econ(st)}</aside></form>`;
}

export function econ(st) {
  const c = st.cfg, ids = [c.home, ...c.targets.filter(t => t !== c.home)], fx = fixedCosts(c, { outsource: {} }), fixed = Object.values(fx).reduce((a, b) => a + b, 0);
  const u = ids.map(id => [id, unitEconomics(c, id, st.params)]), m = u[0][1].margin, left = c.founder.capital - (c.product.kind === 'goods' ? c.product.firstBatch * c.product.cost : 0);
  const lossy = u.filter(([, x]) => x.margin <= 0).map(([id]) => MARKETS[id].name);
  return h`<h2>한 개 팔면 남는 돈 ${tag('calc')}</h2><div class="scroll"><table><thead><tr><th>시장</th><th>비용</th><th>남는 돈</th></tr></thead><tbody>${u.map(([id, x]) => h`<tr><td>${MARKETS[id].name}</td><td>${won(x.price - x.margin)}</td><td class="${x.margin > 0 ? 'pos' : 'neg'}"><b>${won(x.margin)}</b></td></tr>`)}</tbody></table></div>
  ${lossy.length ? h`<p class="err tiny">${lossy.join(', ')}에서는 팔수록 손해입니다. 가격, 원가, 배송 방법을 바꿔 보세요.</p>` : ''}
  <div class="facts" style="grid-template-columns:1fr 1fr"><div><div class="k">매달 나가는 돈</div><div class="v">${won(fixed)}</div></div><div><div class="k">매출 없이 버티는 기간</div><div class="v">${left < 0 ? '0' : fixed > 0 ? Math.min(99, Math.floor(left / fixed)) : '99+'}개월</div></div></div>
  <p class="sub tiny">${left < 0 ? h`<span class="neg">첫 생산 비용이 자본금보다 큽니다.</span>` : m > 0 ? `광고비를 빼고 한 달에 ${int(Math.ceil(fixed / m))}${c.product.kind === 'saas' ? '명이 구독하면' : '개를 팔면'} 본전입니다.` : '지금은 많이 팔아도 본전이 되지 않습니다.'} 생활비는 다른 월수입을 뺀 만큼 들어갑니다.</p>
  <button class="btn go" data-act="research">시장 조사하기</button>`;
}

export const loading = (msg, v) => h`<div class="load"><h2>시장을 조사하고 있습니다</h2><progress max="1" value="${v || 0}"></progress><p class="sub" aria-live="polite">${msg}</p></div>`;
export const failed = (msg, code, editable) => h`<div class="load"><h2>실제 데이터를 받지 못했습니다</h2><p>${msg}</p><div class="row" style="justify-content:center"><button class="btn go" data-act="research">다시 시도</button>${['NO_KEY', 'UNAUTHORIZED'].includes(code) && editable ? h`<button class="btn" data-act="settings">키 연결</button>` : ''}<button class="btn" data-act="usesample">예시 데이터로 계속</button></div></div>`;

const level = d => d > 0.7 ? '매우 어려움' : d > 0.55 ? '어려움' : d > 0.4 ? '보통' : '쉬운 편';
export function research(st) {
  const c = st.cfg, ids = [c.home, ...c.targets.filter(t => t !== c.home)], id = ids.includes(st.tab) ? st.tab : ids[0], s = st.signals[id], idx = MARKETS[id].index, real = s.source === 'genrank', best = s.types.slice(0, 2);
  return h`<div class="head"><div><h1>누구와 겨루게 되나요?</h1><p>AI에게 "${c.product.category?.name || c.product.name}"에 대해 물으면 나오는 브랜드와, AI가 답할 때 참고하는 곳입니다.${real && link(idx, 'c', 'x') ? h` <a href="${link(idx, 'c', c.product.category.key)}" target="_blank" rel="noopener">젠랭크 원문 보기</a>` : ''}</p></div><button class="btn go" data-act="start">${st.game && !st.game.over ? '이 설정으로 새로 시작' : '사업 시작'}</button></div>
  <div class="stack"><div class="tabs" role="tablist">${ids.map(k => h`<button role="tab" aria-selected="${k === id}" data-act="tab" data-id="${k}">${MARKETS[k].name}</button>`)}</div>
  ${s.source === 'sample' ? h`<p class="warn">${tag('demo')} 지어낸 브랜드와 숫자입니다. ${st.key ? '창업 설정에서 젠랭크 분야를 고르면 실제 데이터로 바뀝니다.' : st.editable ? '키를 연결하고 분야를 고르면 실제 데이터로 바뀝니다.' : ''}</p>` : s.source === 'assume' ? h`<p class="warn">${tag('guess')} ${s.missing ? '젠랭크가 이 시장에서 이 분야를 아직 재지 않아' : '젠랭크가 재지 않는 시장이라'} 난이도와 출처를 평균적인 값으로 가정했습니다.</p>` : s.stale ? h`<p class="warn">젠랭크가 지금 응답하지 않아 이전에 받아 둔 데이터를 보여 줍니다.</p>` : ''}
  <dl class="facts" style="margin:0"><div><dt>진입 난이도 ${tag(real ? 'calc' : s.source === 'sample' ? 'demo' : 'guess')}</dt><dd class="v" style="margin:0">${level(s.difficulty)}</dd><small class="sub">${Math.round(s.difficulty * 100)} / 100</small></div><div><dt>AI가 언급한 브랜드 ${srcTag(s)}</dt><dd class="v" style="margin:0">${s.comp.length ? `${s.comp.length}${s.comp.length >= 50 ? '개 이상' : '개'}` : '자료 없음'}</dd></div><div><dt>고객 질문 ${srcTag(s)}</dt><dd class="v" style="margin:0">${s.questionsTotal ? `${int(s.questionsTotal)}개` : '자료 없음'}</dd></div><div><dt>수요 크기 ${tag(s.volume ? 'calc' : 'guess')}</dt><dd class="v" style="margin:0">${(st.params[id].demand * s.demandMult).toFixed(1)}배</dd><small class="sub">한국 평균 분야 = 1</small></div></dl>
  <div class="grid2"><section class="card"><h2>AI가 추천하는 경쟁 브랜드 ${srcTag(s)}</h2>${s.comp.length ? h`<p class="sub tiny" style="margin:4px 0 10px">AI 답변 100번 중 이름이 나온 횟수${s.week ? `, ${s.week} 주까지` : ''}</p>${hbars(s.comp.slice(0, 12).map(x => ({ name: x.name, v: x.rate, url: real && x.slug ? link(idx, 'e', x.slug) : null })), undefined, v => `${(v * 100).toFixed(v < 0.1 ? 1 : 0)}번`)}` : h`<p class="sub">이 시장의 실제 경쟁 브랜드 자료가 없습니다.</p>`}</section>
  <section class="card"><h2>AI가 참고하는 곳 ${srcTag(s)}</h2><p class="sub tiny" style="margin:4px 0 10px">해당 종류의 사이트를 인용한 답변 비율</p>${hbars(s.types.map(t => ({ name: SOURCE_TYPES[t.type], v: t.share })))}${best.length ? h`<p style="margin-top:12px"><b>${best.map(t => SOURCE_TYPES[t.type]).join(', ')}</b>에 글을 남기면 AI 추천이 가장 빨리 오릅니다. ${tag('calc')}</p>` : ''}${s.domains.length ? h`<details><summary>많이 인용된 사이트</summary><table><tbody>${s.domains.map(d => h`<tr><td>${d.domain}</td><td>${SOURCE_TYPES[d.type] || d.type}</td><td>${int(d.responses)}회</td></tr>`)}</tbody></table></details>` : ''}</section></div>
  <div class="grid2"><section class="card"><h2>고객이 AI에게 묻는 말 ${srcTag(s)}</h2>${s.questions.length ? h`<ol class="q">${s.questions.slice(0, 8).map(q => h`<li><span>${real && q.slug && link(idx, 'q', q.slug) ? h`<a href="${link(idx, 'q', q.slug)}" target="_blank" rel="noopener">${q.text}</a>` : q.text}</span>${q.volume ? h`<span class="sub num tiny" style="white-space:nowrap">월 검색 ${int(q.volume)}</span>` : ''}</li>`)}</ol>` : h`<p class="sub">자료가 없습니다.</p>`}</section>
  <section class="card stack"><h2>브랜드명 확인</h2><p>"${c.brand.name}"과 비슷한 이름이 이미 AI 답변에 나오는지 한국, 북미, 일본에서 찾습니다.</p><div class="row"><button class="btn" data-act="namecheck" ${st.key && !st.checking ? '' : 'disabled'}>${st.checking ? '찾는 중' : '비슷한 이름 찾기'}</button>${st.key ? '' : h`<span class="sub tiny">${st.editable ? '키를 연결하면 쓸 수 있습니다.' : '체험판에서는 쓸 수 없습니다.'}</span>`}</div>${st.names?.for === c.brand.name ? (st.names.error ? h`<p class="err">${st.names.error}</p>` : st.names.hits.length ? h`<div class="${c.brand.collision ? 'err' : 'warn'}">${c.brand.collision ? h`<b>같은 이름이 있습니다.</b> AI가 헷갈려 추천이 30% 느려지고, 상표 문제가 생길 확률이 높아집니다.` : h`<b>비슷한 이름이 있습니다.</b> 같은 이름은 아니어서 불이익은 없습니다.`}<ul style="margin:6px 0 0;padding-left:20px">${st.names.hits.map(x => h`<li>${x.name} <span class="sub">(${MARKETS[x.market].name})</span></li>`)}</ul></div>` : h`<p class="pos">젠랭크에 등록된 비슷한 이름이 없습니다. 상표 등록 여부는 따로 확인해야 합니다.</p>`) : ''}</section></div></div>`;
}

const delta = (a, b, f) => b == null ? '' : `${a - b >= 0 ? '+' : '-'}${f(Math.abs(a - b))}`;
export function play(st) {
  const g = st.game, L = g.ledger, r = L[L.length - 1], q = L[L.length - 2], openIds = Object.keys(g.markets).filter(id => g.markets[id].open), sel = st.sel && g.markets[st.sel] ? st.sel : g.cfg.home;
  const rev = Object.fromEntries(openIds.map(id => [id, r?.markets[id]?.revenue || 0]));
  const list = [...new Set([g.cfg.home, ...openIds, ...g.cfg.targets, ...Object.keys(MARKETS)])];
  return h`<div class="play"><div class="stack">
  <section class="dash" aria-label="현황"><div class="stats"><div><div class="k">통장 잔고</div><div class="v ${g.cash < 0 ? 'neg' : ''}">${won(g.cash)}</div><div class="d">${r ? `이번 달 ${r.profit >= 0 ? '+' : ''}${won(r.profit)}` : '시작 전'}</div></div><div><div class="k">월 매출</div><div class="v">${won(r?.revenue || 0)}</div><div class="d">${r && q ? delta(r.revenue, q.revenue, won) : '\u00a0'}</div></div><div><div class="k">${g.cfg.product.kind === 'saas' ? '구독자' : '고객'}</div><div class="v">${int(r?.customers || 0)}명</div><div class="d">주문 ${int(r?.orders || 0)}건</div></div><div><div class="k">기력</div><div class="v">${Math.round(g.energy)}</div><div class="d">${g.energy < 30 ? '쉬어야 합니다' : g.energy < 55 ? '지쳐 갑니다' : '괜찮습니다'}</div></div><div><div class="k">제품 완성도</div><div class="v">${Math.round(g.quality)}</div><div class="d">${g.cfg.product.kind === 'goods' ? `재고 ${int(g.stock)}개` : '\u00a0'}</div></div></div>
  <div class="ticks" role="img" aria-label="${MONTHS}개월 중 ${g.month}개월 지남">${Array.from({ length: MONTHS }, (_, i) => h`<i class="${i < L.length ? (L[i].profit >= 0 ? 'up' : 'down') : i === L.length ? 'now' : ''}" title="${i + 1}개월${L[i] ? ` ${won(L[i].profit)}` : ''}"></i>`)}</div>${worldMap(g.cfg.home, openIds, rev)}</section>
  <div class="mk">${list.map(id => { const m = g.markets[id], x = r?.markets[id]; return h`<button class="m" data-act="sel" data-id="${id}" aria-pressed="${id === sel}"><b>${MARKETS[id].name}</b>${m.open ? h`<div class="v num">${won(x?.revenue || 0)}</div><span class="sub tiny">AI 추천 100번 중 ${(m.ai * 100).toFixed(0)}번</span>` : st.plan.open.includes(id) ? h`<div class="pos"><b>다음 달 진출</b></div>` : h`<div class="sub tiny">진출 비용 ${won(g.params[id].entry)}</div>`}</button>`; })}</div>
  ${marketPanel(st, sel)}
  ${L.length ? h`<section class="card"><h2>통장 잔고 ${tag('calc')}</h2>${lineChart({ months: L.map(x => x.month), series: [{ name: '잔고', color: S1, v: L.map(x => x.cash) }], label: '월별 통장 잔고', height: 200, wide: innerWidth > 1100 ? false : true })}</section>` : ''}
  </div><aside class="card" id="plan">${planPanel(st)}</aside></div>`;
}

function marketPanel(st, id) {
  const g = st.game, m = g.markets[id], s = g.signals[id], x = g.ledger[g.ledger.length - 1]?.markets[id], name = MARKETS[id].name;
  if (!m.open) { const u = unitEconomics(g.cfg, id, g.params, st.plan.priceMul), planned = st.plan.open.includes(id), assumed = s.source === 'assume';
    return h`<section class="card stack"><div class="row between"><h2>${name} 진출 검토</h2><button class="btn ${planned ? '' : 'go'}" data-act="open" data-id="${id}">${planned ? '진출 취소' : `${won(g.params[id].entry)} 내고 진출`}</button></div><div class="fac"><div><b class="${u.margin > 0 ? '' : 'neg'}">${won(u.margin)}</b><span>한 개 팔면 남는 돈</span></div><div><b>${Math.round(s.difficulty * 100)}</b><span>난이도 (100점)</span></div><div><b>${(g.params[id].demand * s.demandMult).toFixed(1)}배</b><span>수요 크기</span></div><div><b>${priceFit(g.cfg, id, g.params, st.plan.priceMul).toFixed(2)}배</b><span>가격 매력</span></div></div>${assumed && MARKETS[id].index && !s.missing ? h`<div class="warn row between"><span>아직 이 시장을 조사하지 않아 가정값을 쓰고 있습니다.</span><button class="btn small" data-act="survey" data-id="${id}" ${st.surveying ? 'disabled' : ''}>${st.surveying === id ? '읽는 중' : '시장 자료 읽기'}</button></div>` : assumed ? h`<p class="sub tiny">${tag('guess')} 이 시장은 실제 경쟁 자료 없이 가정값으로 계산합니다.</p>` : ''}${u.margin <= 0 ? h`<p class="err">지금 가격과 배송 방법으로는 팔수록 손해입니다.</p>` : ''}</section>`; }
  if (!x) return h`<section class="card"><h2>${name}</h2><p class="sub">첫 달을 실행하면 누가 어디서 들어와 왜 샀는지 여기에 나옵니다.</p></section>`;
  const peer = peerOf(s, x.ai), nm = s.source === 'genrank';
  return h`<section class="card stack"><h2>${name}: 지난달에 왜 이만큼 팔렸나 ${tag('calc')}</h2><p>방문 <b class="num">${int(x.visits)}</b>명 × 구매율 <b class="num">${pct(x.conv, 2)}</b>에 다시 산 손님을 더해 주문 <b class="num">${int(x.orders)}</b>건. 이 시장에서 남긴 돈은 <b class="${x.profit < 0 ? 'neg' : 'pos'}">${won(x.profit)}</b>입니다.</p>
  <div class="grid2"><div><h3>어디서 왔나</h3>${hbars(Object.entries(x.vis).map(([k, v]) => ({ name: VIS[k], v })), undefined, v => `${int(v)}명`)}</div><div><h3>구매율을 바꾼 것 (1보다 크면 도움)</h3><div class="fac" style="margin-top:6px">${Object.entries(x.f).filter(([k, v]) => !(k === 'ship' && v === 1) && !(k === 'event' && v === 1)).map(([k, v]) => h`<div><b class="${v < 0.7 ? 'neg' : v > 1.05 ? 'pos' : ''}">×${v.toFixed(2)}</b><span>${FACTORS[k]}</span></div>`)}</div></div></div>
  <p><b>AI 추천:</b> 100번 물으면 ${(x.ai * 100).toFixed(1)}번 나옵니다 ${tag('calc')}. ${peer ? h`실제로 이만큼 언급되는 브랜드는 ${peer.rank}위 <b>${peer.name}</b> ${nm ? tag('real') : tag('demo')}입니다.` : s.comp.length ? '아직 50위 안의 어떤 브랜드보다도 적습니다.' : ''}</p></section>`;
}

const sl = (path, label, v, min, max, step, out) => h`<div class="sl"><label for="p-${path}">${label}</label><input type="range" id="p-${path}" data-plan="${path}" min="${min}" max="${max}" step="${step}" value="${v}"><output data-pout="${path}">${out}</output></div>`;
export function planOut(st) { // 슬라이더 옆 숫자
  const g = st.game, p = st.plan, sum = Object.values(p.time).reduce((a, b) => a + b, 0) || 1, o = {};
  const hrs = g.cfg.founder.hours * (p.rest ? 0.35 : 1);
  for (const k in p.time) o[`time.${k}`] = `주 ${(hrs * p.time[k] / sum).toFixed(0)}시간`;
  for (const k in p.ads) o[`ads.${k}`] = won(p.ads[k]);
  o.priceMul = won(g.cfg.product.price * p.priceMul);
  const f = fixedCosts({ ...g.cfg, ship: p.ship || g.cfg.ship }, p), open = p.open.reduce((a, id) => a + g.params[id].entry, 0);
  const ads = Object.keys(g.markets).filter(id => g.markets[id].open || p.open.includes(id)).reduce((a, id) => a + p.ads[id], 0);
  o.total = won(Object.values(f).reduce((a, b) => a + b, 0) + ads + open);
  return o;
}
function planPanel(st) {
  const g = st.game, p = st.plan, o = planOut(st), openIds = Object.keys(g.markets).filter(id => g.markets[id].open || p.open.includes(id)), goods = g.cfg.product.kind === 'goods', ev = eventOf(g);
  if (g.over) return h`<h2>${g.over.kind === 'done' ? '24개월을 마쳤습니다' : '돈이 떨어졌습니다'}</h2><p style="margin:8px 0 16px" class="sub">${g.over.month}개월차에 끝났습니다.</p><button class="btn go" data-go="result" style="width:100%">결과 보기</button>`;
  const fits = openIds.map(id => [id, sourceFit(g.signals[id], p.focus)]);
  return h`<div class="dl"><section><h2>${g.month + 1}개월차 계획</h2></section>
  <section><h3>내 시간 (주 ${g.cfg.founder.hours}시간)</h3>${Object.entries(STRENGTHS).map(([k, v]) => sl(`time.${k}`, v, p.time[k], 0, 100, 5, o[`time.${k}`]))}<label class="ck"><input type="checkbox" data-plan="rest" ${p.rest ? 'checked' : ''}><div>이번 달은 쉬엄쉬엄<span>일을 65% 줄이고 기력을 되찾습니다.</span></div></label></section>
  <section><h3>글을 쓸 곳 (2개까지)</h3><p class="sub tiny" style="margin:3px 0 9px">AI가 많이 인용하는 곳일수록 추천이 빨리 오릅니다. 지금 선택의 적합도: ${fits.map(([id, f], i) => h`${i ? ', ' : ''}${MARKETS[id].name} <b>${Math.round(f * 100)}%</b>`)}</p><div class="chips">${Object.entries(SOURCE_TYPES).map(([k, v]) => h`<button class="chip" data-act="focus" data-id="${k}" aria-pressed="${p.focus.includes(k)}">${v}</button>`)}</div></section>
  <section><h3>광고비 (한 달)</h3>${openIds.map(id => sl(`ads.${id}`, MARKETS[id].name, p.ads[id], 0, 5000000, 50000, o[`ads.${id}`]))}</section>
  <section><h3>가격</h3>${sl('priceMul', '판매가', p.priceMul, 0.5, 1.8, 0.05, o.priceMul)}</section>
  ${goods ? h`<section><h3>재고와 배송</h3><label class="ck"><input type="checkbox" data-plan="autoOrder" ${p.autoOrder ? 'checked' : ''}><div>팔리는 만큼 자동 발주<span>두 달 치를 유지합니다. 발주한 물건은 다음 달에 옵니다.</span></div></label>${p.autoOrder ? '' : h`<div class="f"><label for="p-order">이번 달 발주 수량</label><div class="unit"><input id="p-order" type="number" min="0" step="10" data-plan="order" value="${p.order}"><span>개</span></div></div>`}<div class="f" style="margin-top:8px"><label for="p-ship">배송 방법</label><select id="p-ship" data-plan="ship">${Object.entries(SHIPS).map(([k, v]) => h`<option value="${k}" ${k === (p.ship || g.cfg.ship) ? 'selected' : ''}>${v.name}${v.fixed ? ` (월 ${won(v.fixed)})` : ''}</option>`)}</select></div></section>` : ''}
  <section><h3>외주</h3>${[['cs', '고객 응대', '월 70만원, 응대·발송 시간 70시간'], ['content', '글쓰기', '월 60만원, 글쓰기 시간 28시간'], ['local', '번역·현지화', '월 50만원, 해외 현지화가 매달 오름']].map(([k, t, n]) => h`<label class="ck"><input type="checkbox" data-plan="outsource.${k}" ${p.outsource[k] ? 'checked' : ''}><div>${t}<span>${n}</span></div></label>`)}</section></div>
  <div class="act"><div class="row between"><span class="sub tiny">물건값을 뺀 예상 지출</span><b class="num" data-pout="total">${o.total}</b></div>${ev ? h`<button class="btn go" data-act="event">먼저 결정할 일이 있습니다</button>` : h`<button class="btn go" data-act="step">${g.month + 1}개월차 실행</button><button class="btn small" data-act="step3">같은 계획으로 석 달 진행</button>`}</div>`;
}

export const eventBox = (g, e) => h`<p class="sub tiny">${g.month}개월차</p><h2 style="margin:4px 0 8px">${e.title}</h2><p>${e.text(g)}</p><div style="margin-top:14px">${e.choices.map((c, i) => h`<button class="choice" data-act="choose" data-id="${i}"><b>${c.label}</b><span>${c.hint}</span></button>`)}</div>`;

export function diagnose(g) { // 결과 이유를 숫자에서 뽑는다
  const L = g.ledger, out = [], tot = f => L.reduce((a, x) => a + f(x), 0), rev = tot(x => x.revenue);
  const vis = {}; for (const x of L) for (const m of Object.values(x.markets)) for (const k in m.vis) vis[k] = (vis[k] || 0) + m.vis[k];
  const all = Object.values(vis).reduce((a, b) => a + b, 0) || 1, [bk, bv] = Object.entries(vis).sort((a, b) => b[1] - a[1])[0] || ['ads', 0];
  out.push([`방문의 ${pct(bv / all)}가 ${VIS[bk]}에서 왔습니다.${bk === 'ai' ? '' : ` AI 추천은 ${pct((vis.ai || 0) / all)}였습니다.`}`]);
  const ads = tot(x => x.cost.광고), adOrders = L.reduce((a, x) => a + Object.values(x.markets).reduce((b, m) => b + m.vis.ads * m.conv, 0), 0);
  if (ads > 0 && adOrders > 0) { const cac = ads / adOrders, u = unitEconomics(g.cfg, g.cfg.home, g.params).margin; const life = g.cfg.product.kind === 'saas' ? u / KINDS.saas.fade : u; out.push([`광고로 손님 한 명을 데려오는 데 ${won(cac)}이 들었습니다. ${g.cfg.product.kind === 'saas' ? `한 구독자가 떠나기 전까지 남기는 돈은 약 ${won(life)}` : `한 번 팔 때 남는 돈은 ${won(u)}`}입니다.`, cac > life]); }
  const mk = Object.keys(g.markets).filter(id => g.markets[id].open).map(id => [id, tot(x => x.markets[id]?.profit || 0) - (id === g.cfg.home ? 0 : g.params[id].entry)]).sort((a, b) => b[1] - a[1]);
  if (mk.length > 1) { out.push([`가장 많이 남긴 시장은 ${MARKETS[mk[0][0]].name}(${won(mk[0][1])})입니다.`, mk[0][1] < 0]); const w = mk[mk.length - 1]; if (w[1] < 0) out.push([`${MARKETS[w[0]].name}에서는 진출 비용을 포함해 ${won(-w[1])}을 잃었습니다.`, true]); }
  const lost = tot(x => x.lost || 0), t = L.filter(x => x.limit === 'time').length, k = L.filter(x => x.limit === 'stock').length;
  if (lost > 5) out.push([`처리하지 못해 놓친 주문이 ${int(lost)}건입니다. ${t >= k ? `${t}달은 응대·발송 시간이 모자랐습니다.` : `${k}달은 재고가 모자랐습니다.`}`, true]);
  const last = L[L.length - 1], h0 = last.markets[g.cfg.home]; if (h0) { const [fk, fv] = Object.entries(h0.f).filter(([k]) => k !== 'luck').sort((a, b) => a[1] - b[1])[0]; if (h0.f.luck < 0.8 || h0.f.luck > 1.25) out.push([`${MARKETS[g.cfg.home].name} 시장 반응은 ${h0.f.luck < 1 ? '운이 나쁜' : '운이 좋은'} 편(×${h0.f.luck.toFixed(2)})이었습니다. 미리 알 수 없는 값입니다.`, h0.f.luck < 1]); if (fv < 0.85) out.push([`마지막 달 ${MARKETS[g.cfg.home].name} 구매율을 가장 깎은 것은 ${FACTORS[fk]}(×${fv.toFixed(2)})입니다.`, true]); }
  const tired = L.filter(x => x.energy < 30).length; if (tired > 1) out.push([`기력이 30 아래였던 달이 ${tired}달입니다. 그만큼 일한 시간이 줄었습니다.`, true]);
  if (rev) { const big = Object.entries(L.reduce((a, x) => { for (const c in x.cost) a[c] = (a[c] || 0) + x.cost[c]; return a; }, {})).sort((a, b) => b[1] - a[1])[0]; out.push([`가장 큰 지출은 ${big[0]}로, 매출의 ${pct(big[1] / rev)}였습니다.`]); }
  return out;
}

export function result(st) {
  const g = st.game, L = g.ledger, over = g.over, dead = over?.kind === 'bankrupt', last3 = L.slice(-3).reduce((a, x) => a + x.profit, 0) / Math.min(3, L.length), rev = L.reduce((a, x) => a + x.revenue, 0), start = g.cfg.founder.capital;
  const title = !over ? `${g.month}개월차 중간 결과` : dead ? `${over.month}개월 만에 돈이 떨어졌습니다` : last3 > 0 && g.cash > start ? '살아남았고, 돈을 벌고 있습니다' : last3 > 0 ? '흑자로 돌아섰지만 아직 원금은 못 찾았습니다' : '버텼지만 아직 적자입니다';
  const evs = L.filter(x => x.event), openIds = Object.keys(g.markets).filter(id => g.markets[id].open);
  return h`<div class="stack"><section class="verdict"><h1>${title}</h1><p>${g.cfg.brand.name}${g.cfg.brand.line ? `, ${g.cfg.brand.line}` : ''}. ${won(start)}으로 시작해 ${openIds.length}개 시장에서 ${won(rev)}어치를 팔았고, 통장에는 ${won(Math.max(0, g.cash))}이 남았습니다.</p><div class="row" style="margin-top:8px"><button class="btn go" data-go="compare">다른 전략이었다면?</button><button class="btn" data-act="again">같은 설정으로 다시</button><button class="btn" data-act="copy">결과 복사</button></div></section>
  <div class="facts"><div><div class="k">누적 매출</div><div class="v">${won(rev)}</div></div><div><div class="k">최근 석 달 평균 이익</div><div class="v ${last3 < 0 ? 'neg' : ''}">${won(last3)}</div></div><div><div class="k">남은 고객</div><div class="v">${int(L[L.length - 1].customers)}명</div></div><div><div class="k">${MARKETS[g.cfg.home].name} AI 추천</div><div class="v">100번 중 ${(g.markets[g.cfg.home].ai * 100).toFixed(0)}번</div></div></div>
  <section class="card"><h2 style="margin-bottom:10px">왜 이렇게 됐나 ${tag('calc')}</h2><ul class="why">${diagnose(g).map(([t, b]) => h`<li class="${b ? 'bad' : ''}">${t}</li>`)}</ul></section>
  <div class="grid2"><section class="card"><h2>통장 잔고</h2>${lineChart({ months: L.map(x => x.month), series: [{ name: '잔고', color: S1, v: L.map(x => x.cash) }], label: '월별 통장 잔고' })}</section><section class="card"><h2>매출과 이익</h2>${lineChart({ months: L.map(x => x.month), series: [{ name: '매출', color: S1, v: L.map(x => x.revenue) }, { name: '이익', color: S2, v: L.map(x => x.profit) }], label: '월별 매출과 이익' })}</section></div>
  <details class="card"><summary>월별 장부 보기</summary><div class="scroll"><table><thead><tr><th>월</th><th>방문</th><th>주문</th><th>매출</th><th>광고</th><th>이익</th><th>잔고</th><th>기력</th></tr></thead><tbody>${L.map(x => h`<tr><td>${x.month}</td><td>${int(x.visits)}</td><td>${int(x.orders)}</td><td>${won(x.revenue)}</td><td>${won(x.cost.광고)}</td><td class="${x.profit < 0 ? 'neg' : ''}">${won(x.profit)}</td><td>${won(x.cash)}</td><td>${Math.round(x.energy)}</td></tr>`)}</tbody></table></div></details>
  ${evs.length ? h`<section class="card"><h2>내린 결정</h2><ul class="tl">${evs.map(x => h`<li><b class="num">${x.month}개월</b><div><b>${x.event.title}</b><div>${x.event.choice}. <span class="sub">${x.event.result}</span></div></div></li>`)}</ul></section>` : ''}</div>`;
}

export function compare(st) {
  const L = st.strats, A = L.find(x => x.id === st.a) || L[0], B = L.find(x => x.id === st.b) || L[1], a = A.mc, b = B.mc;
  const pick = (k, cur) => h`<div class="f"><label for="cmp-${k}">${k === 'a' ? '전략 A' : '전략 B'}</label><select id="cmp-${k}" data-cmp="${k}">${L.map(x => h`<option value="${x.id}" ${x.id === cur.id ? 'selected' : ''}>${x.name}</option>`)}</select><small>${cur.note}</small></div>`;
  const r = (t, f, k, up = true) => { const x = f(a), y = f(b); return h`<tr><td>${t}</td><td>${x === y || (x > y) !== up ? k(x) : h`<b>${k(x)}</b>`}</td><td>${x === y || (y > x) !== up ? k(y) : h`<b>${k(y)}</b>`}</td></tr>`; };
  return h`<div class="head"><div><h1>같은 사업, 다른 전략</h1><p>전략마다 운을 바꿔 가며 24개월을 200번씩 돌렸습니다. 시장 반응, 환율, 사건이 매번 달라집니다. ${tag('calc')}</p></div></div>
  <div class="stack"><section class="card"><div class="fields">${pick('a', A)}${pick('b', B)}</div></section>
  <section class="card"><h2>통장 잔고의 중간값</h2>${lineChart({ months: a.band.map(x => x.month), series: [{ name: `A ${A.name}`, color: S1, v: a.band.map(x => x.mid) }, { name: `B ${B.name}`, color: S2, v: b.band.map(x => x.mid) }], band: [{ color: S1, lo: a.band.map(x => x.lo), hi: a.band.map(x => x.hi) }, { color: S2, lo: b.band.map(x => x.lo), hi: b.band.map(x => x.hi) }], label: '두 전략의 통장 잔고 비교', height: 300, wide: true })}</section>
  <section class="card"><div class="scroll"><table><thead><tr><th>200번 중</th><th>A ${A.name}</th><th>B ${B.name}</th></tr></thead><tbody>${r('24개월 생존', m => m.survive, x => pct(x))}${r('흑자로 마침', m => m.profitable, x => pct(x))}${r('남은 돈 (중간값)', m => m.cash, won)}${r('총매출 (중간값)', m => m.revenue, won)}${r('막판 월 이익 (중간값)', m => m.monthly, won)}</tbody></table></div></section>
  <section class="card"><h2 style="margin-bottom:8px">모든 전략의 생존율</h2>${hbars([...L].sort((x, y) => y.mc.survive - x.mc.survive).map(x => ({ name: x.name, v: x.mc.survive, me: x.id === 'mine' })), 1)}</section>
  ${A.id !== 'mine' || B.id !== 'mine' ? h`<div class="row">${[A, B].filter(x => x.id !== 'mine').map(x => h`<button class="btn" data-act="adopt" data-id="${x.id}">"${x.name}"로 새로 시작</button>`)}</div>` : ''}</div>`;
}

export const settings = st => h`<h2>${st.editable ? '젠랭크 키 연결' : '젠랭크 데이터'}</h2>${st.editable === false ? h`<p style="margin-top:8px">${st.key ? '이 사이트는 운영자의 젠랭크 키로 연결되어 있습니다.' : '이 주소는 체험판이라 젠랭크에 연결되어 있지 않습니다. 모든 경쟁 브랜드와 숫자는 지어낸 예시입니다.'}</p>` : h`<p class="sub" style="margin:8px 0 16px">키는 이 맥의 키체인에 저장되고 화면에 다시 나타나지 않습니다. 키가 없다면 <a href="https://www.genrank.com/api-key" target="_blank" rel="noopener">젠랭크에서 무료로 발급</a>받을 수 있습니다.</p>
  <form id="keyform"><div class="f"><label for="key">API 키</label><input id="key" type="password" autocomplete="off" spellcheck="false" placeholder="grk_로 시작하는 키"></div><p id="keymsg" role="alert" style="margin:10px 0"></p><div class="row"><button class="btn go">확인하고 저장</button>${st.key ? h`<button type="button" class="btn" data-act="delkey">저장된 키 지우기</button>` : ''}</div></form>`}
  ${st.key && st.quota?.day ? h`<p class="sub tiny" style="margin-top:14px">오늘 남은 요청 ${st.quota.day}회${st.quota.month ? `, 이번 달 ${st.quota.month}회` : ''}. 받은 데이터는 하루 동안 다시 씁니다.</p>` : ''}<div class="row" style="justify-content:flex-end;margin-top:12px"><button class="btn small" data-act="close">닫기</button></div>`;

export const assume = st => h`<h2>가정값 ${tag('guess')}</h2><p class="sub" style="margin:6px 0 14px">통계가 아니라 시뮬레이션을 돌리려고 정한 값입니다. 아는 숫자가 있으면 바꾸세요. 새로 시작하는 사업부터 적용됩니다.</p><div class="scroll"><table class="asm"><thead><tr><th>시장</th>${Object.values(MARKET_FIELDS).map(([t, n]) => h`<th>${t}<br><span style="font-weight:400">${n}</span></th>`)}</tr></thead><tbody>${Object.keys(MARKETS).map(id => h`<tr><td>${MARKETS[id].name}</td>${Object.keys(MARKET_FIELDS).map(k => h`<td><input type="number" step="any" min="0" aria-label="${MARKETS[id].name} ${MARKET_FIELDS[k][0]}" data-asm="${id}.${k}" value="${st.params[id][k]}"></td>`)}</tr>`)}</tbody></table></div>
  <details><summary>제품 종류별 가정값</summary><div class="scroll"><table><thead><tr><th>종류</th><th>기본 구매율</th><th>광고 한 번 클릭</th><th>한 건 처리</th><th>매달 떠나는 비율</th></tr></thead><tbody>${Object.values(KINDS).map(k => h`<tr><td>${k.name}</td><td>${pct(k.conv, 2)}</td><td>${won(k.cpc)}</td><td>${Math.round(k.hours * 60)}분</td><td>${pct(k.fade, 1)}</td></tr>`)}</tbody></table></div></details>
  <div class="row between" style="margin-top:16px"><button class="btn small" data-act="resetasm">처음 값으로</button><button class="btn go" data-act="close">닫기</button></div>`;

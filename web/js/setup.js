// 창업 설정 화면: 모르는 숫자는 추천값에서 고를 수 있다
import { h, won, int, tag } from './ui.js';
import { MARKETS, KINDS, TONES, SHIPS, STRENGTHS } from './markets.js';
import { unitEconomics, fixedCosts } from './engine.js';
import { TYPES, CHANNEL_TEXT, qualitySteps, nearStep, stepOf, rangeOf, typeOf } from './guide.js';
import { link } from './genrank.js';

const opt = (name, id, cur, t, note) => h`<label class="opt"><input type="radio" name="${name}" value="${id}" ${id === cur ? 'checked' : ''}><b>${t}</b>${note ? h`<span>${note}</span>` : ''}</label>`;
const WORDS = { 'product.price': ['저가', '보통', '고가'], 'product.refPrice': ['저가', '보통', '고가'], 'founder.capital': ['빠듯함', '보통', '넉넉함'], 'product.firstBatch': ['적게', '보통', '많이'] };
const show = (path, v) => path === 'product.firstBatch' ? `${int(v)}개` : won(v);

export function rangeNote(c, path) {
  const r = rangeOf(c, path), v = path.split('.').reduce((a, k) => a[k], c); if (!r) return '';
  if (v < r[0]) return path === 'product.cost' ? '추천 범위보다 낮습니다. 포장비까지 넣었나요?' : '추천 범위보다 낮습니다.';
  return v > r[2] ? '추천 범위보다 높습니다.' : '';
}
function numF(c, path, label, unit, hint, step = 1000) {
  const v = path.split('.').reduce((a, k) => a[k], c), r = rangeOf(c, path), w = WORDS[path] || ['낮음', '보통', '높음'];
  const pick = r ? r.map((x, i) => [w[i], x]).filter(([, x], i) => i === 1 || x !== r[1]) : [];
  return h`<div class="f"><label for="${path}">${label}</label><div class="unit"><input id="${path}" data-cfg="${path}" type="number" inputmode="numeric" min="0" step="${step}" value="${v}"><span>${unit}</span></div>
  ${r ? h`<div class="rng" role="group" aria-label="${label} 추천값">${pick.map(([t, x]) => h`<button type="button" data-act="fill" data-id="${path}" data-v="${x}" aria-pressed="${x === v}">${t} <b>${show(path, x)}</b></button>`)}</div>` : ''}
  <small>${hint || ''} <span class="over" data-rv="${path}">${rangeNote(c, path)}</span></small></div>`;
}

function answerPrice(st) { // 실제 AI 답변에 적힌 가격
  const p = st.cfg.product, a = st.prices?.for === p.category?.key ? st.prices : null;
  if (!st.key || !p.category) return '';
  if (!a) return h`<div class="wide"><button type="button" class="btn small" data-act="prices" ${st.pricing ? 'disabled' : ''}>${st.pricing ? '읽는 중' : 'AI 답변에서 실제 가격 찾아보기'}</button></div>`;
  if (a.error) return h`<p class="wide err">${a.error}</p>`;
  return h`<div class="wide note"><b>AI 답변에 적힌 ${p.category.name} 가격 ${tag('calc')}</b>${a.sum ? h`<p>가운데 값 <b>${won(a.sum.mid)}</b>, 절반이 ${won(a.sum.lo)}에서 ${won(a.sum.hi)} 사이입니다. <button type="button" class="btn small" data-act="fill" data-id="product.refPrice" data-v="${a.sum.mid}">보통 가격으로 쓰기</button></p>` : h`<p>답변에 적힌 가격이 ${a.n}개뿐이라 보통 가격을 말하기 어렵습니다.</p>`}
  <details><summary>어떻게 구했나</summary><p class="tiny">젠랭크가 모은 아래 질문 ${a.questions.length}개의 AI 답변${a.week ? ` (${a.week} 주)` : ''}에서 "원"이 붙은 숫자 ${a.n}개를 모았습니다. 묶음 가격이나 다른 물건 가격이 섞였을 수 있습니다. 가운데 값은 Launch Lab이 계산했습니다.</p><ul class="tiny">${a.questions.map(q => h`<li>${q.slug ? h`<a href="${link('ko', 'q', q.slug)}" target="_blank" rel="noopener">${q.text}</a>` : q.text}</li>`)}</ul></details></div>`;
}

export function setup(st) {
  const c = st.cfg, p = c.product, goods = p.kind === 'goods', t = typeOf(p), types = TYPES[p.kind], near = nearStep(p.quality), type = types[p.type] ? p.type : Object.keys(types)[0];
  return h`<div class="head"><div><h1>어떤 사업인가요?</h1><p>숫자를 몰라도 됩니다. 종류를 고르면 그 종류에 맞는 값이 들어가고, 아는 것만 바꾸면 됩니다.</p></div><button class="btn" data-act="fillall">모르는 숫자는 추천값으로</button></div>
  <form class="two" id="setup" novalidate><div class="stack">
  <fieldset class="card"><legend>제품</legend><div class="fields">
    <div class="wide"><span class="lab">종류</span><div class="opts">${Object.entries(KINDS).map(([k, v]) => opt('product.kind', k, p.kind, v.name))}</div></div>
    <div class="wide"><span class="lab">어떤 ${KINDS[p.kind].name}인가요?</span><div class="opts">${Object.entries(types).map(([k, v]) => opt('product.type', k, type, v.name, `예: ${v.eg}`))}</div><small class="hint">종류를 바꾸면 가격, 원가, 수량도 그 종류의 추천값으로 바뀝니다. 되돌아오면 적어 둔 값이 살아납니다. 추천값은 시세 통계가 아니라 정해 둔 값입니다. ${tag('guess')}</small></div>
    <div class="f wide"><label for="product.name">제품명</label><input id="product.name" data-cfg="product.name" type="text" maxlength="60" value="${p.name}" placeholder="예: ${t.eg}" autocomplete="off"></div>
    <div class="f wide"><label for="cat">젠랭크 분야</label>${st.key ? h`<input id="cat" type="search" placeholder="예: 향수, 예약, 커피" autocomplete="off" value=""><div id="catlist"></div><small>${p.category ? h`고른 분야: <b>${p.category.name}</b>` : '분야를 골라야 실제 경쟁 브랜드를 불러옵니다. 고르지 않으면 예시 데이터를 씁니다.'}</small>` : st.editable ? h`<div class="warn row between"><span>키를 연결하면 실제 분야를 고를 수 있습니다.</span><button type="button" class="btn small" data-act="settings">키 연결</button></div>` : h`<p class="warn">체험판에서는 예시 분야로 진행합니다.</p>`}</div>
    ${numF(c, 'product.price', p.kind === 'saas' ? '한 달 가격' : '판매 가격', '원')}${numF(c, 'product.refPrice', '비슷한 제품의 보통 가격', '원', '모르면 그대로 두세요. 이 값보다 비싸면 덜 팔립니다.')}
    ${answerPrice(st)}
    ${numF(c, 'product.cost', goods ? '한 개 원가' : '한 건에 드는 비용', '원', goods ? '재료비, 만드는 값, 포장비를 더한 값입니다.' : p.kind === 'service' ? '재료, 유료 도구 값입니다. 내 시간은 빼세요.' : '서버비, 유료 글꼴처럼 하나 팔 때마다 드는 돈입니다. 없으면 0입니다.', 100)}
    ${goods ? numF(c, 'product.firstBatch', '첫 생산 수량', '개', h`첫 비용 <b data-out="batch"></b>.`, 10) : ''}
    <div class="wide"><span class="lab">지금 어디까지 만들었나요? (완성도)</span><div class="steps">${qualitySteps(p.kind).map(s => h`<label class="opt line"><input type="radio" name="product.quality" value="${s.at}" ${s.at === near ? 'checked' : ''}><i>${s.at}점</i><b>${s.text}</b></label>`)}</div><small class="hint">점수가 높을수록 구매율과 신뢰가 오르고 환불이 줄어듭니다. 운영하면서 올릴 수 있습니다. ${tag('guess')}</small></div></div></fieldset>
  <fieldset class="card"><legend>브랜드</legend><div class="fields">
    <div class="f"><label for="brand.name">브랜드명</label><input id="brand.name" data-cfg="brand.name" type="text" maxlength="40" value="${c.brand.name}" autocomplete="off"><small>영문이 들어가면 해외에서 읽기 쉽습니다.</small></div>
    <div class="f"><label for="brand.line">한 줄 소개</label><input id="brand.line" data-cfg="brand.line" type="text" maxlength="80" value="${c.brand.line}" placeholder="누구에게 무엇이 좋은지" autocomplete="off"></div>
    <div class="wide"><span class="lab">자리 잡을 이미지</span><div class="opts">${Object.entries(TONES).map(([k, v]) => opt('brand.tone', k, c.brand.tone, v.name, v.note))}</div></div></div></fieldset>
  <fieldset class="card"><legend>나</legend><div class="fields">
    ${numF(c, 'founder.capital', '시작 자본금', '원', '', 500000)}${numF(c, 'founder.living', '한 달 생활비', '원', '', 100000)}
    ${numF(c, 'founder.salary', '다른 월수입', '원', '본업이나 부업이 없으면 0입니다.', 100000)}
    <div class="f"><label for="founder.hours">일주일에 쓸 시간 <b data-out="hours"></b></label><input id="founder.hours" data-cfg="founder.hours" type="range" min="5" max="80" value="${c.founder.hours}"><small>퇴근 후라면 15~25시간, 전업이면 40~50시간입니다. 50시간을 넘기면 기력이 줄어듭니다.</small></div>
    <div class="wide"><span class="lab">가장 잘하는 일</span><div class="opts">${Object.entries(STRENGTHS).map(([k, v]) => opt('founder.strength', k, c.founder.strength, v))}</div></div></div></fieldset>
  <fieldset class="card"><legend>파는 곳</legend><div class="fields">
    <div class="wide"><span class="lab">판매처</span><div class="opts">${Object.entries(CHANNEL_TEXT[p.kind]).map(([k, [n, d]]) => opt('channel', k, c.channel, n, d))}</div></div>
    ${goods ? h`<div class="wide"><span class="lab">배송</span><div class="opts">${Object.entries(SHIPS).map(([k, v]) => opt('ship', k, c.ship, v.name, v.note))}</div></div>` : ''}
    <div class="f"><label for="home">시작하는 나라</label><select id="home" data-cfg="home">${Object.entries(MARKETS).map(([k, m]) => h`<option value="${k}" ${k === c.home ? 'selected' : ''}>${m.name}</option>`)}</select></div>
    <div class="wide"><span class="lab">관심 있는 나라 (고르지 않아도 됩니다)</span><div class="chips">${Object.entries(MARKETS).filter(([k]) => k !== c.home).map(([k, m]) => h`<button type="button" class="chip" data-act="target" data-id="${k}" aria-pressed="${c.targets.includes(k)}">${m.name}</button>`)}</div><small class="hint">다음 화면에서 8개 나라를 모두 비교해 진출 순서를 추천합니다.</small></div></div></fieldset>
  </div><aside class="card stick stack" id="econ">${econ(st)}</aside></form>`;
}

export function econ(st) {
  const c = st.cfg, ids = [c.home, ...c.targets.filter(t => t !== c.home)], fx = fixedCosts(c, { outsource: {} }), fixed = Object.values(fx).reduce((a, b) => a + b, 0);
  const u = ids.map(id => [id, unitEconomics(c, id, st.params)]), m = u[0][1].margin, left = c.founder.capital - (c.product.kind === 'goods' ? c.product.firstBatch * c.product.cost : 0);
  const lossy = u.filter(([, x]) => x.margin <= 0).map(([id]) => MARKETS[id].name), q = stepOf(c.product.kind, c.product.quality);
  return h`<h2>한 개 팔면 남는 돈 ${tag('calc')}</h2><div class="scroll"><table><thead><tr><th>시장</th><th>비용</th><th>남는 돈</th></tr></thead><tbody>${u.map(([id, x]) => h`<tr><td>${MARKETS[id].name}</td><td>${won(x.price - x.margin)}</td><td class="${x.margin > 0 ? 'pos' : 'neg'}"><b>${won(x.margin)}</b></td></tr>`)}</tbody></table></div>
  ${lossy.length ? h`<p class="err tiny">${lossy.join(', ')}에서는 이 가격이면 팔수록 손해입니다.${lossy.includes(MARKETS[c.home].name) ? ' 가격, 원가, 배송 방법을 바꿔 보세요.' : ' 나라마다 가격을 따로 정할 수 있습니다.'}</p>` : ''}
  <div class="facts" style="grid-template-columns:1fr 1fr"><div><div class="k">매달 나가는 돈</div><div class="v">${won(fixed)}</div></div><div><div class="k">매출 없이 버티는 기간</div><div class="v">${left < 0 ? '0' : fixed > 0 ? Math.min(99, Math.floor(left / fixed)) : '99+'}개월</div></div></div>
  <p class="sub tiny">${left < 0 ? h`<span class="neg">첫 생산 비용이 자본금보다 큽니다.</span>` : m > 0 ? `광고비를 빼고 한 달에 ${int(Math.ceil(fixed / m))}${c.product.kind === 'saas' ? '명이 구독하면' : c.product.kind === 'service' ? '건을 하면' : '개를 팔면'} 본전입니다.` : '지금은 많이 팔아도 본전이 되지 않습니다.'} 생활비는 다른 월수입을 뺀 만큼 들어갑니다.</p>
  ${q.next ? h`<p class="tiny"><b>완성도 다음 단계</b> (${q.next.at}점): ${q.next.text}</p>` : ''}
  <button class="btn go" data-act="research">나라별 시장 비교하기</button>`;
}

// 운영 화면의 오른쪽: 이달의 과제, 추천, 그리고 바꾸고 싶을 때만 여는 세부 조정
import { h, won, tag } from './ui.js';
import { MARKETS, SHIPS, STRENGTHS, SOURCE_TYPES } from './markets.js';
import { fixedCosts, eventOf, mulOf, bestPrice } from './engine.js';
import { PROJECTS } from './projects.js';
import { sourceFit } from './genrank.js';
import { buzzPick } from './fun.js';
import { nudge } from './story.js';
import { coach, here, tourAt } from './tour.js';
import { buzzOf, canBuzz, costOf } from './buzz.js';
import { entryCost } from './state.js';
import { scoutLine } from './scout.js';
import { TURN, sideCut, sizeCost, storeCost } from './engine.js';

const signed = v => `${v >= 0 ? '+' : '-'}${won(Math.abs(v))}`;
const sl = (path, label, v, min, max, step, out) => h`<div class="sl"><label for="p-${path}">${label}</label><input type="range" id="p-${path}" data-plan="${path}" min="${min}" max="${max}" step="${step}" value="${v}"><output data-pout="${path}">${out}</output></div>`;
const active = st => Object.keys(st.game.markets).filter(id => st.game.markets[id].open || st.plan.open.includes(id));

export function planOut(st) { // 화면 곳곳의 숫자
  const g = st.game, p = st.plan, ids = active(st), sum = Object.values(p.time).reduce((a, b) => a + b, 0) || 1, o = {};
  const hrs = g.cfg.founder.hours * (p.rest ? 0.35 : 1), pr = PROJECTS.find(x => x.id === p.project?.id);
  for (const k in p.time) o[`time.${k}`] = `주 ${(hrs * p.time[k] / sum).toFixed(0)}시간`;
  for (const k in p.ads) o[`ads.${k}`] = won(p.ads[k]);
  for (const id of ids) o[`prices.${id}`] = won(g.cfg.product.price * mulOf(p, id));
  const top = Object.entries(p.time).sort((a, b) => b[1] - a[1])[0][0], ads = ids.reduce((a, id) => a + p.ads[id], 0);
  o['s.time'] = `${STRENGTHS[top]} 중심`; o['s.ads'] = won(ads);
  o['s.price'] = ids.map(id => `${MARKETS[id].name} ${o[`prices.${id}`]}`).join(', ');
  const outs = Object.values(p.outsource).filter(Boolean).length; o['s.out'] = outs ? `${outs}가지 맡김` : '맡기지 않음';
  const f = fixedCosts({ ...g.cfg, ship: p.ship || g.cfg.ship }, p, sideCut(g, g.month + 1));
  o.total = won(Object.values(f).reduce((a, b) => a + b, 0) + ads + sizeCost(g) + storeCost(g, g.month + 1, g.stock + g.incoming.filter(x => x.at <= g.month + 1).reduce((a, x) => a + x.n, 0)) + (p.pivot ? TURN.cost : 0) + (pr?.cost || 0) + (p.buzz ? costOf(g, buzzOf(p.buzz)) : 0) + p.open.reduce((a, id) => a + entryCost(g, id), 0));
  return o;
}

function projects(st) {
  const g = st.game, p = st.plan, last = g.ledger[g.ledger.length - 1]?.project, list = [...(st.tips?.projects || [])];
  if (p.project && !list.some(x => x.id === p.project.id && x.at === p.project.at)) list.push({ ...PROJECTS.find(x => x.id === p.project.id), at: p.project.at });
  const many = active(st).length > 1;
  return h`<section class="${here(st, 'project')}">${coach(st, 'project')}<h3>이달의 과제 <span class="sub">하나</span></h3>
  ${list.map(x => { const on = p.project?.id === x.id && p.project.at === x.at; return h`<button class="pj" data-act="project" data-id="${x.id}" data-at="${x.at}" aria-pressed="${on}"><b>${x.name}${many ? ` · ${MARKETS[x.at].name}` : ''}</b><span class="get">${x.gain}</span><span>${x.cost ? won(x.cost) : '0원'}, ${x.hours}시간</span>${on ? h`<span>${x.why}</span>` : ''}${on && x.dCash != null ? h`<span>${x.months}달 뒤 예상: 주문 ${x.dOrders >= 0 ? '+' : '-'}${Math.abs(x.dOrders).toFixed(0)}건, 통장 <b class="${x.dCash >= 0 ? 'pos' : 'neg'}">${signed(x.dCash)}</b> ${tag('calc')}</span>` : ''}</button>`; })}
  ${list.length ? '' : h`<p class="sub tiny">지금 형편에 맞는 과제가 없습니다. 통장을 먼저 채우세요.</p>`}</section>`;
}

export function timeBox(st) {
  const t = st.tips?.time; if (!t) return '';
  if (t.ok) return h`<p class="note tiny">다른 시간 배분 12가지를 돌려 봤지만 돈으로는 지금과 큰 차이가 없었습니다. ${tag('calc')}</p>`;
  return h`<div class="note tiny"><b>${STRENGTHS[t.more]}에 시간을 더 쓰면 어떨까요?</b><p>${t.why} 모의 계산에서는 ${t.months}달 동안 약 ${won(t.gain)} 더 남았습니다. 대신 ${STRENGTHS[t.less]} 시간이 줄어듭니다. ${tag('calc')}</p><button class="btn small" data-act="usetime">이 배분으로 해 보기</button></div>`;
}

const fold = (st, id, t, sum, body) => h`<details class="fold" data-fold="${id}" ${st.folds?.[id] ? 'open' : ''}><summary><b>${t}</b><span class="sub" ${sum.key ? h`data-pout="${sum.key}"` : ''}>${sum.text}</span></summary>${body}</details>`;

export function planPanel(st) {
  const g = st.game, p = st.plan, o = planOut(st), ids = active(st), goods = g.cfg.product.kind === 'goods';
  if (g.over) return h`<h2>${g.over.kind === 'done' ? '24개월을 마쳤습니다' : '가게 문을 닫았습니다'}</h2><p style="margin:8px 0 16px" class="sub">${g.over.month}개월차에 끝났습니다.</p><button class="btn go" data-go="result" style="width:100%">결과 보기</button>`;
  const due = (st.road || []).find(r => !g.markets[r.id].open && !p.open.includes(r.id) && g.month + 1 >= r.month);
  const rest = h`<label class="ck"><input type="checkbox" data-plan="rest" ${p.rest ? 'checked' : ''}><div>이번 달은 쉬엄쉬엄<span>일을 65% 줄이고 기력을 되찾습니다. 지금 기력 ${Math.round(g.energy)}</span></div></label>`, fits = ids.map(id => [id, sourceFit(g.signals[id], p.focus)]);
  return h`<div class="dl"><section class="row between"><h2>${g.month + 1}개월차에 할 일</h2>${tourAt(st) || g.pending ? '' : h`<button class="link tiny" data-act="tour">안내 다시 보기</button>`}</section>${tourAt(st) ? '' : nudge(st)}
  ${due ? h`<section class="due"><b>${MARKETS[due.id].name} 진출을 검토할 때입니다</b><p class="tiny">시장 조사에서 ${due.month}개월차를 추천했습니다. 지금 형편으로 다시 계산해 보세요.</p><button class="btn small" data-act="sel" data-id="${due.id}" data-jump="market">${MARKETS[due.id].name} 검토하기</button></section>` : ''}
  ${tourAt(st) ? '' : scoutLine(st)}${buzzPick(st, st.sel && g.markets[st.sel]?.open ? st.sel : g.cfg.home)}
  ${projects(st)}
  ${g.energy < 45 || p.rest ? rest : ''}<details class="fine" data-fold="fine" ${st.folds?.fine ? 'open' : ''}><summary><b>세부 조정</b><span class="sub">시간, 가격, 광고${goods ? ', 재고' : ''}, 외주${st.tips?.time && !st.tips.time.ok ? h` <i class="new">추천 1</i>` : ''}</span></summary><p class="sub tiny">지난달 계획이 그대로 이어집니다. 바꾸고 싶은 것만 여세요.</p><div id="timebox">${timeBox(st)}</div>
  ${fold(st, 'time', `내 시간 (주 ${g.cfg.founder.hours}시간)`, { key: 's.time', text: o['s.time'] }, h`${Object.entries(STRENGTHS).map(([k, v]) => sl(`time.${k}`, v, p.time[k], 0, 100, 5, o[`time.${k}`]))}`)}
  ${fold(st, 'price', '나라별 가격', { key: 's.price', text: o['s.price'] }, h`${ids.map(id => { const b = bestPrice(g.cfg, id, g.params), far = Math.abs(b - mulOf(p, id)) > 0.04; return h`${sl(`prices.${id}`, MARKETS[id].name, mulOf(p, id), 0.5, 2.5, 0.05, o[`prices.${id}`])}<p class="sub tiny under">이 나라의 보통 가격 ${won(g.cfg.product.refPrice * g.params[id].priceLevel)}. ${far ? h`<button class="link" data-act="useprice" data-id="${id}" data-v="${b}">추천 ${won(g.cfg.product.price * b)} 적용</button>` : '추천 가격과 같습니다.'}</p>`; })}`)}
  ${fold(st, 'ads', '광고비 (한 달)', { key: 's.ads', text: o['s.ads'] }, h`${ids.map(id => sl(`ads.${id}`, MARKETS[id].name, p.ads[id], 0, 5000000, 50000, o[`ads.${id}`]))}`)}
  ${fold(st, 'focus', '글을 쓸 곳', { text: p.focus.map(f => SOURCE_TYPES[f]).join(', ') || '없음' }, h`<p class="sub tiny" style="margin:3px 0 9px">2개까지 고릅니다. AI가 많이 인용하는 곳일수록 추천이 빨리 오릅니다. 적합도: ${fits.map(([id, f], i) => h`${i ? ', ' : ''}${MARKETS[id].name} <b>${Math.round(f * 100)}%</b>`)}</p><div class="chips">${Object.entries(SOURCE_TYPES).map(([k, v]) => h`<button class="chip" data-act="focus" data-id="${k}" aria-pressed="${p.focus.includes(k)}">${v}</button>`)}</div>`)}
  ${goods ? fold(st, 'stock', '재고와 배송', { text: p.autoOrder ? '자동 발주' : '직접 발주' }, h`<label class="ck"><input type="checkbox" data-plan="autoOrder" ${p.autoOrder ? 'checked' : ''}><div>팔리는 만큼 자동 발주<span>발주한 물건은 다음 달에 옵니다.</span></div></label>${p.autoOrder ? h`<div class="f"><label for="p-cover">창고에 얼마나 둘까요?</label><select id="p-cover" data-plan="cover">${[['1.1', '한 달 치: 현금은 가볍고 품절이 잦음'], ['1.5', '한 달 반 치: 중간'], ['2.2', '두 달 치: 넉넉하지만 현금이 묶임'], ['3', '석 달 치: 대박을 기다림']].map(([k, t]) => h`<option value="${k}" ${+k === (p.cover || 1.5) ? 'selected' : ''}>${t}</option>`)}</select></div>` : h`<div class="f"><label for="p-order">이번 달 발주 수량</label><div class="unit"><input id="p-order" type="number" min="0" step="10" data-plan="order" value="${p.order}"><span>개</span></div></div>`}<div class="f" style="margin-top:8px"><label for="p-ship">배송 방법</label><select id="p-ship" data-plan="ship">${Object.entries(SHIPS).map(([k, v]) => h`<option value="${k}" ${k === (p.ship || g.cfg.ship) ? 'selected' : ''}>${v.name}${v.fixed ? ` (월 ${won(v.fixed)})` : ''}</option>`)}</select></div>`) : ''}
  ${fold(st, 'out', '외주', { key: 's.out', text: o['s.out'] }, h`${[['cs', '고객 응대', '월 70만원, 응대·발송 시간 70시간'], ['content', '글쓰기', '월 60만원, 글쓰기 시간 28시간'], ['local', '번역·현지화', '월 50만원, 해외 현지화가 매달 10%p 오름']].map(([k, t, n]) => h`<label class="ck"><input type="checkbox" data-plan="outsource.${k}" ${p.outsource[k] ? 'checked' : ''}><div>${t}<span>${n}</span></div></label>`)}`)}
  ${g.energy < 45 || p.rest ? '' : rest}</details></div>`;
}
// 언제나 손이 닿는 실행 단추. 무엇을 골랐는지 한 줄로 보여 준다
export function actBar(st) {
  const g = st.game, p = st.plan; if (g.over) return ''; const pr = PROJECTS.find(x => x.id === p.project?.id), bz = p.buzz && buzzOf(p.buzz), was = st.log?.at(-1)?.plan.buzz, old = was && canBuzz(g, { ...buzzOf(was), at: was.at });
  const at = tourAt(st), wait = at && at !== 'run'; // 안내 중에는 지금 누를 것 하나만 색을 칠한다
  return h`<div class="act ${here(st, 'run')}">${coach(st, 'run')}<div class="row between"><span class="sub tiny">${!bz && old && !eventOf(g) ? h`<button class="link" data-act="same">홍보는 지난달처럼</button>` : bz?.name || '홍보 없음'}, ${pr?.name || '과제 없음'}${p.pivot ? ', 질문 옮기기' : ''}</span><span class="tiny">예상 지출 <b class="num" data-pout="total">${planOut(st).total}</b></span></div>${eventOf(g) ? h`<button class="pbtn go" data-act="event">먼저 결정할 일이 있습니다</button>` : h`<div class="row nw"><button class="pbtn ${wait ? '' : 'go'}" data-act="step">${g.month + 1}개월차 실행</button><button class="pbtn" data-act="step3" aria-label="같은 계획으로 석 달 진행">3달</button></div>`}</div>`;
}

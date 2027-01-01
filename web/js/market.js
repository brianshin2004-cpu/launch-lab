// 운영 화면의 나라별 상세: 왜 이만큼 팔렸나, 무엇을 고치면 되나, 지금 진출해도 되나
import { h, won, int, pct, tag, hbars } from './ui.js';
import { MARKETS } from './markets.js';
import { unitEconomics, bestPrice, mulOf } from './engine.js';
import { peerOf } from './genrank.js';
import { fieldLink } from './seen.js';
import { FACTORS, VIS } from './labels.js';
import { entryCost } from './state.js';

const signed = v => `${v >= 0 ? '+' : '-'}${won(Math.abs(v))}`;

function closed(st, id) {
  const g = st.game, s = g.signals[id], P = g.params[id], name = MARKETS[id].name, planned = st.plan.open.includes(id), mul = st.plan.prices[id] ?? bestPrice(g.cfg, id, g.params), u = unitEconomics(g.cfg, id, g.params, mul), assumed = s.source === 'assume', c = st.tips?.open?.[id];
  const good = c && c.cash > 0 && c.survive >= -0.05;
  return h`<section class="card stack" id="market"><div class="row between"><h2>${name} 진출 검토</h2><button class="btn ${planned ? '' : 'go'}" data-act="open" data-id="${id}">${planned ? '진출 취소' : `${won(entryCost(g, id))} 내고 진출`}</button></div>
  ${c ? h`<p class="note"><b>${good ? '지금 진출해도 좋습니다.' : c.cash > 0 ? '돈은 늘지만 위험이 커집니다.' : '지금은 기다리는 편이 낫습니다.'}</b> 이번 달에 나가면 ${c.months}달 뒤 통장이 평균 <b class="${c.cash >= 0 ? 'pos' : 'neg'}">${signed(c.cash)}</b>, 살아남을 확률은 ${Math.abs(c.survive) < 0.01 ? `${pct(c.base)} 그대로입니다` : `${pct(c.base)}에서 ${pct(c.base + c.survive)}로 바뀝니다`}. ${tag('calc')}</p>` : ''}
  <div class="fac"><div><b>${won(u.price)}</b><span>추천 가격</span></div><div><b class="${u.margin > 0 ? '' : 'neg'}">${won(u.margin)}</b><span>하나 팔면 남는 돈</span></div><div><b>${Math.round(s.difficulty * 100)}</b><span>난이도 (100점)</span></div><div><b>${(P.demand * s.demandMult).toFixed(1)}배</b><span>수요 크기</span></div></div>
  ${assumed && MARKETS[id].index && !s.missing ? h`<div class="warn row between"><span>아직 이 시장을 조사하지 않아 가정값을 쓰고 있습니다.</span><button class="btn small" data-act="survey" data-id="${id}" ${st.surveying ? 'disabled' : ''}>${st.surveying === id ? '읽는 중' : '시장 자료 읽기'}</button></div>` : assumed ? h`<p class="sub tiny">${tag('guess')} 이 시장은 실제 경쟁 자료 없이 가정값으로 계산합니다.</p>` : ''}${u.margin <= 0 ? h`<p class="err">추천 가격에도 팔수록 손해입니다.</p>` : ''}</section>`;
}

export function marketPanel(st, id) {
  const g = st.game, m = g.markets[id], s = g.signals[id], x = g.ledger[g.ledger.length - 1]?.markets[id], name = MARKETS[id].name;
  if (!m.open) return closed(st, id);
  if (!x) return h`<section class="card" id="market"><h2>${name}</h2><p class="sub">첫 달을 실행하면 누가 어디서 들어와 왜 샀는지 여기에 나옵니다.</p></section>`;
  const peer = peerOf(s, x.ai), fix = st.tips?.fix || [];
  return h`<section class="card stack" id="market"><h2>${name}: 지난달에 왜 이만큼 팔렸나 ${tag('calc')}</h2><p>방문 <b class="num">${int(x.visits)}</b>명 × 구매율 <b class="num">${pct(x.conv, 2)}</b>에 다시 산 손님을 더해 주문 <b class="num">${int(x.orders)}</b>건. 가격은 ${won(x.price ?? g.cfg.product.price * mulOf(st.plan, id))}이었고 이 시장에서 남긴 돈은 <b class="${x.profit < 0 ? 'neg' : 'pos'}">${won(x.profit)}</b>입니다.</p>
  ${fix.length ? h`<div><h3>구매율을 깎는 것부터 보기</h3><ul class="fix">${fix.map((f, i) => h`<li><div class="fk"><b>${f.k}</b><span class="tiny">지금 ${f.now}, 목표 ${f.goal}</span></div><div class="ft">${f.tips.map((t, j) => h`<div><span>${t.t}</span>${t.act ? h`<button class="btn small" data-act="fix" data-id="${i}.${j}">${t.b}</button>` : ''}</div>`)}</div></li>`)}</ul></div>` : h`<p class="note"><b>크게 모자란 항목이 없습니다.</b> 방문을 늘리는 데 집중하세요.</p>`}
  <div class="grid2"><div><h3>어디서 왔나</h3>${hbars(Object.entries(x.vis).map(([k, v]) => ({ name: VIS[k], v })), undefined, v => `${int(v)}명`)}</div><div><h3>구매율을 바꾼 것 (1보다 크면 도움)</h3><div class="fac" style="margin-top:6px">${Object.entries(x.f).filter(([k, v]) => !(k === 'ship' && v === 1) && !(k === 'event' && v === 1)).map(([k, v]) => h`<div><b class="${v < 0.7 ? 'neg' : v > 1.05 ? 'pos' : ''}">×${v.toFixed(2)}</b><span>${FACTORS[k]}</span></div>`)}</div></div></div>
  <p><b>AI 추천:</b> 100번 물으면 ${(x.ai * 100).toFixed(1)}번 나옵니다 ${tag('calc')}. ${peer ? h`실제로 이만큼 언급되는 브랜드는 ${peer.rank}위 <b>${peer.name}</b> ${s.source === 'genrank' ? tag('real') : tag('demo')}입니다.${s.source === 'genrank' ? fieldLink(MARKETS[id].index, g.cfg.product.category?.key, s.week) : ''}` : s.comp.length ? '아직 50위 안의 어떤 브랜드보다도 적습니다.' : ''}</p></section>`;
}

// 이야기 화면: 핵심 지표와 설명, 사건 대화창, 선택의 결과, 브랜드 SNS, 경영 파트너, 창업 성적표
import { h, raw, won, int, pct, tag, lineChart } from './ui.js';
import { eventSvg, faceSvg, iconSvg, LOOKS } from './pixel.js';
import { CAST, FRIENDS, roleOf } from './cast.js';
import { titleOf, LEANS } from './events.js';
import { METERS, modText, modName, badMod, joyOf, owedOf, openIds, unitCost } from './state.js';
import { feedOf, voiceOf, TONES, fits, imageText } from './sns.js';
import { odds, notes, replyOdds } from './partner.js';
import { grades, styleOf, mirror, swingText } from './report.js';
import { josa } from './fmt.js';
import { rankOf } from './awards.js';

const pic = s => raw(s), sign = (k, v) => `${v >= 0 ? '+' : '-'}${METERS[k].fmt(Math.abs(v))}`, good = (k, v) => (v > 0) !== !!METERS[k].flip;
const goods = g => g.cfg.product.kind === 'goods', homeOf = g => g.markets[g.cfg.home], last = g => g.ledger.at(-1);
const mean = a => a.reduce((x, y) => x + y, 0) / (a.length || 1);

// 핵심 지표. say: 지금 숫자가 무슨 뜻인지 한 줄, what/up/down/moves: 눌렀을 때 나오는 설명
const spot = (g, x) => { const r = rankOf(g.signals[g.cfg.home], x?.markets[g.cfg.home]?.ai || 0); return r && !r.out ? r.rank : null; };
const DIAL = {
  fans: { name: '팔로워', icon: 'reels', v: g => `${int(last(g)?.fans || 0)}명`, say: g => g.month ? '새 소식을 볼 사람들' : '아직 아무도 모름', what: '우리 가게 소식을 받아 보는 사람입니다. 모두가 손님은 아니지만, 다음 홍보가 여기서부터 퍼집니다.', up: '릴스, 협업, 재치 있는 답글', down: '조용한 달, 나쁜 소문', moves: '홍보 조회수, 라이브 시청자, 방문', s: x => x.fans || 0, f: x => `${int(x)}명` },
  rank: { name: 'AI 추천 순위', icon: 'cup', v: g => { const r = spot(g, last(g)); return r ? `${r}위` : '순위 밖'; }, say: g => `100번 중 ${(homeOf(g).ai * 100).toFixed(1)}번 불림`, what: 'AI에게 이 분야의 추천을 100번 물었을 때 우리 이름이 나오는 횟수로 매긴 순위입니다. 경쟁 브랜드의 횟수는 시장 탭에서 볼 수 있습니다.', up: 'AI가 자주 인용하는 곳에 쓴 글, 신뢰', down: '글을 쉬는 달, AI의 기준 변화', moves: '광고 없이 찾아오는 손님', s: (x, g) => (x.markets[g.cfg.home]?.ai || 0) * 100, f: x => `${x.toFixed(1)}번` },
  cash: { name: '통장 잔고', icon: 'cash', v: g => won(g.cash), bad: g => g.cash < 0, say: g => { const a = mean(g.ledger.slice(-3).map(x => x.profit + Math.min(0, x.funds || 0))); return !g.month ? '시작 전' : a >= 0 ? '벌면서 쌓이는 중' : `이대로면 약 ${Math.max(0, Math.floor(g.cash / -a))}달 버팀`; }, what: '지금 쓸 수 있는 돈입니다. 0원이 되면 가게 문을 닫습니다. 장사가 잘돼도 물건값을 먼저 내면 통장은 빌 수 있습니다.', up: '이익, 예약 판매, 투자와 대출', down: '물건값, 광고, 외주, 진출 비용, 생활비', moves: '광고와 생산에 쓸 수 있는 돈의 크기', s: x => x.cash, f: won },
  revenue: { name: '이번 달 매출', icon: 'goods', v: g => won(last(g)?.revenue || 0), say: g => { const x = last(g); return x ? x.profit >= 0 ? `이것저것 빼고 ${won(x.profit)} 남음` : `쓴 돈이 ${won(-x.profit)} 더 많음` : '시작 전'; }, warn: g => last(g)?.profit < 0, what: '손님이 낸 돈의 합입니다. 여기서 물건값, 배송비, 수수료, 세금, 광고비를 빼야 이익입니다. 매출이 커도 이익은 마이너스일 수 있습니다.', up: '방문자 수, 구매율, 가격', down: '품절, 놓친 주문, 비싼 가격', moves: '가게 단계(노점에서 글로벌 본사까지)', s: x => x.revenue, f: won },
  joy: { name: '고객 만족도', icon: 'heart', v: g => Math.round(joyOf(g)), bar: g => joyOf(g), warn: g => joyOf(g) < 60, say: g => { const j = joyOf(g); return j >= 80 ? '또 사러 올 마음' : j >= 70 ? '대체로 만족' : j >= 60 ? '아쉬움이 섞임' : '떠날 이유가 생김'; }, what: '이미 산 손님이 얼마나 기뻐하는지입니다. 72점이면 보통이고, 그보다 높으면 다시 사는 손님과 입소문이 늘어납니다.', up: '좋은 완성도, 빠짐없는 배송, 다정한 답글', down: '품절, 약속 어기기, 불량, 갑자기 오른 가격', moves: '재구매, 입소문, 떠나는 손님, 환불', s: x => x.joy ?? 70, f: x => `${Math.round(x)}점` },
  stock: { name: '재고', icon: 'goods', on: goods, v: g => `${int(g.stock)}개`, warn: g => g.month > 0 && g.stock < (last(g).pace || 0) * 0.5, say: g => owedOf(g) ? `예약 ${int(owedOf(g))}건을 보내야 함` : g.month ? `지난달 주문의 ${(g.stock / Math.max(1, last(g).pace || last(g).orders)).toFixed(1)}달 치` : '첫 생산분', what: '창고에 있는 물건입니다. 모자라면 팔 수 없고, 많으면 현금이 물건으로 묶입니다. 주문한 물건은 다음 달에 들어옵니다.', up: '발주', down: '판매, 예약 물건 보내기', moves: '받을 수 있는 주문의 수', s: x => x.stock, f: x => `${int(x)}개` },
  hands: { name: '처리한 주문', icon: 'service', on: g => !goods(g), v: g => { const x = last(g); return x ? pct(x.orders / Math.max(1, x.orders + x.lost)) : '-'; }, warn: g => (last(g)?.lost || 0) >= 3, say: g => last(g)?.lost ? `${int(last(g).lost)}건을 놓침` : '놓친 주문 없음', what: '들어온 주문 가운데 시간 안에 해낸 비율입니다. 혼자 하는 일은 하루에 할 수 있는 양이 정해져 있습니다.', up: '응대 시간, 응대 외주, 자동 응답', down: '갑자기 몰린 주문, 지친 몸', moves: '매출, 만족도, 신뢰', s: x => x.orders / Math.max(1, x.orders + x.lost) * 100, f: x => `${Math.round(x)}%` },
  people: { name: '고객', icon: 'people', v: g => `${int(last(g)?.customers || 0)}명`, say: g => `이번 달 주문 ${int(last(g)?.orders || 0)}건`, what: '한 번이라도 사고 아직 우리를 기억하는 손님입니다. 달마다 조금씩 떠나고 새 손님이 들어옵니다.', up: '새 주문', down: '시간, 낮은 만족도와 신뢰', moves: '재구매와 입소문', s: x => x.customers, f: x => `${int(x)}명` },
  trust: { name: '신뢰', icon: 'shield', v: g => pct(homeOf(g).trust), bar: g => homeOf(g).trust * 100, warn: g => homeOf(g).trust < 0.2 && g.month > 3, say: g => { const t = homeOf(g).trust; return t >= 0.6 ? '처음 본 사람도 믿음' : t >= 0.35 ? '들어 본 적 있는 가게' : '아직 낯선 가게'; }, what: '아직 사지 않은 사람이 우리 가게를 믿는 정도입니다. 만족도는 산 사람의 마음, 신뢰는 살까 말까 하는 사람의 마음입니다.', up: '후기, 꾸준한 판매, 솔직한 대응', down: '놓친 주문, 말바꾸기, 나쁜 후기', moves: '구매율, AI 추천이 오르는 속도', s: (x, g) => (x.markets[g.cfg.home]?.trust || 0) * 100, f: x => `${Math.round(x)}%` },
  quality: { name: '제품 완성도', icon: 'gem', v: g => Math.round(g.quality), bar: g => g.quality, warn: g => g.quality < 45, say: g => g.quality >= 75 ? '자신 있게 보여 줄 만함' : g.quality >= 55 ? '쓸 만하지만 다듬을 곳이 있음' : '아쉽다는 말을 들을 수 있음', what: '제품이 얼마나 잘 만들어졌는지입니다. 가만히 두면 달마다 조금씩 뒤처집니다.', up: '제품 만들기 시간, 고객 인터뷰', down: '시간이 지남, 싼 재료, 급한 생산', moves: '구매율, 만족도, 협업의 성공', s: x => x.quality, f: x => `${Math.round(x)}점` },
  energy: { name: '내 기력', icon: 'bolt', v: g => Math.round(g.energy), bar: g => g.energy, warn: g => g.energy < 40, say: g => g.energy < 30 ? '쉬어야 함' : g.energy < 55 ? '지쳐 가는 중' : '괜찮음', what: '사장님의 체력입니다. 낮을수록 같은 시간에 할 수 있는 일이 줄고, 바닥나면 한 달을 강제로 쉽니다.', up: '쉬엄쉬엄 하기, 일 맡기기', down: '긴 근무 시간, 밀린 주문, 밤샘', moves: '한 달에 쓸 수 있는 시간', s: x => x.energy, f: x => String(Math.round(x)) },
};
const CORE = ['cash', 'revenue', 'fans', 'rank'];
const shift = (g, id, d) => { // 지난달과 견준 변화
  const a = g.ledger.at(-1), b = g.ledger.at(-2); if (!a || !b) return ''; const t = v => v > 0 ? 'up' : 'dn', sign = v => v > 0 ? '+' : '-';
  if (id === 'rank') { const x = spot(g, a), y = spot(g, b); return x && y && x !== y ? h`<small class="${t(y - x)}">${x < y ? '▲' : '▼'}${Math.abs(y - x)}</small>` : x && !y ? h`<small class="up">진입</small>` : ''; }
  const v = Math.round((d.s(a, g) || 0) - (d.s(b, g) || 0)); return v ? h`<small class="${t(v)}">${sign(v)}${id === 'cash' || id === 'revenue' ? won(Math.abs(v)) : int(Math.abs(v))}</small>` : '';
};
export function dials(g) { // 큰 숫자 넷은 늘 보이고, 나머지는 작게. 누르면 뜻이 나온다
  const list = Object.entries(DIAL).filter(([, d]) => !d.on || d.on(g)), say = d => `${d.name} ${d.v(g)}, ${d.say(g)}. 자세히 보기`;
  return h`<div class="core">${CORE.map(id => { const d = DIAL[id]; return h`<button data-act="why" data-id="${id}" class="${d.warn?.(g) ? 'warnd' : ''}" aria-label="${say(d)}"><span class="k">${pic(iconSvg(d.icon))}${d.name}</span><span class="v ${d.bad?.(g) ? 'neg' : ''}">${d.v(g)}</span><span class="d">${shift(g, id, d) || d.say(g)}</span></button>`; })}</div>
  <div class="subs">${list.filter(([id]) => !CORE.includes(id)).map(([id, d]) => { const w = d.warn?.(g); return h`<button data-act="why" data-id="${id}" class="${w ? 'warnd' : ''}" aria-label="${say(d)}">${pic(iconSvg(d.icon))}<span>${d.name.replace('제품 ', '').replace('고객 만족도', '만족도').replace('내 기력', '기력')}</span><b>${d.v(g)}</b>${d.bar ? h`<i class="meter"><i style="width:${Math.max(2, Math.min(100, d.bar(g))).toFixed(0)}%"></i></i>` : ''}</button>`; })}</div>`;
}
export function whyBox(st, id) {
  const g = st.game, d = DIAL[id], L = g.ledger;
  return h`<div class="whyb"><div class="row">${pic(iconSvg(d.icon))}<div><h2>${d.name} <span class="num">${d.v(g)}</span></h2><p class="sub">${d.say(g)}</p></div></div><p>${d.what}</p><dl><div><dt>올리는 것</dt><dd>${d.up}</dd></div><div><dt>내리는 것</dt><dd>${d.down}</dd></div><div><dt>이 숫자가 바꾸는 것</dt><dd>${d.moves}</dd></div></dl>
  ${L.length > 1 ? lineChart({ months: L.map(x => x.month), series: [{ name: d.name, color: '#257de0', v: L.map(x => d.s(x, g) ?? 0) }], fmt: d.f, label: `월별 ${d.name}`, height: 180 }) : ''}<button class="btn" data-act="close">닫기</button></div>`;
}

const who = (id, g) => { const c = CAST[id] || CAST.mori; return h`<span class="whois"><b>${c.name}</b>${roleOf(CAST[id] ? id : 'mori', g)}</span>`; };
const arrow = v => v > 0 ? '▲' : '▼', word = v => v > 0 ? '오름' : '내림', way = (n, v, ok) => h`<i class="${ok ? 'up' : 'dn'}" aria-label="${n} ${word(v)}">${n} ${arrow(v)}</i>`;
// 고르기 전에는 방향만 보인다. 정확한 금액은 모리에게 물어본 뒤에 나온다
export const veil = t => t.replace(/한 사람에 [\d,]+원\. /g, '한 사람마다 쿠폰값이 듭니다. ').replace(/^[\d,]+만원\.( |$)/, '돈이 듭니다.$1').replace(/^[\d,]+만원, /, '돈이 들고, ').replace(/([가-힣]) [\d,]+만원이 나갑니다/g, '$1 돈이 나갑니다').replace(/[\d,]+만원(으로|을|과|이)/g, '돈$1').replace(/돈과 기력\.$/, '돈과 기력이 듭니다.').replace(/돈과 (기력|하루)\. /, '돈과 $1가 듭니다. ').replace('기력가', '기력이');
const chipOf = (k, lo, hi, sure) => sure ? h`<i class="${good(k, lo + hi) ? 'up' : 'dn'}">${METERS[k].name} ${sign(k, (lo + hi) / 2)}</i>` : h`<i class="${lo >= 0 ? (good(k, 1) ? 'up' : 'dn') : hi <= 0 ? (good(k, -1) ? 'up' : 'dn') : 'may'}">${METERS[k].name} ${sign(k, lo)} ~ ${sign(k, hi)}</i>`;
export function eventBox(st, e) {
  const g = st.game, w = st.weigh?.at === g.month ? st.weigh : null, best = f => w && Math.max(...w.rows.map(f));
  return h`<div class="ev">${pic(eventSvg(!goods(g) && ['pile', 'box', 'cargo'].includes(e.art) ? { ...e, art: 'phone' } : e))}<div class="evb"><p class="row between"><span class="sub tiny">${g.month}개월차</span>${who(e.who, g)}</p><h2>${titleOf(e, g)}</h2><p class="spk">${e.text(g)}</p>
  <h3>어떻게 할까요?</h3>${e.choices.map((c, i) => { const o = odds(g, i), r = w?.rows[i]; return h`<button class="choice" data-act="choose" data-id="${i}"><b>${c.label}</b><span>${w || e.money ? c.hint : veil(c.hint)}</span><span class="fx">${o.rows.map(x => w ? chipOf(x.k, x.lo, x.hi, x.sure) : x.lo < 0 && x.hi > 0 ? h`<i class="may">${METERS[x.k].name} ▲▼</i>` : way(METERS[x.k].name, x.lo + x.hi, good(x.k, x.lo + x.hi)))}${o.mods.map(m => w ? h`<i class="${badMod(m) ? 'dn' : 'up'}">${modText(m)}</i>` : way(modName(m), m.v - 1, !badMod(m)))}${o.maybe ? h`<i class="may">운에 따라 달라짐</i>` : ''}${o.rows.length || o.mods.length || o.maybe ? '' : h`<i class="${e.id === 'rescue' ? 'dn' : ''}">${e.id === 'rescue' ? '이 판이 끝남' : '바로 바뀌는 것 없음'}</i>`}</span>${r ? h`<span class="peek">${w.months}달 뒤 통장 <b>${won(r.cash)}</b>${r.cash === best(x => x.cash) ? ' (가장 많음)' : ''}, 운이 나쁘면 ${won(r.low)}, 만족도 <b>${Math.round(r.joy)}</b>${r.broke > 0.02 ? h`, <b class="neg">문 닫을 확률 ${pct(r.broke)}</b>` : ''}</span>` : ''}</button>`; })}
  <div class="mori">${pic(faceSvg('mori'))}<div>${w ? h`<p>${w.ask}</p><p class="tiny sub">같은 계획으로 ${w.months}달을 40번씩 돌린 평균입니다. ${tag('calc')}</p>` : h`<p>지금은 오르고 내리는 방향만 보입니다. 정확한 금액과 석 달 뒤의 위험을 계산해 드릴까요? 답은 정해 드리지 않습니다.</p><button class="btn small" data-act="weigh">모리에게 상담하기</button>`}</div></div><p class="tiny sub">사건의 금액과 확률은 통계가 아닙니다. ${tag('guess')}</p></div></div>`;
}

const diffs = (d, mods) => { const list = Object.entries(d || {}); return h`<div class="fx big">${list.map(([k, v]) => h`<i class="${good(k, v) ? 'up' : 'dn'}">${METERS[k].name} ${sign(k, v)}</i>`)}${(mods || []).map(m => h`<i class="${badMod(m) ? 'dn' : 'up'}">${modText(m)}</i>`)}${list.length || mods?.length ? '' : h`<i>눈에 띄게 바뀐 것은 없습니다</i>`}</div>`; };
export function outcome(st) {
  const l = last(st.game), x = l[l.now || 'event'], bad = (x.diff.joy || 0) + (x.diff.trust || 0) < -5;
  return h`<div class="fun pop oc"><div class="pf">${pic(faceSvg(x.who, bad ? 'worry' : 'happy'))}</div><p class="sub">${x.choice}</p><h2>${x.result}</h2>${st.game.over ? h`<p class="tiny sub">이 판은 여기서 끝납니다. 업적과 카드는 기록실에 남습니다.</p>` : diffs(x.diff, x.mods)}${x.tie ? h`<p class="tiny">${josa(CAST[x.who].name, '과', '와')}의 사이가 ${x.tie > 0 ? '가까워졌습니다' : '멀어졌습니다'}. 지금은 <b>${roleOf(x.who, st.game)}</b>입니다.</p>` : ''}<button class="pbtn go" data-act="close">계속하기</button></div>`;
}

// 답하기 전에 무엇이 오르고 내리는지. 정해진 비용은 금액까지 적는다
const costs = o => h`<span class="fx">${o.cost ? h`<i class="dn">쿠폰 비용 ${won(o.cost)}</i>` : ''}${o.rows.map(x => way(METERS[x.k].name, x.v, good(x.k, x.v)))}${o.maybe ? h`<i class="may">운에 따라 달라짐</i>` : ''}</span>`;

// 브랜드 SNS
export function snsCard(st) {
  const g = st.game, f = feedOf(g), x = last(g); if (!f) return '';
  const v = voiceOf(g), done = x.sns, handle = g.cfg.brand.name.replace(/\s/g, ''), lock = g.pending || g.over, fans = x.fans || 0, was = g.ledger.at(-2)?.fans || 0, icon = f.kind === 'none' ? g.cfg.product.kind : f.kind;
  return h`<section class="sns fun" id="sns"><div class="prof"><span class="ava" style="background:${LOOKS[(g.cfg.look || 0) % LOOKS.length]}">${[...handle][0] || '가'}</span><div><h2>@${handle}</h2><p class="tiny">팔로워 <b class="num">${int(fans)}</b>명${Math.round(fans - was) ? ` (이번 달 ${fans >= was ? '+' : '-'}${int(Math.abs(fans - was))})` : ''}</p></div><p class="tiny voice">${v.steady ? h`<b>${TONES[v.k][0]}</b><br>${imageText(g)}` : v.n ? h`<b>브랜드 이미지를 만드는 중</b><br>같은 말투로 네 번 넘게 답하면 굳어짐` : h`<b>아직 이미지가 없음</b><br>답글로 만들어 가세요`}</p></div>
  <div class="post"><div class="shot">${pic(iconSvg(icon))}</div><div><p><b>${f.text}</b></p><p class="tiny sub">${f.kind === 'none' ? '짧은 일상 글' : x.buzz.title}, 좋아요 ${int(f.likes)}개</p><ul><li><b>${f.other.by}</b> ${f.other.text}</li><li class="ask ${f.ask.mood}"><b>${f.ask.by}</b> ${f.ask.text} <span class="nk">${f.ask.kind}</span></li>${done ? h`<li class="me"><b>${handle}</b> ${done.said}</li>` : ''}</ul></div></div>
  ${done ? h`<p class="after">${done.result}</p>${diffs(done.diff)}` : lock ? '' : h`<div class="rep"><p class="tiny sub">${f.ask.by} 님에게 한 번 답할 수 있습니다. 어떤 말투로 할까요?</p>${Object.entries(TONES).map(([k, [t, d]]) => h`<button data-act="reply" data-id="${k}"><b>${t}</b><small>${d}${fits(g, k) ? ', 우리 가게 분위기와 잘 맞음' : ''}</small><span>"${f.ask.a[k]}"</span>${costs(replyOdds(g, k))}</button>`)}</div>`}</section>`;
}

// 경영 파트너. 할 일 옆에는 급할 때만 한마디 하고, 전체 이야기는 장부 탭에 둔다
export function nudge(st) {
  const g = st.game; if (g.over) return ''; if (!g.month) return h`<div class="nudge">${pic(faceSvg('mori'))}<p>홍보 하나, 과제 하나만 고르고 <b>1개월차 실행</b>을 누르세요. 나머지는 제가 채워 뒀습니다.</p></div>`;
  const n = notes(g, st.plan)[0]; return n?.w >= 6 ? h`<div class="nudge">${pic(faceSvg('mori', 'worry'))}<p>${n.t} <b>${n.q}</b></p></div>` : '';
}
export function partnerCard(st) {
  const g = st.game; if (g.over) return '';
  return h`<section class="mori card"><div>${pic(faceSvg('mori'))}</div><div><p class="row"><b>모리</b><span class="tiny sub">경영 파트너. 사실과 질문만 드리고 결정은 사장님이 합니다</span></p>${notes(g, st.plan).map(n => h`<div class="nt"><p>${n.t}</p><p><b>${n.q}</b></p></div>`)}</div></section>`;
}

// 창업 성적표
export function reportCard(st) {
  const g = st.game, G = grades(g, st.log), s = styleOf(g), asked = (st.log || []).filter(x => x.asked).length, L = g.ledger, replies = L.filter(x => x.sns).length, m = mirror(st.me?.code, s);
  return h`<section class="card fun rep1"><div class="row between"><h2>창업 성적표</h2>${g.over ? h`<button class="pbtn" data-act="cardimg">이미지로 저장</button>` : ''}</div><div class="gr">${G.map(x => h`<div><b class="g${x.g}">${x.g}</b><div><h3>${x.k}</h3><p class="tiny">${x.t}</p></div></div>`)}</div></section>
  ${s ? h`<section class="card fun rep2"><h2>나는 어떻게 정하는 사장이었나</h2><div class="grid2"><div><p class="sty">${s.n < 3 ? '결정이 세 번 넘게 쌓이면 나옵니다' : s.name}</p>${s.n < 3 ? '' : h`<p>${s.line}${s.even ? ` ${josa(s.by[1].name, '과', '와')} 같은 횟수였습니다.` : ''} ${m}</p>`}<ul class="why"><li>${asked ? `사건 ${s.n}번 가운데 ${asked}번은 석 달 뒤를 비교해 보고 정했습니다.` : `사건 ${s.n}번을 모두 비교 없이 바로 정했습니다.`}</li><li>${replies ? `손님 댓글에 ${L.length}달 중 ${replies}번 답했습니다.` : '손님 댓글에는 한 번도 답하지 않았습니다.'}${voiceOf(g).steady ? ` 팔로워가 기억하는 이미지는 "${TONES[voiceOf(g).k][0]}"입니다.` : ''}</li></ul></div><div>${s.by.map(x => h`<div class="lean"><span>${x.name}</span><i>${Array.from({ length: Math.max(s.by[0].n, 1) }, (_, k) => h`<i class="${k < x.n ? 'on' : ''}"></i>`)}</i><b class="num">${x.n}</b></div>`)}</div></div></section>` : ''}
  ${swingCard(st)}`;
}
export function swingCard(st) {
  const sw = st.swing; if (!sw) return ''; const head = h`<h2>그때 다르게 골랐다면 ${tag('calc')}</h2>`;
  if (!sw.done) return h`<section class="card" id="swing">${head}<p class="sub" aria-live="polite">결정한 날로 돌아가 다른 선택을 해 보는 중입니다 (${sw.at}/${sw.all})</p><progress max="${sw.all}" value="${sw.at}"></progress></section>`;
  if (!sw.list.length) return ''; const { good: a, bad: b } = swingText(sw.list), num = v => h`<b class="${v >= 0 ? 'pos' : 'neg'}">${v >= 0 ? '+' : '-'}${won(Math.abs(v))}</b>`;
  return h`<section class="card" id="swing">${head}<p class="sub tiny">같은 달로 돌아가 다른 선택을 하고, 그 뒤 계획은 실제와 똑같이 따라가며 24번씩 돌린 평균입니다. 투자와 대출은 뺐고, 우연히 생길 만한 작은 차이는 '비슷함'으로 적었습니다.</p><div class="sw2">${a ? h`<div><h3>돈으로 보면 가장 잘 먹힌 결정</h3><p><b>${a.month}개월차, ${a.mine}</b></p><p>"${a.win.label}" 쪽을 골랐을 때보다 끝에 ${won(a.win.cash)} 더 남았습니다.</p></div>` : ''}${b ? h`<div><h3>돈으로 보면 가장 아쉬운 결정</h3><p><b>${b.month}개월차, ${b.mine}</b></p><p>"${josa(b.lose.label, '"을', '"를')} 골랐다면 ${won(-b.lose.cash)} 더 남았을 것으로 나옵니다.${b.lose.joy > 1 ? ` 대신 만족도는 지금이 ${Math.round(b.lose.joy)}점 높습니다. 그만한 값어치가 있었나요?` : ''}</p></div>` : ''}${a || b ? '' : h`<div><p>어느 결정도 끝 잔고를 크게 바꾸지 않았습니다. 사건보다 달마다의 계획이 결과를 만들었습니다.</p></div>`}</div>
  <details><summary>결정마다 비교 보기</summary><div class="scroll"><table class="swt"><thead><tr><th>달</th><th>내 선택</th><th>다른 선택</th><th>끝 잔고 차이</th><th>만족도 차이</th></tr></thead><tbody>${sw.list.flatMap(x => x.others.map((o, i) => h`<tr><td>${i ? '' : x.month}</td><td>${i ? '' : x.mine}</td><td>${o.label}</td><td>${o.sure ? num(o.cash) : h`<span class="sub">비슷함</span>`}</td><td>${o.joy >= 0 ? '+' : '-'}${Math.abs(o.joy).toFixed(1)}</td></tr>`))}</tbody></table></div><p class="tiny sub">+는 내 선택이 더 나았다는 뜻입니다.</p></details></section>`;
}
export const decisions = g => { const L = g.ledger.flatMap(x => [x.event, x.rescue].filter(Boolean).map(event => ({ month: x.month, event }))); return L.length ? h`<section class="card"><h2>내린 결정</h2><ul class="tl">${L.map(x => h`<li><b class="num">${x.month}개월</b><div><b>${x.event.title}</b><div>${x.event.choice}. <span class="sub">${x.event.result}</span></div>${x.event.diff ? diffs(x.event.diff, x.event.mods) : ''}</div></li>`)}</ul></section>` : ''; };

// 오래 가는 세 사람과의 사이
export function friends(g) {
  return h`<section class="card pals"><h2>주변 사람들</h2><div>${FRIENDS.map(id => { const v = g.bond?.[id] || 0; return h`<div>${pic(faceSvg(id, v <= -2 ? 'worry' : v >= 2 ? 'happy' : undefined))}<div><b>${CAST[id].name}</b><span>${roleOf(id, g)}</span><i class="tie" role="img" aria-label="사이 ${v} (-5에서 5)">${[-2, -1, 0, 1, 2].map(k => h`<i class="${(v <= -2 && k === -2) || (v === -1 && k === -1) || (v === 0 && k === 0) || (v === 1 && k === 1) || (v >= 2 && k === 2) ? 'on' : ''}"></i>`)}</i></div></div>`; })}</div><p class="tiny sub">내가 고른 대로 가까워지거나 멀어지고, 그에 따라 다른 사건이 찾아옵니다.</p></section>`;
}

import * as V from './screens.js';
import * as E from './engine.js';
import * as Api from './api.js';
import { MARKETS } from './markets.js';
import { PRESETS } from './sample.js';
import { h, won, keepNumbers } from './ui.js';
import { switchKind, rangeOf, TYPES } from './guide.js';
import * as A from './advice.js';
import * as Q from './quiz.js';
import { levelOf, rankOf } from './game.js';
import { shareText, shareUrl, drawReport, saveCard } from './share.js';
import { paintCards, keep, grown, standing } from './cards.js';
import { weigh } from './partner.js';
import { ownCash, mend } from './state.js';
import { snap, swings } from './report.js';
import { topCites } from './genrank.js';
import { sound, mute } from './sound.js';
import { root, urlOf, titleOf, entry, page } from './places.js';
import { say, act, floats, wake } from './life.js';
import { revenueSince } from './month.js';
import { VOICE } from './quips.js';
import { buzzOf, canBuzz } from './buzz.js';
import * as Notes from './notes.js';
import * as O from './order.js';

const $ = s => document.querySelector(s), copy = o => JSON.parse(JSON.stringify(o)), SAVE = 'launchlab.v1';
const st = { screen: 'home', key: false, editable: true, params: copy(MARKETS), cfg: null, signals: null, game: null, plan: null };
const dlg = $('#dlg');

function save() { try { localStorage.setItem(SAVE, JSON.stringify({ cfg: st.cfg, signals: st.signals, game: st.game, plan: st.plan, road: st.road, params: st.params, sigFor: st.sigFor, me: st.me, friend: st.friend, rival: st.rival, nick: st.nick, invite: st.invite, log: st.log, snaps: st.snaps, album: st.album, mute: st.mute, brief: st.brief, order: st.order })); } catch { /* 저장 공간이 없어도 계속 */ } }
function restore() { try { const d = JSON.parse(localStorage.getItem(SAVE)); if (d) Object.assign(st, Object.fromEntries(Object.entries(d).filter(([, v]) => v != null))); if (!st.params?.KR) st.params = copy(MARKETS); if (st.plan) st.plan.prices ||= {}; E.unstick(mend(st.game)); if (st.me && !Object.hasOwn(Q.CEO, st.me.code)) st.me = null; if (st.game?.over) st.album = keep(st.album, st); /* 끝난 직후 결과창을 닫지 않고 나갔어도 기록실에 남긴다 */ } catch { wipe(true); } }
// 저장된 내용이 깨져 화면을 그릴 수 없을 때. 먼저 하던 판만 비우고, 그래도 안 되면 모두 비운다
function wipe(all) { Object.assign(st, { screen: 'home', params: copy(MARKETS), cfg: null, signals: null, sigFor: null, game: null, plan: null, road: [], log: [], snaps: [] }, all ? { me: null, friend: null, rival: null, invite: null, album: null } : {}); if (all) localStorage.removeItem(SAVE); else save(); }
// 서버가 HTML에 넣어 둔 젠랭크 자료. 따로 받지 않으므로 첫 계산이 바로 나온다
function seats() { try { st.seats = O.seatsOf(JSON.parse($('#seats').textContent)); } catch { st.seats = []; } st.sheets = O.sheets(); }
function reslip() { // 적는 칸은 두고 계산서만 바꾼다. 달라진 것이 없으면 그대로 둔다
  const box = $('#slip'), t = String(V.slip(st)); save(); if (!box || t === reslip.last && box === reslip.box) return; Object.assign(reslip, { last: t, box });
  const f = box.contains(document.activeElement) ? document.activeElement.dataset.act : ''; box.innerHTML = t; if (f) box.querySelector(`[data-act="${f}"]`)?.focus({ preventScroll: true });
}
// 값을 적고 바로 단추를 누르면 칸을 벗어나는 순간(change)이 누르는 도중에 온다. 그때 다시 그리면 누르던 단추가 사라져 눌리지 않는다.
// 그래서 손을 뗀 뒤로 미루고, 그 사이 단추가 화면을 새로 그렸으면 하지 않는다
let held = false, drawn = 0; const waiting = [], flush = () => { held = false; for (const f of waiting.splice(0)) f(); };
function later(work) { const at = drawn, run = () => { if (at === drawn) work(); }; if (held) waiting.push(run); else setTimeout(run, 0); }
document.addEventListener('mousedown', () => { held = true; }, true); document.addEventListener('mouseup', () => setTimeout(flush, 0), true); addEventListener('blur', () => setTimeout(flush, 0));
function reorder() { clearTimeout(st.typing); V.solve(st); const f = $('#orderform'); if (!f) return; for (const e of f.querySelectorAll('[data-ord]')) e.value = st.order[e.dataset.ord]; $('#ordsum').textContent = V.orderSum(st.order); reslip(); } // 칸은 그대로 두고 값만 맞춘다
const toOrder = () => $('#order')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' });
function first() { try { if (st.game) V.play(st); draw(); } catch (e) { console.error(e); wipe(false); try { draw(); } catch { wipe(true); draw(); } toast('저장된 판을 읽지 못해 새로 시작합니다'); } }
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }

// 휴대폰의 뒤로 가기로 앞 화면(테스트에서는 앞 질문)에 돌아가게 한다
let shown = 'home';
function trail() { if (st.screen === shown) return; shown = st.screen; history.pushState({ s: st.screen }, '', urlOf(st.screen)); }
addEventListener('popstate', e => {
  if (e.state === null && readLink()) return draw();
  if (dlg.open && !dlg.querySelector('.choice')) dlg.close();
  if (st.screen === 'quiz' && st.quiz.i > 0) { st.quiz.i--; history.pushState({ s: 'quiz' }, '', urlOf('quiz')); return draw(); }
  const s = e.state?.s || 'home', can = { home: true, quiz: !!st.quiz, me: !!st.me, shopnew: !!st.draft, setup: !!st.cfg, research: !!st.signals && sameSig(), play: !!st.game, result: !!st.game?.ledger.length, compare: !!st.strats };
  st.screen = shown = can[s] ? s : 'home'; if (st.screen === 'research') advice(); draw();
});
function readLink() { // 친구가 보낸 링크
  const x = Q.unpack(location.hash); if (location.hash) history.replaceState({ s: 'home' }, '', root());
  if (!x) return false; st.invite = x.kind; if (x.kind === 'ceo') { st.friend = x; st.screen = shown = st.me ? 'me' : 'home'; } else { st.rival = x; st.screen = shown = 'home'; } save(); return true;
}
function notes() { // 첫 화면과 결과 화면에 창업 노트를 붙인다
  const el = $('[data-notes]'); if (!el) return; const res = el.dataset.notes === 'result';
  Notes.mount(el, { at: page, most: res ? 2 : 3, head: res ? '<h2>다음 판은 노트에서 시작해 볼까요?</h2>' : '<h2>나의 창업 노트</h2><p class="sub">저장한 시장 분석입니다. 새 측정이 나오면 그때와 달라진 값을 여기서 볼 수 있습니다.</p>',
    empty: res ? `<h2>다음 판은 데이터에서 시작해 볼까요?</h2><p>시장 탐정에서 같은 브랜드의 추천 비율이 크게 다른 질문을 찾아 노트에 저장해 두면, 그 시장으로 바로 새 사업을 열 수 있습니다.</p><p><a class="pbtn" href="${page('market')}">시장 탐정 열기</a></p>` : '' });
}
// 서버가 채운 부분(#spot)은 다시 받을 수 없으므로 본문을 갈기 전에 밖으로 옮겨 둔다. 본문을 통째로 바꾸는 곳은 모두 이 함수를 쓴다
function put(html) { const spot = $('#spot'), app = $('#app'); if (app.contains(spot)) app.after(spot); app.innerHTML = html; return spot; }
// 오래 걸리는 일. 그 사이 다른 화면으로 갔으면 진행 표시로 덮지 않고, 끝나도 끌고 오지 않는다
let trips = 0;
function job() { const at = ++trips, gone = () => at !== trips; return { gone, say: (m, v) => { if (!gone()) { put(V.loading(m, v)).hidden = true; } } }; }
function draw(keep) {
  drawn++; clearTimeout(st.typing);
  if (!keep) { trips++; trail(); }
  const y = scrollY, f = document.activeElement?.id; document.documentElement.style.setProperty('--now', `-${(performance.now() / 1000 % 3600).toFixed(2)}s`); // 새로 그려도 걷던 사람이 처음 자리로 튀지 않게
  $('#top').innerHTML = V.top(st); $('#foot').innerHTML = V.foot(st); $('#spot').hidden = st.screen !== 'home'; document.title = titleOf(st.screen);
  if (st.screen === 'play') tips();
  const spot = put(V[st.screen](st)); $('#slot')?.append(spot);
  if (st.screen === 'setup') outs();
  paintCards(st); wake(st); notes();
  if (keep) { scrollTo(0, y); if (f) document.getElementById(f)?.focus({ preventScroll: true }); } else { scrollTo(0, 0); $('#app').focus({ preventScroll: true }); }
}
// 운영 화면의 추천 계산. 같은 달에는 다시 계산하지 않는다
function tips() {
  const g = st.game, p = st.plan, id = st.sel && g.markets[st.sel] ? st.sel : g.cfg.home, at = `${g.seed}.${g.month}.${g.pending || ''}.${g.over ? 1 : 0}`;
  if (st.tips?.at !== at) { const live = !g.over && !g.pending; st.tips = { at, open: {}, projects: live ? A.projectChoices(g, p) : [], time: live && g.month ? A.timeAdvice(g, p) : null }; }
  if (g.markets[id].open) st.tips.fix = g.over ? [] : A.improve(g, p, id); else if (!g.over && !g.pending) st.tips.open[id] ||= A.openCheck(g, p, id);
}
const advKey = () => JSON.stringify([st.cfg, st.params, st.sigFor]);
function advice() { // 화면을 먼저 보여 주고 계산한다
  const key = advKey(); if (st.advFor === key && st.adv) return;
  st.adv = null; st.advFor = key;
  setTimeout(() => {
    if (st.advFor !== key) return;
    const a = A.advise(st.cfg, st.signals, st.params), show = () => { if (st.advFor === key) { st.adv = a; if (st.screen === 'research') draw(true); } }; show();
    setTimeout(() => { if (st.advFor !== key) return; a.tweaks = A.tweaks(st.cfg, st.signals, st.params, a); a.unlock = A.unlock(st.cfg, st.signals, st.params, a, a.tweaks); show(); }, 60);
  }, 60);
}
// 지금 설정의 분야와 나라로 읽어 둔 자료인가. 가볍게 시작한 판은 한국만 읽었으므로 새로 읽는다
function sameSig() { try { const [, k, home] = JSON.parse(st.sigFor.replace(/(true|false)$/, '')); return k === (st.cfg.product.category?.key ?? null) && home === st.cfg.home; } catch { return false; } }
function go(s) {
  if (s === 'research') { if (!sameSig()) return research(); advice(); }
  if (s === 'compare') return runCompare(); st.screen = s; draw(); if (s === 'result') review(); }
function open(html, big) { dlg.className = big ? 'big' : ''; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }

const sigKey = () => JSON.stringify([st.key && !!st.cfg.product.category, st.cfg.product.category?.key, st.cfg.home]);
function outs() {
  const c = st.cfg, o = { hours: `${c.founder.hours}시간`, batch: won(c.product.firstBatch * c.product.cost) };
  for (const k in o) { const e = $(`[data-out=${k}]`); if (e) e.textContent = o[k]; }
  document.querySelectorAll('[data-rv]').forEach(e => { e.textContent = V.rangeNote(c, e.dataset.rv); });
  document.querySelectorAll('.rng [data-act=fill]').forEach(b => b.setAttribute('aria-pressed', +b.dataset.v === b.dataset.id.split('.').reduce((a, k) => a[k], c)));
}
function setPath(o, path, v) { const k = path.split('.'); const last = k.pop(); k.reduce((a, x) => a[x], o)[last] = v; }

async function research(useReal = st.key) {
  const c = st.cfg;
  if (!c.brand.name.trim()) { toast('브랜드명을 적어 주세요'); $('[id="brand.name"]')?.focus(); return; }
  const want = sigKey() + useReal;
  if (st.sigFor !== want || !st.signals) {
    const { say, gone } = job(); say('준비하는 중', 0);
    try { const got = await Api.loadSignals(c, useReal, say); if (gone()) return; st.signals = got; st.sigFor = want; } catch (e) { if (gone()) return; put(V.failed(e.message, e.code, st.editable)); refresh(); return; }
  }
  st.strats = null; st.tab = c.home; st.screen = 'research'; advice(); save(); draw(); refresh();
}
function begin(strategy, quick, same) { // same: 지난 판과 같은 운과 가정값으로 시작
  const c = st.cfg, first = c.product.kind === 'goods' ? c.product.firstBatch * c.product.cost : 0; // 첫 생산비를 못 내면 문을 열기도 전에 끝난다
  if (first > c.founder.capital) { st.screen = 'setup'; draw(); toast(`첫 생산비 ${won(first)}이 자본금보다 많습니다. 첫 생산 수량을 줄여 주세요`); return $('[id="product.firstBatch"]')?.focus(); }
  st.cfg.quick = !!quick;
  // 다른 나라도 나중에 열 수 있게, 읽지 않은 시장은 엔진이 가정값으로 채운다
  st.game = E.newGame(st.cfg, st.signals, same ? same.seed : (Date.now() ^ (Math.random() * 1e9)) | 0, same?.params || st.params); if (same) Object.assign(st.game, { run: same.run, prev: same.prev });
  st.plan = strategy ? copy(strategy.plan) : E.defaultPlan(st.cfg); st.plan.open = []; st.plan.prices ||= {}; st.plan.project = null; st.plan.buzz = null; st.buzzTab = null; st.tips = null; st.view = 'todo'; st.log = []; st.snaps = []; st.swing = null; st.weigh = null; st.foe = null;
  st.road = st.advFor === advKey() && st.adv ? st.adv.order : [];
  st.sel = st.cfg.home; st.screen = 'play'; st.strats = null; save(); draw();
}
function mine() { // 지금까지의 계획을 처음부터 다시 돌릴 수 있는 규칙으로
  const g = st.game; if (!g || !g.month) return null;
  return { id: 'mine', name: '내 계획', note: `지금의 계획과 진출 시기를 처음부터 그대로 적용합니다.`, plan: { ...copy(st.plan), rest: false, open: [], project: null, buzz: null }, buzz: g.ledger.some(x => x.buzz), openAt: Object.fromEntries(Object.entries(g.markets).filter(([id, m]) => m.open && id !== g.cfg.home).map(([id, m]) => [id, m.openedAt])), reinvest: 0, projects: true };
}
function runCompare() {
  const cfg = st.game ? E.startCfg(st.game) : st.cfg, sig = st.game?.signals || st.signals, params = st.game?.params || st.params;
  const { say, gone } = job(); say('전략마다 24개월을 200번 돌리는 중', 0.5);
  setTimeout(() => {
    if (gone()) return;
    const m = mine(), adv = st.adv && JSON.stringify(st.adv.cfg) === JSON.stringify(cfg) ? [st.adv.strategy] : [], list = [...(m ? [m] : []), ...adv, ...E.strategies(cfg)], s0 = E.newGame(cfg, sig, 1, params);
    st.strats = list.map(x => ({ ...x, mc: E.monteCarlo(s0, x, 200) }));
    if (!list.some(x => x.id === st.a)) st.a = list[0].id;
    if (!list.some(x => x.id === st.b) || st.b === st.a) st.b = list.find(x => x.id !== st.a).id;
    st.screen = 'compare'; draw();
  }, 30);
}
function next() { (st.log ||= []).push({ plan: copy(st.plan) }); st.swing = null; st.game = E.step(st.game, st.plan); if (st.game.pending) (st.snaps ||= []).push(snap(st.game)); st.plan.open = []; st.plan.rest = false; st.plan.order = 0; st.plan.project = null; st.plan.buzz = null; }
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function after(was) { // 한 달을 보낸 뒤: 결과창 -> 사건 -> 가게로
  save(); st.tips = null; draw(true); const box = V.monthBox(st, was), m = box.m; st.was = was; st.last = m;
  sound(m.k === 'level' || m.k === 'done' ? 'level' : m.bad ? 'down' : m.special ? 'up' : 'coin');
  if (st.brief && !m.special) return settle();
  st.then = settle; open(box.html); dlg.querySelector('.pbtn').focus({ preventScroll: true });
}
function settle() {
  const g = st.game, e = E.eventOf(g); if (e) { sound('door'); st.then = null; return open(V.eventBox(st, e)); }
  if (g.over) { st.album = keep(st.album, st); save(); st.screen = 'result'; draw(); review(); return; }
  const top = $('.dash')?.getBoundingClientRect().top; if (top < 0) scrollBy({ top: top - 70, behavior: still() ? 'auto' : 'smooth' }); // 한 달이 지나면 가게가 보이게
  react();
}
function react() { // 결과창을 닫으면 가게 앞에서 숫자가 떠오르고 주인이 한마디 한다
  const g = st.game, x = g.ledger.at(-1), w = st.was, m = st.last; st.was = null; st.last = null; if (!w || !m || st.screen !== 'play') return; const f = (x.fans || 0) - w.fans, c = x.cash - w.cash, v = VOICE[st.me?.code] || VOICE.TGW;
  const rev = revenueSince(g, w.month); // 석 달을 넘겼으면 석 달 치
  floats([rev >= 1 && [`매출 +${won(rev)}`, true], Math.round(f) && [`팔로워 ${f > 0 ? '+' : '-'}${Math.round(Math.abs(f)).toLocaleString('ko-KR')}`, f > 0], Math.round(c) && [`현금 ${c > 0 ? '+' : '-'}${won(Math.abs(c))}`, c > 0]]);
  act(m.bad ? 'nap' : m.special ? 'dance' : 'jump'); if (m.special) setTimeout(() => st.screen === 'play' && !dlg.open && say(m.k === 'viral' ? v.viral : m.bad ? v.down : v.up), still() ? 0 : 1900);
}
// 성적표의 "그때 다르게 골랐다면". 화면을 막지 않게 결정 하나씩 나눠 계산한다
function review() {
  const g = st.game; if (!g?.over || st.swing || !st.snaps?.length || (st.log?.length || 0) < g.month) return; const job = st.swing = { at: 0, all: st.snaps.length, list: [], done: false };
  const show = () => { const e = $('#swing'); if (e && st.swing === job) e.outerHTML = V.swingCard(st); const m = job.done && st.swing === job && $('#missed'); if (m) m.outerHTML = V.chanceCard(st); }, one = () => { if (st.swing !== job) return; job.list.push(...swings(g, [st.snaps[job.at]], st.log)); job.at++; if (job.at >= job.all) job.done = true; show(); if (!job.done) setTimeout(one, 10); };
  draw(true); setTimeout(one, 60);
}
async function refresh(first) { if (st.demo) return; try { const s = await Api.status(first); const ch = s.key !== st.key; Object.assign(st, { key: s.key, editable: s.editable, quota: s.quota, demo: !!s.demo }); $('#top').innerHTML = V.top(st); return ch; } catch (e) { toast(e.message); } }

// 가볍게 시작하기: 추천값으로 채운 초안 -> 가게 열기
function draftOf(item, custom) {
  const [kind, type] = custom != null ? Q.guessKind(custom) : [item.kind, item.type];
  return { brand: Q.nameIdea(Math.random), item: item?.id || null, name: custom ?? item.name, line: item?.line || '', kind, type, look: item ? Q.ITEMS.indexOf(item) % 5 : 0, price: 1, tone: 'value', category: null };
}
function draft(item, custom) { st.draft = draftOf(item, custom); st.screen = 'shopnew'; draw(); findCat(); }
async function findCat() { // 제품 이름과 맞는 젠랭크 분야를 찾는다
  if (!st.key) return; const d = st.draft; st.cats4 = null;
  try { cats ||= Api.categories(); const L = Q.pickCats(d, await cats); if (st.draft !== d) return;
    const c = L.find(x => x.key === d.category?.key) || L[0]; st.cats4 = L; d.category = c ? { key: c.key, name: c.name } : null;
  } catch (e) { cats = null; st.cats4 = []; }
  if (st.screen === 'shopnew' && st.draft === d) draw(true);
}
function draftCfg() {
  const d = st.draft, t = TYPES[d.kind][d.type], c = Q.quickCfg({ id: d.item, kind: d.kind, type: d.type, name: d.name.trim() || t.eg, line: d.line }, { brand: d.brand.trim() || '내 가게', tone: d.tone, price: t.price[d.price], color: d.look, code: st.me?.code });
  c.product.category = d.category; if (d.order) { const o = d.order; Object.assign(c.product, { cost: o.cost, price: o.price, refPrice: o.ref, firstBatch: o.n }); c.ads = o.ads; } if (d.clue) c.clue = { slug: d.clue.slug, text: d.clue.text, how: d.how }; if (d.targets) c.targets = [...d.targets]; return c;
}
const firstOf = () => { const x = firstPlanOf(); if (Number.isFinite(st.cfg.ads)) x.plan.ads[st.cfg.home] = st.cfg.ads; return x; }; // 계산서에서 왔으면 그 광고비로
const firstPlanOf = () => ({ plan: Q.tactic(Q.firstPlan(E.defaultPlan(st.cfg), st.me?.code), st.cfg.clue?.how, st.cfg.home, topCites(st.signals[st.cfg.home]).map(t => t.type)) }); // 첫 달 계획: 내 유형, 그다음 시장 탐정에서 고른 전략
async function openShop() {
  const cfg = draftCfg(), real = st.key && !!cfg.product.category, { say, gone } = job(); let got;
  try { say('가게 자리를 알아보는 중', 0); got = await Api.loadSignals(cfg, real, say, real ? ['KR'] : undefined); } catch (e) { if (gone()) return; toast(e.message); got = await Api.loadSignals(cfg, false); }
  if (gone()) return; Object.assign(st, { cfg, signals: got, names: null }); // 다 불러온 뒤에 바꿔야 중간에 떠나도 하던 가게가 그대로다
  st.sigFor = real ? 'quick' : sigKey() + false; st.adv = null; st.road = []; begin(firstOf(), true); if (real) refresh();
}
const myBest = () => { const g = st.game, x = standing(g), k = rankOf(g.signals[g.cfg.home], g.markets[g.cfg.home].ai); return { n: st.nick, b: g.cfg.brand.name, i: g.cfg.item || undefined, c: Math.round(ownCash(g)), r: Math.round(g.ledger.reduce((a, x) => a + x.revenue, 0)), k: k && !k.out ? k.rank : undefined, m: g.month, l: levelOf(g.ledger, g.cfg.home).i, t: grown(g, st.me?.code), f: x.fans, j: x.joy, p: x.top ?? undefined }; };

const ACT = {
  quiz: () => { st.quiz = { i: 0, picks: [], likes: [], style: null }; st.screen = 'quiz'; draw(); },
  qback: () => { if (!st.quiz.i) { st.screen = st.me ? 'me' : 'home'; return draw(); } st.quiz.i--; draw(); },
  answer: d => { st.quiz.picks[st.quiz.i] = +d.id; st.quiz.i++; draw(); },
  like: d => { const L = st.quiz.likes, i = L.indexOf(d.id); if (i >= 0) L.splice(i, 1); else if (L.length < 3) L.push(d.id); else return toast('세 개까지 고를 수 있습니다'); draw(true); },
  likes: () => { st.quiz.i++; draw(); },
  style: d => { const q = st.quiz; st.me = { ...Q.scoreOf(q.picks), likes: q.likes, style: d.id }; st.page = 0; st.screen = 'me'; save(); draw(); },
  more: () => { st.page = (st.page || 0) + 1; draw(true); }, item: d => draft(Q.itemOf(d.id)), own: () => draft(null, ''),
  setprice: d => { st.order.price = O.fix('price', d.id); reorder(); }, setads: d => { st.order.ads = O.fix('ads', d.id); reorder(); },
  setn: d => { st.order.n = O.fix('n', d.id); reorder(); }, addn: d => { const n = st.order.n, k = +d.id; st.order.n = O.fix('n', k < 0 ? (n > 10 ? Math.ceil(n / 10) * 10 - 10 : n - 1) : n < 10 ? n + 1 : Math.floor(n / 10) * 10 + 10); reorder(); },
  letter: async () => { const { o, seat } = V.solve(st), t = O.letter(o, seat), ok = keepOrder(); try { await navigator.clipboard.writeText(t); toast(ok ? '글을 복사하고 계산서를 저장했습니다' : '글을 복사했습니다. 계산서는 이 브라우저에 저장하지 못했습니다'); } catch { open(h2p('공급처에 물어볼 글', t)); } },
  keeporder: () => { const old = st.sheets.at(-1), full = st.sheets.length === O.MOST; if (keepOrder()) toast(full && !st.sheets.some(x => O.idOf(x) === O.idOf(old)) ? `저장했습니다. ${O.MOST}개까지 보관해서 가장 오래된 ${old.name} 계산서는 지웠습니다` : `저장했습니다. ${O.said(O.sunday(O.today()))}에 새 측정이 나오면 다시 견줘 보세요`); else toast('이 브라우저에 저장하지 못했습니다. 비공개 창이거나 저장 공간이 없을 수 있습니다'); },
  droporder: d => { O.drop(d.id); st.sheets = O.sheets(); draw(true); toast('계산서를 지웠습니다'); },
  reorder: d => { const x = st.sheets.find(y => O.idOf(y) === d.id), t = O.track(x); st.order = O.mend({ ...x, n: t.next }, st.seats); save(); draw(true); toOrder(); },
  askpick: d => { const x = st.seats.find(y => y.slug === d.id); if (!x) return; st.order = O.fresh(x); save(); if (st.screen !== 'home') return go('home'); reorder(); toOrder(); },
  orderplay: async () => { const { o, seat } = V.solve(st), d = st.draft = draftOf(null, O.thing(seat.text)); Object.assign(d, { kind: 'goods', type: seat.type, category: { key: seat.key, name: seat.cat }, order: { ...o } }); const at = trips; if (st.key) await take(seat.slug); if (at !== trips) return; delete d.how; /* 광고비는 계산서에 적은 값으로 */ st.screen = 'shopnew'; draw(); findCat(); },
  noorder: () => { delete st.draft.order; if (st.draft.clue) st.draft.how = 'write'; draw(true); },
  unfriend: () => { st.friend = null; st.invite = null; save(); draw(); }, unrival: () => { st.rival = null; st.invite = null; save(); draw(true); },
  accept: () => { const i = Q.itemOf(st.rival.item); draft(i, i ? undefined : ''); },
  dice: () => { st.draft.brand = Q.nameIdea(Math.random); draw(true); }, look: d => { st.draft.look = +d.id; draw(true); }, dprice: d => { st.draft.price = +d.id; draw(true); }, dtone: d => { st.draft.tone = d.id; draw(true); }, how: d => { st.draft.how = d.id; draw(true); }, friend: () => open(V.friendBox(st)), dcat: d => { st.draft.category = { key: d.id, name: d.name }; draw(true); },
  detail: () => { st.cfg = draftCfg(); st.cfg.quick = false; st.names = null; save(); go('setup'); },
  buzztab: d => { st.buzzTab = d.id; draw(true); },
  buzz: d => { const p = st.plan.buzz; st.plan.buzz = p?.id === d.id && p.opt === d.opt ? null : { id: d.id, opt: d.opt, at: d.at }; save(); draw(true); },
  relief: d => { const p = st.plan; if (d.id === 'time') p.time.support = Math.min(80, p.time.support + 20); else if (d.id === 'cs') p.outsource.cs = true; else p.autoOrder = true; if (st.tips) st.tips.time = A.timeAdvice(st.game, p); save(); draw(true); toast({ time: '응대 시간을 늘렸습니다', cs: '이번 달부터 고객 응대를 맡깁니다', auto: '팔리는 만큼 자동으로 발주합니다' }[d.id]); },
  aim: d => { st.plan.focus = d.id.split('.'); st.plan.time.content = Math.max(st.plan.time.content, 40); save(); draw(true); toast('글 쓸 곳을 바꾸고 글쓰기 시간을 늘렸습니다'); },
  share: d => open(V.shareBox(st, d.id)),
  card: async d => { try { const r = await saveCard(d.id, d.fresh ? { me: st.me } : st); if (r === 'saved') toast('카드를 이미지로 저장했습니다'); } catch { toast('이미지를 만들지 못했습니다'); } },
  settings: () => open(V.settings(st)), assume: () => open(V.assume(st), true), close: () => dlg.close(),
  new: () => { st.cfg = copy(PRESETS[0].cfg); Object.assign(st.cfg.brand, { name: '', line: '' }); st.cfg.product.name = '내 제품'; st.names = null; go('setup'); $('[id="brand.name"]').focus(); },
  preset: d => { st.cfg = copy(PRESETS.find(p => p.id === d.id).cfg); st.names = null; go('setup'); },
  target: d => { const t = st.cfg.targets, i = t.indexOf(d.id); i < 0 ? t.push(d.id) : t.splice(i, 1); draw(true); },
  research: () => research(), usesample: () => research(false),
  tab: d => { st.tab = d.id; draw(true); $('#detail').scrollIntoView({ behavior: 'smooth' }); }, start: d => begin(d.id === 'advice' && st.adv ? st.adv.strategy : null),
  fill: d => { setPath(st.cfg, d.id, +d.v); save(); draw(true); },
  fillall: () => { const c = st.cfg; for (const p of ['product.price', 'product.refPrice', 'product.cost', ...(c.product.kind === 'goods' ? ['product.firstBatch'] : []), 'founder.capital', 'founder.living']) setPath(c, p, rangeOf(c, p)[1]); save(); draw(true); toast('가격, 원가, 수량, 자본금, 생활비를 보통 값으로 채웠습니다'); },
  prices: async () => { const key = st.cfg.product.category.key; st.pricing = true; draw(true); try { st.prices = { for: key, ...await Api.answerPrices(key, toast) }; } catch (e) { st.prices = { for: key, error: e.message }; } st.pricing = false; if (st.screen === 'setup') draw(true); },
  tweak: d => { const t = d.id === 'unlock' ? st.adv.unlock : st.adv.tweaks[+d.id]; for (const k in t.set) setPath(st.cfg, k, t.set[k]); advice(); save(); draw(true); toast(`${t.name}: 다시 계산합니다`); },
  project: d => { const p = st.plan.project; st.plan.project = p?.id === d.id && p.at === d.at ? null : { id: d.id, at: d.at }; save(); draw(true); },
  usetime: () => { st.plan.time = { ...st.tips.time.time }; st.tips.time = A.timeAdvice(st.game, st.plan); save(); draw(true); toast('추천 배분을 적용했습니다'); },
  useprice: d => { st.plan.prices[d.id] = +d.v; save(); draw(true); },
  fix: d => { const [i, j] = d.id.split('.'), t = st.tips.fix[i].tips[j]; Object.assign(st.plan, copy(t.act)); if (t.act.time) st.tips.time = A.timeAdvice(st.game, st.plan); save(); draw(true); toast(`${t.b}: 이번 달 계획에 넣었습니다`); },
  sel: d => { st.sel = d.id; if (d.jump) st.view = 'market'; draw(true); if (d.jump) $('#market').scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  open: d => { const o = st.plan.open, i = o.indexOf(d.id); i < 0 ? o.push(d.id) : o.splice(i, 1); if (i < 0 && !st.plan.ads[d.id]) st.plan.ads[d.id] = 200000; if (i < 0) st.plan.prices[d.id] ??= E.bestPrice(st.game.cfg, d.id, st.game.params); save(); draw(true); },
  survey: async d => { // 설정 때 고르지 않은 나라의 자료를 뒤늦게 읽는다
    const g = st.game; st.surveying = d.id; draw(true);
    try { const s = await Api.loadSignals({ ...g.cfg, home: d.id, targets: [] }, st.key, undefined, [d.id]); if (st.game.seed === g.seed) st.game.signals[d.id] = s[d.id]; } catch (e) { toast(e.message); }
    st.surveying = null; save(); draw(true);
  },
  focus: d => { const f = st.plan.focus, i = f.indexOf(d.id); if (i >= 0) f.splice(i, 1); else { f.push(d.id); if (f.length > 2) f.shift(); } save(); draw(true); },
  step: () => { const w = V.before(st.game); next(); after(w); },
  step3: () => { const w = V.before(st.game); for (let i = 0; i < 3 && !st.game.over && !st.game.pending; i++) next(); after(w); },
  view: d => { st.view = d.id; draw(true); const t = $('.tabs').getBoundingClientRect().top; if (t < 0) scrollBy({ top: t - 8 }); }, brag: () => { ACT.card({ id: 'news' }); }, mute: () => { st.mute = !st.mute; mute(st.mute); save(); $('#top').innerHTML = V.top(st); sound('pick'); toast(st.mute ? '효과음을 껐습니다' : '효과음을 켰습니다'); },
  same: () => { const p = st.log?.at(-1)?.plan; if (p?.buzz && canBuzz(st.game, { ...buzzOf(p.buzz), at: p.buzz.at })) st.plan.buzz = { ...p.buzz }; save(); draw(true); },
  brief: () => { st.brief = true; save(); toast('이제 특별한 달에만 결과창이 나옵니다'); dlg.close(); }, unbrief: () => { st.brief = false; save(); draw(true); toast('달마다 결과창을 보여 드립니다'); },
  event: () => open(V.eventBox(st, E.eventOf(st.game))),
  why: d => open(V.whyBox(st, d.id)),
  weigh: () => { st.weigh = { at: st.game.month, ...weigh(st.game, st.plan) }; const l = st.log?.at(-1); if (l) l.asked = true; save(); const y = dlg.scrollTop; open(V.eventBox(st, E.eventOf(st.game))); dlg.scrollTop = y; },
  reply: d => { st.game = E.applyReply(st.game, d.id); save(); if (st.game.over) return settle(); draw(true); sound('coin'); },
  toward: d => $(`#${d.id}`)?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }),
  cardimg: async () => { try { if (await drawReport(st) === 'saved') toast('성적표를 이미지로 저장했습니다'); } catch { toast('이미지를 만들지 못했습니다'); } },
  choose: d => { st.game = E.applyEvent(st.game, +d.id); st.weigh = null; save(); st.tips = null; draw(true); st.then = settle; const x = st.game.ledger.at(-1), bad = Object.entries(x[x.now].diff || {}).some(([k, v]) => ['joy', 'trust', 'energy'].includes(k) && v < -8); sound(bad ? 'down' : 'up'); open(V.outcome(st)); dlg.scrollTop = 0; },
  retry: () => { const g = st.game, q = g.cfg.quick; st.cfg = E.startCfg(g); st.signals = copy(g.signals); begin(q ? firstOf() : null, q, { seed: g.seed, params: copy(g.params), run: (g.run || 0) + 1, prev: V.brief(g) }); toast('지난 판과 같은 조건으로 시작합니다'); },
  noland: () => { delete st.draft.targets; draw(true); },
  again: () => { const q = st.game.cfg.quick; st.cfg = E.startCfg(st.game); st.signals = copy(st.game.signals); begin(q ? firstOf() : null, q); },
  adopt: d => { const s = st.strats.find(x => x.id === d.id); if (st.game) { st.cfg = E.startCfg(st.game); st.signals = copy(st.game.signals); } begin(s); if (st.screen === 'play') toast(`"${s.name}" 계획으로 시작합니다`); },
  delkey: async () => { try { await Api.saveKey(''); await refresh(); dlg.close(); draw(true); toast('저장된 키를 지웠습니다'); } catch (e) { toast(e.message); } },
  resetasm: () => { st.params = copy(MARKETS); save(); open(V.assume(st), true); },
  category: d => { st.cfg.product.category = { key: d.id, name: d.name }; save(); draw(true); },
  copy: async () => {
    const g = st.game, L = g.ledger, t = [`[Launch Lab] ${g.cfg.brand.name} ${g.month}개월 시뮬레이션`, `시작 ${won(g.cfg.founder.capital)} → 잔고 ${won(Math.max(0, g.cash))}, 총매출 ${won(L.reduce((a, x) => a + x.revenue, 0))}`, ...V.diagnose(g).map(x => `- ${x[0]}`), '시장 데이터 출처: GenRank.com / 매출과 난이도는 Launch Lab 계산값'].join('\n');
    try { await navigator.clipboard.writeText(t); toast('결과를 복사했습니다'); } catch { toast('복사하지 못했습니다'); }
  },
  namecheck: async () => {
    const name = st.cfg.brand.name.trim(), hits = []; if (!name) return toast('브랜드명을 먼저 적어 주세요'); st.checking = true; draw(true);
    try {
      let same = false;
      for (const [id, m] of Object.entries(MARKETS)) if (m.index) for (const e of await Api.findBrand(name, m.index)) if (['exact', 'name', 'alias', 'sound'].includes(e.match?.kind)) {
        const eq = [e.name, ...(e.aliases || [])].some(x => String(x).toLowerCase().replace(/\s/g, '') === name.toLowerCase().replace(/\s/g, '')); same ||= eq; hits.push({ name: e.name, market: id });
      }
      if (st.cfg.brand.name.trim() !== name) { st.checking = false; return st.screen === 'research' && draw(true); } // 그 사이 이름을 고쳤으면 옛 이름의 결과를 붙이지 않는다
      st.cfg.brand.collision = same; st.names = { for: st.cfg.brand.name, hits: hits.slice(0, 8) };
    } catch (e) { st.names = { for: st.cfg.brand.name, error: e.message, hits: [] }; }
    st.checking = false; save(); if (st.screen === 'research') draw(true);
  },
};

function keepOrder() { const s = V.solve(st), ok = O.keep(s.o, s.seat, s.a); st.sheets = O.sheets(); const b = $('#orders'), html = V.book(st); if (ok) { if (b) b.outerHTML = html; else $('#order').insertAdjacentHTML('beforebegin', html); } return ok; }
const h2p = (t, body) => V.letterBox(t, body);
const QUIET = new Set(['step', 'step3', 'choose', 'reply', 'mute']); // 결과에 따라 따로 소리가 난다
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-go]'); if (!b || b.disabled) return;
  if (!QUIET.has(b.dataset.act)) sound({ project: 'pick', buzz: 'pick', answer: 'pick', like: 'pick', card: 'snap', brag: 'snap', cardimg: 'snap' }[b.dataset.act] || 'tap');
  if (b.dataset.go) return go(b.dataset.go);
  if (b.closest('form') || b.matches('a')) e.preventDefault();
  ACT[b.dataset.act]?.(b.dataset);
});
dlg.addEventListener('close', () => { const f = st.then; st.then = null; f?.(); if (st.screen === 'setup') draw(true); else if (st.screen === 'research' && st.advFor !== advKey()) { advice(); draw(true); } }); // 가정값을 고쳤으면 다시 계산한다
dlg.addEventListener('cancel', e => { if (dlg.querySelector('.choice')) e.preventDefault(); });
let cats;
document.addEventListener('input', async e => {
  const t = e.target, d = t.dataset;
  if (d.cfg || t.name && t.closest('#setup')) {
    const path = d.cfg || t.name, num = ['number', 'range'].includes(t.type);
    if (path === 'product.kind' || path === 'product.type') { const back = switchKind(st.cfg, path === 'product.kind' ? t.value : st.cfg.product.kind, path === 'product.type' ? t.value : st.cfg.drafts?.last?.[t.value]); (st.cfg.drafts.last ||= {})[st.cfg.product.kind] = st.cfg.product.type; save(); draw(true); return toast(back ? '전에 적어 둔 값으로 되돌렸습니다' : '가격과 원가를 이 종류의 추천값으로 바꿨습니다'); }
    setPath(st.cfg, path, path === 'product.quality' ? +t.value : num ? Math.max(0, +t.value || 0) : t.value);
    if (path === 'brand.name') { delete st.cfg.brand.collision; st.names = null; }
    if (path === 'home') st.cfg.targets = st.cfg.targets.filter(x => x !== t.value);
    if (path === 'home') return draw(true);
    outs(); $('#econ').innerHTML = V.econ(st);
  } else if (d.plan) {
    setPath(st.plan, d.plan, t.type === 'checkbox' ? t.checked : d.plan === 'cover' ? +t.value : t.type === 'select-one' ? t.value : Math.max(0, +t.value || 0));
    if (d.plan === 'autoOrder') { save(); return draw(true); }
    const o = V.planOut(st); document.querySelectorAll('[data-pout]').forEach(x => { x.textContent = o[x.dataset.pout]; });
  } else if (d.ord) {
    if (d.ord === 'ask') { st.order = O.fresh(st.seats.find(x => x.slug === t.value)); return reorder(); }
    if (t.value === '') return; st.order[d.ord] = O.fix(d.ord, t.value); clearTimeout(st.typing); st.typing = setTimeout(reslip, 120);
  } else if (d.draft) {
    if (d.draft === 'type') { [st.draft.kind, st.draft.type] = t.value.split('.'); draw(true); return findCat(); }
    st.draft[d.draft] = t.value; $('#prev').innerHTML = V.preview(st);
  } else if (d.asm) { if (t.value !== '' && +t.value >= 0) setPath(st.params, d.asm, +t.value); } else if (d.cmp) {
    const other = d.cmp === 'a' ? 'b' : 'a'; if (st[other] === t.value) st[other] = st[d.cmp]; st[d.cmp] = t.value; draw(true);
  } else if (t.id === 'cat') {
    const box = $('#catlist'), q = t.value.trim().toLowerCase(); if (!q) { box.innerHTML = ''; return; }
    try { cats ||= Api.categories(); const all = await cats; if (t.value.trim().toLowerCase() !== q) return;
      const hit = all.filter(c => c.brands > 0 && `${c.name_ko} ${c.name_en} ${c.key}`.toLowerCase().includes(q)).sort((a, b) => b.level - a.level || b.brands - a.brands).slice(0, 30);
      box.innerHTML = hit.length ? h`<div class="pick">${hit.map(c => h`<button type="button" data-act="category" data-id="${c.key}" data-name="${c.name_ko}">${c.name_ko}<small>브랜드 ${c.brands}개${c.leaders?.length ? `, 1위 ${c.leaders[0].name}` : ''}</small></button>`)}</div>` : '<p class="hint">맞는 분야가 없습니다. 다른 말로 찾아 보세요.</p>';
    } catch (err) { cats = null; box.innerHTML = h`<p class="err">${err.message}</p>`; }
  }
});
document.addEventListener('toggle', e => { const d = e.target.dataset || {}; if (d.fold) (st.folds ||= {})[d.fold] = e.target.open; if (d.keep) st[d.keep] = e.target.open; }, true);
document.addEventListener('change', e => { if (e.target.dataset.ord && e.target.dataset.ord !== 'ask') { e.target.value = st.order[e.target.dataset.ord]; clearTimeout(st.typing); $('#ordsum').textContent = V.orderSum(st.order); return later(reslip); }
  if (e.target.id === 'd-name' && !st.draft.item) { const [k, y] = Q.guessKind(e.target.value); Object.assign(st.draft, { kind: k, type: y }); return later(() => { draw(true); findCat(); }); }
  if (e.target.dataset.plan?.startsWith('time.')) { st.tips.time = st.game.month ? A.timeAdvice(st.game, st.plan) : null; $('#timebox').innerHTML = V.timeBox(st); }
  if (e.target.dataset.foe != null) { st.foe = e.target.value; return draw(true); }
  if (e.target.dataset.plan?.startsWith('prices.')) { save(); return later(() => draw(true)); } if (e.target.dataset.plan || e.target.dataset.cfg || e.target.dataset.asm || e.target.closest('#setup')) save(); });
document.addEventListener('submit', async e => {
  e.preventDefault(); const id = e.target.id;
  if (id === 'orderform') { document.activeElement?.blur(); return $('#slip').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'nearest' }); }
  if (e.target.classList.contains('soldf')) { const f = e.target, v = f.elements.sold.value; if (v === '') { toast('팔린 수를 적어 주세요'); return f.elements.sold.focus(); } const x = st.sheets.find(y => O.idOf(y) === f.dataset.id), ok = O.mark(f.dataset.id, v, f.elements.from.value); st.sheets = O.sheets(); draw(true); return toast(!ok ? '이 브라우저에 저장하지 못했습니다' : x && +v > x.n ? `주문한 ${x.n}개까지만 적었습니다` : '적었습니다'); }
  if (id === 'ownform') { const v = $('#ownname').value.trim(); return v ? draft(null, v) : toast('출시할 제품 이름을 적어 주세요'); }
  if (id === 'shopform') { if (!st.draft.name.trim()) { toast('첫 제품 이름을 적어 주세요'); return $('#d-name').focus(); } return openShop(); }
  if (id === 'shareform') {
    st.nick = $('#nick').value.trim().slice(0, 10); save(); const kind = e.target.dataset.id, url = shareUrl(kind, kind === 'ceo' ? { n: st.nick, t: st.me.code, s: st.me.stats } : myBest()), text = shareText(kind, st);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: '나도 CEO 재질일까?', text, url }); return dlg.close(); } catch (err) { if (err.name === 'AbortError') return; /* 보내기를 닫은 경우. 공유 창이 막힌 앱에서는 아래에서 복사한다 */ } }
    try { await navigator.clipboard.writeText(`${text}\n${url}`); toast('링크를 복사했습니다. 친구에게 붙여 넣으세요'); dlg.close(); } catch { $('#sharemsg').textContent = url; } return;
  }
  if (id !== 'keyform') return;
  const i = $('#key'), m = $('#keymsg'), b = e.target.querySelector('.go'); if (!i.value.trim()) { m.className = 'err'; m.textContent = '키를 넣어 주세요.'; return i.focus(); } /* 빈칸을 보내면 저장된 키가 지워진다 */ m.className = ''; m.textContent = '젠랭크에 확인하는 중'; b.disabled = true;
  try {
    const r = await Api.saveKey(i.value);
    i.value = ''; cats = null; st.sigFor = null; await refresh(); dlg.close(); draw(true); if (st.screen === 'shopnew') findCat(); toast(r.saved ? '젠랭크에 연결했습니다' : '연결했습니다. 서버를 끄면 키를 다시 넣어야 합니다');
  } catch (err) { m.className = 'err'; m.textContent = err.message; b.disabled = false; }
});

matchMedia('(max-width:980px)').addEventListener('change', () => { if (st.screen === 'play') draw(true); });
keepNumbers(document.body); restore(); seats(); mute(st.mute); const at = entry(), cat = new URLSearchParams(location.search).get('cat'), ask = new URLSearchParams(location.search).get('ask'), to = new URLSearchParams(location.search).get('to'); if (!readLink()) arrive(at, cat); if (!at && ask && st.seats.some(x => x.slug === ask)) st.order = O.fresh(st.seats.find(x => x.slug === ask)); history.replaceState({ s: st.screen }, '', urlOf(st.screen)); await refresh(true); if (st.draft && cat && ['US', 'JP'].includes(to)) st.draft.targets = [to]; Notes.listen(notes, toast); if (st.draft && ask) await take(ask); first(); if (st.draft) findCat();
async function take(slug) { // 시장 탐정에서 고른 질문. 못 읽어도 가게는 열 수 있다
  try { const r = await fetch(`/clue/${encodeURIComponent(slug)}.json`), c = r.ok ? await r.json() : null, d = st.draft; if (!c || c.key !== d.category?.key) return;
    const name = Q.askName(c.text); Object.assign(d, { clue: c, how: 'write' }, name ? { item: null, name, line: '' } : {});
  } catch { /* 발견 없이 연다 */ }
}
// /test, /simulation 으로 바로 들어왔을 때 열 화면. cat: 분야 페이지에서 고른 젠랭크 분야
function arrive(at, cat) {
  if (at === 'test') { st.quiz = { i: 0, picks: [], likes: [], style: null }; st.screen = 'quiz'; }
  else if (at === 'simulation') {
    const it = cat && (Q.ITEMS.find(x => x.cats[0] === cat) || Q.ITEMS.find(x => x.cats.includes(cat)));
    if (it) { st.draft = draftOf(it); st.draft.category = { key: cat, name: '' }; st.screen = 'shopnew'; }
    else if (st.game) st.screen = st.game.over && st.game.ledger.length ? 'result' : 'play';
    else if (st.me) st.screen = 'me'; else if (st.cfg) st.screen = 'setup'; else { st.draft = draftOf(null, ''); st.screen = 'shopnew'; }
  }
  shown = st.screen;
}
addEventListener('hashchange', () => { if (readLink()) draw(); });

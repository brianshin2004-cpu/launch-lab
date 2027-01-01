import * as V from './screens.js';
import * as E from './engine.js';
import * as Api from './api.js';
import { MARKETS } from './markets.js';
import { PRESETS } from './sample.js';
import { h, won, int, keepNumbers } from './ui.js';
import { switchKind, rangeOf, TYPES } from './guide.js';
import * as A from './advice.js';
import * as Q from './quiz.js';
import { levelOf, rankOf } from './game.js';
import { shareText, shareUrl, drawReport, saveCard, saveAs } from './share.js';
import { paintCards, keep, grown, standing } from './cards.js';
import { weigh } from './partner.js';
import { ownCash, mend } from './state.js';
import { snap, swings } from './report.js';
import { topCites } from './genrank.js';
import { sound, mute } from './sound.js';
import { root, urlOf, titleOf, entry, page, keepDemo } from './places.js';
import { say, act, floats, wake } from './life.js';
import { revenueSince } from './month.js';
import { VOICE } from './quips.js';
import { buzzOf, canBuzz } from './buzz.js';
import * as Notes from './notes.js';
import * as O from './order.js';
import { check, lack, askback, sample, haggle } from './check.js';
import * as F from './future.js';
import { turn } from './ceo.js';
import { tourAt, spent } from './tour.js';
import { ways, asksOf } from './scout.js';
import { wipeAll, freshGame } from './reset.js';
import * as B from './bury.js';
import * as P from './pile.js';
import * as Room from './room.js';
import * as Pour from './pour.js';
import * as Tilt from './tilt.js';

// 시연 영상처럼 똑같이 되풀이해야 할 때: 주소 뒤에 ?demo 를 붙이면 상품, 주문, 시드가 고정된다 (docs/demo.md)
export const DEMO = { seed: 2028, ask: 'food-snacks-best-office-snack', order: { n: 60, ads: 0 } };
const $ = s => document.querySelector(s), copy = o => JSON.parse(JSON.stringify(o)), SAVE = 'launchlab.v1';
const st = { screen: 'home', key: false, editable: true, params: copy(MARKETS), cfg: null, signals: null, game: null, plan: null };
const dlg = $('#dlg');

function save() { try { localStorage.setItem(SAVE, JSON.stringify({ cfg: st.cfg, signals: st.signals, game: st.game, plan: st.plan, road: st.road, params: st.params, sigFor: st.sigFor, me: st.me, friend: st.friend, rival: st.rival, nick: st.nick, invite: st.invite, gift: st.gift, log: st.log, snaps: st.snaps, album: st.album, mute: st.mute, brief: st.brief, order: st.fix ? st.mineOrder : st.order, last: st.last, since: st.since, bought: st.bought, had: st.had, cap: st.cap, post: st.post, played: st.played, tour: st.tour, hints: st.hints, fork: st.fork, returned: st.returned, poll: st.poll })); } catch { /* 저장 공간이 없어도 계속 */ } }
function restore() { try { const d = JSON.parse(localStorage.getItem(SAVE)); if (d) Object.assign(st, Object.fromEntries(Object.entries(d).filter(([, v]) => v != null))); if (!st.params?.KR) st.params = copy(MARKETS); if (st.plan) st.plan.prices ||= {}; E.unstick(mend(st.game)); if (st.game && !['cash', 'month', 'energy', 'quality', 'stock'].every(k => Number.isFinite(st.game[k]))) wipe(); /* 숫자가 망가진 판은 이어 갈 수 없다 */ if (st.me && !Object.hasOwn(Q.CEO, st.me.code)) st.me = null; if (st.game?.over) st.album = keep(st.album, st); /* 끝난 직후 결과창을 닫지 않고 나갔어도 기록실에 남긴다 */ } catch { wipe(true); } }
// 저장된 내용이 깨져 화면을 그릴 수 없을 때. 먼저 하던 판만 비우고, 그래도 안 되면 모두 비운다
function wipe(all) { Object.assign(st, { screen: 'home', params: copy(MARKETS), cfg: null, signals: null, sigFor: null, game: null, plan: null, road: [], log: [], snaps: [], fork: null }, all ? { me: null, friend: null, rival: null, invite: null, gift: null, album: null } : {}); if (all) try { localStorage.removeItem(SAVE); } catch { /* 저장을 막아 둔 브라우저 */ } else save(); }
// 서버가 HTML에 넣어 둔 젠랭크 자료. 따로 받지 않으므로 첫 계산이 바로 나온다
function seats() { try { st.seats = O.seatsOf(JSON.parse($('#seats').textContent)); } catch { st.seats = []; } if (st.seats.length) st.order = O.mend(st.order, st.seats); /* 첫 그림을 그리기 전에 값을 고쳐도 받을 수 있게 */ st.sheets = O.sheets(); st.came = st.sheets.map(O.idOf); st.mail = F.mails(); }
function visited() { /* 지난번에 본 물건에 새 측정이 나왔으면 다음 측정이 나올 때까지 맨 위에 알린다. 이름과 횟수만 이 브라우저에 남는다 */ const p = st.last, x = p && st.seats.find(s => s.slug === p.ask), was = st.since && st.seats.find(s => s.slug === st.since.ask); if (x && x.week > p.week) st.since = { ...p, to: x.week }; else if (!was || st.since.to !== was.week) st.since = null; }
const keepLast = () => { if (st.screen === 'home' && !st.fix && st.seats?.length) try { st.last = V.mark(st); } catch { /* 계산할 수 없으면 남기지 않는다 */ } };
function swap(id, view) { // 달라진 칸만 다시 그리고, 누르던 단추에 초점을 돌려준다
  const box = $(id); if (!box) return; const t = String(view(st)), old = swap[id]; if (old && old.t === t && old.box === box) return; swap[id] = { t, box };
  const f = box.contains(document.activeElement) ? document.activeElement.dataset.act : ''; box.innerHTML = t; if (f) box.querySelector(`[data-act="${f}"]`)?.focus({ preventScroll: true });
}
const heaped = () => { const p = V.plan(st); if (p) P.change('eve', p.m.left, p.seat, O.thing(p.seat.text)); }; // 첫 화면의 더미도 지금 수량으로
function reslip() { // 적는 칸은 두고 답만 바꾼다
  const sum = $('#ordsum'); if (sum && V.solve(st)) sum.textContent = V.orderSum(st);
  swap('#quick', V.quick); swap('#seen', V.seen); swap('#below', V.below); swap('#wait', V.wait); swap('#said', V.reply); keepLast(); save(); repost(); reagain(); swap('#heard', V.heard); swap('#slip', V.slip); swap('#fact-h', V.factHead); heaped(); B.sync();
}
const stage = n => { const e = $('#order'); st.at = Math.max(st.at || 0, +e?.dataset.at || 0, n); if (e) e.dataset.at = st.at; }; // 첫 화면의 장면은 누른 만큼만 나온다: 0 오늘 밤, 1 2년 뒤, 2 답장과 계산서
const paper = on => { st.slipo = on; const e = $('#slipf'); if (e) e.open = on; }, replied = () => { if (+$('#order')?.dataset.at < 2) paper(false); stage(2); }; // 답장을 끝낸 사람에게는 계산서를 접어 둔다. 계산서부터 보려는 사람에게는 펼쳐 둔다
const show = (id, focus = id) => { $(id)?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); $(focus)?.focus({ preventScroll: true }); };
// ---- 미래 우체국 (post.js). 계산은 모두 이 브라우저에서 하고 서버나 젠랭크를 부르지 않는다
function repost(at) { // 우체국만 다시 그린다. at: 그린 다음 보여 줄 곳
  const box = $('#post'); if (!box || st.screen !== 'home') return; const t = String(V.post(st)), f = box.contains(document.activeElement) ? document.activeElement : null, id = f?.id, act = f?.dataset.act;
  if (t !== repost.last || box !== repost.box) { box.outerHTML = t; Object.assign(repost, { last: t, box: $('#post') }); if (!at) (id ? document.getElementById(id) : act ? $(`#post [data-act="${act}"]`) : null)?.focus({ preventScroll: true }); }
  if (at) { const e = $(at); if (e) { e.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: e.offsetHeight > innerHeight * .8 ? 'start' : 'nearest' }); (e.tabIndex < 0 ? e : e.querySelector('button'))?.focus({ preventScroll: true }); } }
}
function reagain(to) { // 다시 물으면(again.js)만 다시 그린다
  const box = $('#again'); if (!box || st.screen !== 'home') return; const t = String(V.again(st)); if (t === reagain.last && box === reagain.box) return; box.outerHTML = t; Object.assign(reagain, { last: t, box: $('#again') }); if (to) $(`#again [data-act="${to}"]`)?.focus({ preventScroll: true });
}
function living(work, at) { // 24개월을 백 번씩 사는 동안 단추를 잠그고, 그 사이 다른 화면으로 갔으면 결과만 남긴다
  if (st.busy) return; st.busy = true; st.posterr = null; repost();
  setTimeout(() => { try { work(); } catch (e) { console.error(e); st.posterr = '계산 도중에 멈췄습니다. 값을 확인하고 다시 눌러 주세요.'; } st.busy = false; save(); repost(st.posterr ? '#post' : at); }, 30);
}
function mail(extra = {}) { // 지금 계산서로 편지 한 통
  const w = V.where(st), a = w.a, r = F.send(w.o, w.seat, { cap: w.cap, code: a?.code || st.me?.code || 'TCW', params: st.params, best: V.goalOf(st, V.solve(st)), ...extra }); st.mail = F.post(r, undefined, st.mail); if (st.mail.find(x => x.id === r.id)?.loose) toast('이 브라우저에 저장하지 못해 창을 닫으면 편지가 사라집니다'); return r;
}
function compareWith(a) { const r = mail({ k: a.k, from: a.id }); st.post = { a: a.id, b: r.id, view: 'two' }; }
function ink(box) { // 한 글자씩 적히는 효과. 글은 처음부터 자리를 잡고 있고 색만 나타난다. 길어도 1.5초
  if (!box || still()) return; const ps = [...box.querySelectorAll('p')], all = ps.map(p => p.textContent), n = all.reduce((x, t) => x + t.length, 0), b = box.parentNode.querySelector('.skip'), t0 = performance.now(); b.hidden = false;
  const end = () => { ps.forEach((p, i) => { p.textContent = all[i]; }); b.hidden = true; ink.end = null; }, tick = () => { if (ink.end !== end) return; if (!box.isConnected) { ink.end = null; return; } let left = Math.floor((performance.now() - t0) / 1400 * n); if (left >= n) return end(); ps.forEach((p, i) => { const k = Math.max(0, Math.min(all[i].length, left)); left -= all[i].length; const off = document.createElement('span'); off.className = 'off'; off.textContent = all[i].slice(k); p.replaceChildren(all[i].slice(0, k), off); }); requestAnimationFrame(tick); };
  ink.end?.(); ink.end = end; tick();
}
// 값을 적고 바로 단추를 누르면 칸을 벗어나는 순간(change)이 누르는 도중에 온다. 그때 다시 그리면 누르던 단추가 사라져 눌리지 않는다.
// 그래서 손을 뗀 뒤로 미루고, 그 사이 단추가 화면을 새로 그렸으면 하지 않는다
let held = false, drawn = 0; const waiting = [], flush = () => { held = false; for (const f of waiting.splice(0)) f(); };
function later(work) { const at = drawn, run = () => { if (at === drawn) work(); }; if (held) waiting.push(run); else setTimeout(run, 0); }
document.addEventListener('mousedown', () => { held = true; }, true); document.addEventListener('mouseup', () => setTimeout(flush, 0), true); addEventListener('blur', () => setTimeout(flush, 0));
function reorder() { clearTimeout(st.typing); V.solve(st); const f = $('#orderform'); if (!f) return; for (const e of f.querySelectorAll('[data-ord]')) e.value = st.order[e.dataset.ord]; $('#ordsum').textContent = V.orderSum(st); reslip(); } // 칸은 그대로 두고 값만 맞춘다
// 재고에 파묻히기(bury.js). gift: 친구가 떠넘긴 주문. 없으면 지금 계산서이고, 띠에서 수량을 바꾸면 계산서도 바뀐다
function drown(gift, done) {
  const first = gift?.order.n;
  const now = () => { const p = V.plan(gift ? { seats: st.seats, order: gift.order } : st), had = st.had?.[p.seat.slug]; return { n: p.o.n, left: p.m.left, soon: p.m.soon, best: p.a.loss ? 0 : p.goal, seat: p.seat, needs: p.seat.needs?.filter(x => gift || !Array.isArray(had) || !had.includes(x[0])), from: gift?.from, first }; }, target = () => $('#below [data-act="waitup"]');
  $('#order')?.scrollIntoView({ block: 'start' }); const low = (target()?.getBoundingClientRect().bottom || 0) + 24 - innerHeight; if (low > 0) scrollBy(0, low); // 깔고 앉을 단추가 화면 안에 있게
  if (history.state?.b !== 1) { history.scrollRestoration = 'manual'; history.pushState({ s: st.screen, b: 1 }, ''); } // 뒤로 가기를 누르면 사이트를 나가지 않고 더미만 치운다
  B.bury({ now, target, done: () => { if (history.state?.b === 1) { hop = true; history.back(); } done(); }, still: still(), title: () => titleOf(st.screen), set: n => { if (gift) { gift.order.n = O.fix('n', n); return B.sync(); } st.order.n = O.fix('n', n); reorder(); },
    give: () => { const p = now(); st.load = { order: { ...gift.order }, left: p.left, name: O.thing(p.seat.text), was: first }; open(V.shareBox(st, 'bury')); }, /* 친구가 고친 수량을 되돌려 보낸다 */ flow: () => { if (Tilt.locked()) Tilt.ask(); B.shut(); setTimeout(pouring, 60); /* 더미를 치운 기록이 먼저 되돌아가게 */ }, pass: () => { const p = now(); st.load = { order: gift ? gift.order : { ...st.order }, left: p.left, name: O.thing(p.seat.text) }; open(V.shareBox(st, 'bury')); } });
}
// 친구 폰에 쏟기(pour.js). 뒤로 가기를 누르면 사이트를 나가지 않고 이 화면만 닫는다
const pouredOut = quiet => { if (quiet !== true && history.state?.b === 1) { hop = true; history.back(); } }, layer = () => { if (history.state?.b !== 1) { history.scrollRestoration = 'manual'; history.pushState({ s: st.screen, b: 1 }, ''); } };
function pouring() {
  const p = V.plan(st); if (!p?.m.left || Pour.open()) return; if (Tilt.locked()) Tilt.ask(); layer();
  Pour.host({ p, still: still(), done: pouredOut, keep: x => { if (!x.asked && st.poll?.ask === x.ask && st.poll.asked) return; /* 혼자 해 본 것이 진짜 친구의 답을 덮지 않게 */ st.poll = { ...x, day: O.today() }; save(); reslip(); }, set: n => { st.order.n = O.fix('n', n); reorder(); toast(`첫 주문을 ${int(st.order.n)}개로 바꿨습니다`); },
    share: async (url, name, n, note) => { const text = `안 팔릴 것 같은 ${name} ${int(n)}개를 네 폰에 쏟을게. 진짜 살 것만 남기고 돌려줘.`; if (navigator.share && matchMedia('(pointer:coarse)').matches) try { return await navigator.share({ title: '재고가 쏟아집니다', text, url }); } catch (e) { if (e.name === 'AbortError') return; } try { await navigator.clipboard.writeText(`${text}\n${url}`); note('링크를 복사했습니다. 친구가 여는 동안 이 화면을 켜 두세요.'); } catch { note(url); } } });
}
function poured() { const id = st.poured; st.poured = null; layer(); Pour.guest({ id, seats: st.seats, still: still(), done: q => { pouredOut(q); toOrder(); }, fail: t => { pouredOut(); toast(t); } }); }
function dropped() { if (st.poured) return poured();  if (!st.dropped) return; st.dropped = false; if (!$('#order')) return; if (!V.plan({ seats: st.seats, order: st.load.order }).m.left) return toast('친구의 주문을 다시 계산하니 석 달 안에 다 나갑니다. 떠넘길 재고가 없습니다'); drown(st.load, () => show('#order', '#o-n')); } // 친구가 떠넘긴 링크로 왔을 때
const toOrder = () => $('#order')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' });
function first() { // 그리지 못하면 덜 중요한 것부터 빼 본다. 편지나 계산서 하나가 깨졌다고 하던 판을 지우지 않는다
  const drop = [null, () => { st.mail = []; st.post = null; st.gift = st.opened = null; }, () => { st.sheets = []; }, () => wipe(false), () => wipe(true)];
  for (const [i, f] of drop.entries()) try { f?.(); if (st.game) V.play(st); draw(); document.documentElement.dataset.on = '1'; /* boot.js가 본다 */ if (i) toast(i < 3 ? '저장된 기록 가운데 읽지 못한 것이 있어 빼고 열었습니다' : '저장된 판을 읽지 못해 새로 시작합니다'); return; } catch (e) { console.error(e); }
}
function toast(t) { const e = $('#toast'), b = $('dialog.bury .bury-n'); if (b) { b.dataset.was ??= b.textContent; b.textContent = t; clearTimeout(b.t); b.t = setTimeout(() => { b.textContent = b.dataset.was; }, 3000); } /* 파묻힌 동안에는 알림이 재고 뒤에 가려서 띠에 잠깐 적는다 */ e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), Math.max(3200, t.length * 95)); /* 긴 말은 더 오래 */ }

// 휴대폰의 뒤로 가기로 앞 화면(테스트에서는 앞 질문)에 돌아가게 한다
let shown = 'home', hop = false; // hop: 더미를 치우면서 더미 몫의 기록을 되돌리는 중
function trail() { if (st.screen === shown) return; shown = st.screen; history.pushState({ s: st.screen }, '', urlOf(st.screen)); }
addEventListener('popstate', e => {
  if (hop) { hop = false; history.scrollRestoration = 'auto'; return; }
  if (Pour.open()) { history.scrollRestoration = 'auto'; return Pour.shut(); }
  if (B.open() && dlg.open) { dlg.close(); history.pushState({ s: st.screen, b: 1 }, ''); return; } // 더미 위에 뜬 떠넘기기 창부터 닫는다
  if (B.open()) { history.scrollRestoration = 'auto'; return B.shut(); }
  if (e.state === null && readLink()) { draw(); return dropped(); }
  B.shut(); if (dlg.open && !dlg.querySelector('.choice')) dlg.close();
  if (st.screen === 'quiz' && st.quiz.i > 0) { st.quiz.i--; history.pushState({ s: 'quiz' }, '', urlOf('quiz')); return draw(); }
  const s = e.state?.s || 'home', can = { home: true, quiz: !!st.quiz, me: !!st.me, shopnew: !!st.draft, setup: !!st.cfg, research: !!st.signals && sameSig(), play: !!st.game, result: !!st.game?.ledger.length, compare: !!st.strats };
  st.screen = shown = can[s] ? s : 'home'; if (st.screen === 'research') advice(); draw();
});
function readLink() { // 친구가 보낸 링크
  const room = Pour.codeOf(location.hash); if (room) { history.replaceState({ s: 'home' }, '', root()); st.poured = room; st.screen = shown = 'home'; return true; }
  const at = location.hash, load = B.unwrap(at, st.seats), x = load ? { kind: 'bury' } : Q.unpack(at) || (F.unwrap(at) && { kind: 'mail' }); if (at) history.replaceState({ s: 'home' }, '', root());
  if (!x) { if (/^#(ceo|vs|mail|bury|pour)=/.test(at)) toast('링크가 잘렸거나 바뀌어 열 수 없습니다. 친구에게 다시 보내 달라고 해 주세요'); return false; } if (load?.was) { st.returned = load; st.screen = shown = 'home'; save(); return true; } if (load) { Object.assign(st, { load, dropped: true }); st.screen = shown = 'home'; return true; } st.invite = x.kind; if (x.kind === 'mail') { Object.assign(st, { gift: at, opened: null, giftbad: false }); st.screen = shown = 'home'; save(); return true; } if (x.kind === 'ceo') { st.friend = x; st.screen = shown = st.me ? 'me' : 'home'; } else { st.rival = x; st.screen = shown = 'home'; } save(); return true;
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
function job() { const at = ++trips, gone = () => at !== trips; setTimeout(() => { const e = !gone() && $('#app .load progress')?.parentElement; /* 못 받았다는 화면에는 붙이지 않는다 */ if (e && !e.querySelector('.late')) e.insertAdjacentHTML('beforeend', V.late()); }, V.LATE); return { gone, say: (m, v) => { if (!gone()) { put(V.loading(m, v)).hidden = true; } } }; }
function draw(keep) {
  drawn++; clearTimeout(st.typing); if (st.screen !== 'home') B.shut();
  if (!keep) { trips++; trail(); }
  const y = scrollY, f = document.activeElement?.id; document.documentElement.style.setProperty('--now', `-${(performance.now() / 1000 % 3600).toFixed(2)}s`); // 새로 그려도 걷던 사람이 처음 자리로 튀지 않게
  $('#top').innerHTML = V.top(st); $('#foot').innerHTML = V.foot(st); $('#spot').hidden = st.screen !== 'home'; if (!$('dialog.bury')) document.title = titleOf(st.screen);
  if (st.screen === 'play') tips();
  const spot = put(V[st.screen](st)); $('#slot')?.append(spot);
  if (st.screen === 'setup') outs();
  paintCards(st); wake(st); notes(); P.mount();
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
    try { const got = await Api.loadSignals(c, useReal, say); if (gone()) return; st.signals = got; st.sigFor = want; } catch (e) { if (gone()) return; put(V.failed(e.message, e.code, st.editable)); scrollTo(0, 0); refresh(); return; }
  }
  st.strats = null; st.tab = c.home; st.screen = 'research'; advice(); save(); draw(); refresh();
}
function begin(strategy, quick, same, fresh) { // same: 지난 판과 같은 운과 가정값으로 시작, fresh: 시연 모드에서도 운을 새로 뽑는다
  const c = st.cfg, first = c.product.kind === 'goods' ? c.product.firstBatch * c.product.cost : 0; // 첫 생산비를 못 내면 문을 열기도 전에 끝난다
  if (first > c.founder.capital) { st.screen = 'setup'; draw(); toast(`첫 생산비 ${won(first)}이 자본금보다 많습니다. 첫 생산 수량을 줄여 주세요`); return $('[id="product.firstBatch"]')?.focus(); }
  st.cfg.quick = !!quick;
  // 다른 나라도 나중에 열 수 있게, 읽지 않은 시장은 엔진이 가정값으로 채운다
  st.game = E.newGame(st.cfg, st.signals, same ? same.seed : st.fix && !fresh ? st.fix.seed : (Date.now() ^ (Math.random() * 1e9)) | 0, same?.params || (st.fix ? copy(MARKETS) : st.params)); /* 고정 조건은 바꿔 둔 가정값도 쓰지 않는다 */ if (st.fix || same?.fix) st.game.fix = true; st.then = st.was = st.monthly = null; if (same) Object.assign(st.game, { run: same.run, prev: same.prev, rule: same.rule });
  st.plan = strategy ? copy(strategy.plan) : E.defaultPlan(st.cfg); st.plan.open = []; st.plan.prices ||= {}; st.plan.project = null; st.plan.buzz = null; st.buzzTab = null; st.tips = null; st.view = 'todo'; st.log = []; st.snaps = []; st.swing = null; st.weigh = null; st.foe = null; st.fork = null; st.scout = null;
  st.road = st.advFor === advKey() && st.adv ? st.adv.order : [];
  st.sel = st.cfg.home; st.screen = 'play'; st.strats = null; st.tour ||= st.album ? 'off' : 'on'; save(); draw(); // 한 판을 마쳐 본 사람에게는 안내를 먼저 꺼내지 않는다
  const g = st.game; if (tourAt(st)) setTimeout(() => lead(g), still() ? 0 : 900); // 가게를 한 번 보여 준 다음에
}
function lead(g) { // 안내가 가리키는 곳이 화면 밖이면 그리로 데려간다. 그 사이 다른 일을 하고 있으면 그대로 둔다
  if (st.screen !== 'play' || dlg.open || (g && (g !== st.game || scrollY > 40))) return; const e = $('#coach'); if (!e || e.closest('.act')) return;
  const r = e.getBoundingClientRect(), box = e.closest('aside')?.getBoundingClientRect(), bar = $('.act')?.getBoundingClientRect(), lo = Math.max(box?.top || 0, 60), hi = Math.min(box?.bottom || innerHeight, bar?.top || innerHeight);
  if (r.top < lo || r.bottom + 150 > hi) e.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); // 말풍선 아래의 고를 것까지 보이게
}
function mine() { // 지금까지의 계획을 처음부터 다시 돌릴 수 있는 규칙으로
  const g = st.game; if (!g || !g.month) return null;
  return { id: 'mine', name: '내 계획', note: `지금의 계획과 진출 시기를 처음부터 그대로 적용합니다.`, plan: { ...copy(st.plan), rest: false, open: [], project: null, buzz: null, pivot: null, way: null }, buzz: g.ledger.some(x => x.buzz), openAt: Object.fromEntries(Object.entries(g.markets).filter(([id, m]) => m.open && id !== g.cfg.home).map(([id, m]) => [id, m.openedAt])), reinvest: 0, projects: true };
}
function runCompare() {
  const cfg = st.game ? E.startCfg(st.game) : st.cfg, sig = st.game?.signals || st.signals, params = st.game?.params || st.params;
  const { say, gone } = job(); say('전략마다 24개월을 200번 돌리는 중', 0.5);
  setTimeout(() => {
    if (gone()) return;
    const m = mine(), adv = st.adv && JSON.stringify(st.adv.cfg) === JSON.stringify(cfg) ? [st.adv.strategy] : [], list = [...(m ? [m] : []), ...adv, ...E.strategies(cfg)], s0 = E.newGame(cfg, sig, 1, params); if (st.game) s0.rule = st.game.rule; // 견주는 규칙은 내 가게와 같게
    st.strats = list.map(x => ({ ...x, mc: E.monteCarlo(s0, x, 200) }));
    if (!list.some(x => x.id === st.a)) st.a = list[0].id;
    if (!list.some(x => x.id === st.b) || st.b === st.a) st.b = list.find(x => x.id !== st.a).id;
    st.screen = 'compare'; draw();
  }, 30);
}
const snap0 = g => g.ledger.length ? snap(g) : null, seen = id => { (st.hints ||= {})[id] = 1; };
function next() { (st.log ||= []).push({ plan: copy(st.plan) }); st.swing = null; const g0 = st.game, w = st.plan.way; if (w) st.fork = { at: snap0(g0), way: w }; st.plan.way = null; for (const k of ['market', 'books']) if (st.view === k) seen(k); st.game = E.play(g0, st.plan); if (st.game.pending) (st.snaps ||= []).push(snap(st.game)); st.plan.open = []; st.plan.rest = false; st.plan.order = 0; st.plan.project = null; st.plan.buzz = null; st.plan.pivot = null; }
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
function after(was) { // 한 달을 보낸 뒤: 결과창 -> 사건 -> 가게로
  save(); st.tips = null; draw(true); const box = V.monthBox(st, was), m = box.m; st.was = was; st.monthly = m; /* st.last 는 첫 화면에서 지난번에 본 물건이다 */
  sound(box.news && !m.special ? 'news' : m.k === 'level' || m.k === 'done' ? 'level' : m.bad ? 'down' : m.special ? 'up' : 'coin');
  if (st.brief && !m.special && !box.news) return settle();
  st.then = settle; open(box.html); count(dlg); dlg.querySelector('.pbtn').focus({ preventScroll: true });
}
function count(box) { // 숫자가 앞 달 값에서 이번 달 값으로 굴러간다. 0.7초. 아무 데나 누르면 바로 넘어간다
  if (still()) return; const all = [...box.querySelectorAll('[data-to]')].map(e => ({ e, a: +e.dataset.from, b: +e.dataset.to, end: e.textContent })).filter(x => x.a !== x.b), t0 = performance.now(); if (!all.length) return;
  const tick = () => { const k = Math.min(1, (performance.now() - t0) / 700), v = 1 - (1 - k) ** 3; for (const x of all) x.e.textContent = k < 1 ? won(Math.round((x.a + (x.b - x.a) * v) / 1e4) * 1e4) : x.end; if (k < 1 && all[0].e.isConnected) requestAnimationFrame(tick); }; tick();
}
function settle() {
  const g = st.game, e = E.eventOf(g); if (e) { sound('door'); st.then = null; return open(V.eventBox(st, e)); }
  if (g.over) { st.album = keep(st.album, st); save(); st.screen = 'result'; draw(); review(); return; }
  const top = $('.dash')?.getBoundingClientRect().top; if (top < 0) scrollBy({ top: top - 70, behavior: still() ? 'auto' : 'smooth' }); // 한 달이 지나면 가게가 보이게
  react();
}
function react() { // 결과창을 닫으면 가게 앞에서 숫자가 떠오르고 주인이 한마디 한다
  const g = st.game, x = g.ledger.at(-1), w = st.was, m = st.monthly; st.was = st.monthly = null; if (!w || !m || !x || st.screen !== 'play') return; const f = (x.fans || 0) - w.fans, c = x.cash - w.cash, v = VOICE[st.me?.code] || VOICE.TGW;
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
Api.onKept(() => { if (!st.kept) { st.kept = true; $('#top').innerHTML = V.top(st); } });
async function refresh(first) { if (st.demo) return; try { const s = await Api.status(first); const ch = s.key !== st.key; Object.assign(st, { key: s.key, editable: s.editable, quota: s.quota, demo: !!s.demo, kept: !!s.saved }); $('#top').innerHTML = V.top(st); return ch; } catch (e) { toast(e.message); } }

// 가볍게 시작하기: 추천값으로 채운 초안 -> 가게 열기
function draftOf(item, custom) {
  const [kind, type] = custom != null ? Q.guessKind(custom) : [item.kind, item.type];
  return { brand: Q.nameIdea(Math.random), item: item?.id || null, name: custom ?? item.name, line: item?.line || '', kind, type, look: item ? Q.ITEMS.indexOf(item) % 5 : 0, price: 1, tone: 'value', category: null };
}
function draft(item, custom) { st.draft = draftOf(item, custom); st.screen = 'shopnew'; draw(); findCat(); }
async function findCat() { // 제품 이름과 맞는 젠랭크 분야를 찾는다
  if (!st.key) return; const d = st.draft; st.cats4 = null;
  try { cats ||= Api.categories(); const all = await cats, L = Q.pickCats(d.auto ? { ...d, category: null } : d, all); if (st.draft !== d) return; st.catsSaved = all.saved;
    const kept = !d.auto && L.find(x => x.key === d.category?.key), c = kept || L[0]; d.auto = !kept; st.cats4 = L; d.category = c ? { key: c.key, name: c.name } : null;
  } catch (e) { cats = null; st.cats4 = []; }
  if (st.screen === 'shopnew' && st.draft === d) draw(true);
}
const shareOf = slug => { const q = (st.seats || []).find(x => x.slug === slug), t = q?.top[0]; return t ? { share: t[2] / Math.max(1, t[3]), volume: q.volume } : {}; }; // 그 질문의 1위가 나온 비율 (젠랭크 측정값)
function draftCfg() {
  const d = st.draft, t = TYPES[d.kind][d.type], c = Q.quickCfg({ id: d.item, kind: d.kind, type: d.type, name: d.name.trim() || t.eg, line: d.line }, { brand: d.brand.trim() || '내 가게', tone: d.tone, price: t.price[d.price], color: d.look, code: codeOf() });
  c.product.category = d.category; if (d.order) { const o = d.order; Object.assign(c.product, { cost: o.cost, price: o.price, refPrice: o.ref, firstBatch: o.n }); c.ads = o.ads; } const q = d.clue || d.ask; if (q) c.clue = { slug: q.slug, text: q.text, how: d.how, ...shareOf(q.slug) }; /* ask: 서버가 없거나 못 읽어도 계산서의 질문은 남는다 */ if (d.targets) c.targets = [...d.targets]; return c;
}
const firstOf = () => { const x = firstPlanOf(); if (Number.isFinite(st.cfg.ads)) x.plan.ads[st.cfg.home] = st.cfg.ads; return x; }; // 계산서에서 왔으면 그 광고비로
const codeOf = () => st.fix || st.game?.fix ? undefined : st.me?.code; // 고정 조건에서는 성향 테스트가 결과를 바꾸지 않게
const firstPlanOf = () => ({ plan: Q.tactic(Q.firstPlan(E.defaultPlan(st.cfg), codeOf()), st.cfg.clue?.how, st.cfg.home, topCites(st.signals[st.cfg.home]).map(t => t.type)) }); // 첫 달 계획: 내 유형, 그다음 시장 탐정에서 고른 전략
async function openShop() {
  if (st.fix) { const seat = st.seats.find(x => x.slug === st.draft.clue?.slug); if (seat) { const cfg = draftCfg(); Object.assign(st, { cfg, signals: { KR: O.signalOf(seat) }, names: null, sigFor: 'demo', adv: null, road: [] }); return begin(firstOf(), true); } } // 고정 조건: 첫 HTML에 든 측정값만 쓴다
  const cfg = draftCfg(), real = st.key && !!cfg.product.category, { say, gone } = job(); let got, note = '';
  try { say('가게 자리를 알아보는 중', 0); got = await Api.loadSignals(cfg, real, say, real ? ['KR'] : undefined); if (real && got.KR.missing) { const seat = st.seats.find(x => x.slug === st.draft.clue?.slug); if (seat) got = { KR: O.signalOf(seat) }; note = seat ? `젠랭크 응답이 비어 있어 ${O.said(seat.week)} 주에 재 둔 실제 값으로 시작합니다.` : '이 분야는 젠랭크 측정값이 비어 있어 가정값으로 시작합니다.'; } } catch (e) { if (gone()) return; const seat = st.seats.find(x => x.slug === st.draft.clue?.slug); got = seat ? { KR: O.signalOf(seat) } : await Api.loadSignals(cfg, false); note = `${e.message} ${seat ? `${O.said(seat.week)} 주에 재 둔 실제 값으로 시작합니다.` : '그래서 지어낸 예시 브랜드로 시작합니다.'}`; }
  if (gone()) return; Object.assign(st, { cfg, signals: got, names: null }); // 다 불러온 뒤에 바꿔야 중간에 떠나도 하던 가게가 그대로다
  st.sigFor = real ? 'quick' : sigKey() + false; st.adv = null; st.road = []; begin(firstOf(), true); if (real) refresh(); if (note) toast(note); return note;
}
const myBest = () => { const g = st.game, x = standing(g), k = rankOf(g.signals[g.cfg.home], g.markets[g.cfg.home].ai); return { n: st.nick, b: g.cfg.brand.name, i: g.cfg.item || undefined, c: Math.round(ownCash(g)), r: Math.round(g.ledger.reduce((a, x) => a + x.revenue, 0)), k: k && !k.out ? k.rank : undefined, m: g.month, l: levelOf(g.ledger, g.cfg.home).i, t: grown(g, st.me?.code), f: x.fans, j: x.joy, p: x.top ?? undefined }; };

// 지우는 일은 먼저 묻는다. over: 하던 가게가 있을 때 새 가게를 열면 그 가게가 사라지므로 묻는다
function confirmed(o, yes) { st.sure = yes; open(V.sure(o)); }
function over(f) { const g = st.game; if (!g || g.over || !g.month) return f(); confirmed({ title: '하던 가게가 있습니다', gone: `${g.cfg.brand.name} ${g.month}개월차`, kept: '엔딩 도감, 최고 기록, 카드와 업적, 편지', yes: '새 가게 열기' }, f); }
const ACT = {
  quiz: () => { st.quiz = { i: 0, picks: [], likes: [], style: null }; st.screen = 'quiz'; draw(); },
  qback: () => { if (!st.quiz.i) { st.screen = st.me ? 'me' : 'home'; return draw(); } st.quiz.i--; draw(); },
  answer: d => { st.quiz.picks[st.quiz.i] = +d.id; st.quiz.i++; draw(); },
  like: d => { const L = st.quiz.likes, i = L.indexOf(d.id); if (i >= 0) L.splice(i, 1); else if (L.length < 3) L.push(d.id); else return toast('세 개까지 고를 수 있습니다'); draw(true); },
  likes: () => { st.quiz.i++; draw(); },
  style: d => { const q = st.quiz; st.me = { ...Q.scoreOf(q.picks), likes: q.likes, style: d.id }; st.page = 0; st.screen = 'me'; save(); draw(); },
  more: () => { st.page = (st.page || 0) + 1; draw(true); }, item: d => draft(Q.itemOf(d.id)), own: () => draft(null, ''),
  tomail: () => { st.pon = true; const w = V.where(st); if (w.same) { if (w.view === 'none') return living(() => mailbox(), '#post'); return repost('#post'); } return V.kindred(w) ? ACT.two() : ACT.mail(); },
  mail: () => { st.pon = true; if (F.blocked(st.order, V.capOf(st))) return repost('#post'); living(mailbox, '#post'); },
  readmail: d => { const r = st.mail.find(x => x.id === d.id); if (!r) return; const base = r.from && st.mail.find(x => x.id === r.from), fresh = !r.read; read(r); st.post = { a: base ? base.id : r.id, b: base ? r.id : null, view: 'letter' }; bring(r); save(); if (st.screen !== 'home') go('home'); else { reorder(); arrivals(); } repost('#letter'); if (fresh) ink($('#letter .ink')); },
  skip: () => ink.end?.(), showtwo: () => { if (!st.post) return; st.post.view = 'two'; save(); repost('#two'); },
  rewind: () => { const w = V.where(st), base = w?.a; if (!base) return repost(); if (!asked(base)) return toast(GONE); read(base); st.post = { a: base.id, b: null, view: 'back' }; bring(base); save(); reorder(); repost('#back'); },
  toform: () => { if (!st.post) return; st.post.view = 'letter'; save(); repost(); toOrder(); $('#o-n')?.focus({ preventScroll: true }); },
  turn: d => { const w = V.where(st); if (!w?.a) return repost(); if (!asked(w.a)) return toast(GONE); const t = F.turns(w.a.o, w.a.seat, st.seats, w.a.best || 0).find(x => x.id === d.id); if (!t) return; bring(w.a); st.order = { ...w.a.o, ...t.set }; reorder(); ACT.two(); },
  two: () => { const w = V.where(st); if (!w?.a) return repost(); if (F.blocked(st.order, w.cap)) { repost('#post'); return toast('시작하는 돈보다 첫 주문이 커서 비교할 수 없습니다'); } living(() => compareWith(w.a), '#two'); },
  keepnew: () => { const w = V.where(st); if (w?.b && !w.same) { if (!asked(w.b)) return toast(GONE); bring(w.b); reorder(); } ACT.keeporder(); }, loadmail: d => { const r = st.mail.find(x => x.id === d.id); if (!r) return; if (!asked(r)) return toast(GONE); bring(r); st.post = { a: r.id, b: null, view: r.read ? 'letter' : 'box' }; save(); reorder(); toOrder(); toast('편지를 쓴 계획을 계산서에 넣었습니다'); },
  tossmail: d => confirmed({ title: '이 편지를 지울까요?', gone: '편지 한 통', yes: '지우기' }, () => { st.mail = F.toss(d.id, undefined, st.mail); if ([st.post?.a, st.post?.b].includes(d.id)) st.post = null; save(); repost('#post'); arrivals(); toast('편지를 지웠습니다'); }),
  weekmail: d => { const x = F.news(st.mail, st.seats).find(y => y.r.id === d.id); if (!x) return; bring(x.r); reorder(); living(() => { const b = mail({ cap: x.r.cap, code: x.r.code, k: x.r.k, from: x.r.id, kind: 'week', params: F.worldOf(x.r) }); st.mail = F.touch(x.r.id, { told: F.dayOf(x.seat) }, undefined, st.mail); st.post = { a: x.r.id, b: b.id, view: 'two' }; arrivals(); }, '#two'); },
  playmail: d => { st.played = d.id; save(); draw(true); $('#letter')?.focus({ preventScroll: true }); ink($('#letter .ink')); },
  setprice: d => { st.order.price = O.fix('price', d.id); reorder(); }, setads: d => { st.order.ads = O.fix('ads', d.id); reorder(); },
  reload: () => location.reload(), peel: () => { const s = V.solve(st); if (!s) return; const k = st.peel?.ask === s.seat.slug ? st.peel.k : 0; st.peel = { ask: s.seat.slug, k: (k + 1) % 3 }; reagain('peel'); }, deep: () => { st.deep = !st.deep; reslip(); }, toplay: () => { if (st.screen !== 'home') go('home'); ($('#play1') || $('.hero'))?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); },
  // 첫 화면의 세 장면 (reply.js): 답하기 직전, 2년 뒤의 내가 말리고, 고친 답을 보낸다
  waitup: () => { reslip(); if (B.open()) return B.sweep(); /* 더미를 줄이거나 밀어내고 누른 것 */ const p = V.plan(st); if (p) st.first = { ask: p.o.ask, n: p.o.n }; const go = () => { stage(1); const w = $('#wait'); w?.classList.remove('hit'); void w?.offsetWidth; w?.classList.add('hit'); show('#wait'); }; if (!p) return go();
    if (!p.m.left) { toast(`${int(p.o.n)}개는 석 달 안에 다 나갔습니다. 사이트가 무사합니다.`); return go(); } drown(null, go); },
  takeback: () => { const r = st.returned; if (!r || !st.seats.some(x => x.slug === r.order.ask)) return toast(GONE); st.order = O.mend(r.order, st.seats); st.returned = null; save(); draw(true); toOrder(); toast(`친구가 정해 준 ${int(st.order.n)}개로 바꿨습니다`); }, dropback: () => { st.returned = null; save(); draw(true); toOrder(); },
  pour: pouring,
  room: () => { const p = V.plan(st); if (!p) return; open(Room.roomBox(p), true); Room.mount(dlg.querySelector('.room'), p, (c, name) => saveAs(c, `내방에쌓은-${name.replace(/[\\/:*?"<>|]/g, '')}.png`)); },
  sheetup: () => { stage(2); paper(true); show('#slip', '#slip'); }, askfirst: () => { replied(); show('#said'); }, toqty: () => { show('#order', '#o-n'); },
  agree: d => { st.order.n = O.fix('n', d.id); st.firm = `${st.order.ask}|${st.order.n}`; replied(); reorder(); show('#said'); },
  copyreply: d => { const n = O.fix('n', d.id); if (n !== st.order.n) { st.order.n = n; reorder(); } return ACT.letter(); },
  gotreply: d => { const x = st.sheets.find(y => O.idOf(y) === d.id); if (!x) return; if (!st.seats.some(s => s.slug === x.ask)) return toast(GONE); st.order = O.mend(x, st.seats); reorder(); ACT.paste(); },
  tosold: d => { st.bought = [...new Set([...(st.bought || []), d.id])].slice(-O.MOST); save(); draw(true); const e = document.getElementById(`s-${d.id}`); e?.closest('article').scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); e?.focus({ preventScroll: true }); },
  haggle: async () => { const { o, seat, a } = V.solve(st), c = check(st.sup?.[seat.slug], seat, o); if (!c?.moq) return resup(); const t = haggle(O.thing(seat.text), c.moq, O.mostCost(o, a, c.moq), V.goalOf(st, { o, a })); try { await navigator.clipboard.writeText(t); toast('글을 복사했습니다. 공급처에 붙여 넣으세요'); } catch { open(h2p('값을 깎아 달라는 글', t)); } },
  paste: () => { stage(2); paper(true); Object.assign(st.folds ||= {}, { sup: true, needs: true }); const e = $('.sup'); if (!e) return; $('#needs').open = e.open = true; show('.sup', '#suptext'); },
  setn: d => { st.order.n = O.fix('n', d.id); reorder(); }, addn: d => { const n = st.order.n, k = +d.id; st.order.n = O.fix('n', k < 0 ? (n > 10 ? Math.ceil(n / 10) * 10 - 10 : n - 1) : n < 10 ? n + 1 : Math.floor(n / 10) * 10 + 10); reorder(); },
  askmiss: async () => { const { o, seat, a } = V.solve(st), c = check(st.sup?.[seat.slug], seat, o), L = c ? lack(c, st.had?.[seat.slug], V.goalOf(st, { o, a })) : []; if (!L.length) return resup(); const t = askback(o, O.thing(seat.text), L); try { await navigator.clipboard.writeText(t); toast('글을 복사했습니다. 공급처에 붙여 넣으세요'); } catch { open(h2p('공급처에 다시 물어볼 글', t)); } },
  supeg: () => { const { o, seat, a } = V.solve(st), t = sample(seat, o, V.goalOf(st, { o, a }), O.thing(seat.text)), old = st.sup?.[seat.slug]; if (old?.trim() && old !== st.supeg?.[seat.slug]) return toast('붙여 넣은 글이 있습니다. 먼저 지우고 눌러 주세요'); (st.supeg ||= {})[seat.slug] = (st.sup ||= {})[seat.slug] = t; $('#suptext').value = t; resup(); },
  setcost: d => { st.order.cost = O.fix('cost', d.id); reorder(); },
  letter: async () => { const p = V.plan(st), low = p.say !== p.o.n; if (low) { st.order.n = p.say; reorder(); } /* 화면의 답장과 같은 수량을 보낸다. 처음 수량을 지키기로 했으면 그 수량(plan 의 say) */ const { o, seat } = V.solve(st), t = O.letter(o, Pour.asking(st.poll, seat), p.open), ok = keepOrder(); try { await navigator.clipboard.writeText(t); toast(ok ? `${low ? `수량을 권하는 ${int(o.n)}개로 적어 ` : ''}글을 복사하고 계산서를 저장했습니다` : '글을 복사했습니다. 계산서는 이 브라우저에 저장하지 못했습니다'); } catch { open(h2p('공급처에 물어볼 글', t)); } },
  keeporder: () => { const old = st.sheets.at(-1), full = st.sheets.length === O.MOST; if (keepOrder()) toast(full && !st.sheets.some(x => O.idOf(x) === O.idOf(old)) ? `저장했습니다. ${O.MOST}개까지 보관해서 가장 오래된 ${old.name} 계산서는 지웠습니다` : `저장했습니다. ${O.said(O.sunday(O.today()))}에 새 측정이 나오면 다시 견줘 보세요`); else toast('이 브라우저에 저장하지 못했습니다. 비공개 창이거나 저장 공간이 없을 수 있습니다'); },
  droporder: d => confirmed({ title: '이 계산서를 지울까요?', gone: '계산서와 적어 둔 팔린 수', yes: '지우기' }, () => { O.drop(d.id); st.sheets = O.sheets(); draw(true); toast('계산서를 지웠습니다'); }),
  reorder: d => { const x = st.sheets.find(y => O.idOf(y) === d.id), t = x && O.track(x); if (!t) return draw(true); st.order = O.mend({ ...x, n: t.next }, st.seats); save(); draw(true); toOrder(); },
  askpick: d => { const x = st.seats.find(y => y.slug === d.id); if (!x) return; st.order = O.fresh(x); save(); if (st.screen !== 'home') return go('home'); reorder(); toOrder(); },
  orderplay: async e => { const r = st.mail.find(x => x.id === e.id); if (r) { if (!asked(r)) return toast(GONE); bring(r); } const { o, seat } = V.solve(st), d = st.draft = draftOf(null, O.thing(seat.text)); Object.assign(d, { kind: 'goods', type: seat.type, category: { key: seat.key, name: seat.cat }, order: { ...o }, ask: { slug: seat.slug, text: seat.text } }); const at = trips; if (st.key) await take(seat.slug); if (at !== trips) return; delete d.how; /* 광고비는 계산서에 적은 값으로 */ st.screen = 'shopnew'; draw(); findCat(); },
  noorder: () => { delete st.draft.order; if (st.draft.clue) st.draft.how = 'write'; draw(true); },
  unfriend: () => { st.friend = null; st.invite = null; save(); draw(); }, unrival: () => { st.rival = null; st.invite = null; save(); draw(true); },
  // 친구가 보낸 편지: 주문과 운만 받아 이 브라우저에서 같은 24개월을 다시 산다
  opengift: () => { const x = F.unwrap(st.gift), seat = x && st.seats.find(s => s.slug === x.o.ask); if (!seat || st.busy) return; living(() => { try { st.opened = F.relive(x, seat); } catch (e) { console.error(e); st.giftbad = true; } regift(); }, '#gift'); regift(); },
  mymail: () => { toOrder(); $('#o-n')?.focus({ preventScroll: true }); }, takegift: () => { if (!st.opened || !asked(st.opened)) return toast(GONE); bring(st.opened); save(); reorder(); toOrder(); toast('친구의 주문을 계산서에 넣었습니다. 하나만 바꿔 견줘 보세요'); },
  shutgift: () => { Object.assign(st, { invite: null, gift: null, opened: null }); save(); draw(true); },
  sendmail: d => { const r = st.mail.find(x => x.id === d.id); if (!r || !F.canSend(r)) return toast('이 편지는 보낼 수 없습니다'); st.sending = r.id; open(V.shareBox(st, 'mail')); },
  mailcard: async d => { const r = st.mail.find(x => x.id === d.id) || (st.game?.over && F.fromGame(st.game, grownTo())); if (!r || r.id !== d.id) return; try { if (await saveCard('mail', { letter: r }) === 'saved') toast('편지를 이미지로 저장했습니다'); } catch (e) { console.error(e); toast('이미지를 만들지 못했습니다'); } },
  accept: () => { const i = Q.itemOf(st.rival.item); draft(i, i ? undefined : ''); },
  dice: () => { st.draft.brand = Q.nameIdea(Math.random); draw(true); }, look: d => { st.draft.look = +d.id; draw(true); }, dprice: d => { st.draft.price = +d.id; draw(true); }, dtone: d => { st.draft.tone = d.id; draw(true); }, how: d => { st.draft.how = d.id; draw(true); }, friend: () => open(V.friendBox(st)), dcat: d => { st.draft.category = { key: d.id, name: d.name }; st.draft.auto = false; draw(true); },
  detail: () => { st.cfg = draftCfg(); st.cfg.quick = false; st.names = null; save(); go('setup'); },
  buzztab: d => { st.buzzTab = d.id; draw(true); },
  buzz: d => { const p = st.plan.buzz; st.plan.buzz = p?.id === d.id && p.opt === d.opt ? null : { id: d.id, opt: d.opt, at: d.at }; save(); draw(true); lead(); },
  relief: d => { const p = st.plan; if (d.id === 'time') p.time.support = Math.min(80, p.time.support + 20); else if (d.id === 'cs') p.outsource.cs = true; else p.autoOrder = true; if (st.tips) st.tips.time = A.timeAdvice(st.game, p); save(); draw(true); toast({ time: '응대 시간을 늘렸습니다', cs: '이번 달부터 고객 응대를 맡깁니다', auto: '팔리는 만큼 자동으로 발주합니다' }[d.id]); },
  aim: d => { st.plan.focus = d.id.split('.'); st.plan.time.content = Math.max(st.plan.time.content, 40); save(); draw(true); toast('글 쓸 곳을 바꾸고 글쓰기 시간을 늘렸습니다'); },
  share: d => open(V.shareBox(st, d.id)),
  card: async d => { try { const r = await saveCard(d.id, d.fresh ? { me: st.me } : st); if (r === 'saved') toast('카드를 이미지로 저장했습니다'); } catch { toast('이미지를 만들지 못했습니다'); } },
  settings: () => open(V.settings(st)), assume: () => open(V.assume(st), true), close: () => dlg.close(),
  new: () => { st.cfg = copy(PRESETS[0].cfg); Object.assign(st.cfg.brand, { name: '', line: '' }); st.cfg.product.name = '내 제품'; st.names = null; go('setup'); $('[id="brand.name"]').focus(); },
  preset: d => { st.cfg = copy(PRESETS.find(p => p.id === d.id).cfg); st.names = null; go('setup'); },
  target: d => { const t = st.cfg.targets, i = t.indexOf(d.id); i < 0 ? t.push(d.id) : t.splice(i, 1); draw(true); },
  research: () => research(), usesample: () => research(false),
  tab: d => { st.tab = d.id; draw(true); $('#detail').scrollIntoView({ behavior: 'smooth' }); }, start: d => over(() => begin(d.id === 'advice' && st.adv ? st.adv.strategy : null)),
  fill: d => { setPath(st.cfg, d.id, +d.v); save(); draw(true); },
  fillall: () => { const c = st.cfg; for (const p of ['product.price', 'product.refPrice', 'product.cost', ...(c.product.kind === 'goods' ? ['product.firstBatch'] : []), 'founder.capital', 'founder.living']) setPath(c, p, rangeOf(c, p)[1]); save(); draw(true); toast('가격, 원가, 수량, 자본금, 생활비를 보통 값으로 채웠습니다'); },
  prices: async () => { const key = st.cfg.product.category.key; st.pricing = true; draw(true); try { st.prices = { for: key, ...await Api.answerPrices(key, toast) }; } catch (e) { st.prices = { for: key, error: e.message }; } st.pricing = false; if (st.screen === 'setup') draw(true); },
  tweak: d => { const t = d.id === 'unlock' ? st.adv.unlock : st.adv.tweaks[+d.id]; for (const k in t.set) setPath(st.cfg, k, t.set[k]); advice(); save(); draw(true); toast(`${t.name}: 다시 계산합니다`); },
  project: d => { const p = st.plan.project; st.plan.project = p?.id === d.id && p.at === d.at ? null : { id: d.id, at: d.at }; save(); draw(true); lead(); },
  usetime: () => { st.plan.time = { ...st.tips.time.time }; st.tips.time = A.timeAdvice(st.game, st.plan); save(); draw(true); toast('추천 배분을 적용했습니다'); },
  useprice: d => { st.plan.prices[d.id] = +d.v; save(); draw(true); },
  fix: d => { const [i, j] = d.id.split('.'), t = st.tips.fix[i].tips[j]; Object.assign(st.plan, copy(t.act)); if (t.act.time) st.tips.time = A.timeAdvice(st.game, st.plan); save(); draw(true); toast(`${t.b}: 이번 달 계획에 넣었습니다`); },
  sel: d => { st.sel = d.id; if (d.jump) st.view = 'market'; draw(true); if (d.jump) $('#market').scrollIntoView({ behavior: 'smooth', block: 'center' }); },
  open: d => { const o = st.plan.open, i = o.indexOf(d.id); i < 0 ? o.push(d.id) : o.splice(i, 1); if (i < 0 && !st.plan.ads[d.id]) st.plan.ads[d.id] = 200000; if (i >= 0 && st.plan.way?.id === d.id) st.plan.way = null; if (i < 0) st.plan.prices[d.id] ??= E.bestPrice(st.game.cfg, d.id, st.game.params); save(); draw(true); },
  survey: async d => { // 설정 때 고르지 않은 나라의 자료를 뒤늦게 읽는다
    const g = st.game; st.surveying = d.id; draw(true);
    try { const s = await Api.loadSignals({ ...g.cfg, home: d.id, targets: [] }, st.key, undefined, [d.id]); if (st.game.seed === g.seed) st.game.signals[d.id] = s[d.id]; } catch (e) { toast(e.message); }
    st.surveying = null; save(); draw(true);
  },
  focus: d => { const f = st.plan.focus, i = f.indexOf(d.id); if (i >= 0) f.splice(i, 1); else { f.push(d.id); if (f.length > 2) f.shift(); } save(); draw(true); },
  step: () => { const w = V.before(st.game); next(); st.tour = spent(st.tour); after(w); },
  hint: d => { seen(d.id); save(); draw(true); }, toway: () => { st.view = 'news'; draw(true); $('#way')?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth', block: 'start' }); },
  menu: () => open(V.menu(st)), resume: () => { dlg.close(); go('play'); },
  retour: () => { dlg.close(); st.hints = {}; if (st.game && !st.game.over) { go('play'); return ACT.tour(); } st.tour = 'on'; save(); toast('다음에 가게를 열면 첫 달 안내부터 나옵니다'); },
  sure: () => { const f = st.sure; st.sure = null; dlg.close(); f?.(); },
  resetgame: () => confirmed({ title: '이 게임을 지우고 새로 시작할까요?', gone: `${st.game.cfg.brand.name} ${st.game.month}개월차 가게와 그 계획`, kept: '엔딩 도감, 최고 기록, 모은 카드와 업적, 성향 테스트 결과, 편지, 계산서, 창업 노트', yes: '지우고 새 게임' }, () => { freshGame(st); save(); go('home'); toast('새 게임을 시작할 수 있습니다. 도감과 기록은 그대로입니다'); }),
  resetall: () => confirmed({ title: '모든 게임 데이터를 지울까요?', gone: '하던 가게, 성향 테스트 결과, 경영 기록과 최고 기록, 엔딩 도감, 카드와 업적, 편지, 계산서, 창업 노트, 바꾼 가정값과 설정', yes: '모두 지우기' }, () => { wipeAll(); location.href = urlOf('home'); }),
  gamestart: () => over(async () => { const s = V.solve(st); if (!s) return ACT.own(); const { o, seat } = s; st.draft = Object.assign(draftOf(null, O.thing(seat.text)), { kind: 'goods', type: seat.type, category: { key: seat.key, name: seat.cat }, order: { ...o }, clue: { slug: seat.slug, text: seat.text } }); if (st.fix) st.draft.brand = '모루'; const note = await openShop(); if (st.screen === 'play') toast(`"${st.cfg.brand.name}" 개업! ${note || ''}`.trim()); }),
  tour: () => { st.tour = 'on'; st.view = 'todo'; save(); draw(true); lead(); },
  untour: () => { st.tour = 'off'; st.hints = { all: 1 }; save(); draw(true); toast('안내를 껐습니다. 할 일 옆에서 다시 켤 수 있습니다'); },
  step3: () => { const w = V.before(st.game); for (let i = 0; i < 3 && !st.game.over && !st.game.pending; i++) next(); st.tour = spent(st.tour); after(w); },
  view: d => { for (const k of ['market', 'books']) if (st.view === k && d.id !== k) seen(k); st.view = d.id; save(); draw(true); const t = $('.tabs').getBoundingClientRect().top; if (t < 0) scrollBy({ top: t - 8 }); }, brag: () => { ACT.card({ id: 'news' }); }, mute: () => { st.mute = !st.mute; mute(st.mute); save(); $('#top').innerHTML = V.top(st); sound('pick'); toast(st.mute ? '효과음을 껐습니다' : '효과음을 켰습니다'); },
  same: () => { const p = st.log?.at(-1)?.plan; if (p?.buzz && canBuzz(st.game, { ...buzzOf(p.buzz), at: p.buzz.at })) st.plan.buzz = { ...p.buzz }; save(); draw(true); },
  brief: () => { st.brief = true; save(); toast('이제 특별한 달에만 결과창이 나옵니다'); dlg.close(); }, unbrief: () => { st.brief = false; save(); draw(true); toast('달마다 결과창을 보여 드립니다'); },
  scout: () => { // 시장 탐정 찬스. 창을 먼저 띄우고 계산한다
    const g = st.game, key = () => JSON.stringify([g.seed, g.month, g.cash, { ...st.plan, pivot: null }]), at = key(); if (g.over || g.pending) return; seen('scout'); save(); if (st.scout?.at !== at) st.scout = { at }; open(V.scoutBox(st), true); dlg.scrollTop = 0;
    if (!st.scout.list) setTimeout(() => { if (st.game !== g || st.scout.at !== at) return; st.scout.list = ways(st); if (dlg.open && dlg.querySelector('.scout')) open(V.scoutBox(st), true); }, 40);
  },
  pivot: d => { const q = asksOf(st).find(x => x.slug === d.id); if (!E.canTurn(st.game, q)) return toast('지금은 옮길 수 없습니다'); st.plan.pivot = q; st.plan.way = { kind: 'ask', id: q.slug, label: q.text, said: q.said, asked: q.asked, v: st.scout?.list?.find(x => x.id === q.slug)?.v }; save(); dlg.close(); draw(true); sound('pick'); toast('다음 달 계획에 넣었습니다. 실행하면 옮깁니다'); },
  holdon: () => { const x = st.scout?.list?.find(x => x.kind === 'hold'); if (!x) return; const old = { time: st.plan.time, focus: st.plan.focus, project: st.plan.project }; Object.assign(st.plan, copy(x.change), { pivot: null, way: { kind: 'hold', change: copy(x.change), old, v: x.v } }); save(); dlg.close(); draw(true); sound('pick'); toast('시간, 글 쓸 곳, 과제를 바꿨습니다'); },
  unpivot: () => { st.plan.pivot = null; st.plan.way = null; save(); draw(true); }, gosea: d => { dlg.close(); if (!st.plan.open.includes(d.id)) ACT.open({ id: d.id }); st.plan.pivot = null; st.plan.way = { kind: 'sea', id: d.id, label: MARKETS[d.id].name, v: st.scout?.list?.find(x => x.id === d.id)?.v }; save(); toast('다음 달 계획에 넣었습니다. 실행하면 진출합니다'); },
  event: () => open(V.eventBox(st, E.eventOf(st.game))),
  why: d => { if (tourAt(st) === 'num') { st.tour = 'off'; save(); draw(true); st.then = () => toast('안내 끝! 할 일 옆에서 다시 볼 수 있습니다'); } open(V.whyBox(st, d.id)); },
  weigh: () => { st.weigh = { at: st.game.month, ...weigh(st.game, st.plan) }; const l = st.log?.at(-1); if (l) l.asked = true; save(); const y = dlg.scrollTop; open(V.eventBox(st, E.eventOf(st.game))); dlg.scrollTop = y; },
  reply: d => { st.game = E.talk(st.game, d.id); save(); if (st.game.over) return settle(); draw(true); sound('coin'); },
  toward: d => { const e = $(`#${d.id}`), box = e?.closest('details'); if (box) box.open = true; const own = e?.querySelector('details[data-keep="agn"]'); if (own) own.open = true; e?.scrollIntoView({ behavior: still() ? 'auto' : 'smooth' }); },
  nextlife: d => { const s = st.seats.find(x => x.slug === d.id); if (!s) return ACT.own(); st.order = O.fresh(s); const a = V.solve(st)?.a; if (a?.best >= 5) st.order.n = a.best; ACT.orderplay({}); },
  cardimg: async () => { try { if (await drawReport(st) === 'saved') toast('성적표를 이미지로 저장했습니다'); } catch { toast('이미지를 만들지 못했습니다'); } },
  choose: d => { st.game = E.decide(st.game, +d.id); st.weigh = null; save(); st.tips = null; draw(true); st.then = settle; const x = st.game.ledger.at(-1), bad = Object.entries(x[x.now].diff || {}).some(([k, v]) => ['joy', 'trust', 'energy'].includes(k) && v < -8); sound(bad ? 'down' : 'up'); open(V.outcome(st)); dlg.scrollTop = 0; },
  retry: () => { const g = st.game, q = g.cfg.quick; st.cfg = E.startCfg(g); st.signals = copy(g.signals); begin(q ? firstOf() : null, q, { seed: g.seed, params: copy(g.params), run: (g.run || 0) + 1, prev: V.brief(g, st.log), fix: g.fix, rule: g.rule }); toast('지난 판과 같은 조건으로 시작합니다'); },
  noland: () => { delete st.draft.targets; draw(true); },
  again: () => over(() => { const q = st.game.cfg.quick; st.cfg = E.startCfg(st.game); st.signals = copy(st.game.signals); begin(q ? firstOf() : null, q, null, true); }),
  adopt: d => over(() => { const s = st.strats.find(x => x.id === d.id); if (st.game) { st.cfg = E.startCfg(st.game); st.signals = copy(st.game.signals); } begin(s); if (st.screen === 'play') toast(`"${s.name}" 계획으로 시작합니다`); }),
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

const mailbox = () => { const r = mail(); st.post = { a: r.id, b: null, view: r.read ? 'letter' : 'box' }; };
const GONE = '이 질문은 이번 측정 자료에 없어 다시 계산할 수 없습니다', asked = r => st.seats.some(s => s.slug === r.o.ask), read = r => { if (!r.read) st.mail = F.touch(r.id, { read: true }, undefined, st.mail); };
const bring = r => { st.cap = r.cap; if (asked(r)) st.order = O.mend(r.o, st.seats); }; // 편지를 쓴 계획을 계산서로
const regift = () => { const b = $('#giftbox'); if (b) b.innerHTML = st.invite === 'mail' ? V.gift(st) : ''; }, grownTo = () => turn(st.game, st.me?.code).to;
function arrivals() { const b = $('#arrived'); if (b) b.innerHTML = V.arrived(st); }
const resup = () => { const b = $('#supout'); if (b) b.innerHTML = String(V.checked(st)); }; // 붙여 넣는 칸은 두고 결과만 바꾼다
function keepOrder() { const s = V.solve(st), ok = O.keep(s.o, s.seat, s.a); st.sheets = O.sheets(); const b = $('#orders'), html = V.book(st); if (ok) { if (b) b.outerHTML = html; else $('#order').insertAdjacentHTML('beforebegin', html); P.mount(); } return ok; }
const h2p = (t, body) => V.letterBox(t, body);
const QUIET = new Set(['step', 'step3', 'choose', 'reply', 'mute']); // 결과에 따라 따로 소리가 난다
const STAY = new Set(['waitup', 'addn', 'setn', 'setcost', 'setprice', 'setads']);
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-go]'); if (!b || b.disabled) return;
  if (!QUIET.has(b.dataset.act)) sound({ project: 'pick', buzz: 'pick', answer: 'pick', like: 'pick', card: 'snap', brag: 'snap', cardimg: 'snap' }[b.dataset.act] || 'tap');
  if (B.open() && !b.closest('dialog') && !STAY.has(b.dataset.act)) B.shut(); // 더미 사이로 다른 곳에 가면 걷는다
  if (b.dataset.go) return go(b.dataset.go);
  if (b.closest('form') || b.matches('a')) e.preventDefault();
  ACT[b.dataset.act]?.(b.dataset);
});
dlg.addEventListener('close', () => { const f = st.then; st.then = null; f?.(); if (st.screen === 'setup') draw(true); else if (st.screen === 'home') reorder(); else if (st.screen === 'research' && st.advFor !== advKey()) { advice(); draw(true); } }); // 가정값을 고쳤으면 다시 계산한다
dlg.addEventListener('cancel', e => { if (dlg.querySelector('.choice')) e.preventDefault(); });
let cats;
document.addEventListener('input', async e => {
  const t = e.target, d = t.dataset;
  if (t.id === 'suptext') { (st.sup ||= {})[V.solve(st).seat.slug] = t.value; return resup(); }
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
  } else if (d.cap != null) { if (t.value !== '') st.cap = Math.min(F.CAPS[1], Math.max(0, Math.round(+t.value || 0)));
  } else if (d.draft) {
    if (d.draft === 'type') { [st.draft.kind, st.draft.type] = t.value.split('.'); draw(true); return findCat(); }
    st.draft[d.draft] = t.value; $('#prev').innerHTML = V.preview(st);
  } else if (d.asm) { if (t.value !== '' && +t.value >= 0) setPath(st.params, d.asm, +t.value); } else if (d.cmp) {
    const other = d.cmp === 'a' ? 'b' : 'a'; if (st[other] === t.value) st[other] = st[d.cmp]; st[d.cmp] = t.value; draw(true);
  } else if (t.id === 'cat') {
    const box = $('#catlist'), q = t.value.trim().toLowerCase(); if (!q) { box.innerHTML = ''; return; }
    try { cats ||= Api.categories(); const all = await cats; if (t.value.trim().toLowerCase() !== q) return;
      const hit = all.filter(c => (c.saved || c.brands > 0) && `${c.name_ko} ${c.name_en} ${c.key}`.toLowerCase().includes(q)).sort((a, b) => b.level - a.level || (b.brands || 0) - (a.brands || 0)).slice(0, 30);
      box.innerHTML = hit.length ? h`<div class="pick">${hit.map(c => h`<button type="button" data-act="category" data-id="${c.key}" data-name="${c.name_ko}">${c.name_ko}<small>${c.saved ? '저장해 둔 실제 자료' : `브랜드 ${c.brands}개`}${c.leaders?.length ? `, 1위 ${c.leaders[0].name}` : ''}</small></button>`)}</div>` : all.saved ? h`<p class="hint">오늘은 저장해 둔 분야만 고를 수 있습니다: ${all.map(c => c.name_ko).join(', ')}</p>` : '<p class="hint">맞는 분야가 없습니다. 다른 말로 찾아 보세요.</p>';
    } catch (err) { cats = null; box.innerHTML = h`<p class="err">${err.message}</p>`; }
  }
});
document.addEventListener('toggle', e => { const d = e.target.dataset || {}; if (d.fold) (st.folds ||= {})[d.fold] = e.target.open; if (d.keep) st[d.keep] = e.target.open; if (e.target.id === 'slipf' && $('#order')?.dataset.at === '2') st.slipo = e.target.open; }, true);
document.addEventListener('change', e => { if (e.target.dataset.need) { // 공급처가 된다고 한 조건
    const { seat } = V.solve(st), t = e.target.dataset.need, L = Array.isArray(st.had?.[seat.slug]) ? st.had[seat.slug].filter(x => x !== t) : []; st.had = { ...(st.had || {}), [seat.slug]: e.target.checked ? [...L, t] : L }; save(); $('#hadsay').textContent = V.hadSay(st, seat); resup(); return; }
  if (e.target.dataset.ord && e.target.dataset.ord !== 'ask') { e.target.value = st.order[e.target.dataset.ord]; clearTimeout(st.typing); $('#ordsum').textContent = V.orderSum(st); return later(reslip); }
  if (e.target.dataset.cap != null) { e.target.value = V.capOf(st); save(); return later(() => repost()); }
  if (e.target.dataset.voice) { st.mail = F.touch(e.target.dataset.voice, { code: e.target.value }, undefined, st.mail); return repost(); }
  if (e.target.id === 'd-name' && !st.draft.item) { const [k, y] = Q.guessKind(e.target.value); Object.assign(st.draft, { kind: k, type: y }); return later(() => { draw(true); findCat(); }); }
  if (e.target.dataset.plan?.startsWith('time.')) { st.tips.time = st.game.month ? A.timeAdvice(st.game, st.plan) : null; $('#timebox').innerHTML = V.timeBox(st); }
  if (e.target.dataset.foe != null) { st.foe = e.target.value; return draw(true); }
  if (e.target.dataset.plan?.startsWith('prices.')) { save(); return later(() => draw(true)); } if (e.target.dataset.plan || e.target.dataset.cfg || e.target.dataset.asm || e.target.closest('#setup')) save(); });
document.addEventListener('submit', async e => {
  e.preventDefault(); const id = e.target.id;
  if (id === 'orderform') return document.activeElement?.blur(); // 답은 바로 아래에 이미 나와 있다
  if (e.target.classList.contains('soldf')) { const f = e.target, v = f.elements.sold.value; if (v === '') { toast('팔린 수를 적어 주세요'); return f.elements.sold.focus(); } const x = st.sheets.find(y => O.idOf(y) === f.dataset.id), ok = O.mark(f.dataset.id, v, f.elements.from.value); st.sheets = O.sheets(); draw(true); return toast(!ok ? '이 브라우저에 저장하지 못했습니다' : x && +v > x.n ? `주문한 ${x.n}개까지만 적었습니다` : '적었습니다'); }
  if (id === 'ownform') { const v = $('#ownname').value.trim(); return v ? draft(null, v) : toast('출시할 제품 이름을 적어 주세요'); }
  if (id === 'shopform') { if (!st.draft.name.trim()) { toast('첫 제품 이름을 적어 주세요'); return $('#d-name').focus(); } return over(openShop); }
  if (id === 'shareform') {
    st.nick = $('#nick').value.trim().slice(0, 10); save(); const kind = e.target.dataset.id, r = kind === 'mail' && st.mail.find(x => x.id === st.sending); if (kind === 'mail' && !r) return dlg.close(); const url = shareUrl(kind, r ? F.wrap(r, st.nick) : kind === 'ceo' ? { n: st.nick, t: st.me.code, s: st.me.stats } : kind === 'bury' ? B.wrap(st.nick, st.load.order, st.load.was) : myBest()), text = shareText(kind, st, r);
    if (navigator.share && matchMedia('(pointer:coarse)').matches) { try { await navigator.share({ title: r ? '2년 뒤에서 온 편지' : kind === 'bury' ? (st.load.was ? '재고를 돌려받았습니다' : '떠넘긴 재고가 도착했습니다') : '나도 CEO 재질일까?', text, url }); return dlg.close(); } catch (err) { if (err.name === 'AbortError') return; /* 보내기를 닫은 경우. 공유 창이 막힌 앱에서는 아래에서 복사한다 */ } }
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
keepNumbers(document.body); restore(); seats(); visited(); keepLast(); mute(st.mute); if (new URLSearchParams(location.search).has('demo')) { keepDemo(); st.fix = { seed: DEMO.seed }; st.mineOrder = st.order; /* 시연 값이 내 계산서를 덮지 않게 */ st.seats = O.seatsOf((await import('./demoseats.js')).default); const q = st.seats.find(x => x.slug === DEMO.ask); if (q) st.order = { ...O.fresh(q), ...DEMO.order }; } const at = entry(), cat = new URLSearchParams(location.search).get('cat'), ask = new URLSearchParams(location.search).get('ask'), to = new URLSearchParams(location.search).get('to'), spot = location.hash === '#needs'; if (!readLink()) arrive(at, cat); if (!at && ask && st.seats.some(x => x.slug === ask)) { st.order = O.fresh(st.seats.find(x => x.slug === ask)); st.asked = true; /* 다른 페이지에서 고르고 온 물건이 저장해 둔 계산서보다 먼저다 */ } history.replaceState({ s: st.screen }, '', urlOf(st.screen)); await refresh(true); if (st.draft && cat && ['US', 'JP'].includes(to)) st.draft.targets = [to]; Notes.listen(notes, toast, yes => confirmed({ title: '이 분석을 지울까요?', gone: '창업 노트에 저장한 분석 1개', yes: '지우기' }, yes)); if (st.draft && ask) await take(ask); first(); dropped(); if (st.screen === 'home') save(); /* 보기만 하고 가도 다음 주에 달라진 것을 알려 줄 수 있게 */ if (st.draft) findCat(); if (spot && $('#needs')) { stage(2); paper(true); $('#needs').open = true; $('#needs').scrollIntoView(); } // 조건표에서 왔으면 조건 칸으로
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

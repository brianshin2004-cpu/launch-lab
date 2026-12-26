import * as V from './screens.js';
import * as E from './engine.js';
import * as Api from './api.js';
import { MARKETS } from './markets.js';
import { PRESETS } from './sample.js';
import { h, won } from './ui.js';

const $ = s => document.querySelector(s), copy = o => JSON.parse(JSON.stringify(o)), SAVE = 'launchlab.v1';
const st = { screen: 'home', key: false, editable: true, params: copy(MARKETS), cfg: null, signals: null, game: null, plan: null };
const dlg = $('#dlg');

function save() { try { localStorage.setItem(SAVE, JSON.stringify({ cfg: st.cfg, signals: st.signals, game: st.game, plan: st.plan, params: st.params, sigFor: st.sigFor })); } catch { /* 저장 공간이 없어도 계속 */ } }
function restore() { try { const d = JSON.parse(localStorage.getItem(SAVE)); if (d?.cfg) Object.assign(st, d); if (!st.params?.KR) st.params = copy(MARKETS); } catch { localStorage.removeItem(SAVE); } }
function toast(t) { const e = $('#toast'); e.textContent = t; e.classList.add('on'); clearTimeout(toast.t); toast.t = setTimeout(() => e.classList.remove('on'), 3200); }

function draw(keep) {
  const y = scrollY, f = document.activeElement?.id;
  $('#top').innerHTML = V.top(st); $('#foot').innerHTML = V.foot(st);
  $('#app').innerHTML = V[st.screen](st);
  if (st.screen === 'setup') outs();
  if (keep) { scrollTo(0, y); if (f) document.getElementById(f)?.focus({ preventScroll: true }); } else { scrollTo(0, 0); $('#app').focus({ preventScroll: true }); }
}
function go(s) { if (s === 'compare') return runCompare(); st.screen = s; draw(); }
function open(html, big) { dlg.className = big ? 'big' : ''; dlg.innerHTML = html; if (!dlg.open) dlg.showModal(); }

const sigKey = () => JSON.stringify([st.key && !!st.cfg.product.category, st.cfg.product.category?.key, st.cfg.home, [...st.cfg.targets].sort()]);
function outs() {
  const c = st.cfg, o = { quality: `${c.product.quality} / 100`, hours: `${c.founder.hours}시간`, batch: won(c.product.firstBatch * c.product.cost) };
  for (const k in o) { const e = $(`[data-out=${k}]`); if (e) e.textContent = o[k]; }
}
function setPath(o, path, v) { const k = path.split('.'); const last = k.pop(); k.reduce((a, x) => a[x], o)[last] = v; }

async function research(useReal = st.key) {
  const c = st.cfg;
  if (!c.brand.name.trim()) { toast('브랜드명을 적어 주세요'); $('[id="brand.name"]')?.focus(); return; }
  const want = sigKey() + useReal;
  if (st.sigFor !== want || !st.signals) {
    const app = $('#app'), say = (m, v) => { app.innerHTML = V.loading(m, v); };
    say('준비하는 중', 0);
    try { st.signals = await Api.loadSignals(c, useReal, say); st.sigFor = want; } catch (e) { app.innerHTML = V.failed(e.message, e.code, st.editable); refresh(); return; }
  }
  st.strats = null; st.tab = c.home; st.screen = 'research'; save(); draw(); refresh();
}
function begin(strategy) {
  // 다른 나라도 나중에 열 수 있게, 읽지 않은 시장은 엔진이 가정값으로 채운다
  st.game = E.newGame(st.cfg, st.signals, (Date.now() ^ (Math.random() * 1e9)) | 0, st.params);
  st.plan = strategy ? copy(strategy.plan) : E.defaultPlan(st.cfg); st.plan.open = []; st.auto = null;
  st.sel = st.cfg.home; st.screen = 'play'; st.strats = null; save(); draw();
}
function mine() { // 지금까지의 계획을 처음부터 다시 돌릴 수 있는 규칙으로
  const g = st.game; if (!g || !g.month) return null;
  return { id: 'mine', name: '내 계획', note: `지금의 계획과 진출 시기를 처음부터 그대로 적용합니다.`, plan: { ...copy(st.plan), rest: false, open: [] }, openAt: Object.fromEntries(Object.entries(g.markets).filter(([id, m]) => m.open && id !== g.cfg.home).map(([id, m]) => [id, m.openedAt])), reinvest: 0 };
}
function runCompare() {
  const cfg = st.game?.cfg || st.cfg, sig = st.game?.signals || st.signals, params = st.game?.params || st.params;
  $('#app').innerHTML = V.loading('전략마다 24개월을 200번 돌리는 중', 0.5);
  setTimeout(() => {
    const m = mine(), list = [...(m ? [m] : []), ...E.strategies(cfg)], s0 = E.newGame(cfg, sig, 1, params);
    st.strats = list.map(x => ({ ...x, mc: E.monteCarlo(s0, x, 200) }));
    if (!list.some(x => x.id === st.a)) st.a = list[0].id;
    if (!list.some(x => x.id === st.b) || st.b === st.a) st.b = list.find(x => x.id !== st.a).id;
    st.screen = 'compare'; draw();
  }, 30);
}
function next() { st.game = E.step(st.game, st.plan); st.plan.open = []; st.plan.rest = false; st.plan.order = 0; }
function after() {
  save(); draw(true);
  const e = E.eventOf(st.game); if (e) return open(V.eventBox(st.game, e));
  if (st.game.over) { st.screen = 'result'; draw(); return; }
  const n = st.game.ledger.at(-1)?.limit; if (n) toast(n === 'time' ? '주문을 처리할 시간이 모자랐습니다' : '재고가 모자라 주문을 놓쳤습니다');
}
async function refresh(first) { if (st.demo) return; try { const s = await Api.status(first); const ch = s.key !== st.key; Object.assign(st, { key: s.key, editable: s.editable, quota: s.quota, demo: !!s.demo }); $('#top').innerHTML = V.top(st); return ch; } catch (e) { toast(e.message); } }

const ACT = {
  settings: () => open(V.settings(st)), assume: () => open(V.assume(st), true), close: () => dlg.close(),
  new: () => { st.cfg = copy(PRESETS[0].cfg); Object.assign(st.cfg.brand, { name: '', line: '' }); st.cfg.product.name = '내 제품'; st.names = null; go('setup'); $('[id="brand.name"]').focus(); },
  preset: d => { st.cfg = copy(PRESETS.find(p => p.id === d.id).cfg); st.names = null; go('setup'); },
  target: d => { const t = st.cfg.targets, i = t.indexOf(d.id); i < 0 ? t.push(d.id) : t.splice(i, 1); draw(true); },
  research: () => research(), usesample: () => research(false),
  tab: d => { st.tab = d.id; draw(true); }, start: () => begin(),
  sel: d => { st.sel = d.id; draw(true); },
  open: d => { const o = st.plan.open, i = o.indexOf(d.id); i < 0 ? o.push(d.id) : o.splice(i, 1); if (i < 0 && !st.plan.ads[d.id]) st.plan.ads[d.id] = 200000; save(); draw(true); },
  survey: async d => { // 설정 때 고르지 않은 나라의 자료를 뒤늦게 읽는다
    const g = st.game; st.surveying = d.id; draw(true);
    try { const s = await Api.loadSignals({ ...g.cfg, home: d.id, targets: [] }, st.key); if (st.game.seed === g.seed) st.game.signals[d.id] = s[d.id]; } catch (e) { toast(e.message); }
    st.surveying = null; save(); draw(true);
  },
  focus: d => { const f = st.plan.focus, i = f.indexOf(d.id); if (i >= 0) f.splice(i, 1); else { f.push(d.id); if (f.length > 2) f.shift(); } save(); draw(true); },
  step: () => { next(); after(); },
  step3: () => { for (let i = 0; i < 3 && !st.game.over && !st.game.pending; i++) next(); after(); },
  event: () => open(V.eventBox(st.game, E.eventOf(st.game))),
  choose: d => { st.game = E.applyEvent(st.game, +d.id); dlg.close(); const r = st.game.ledger.at(-1).event.result; after(); toast(r); },
  again: () => { st.cfg = copy(st.game.cfg); st.signals = copy(st.game.signals); begin(); },
  adopt: d => { const s = st.strats.find(x => x.id === d.id); if (st.game) { st.cfg = copy(st.game.cfg); st.signals = copy(st.game.signals); } begin(s); toast(`"${s.name}" 계획으로 시작합니다`); },
  delkey: async () => { try { await Api.saveKey(''); await refresh(); dlg.close(); draw(true); toast('저장된 키를 지웠습니다'); } catch (e) { toast(e.message); } },
  resetasm: () => { st.params = copy(MARKETS); save(); open(V.assume(st), true); },
  category: d => { st.cfg.product.category = { key: d.id, name: d.name }; save(); draw(true); },
  copy: async () => {
    const g = st.game, L = g.ledger, t = [`[Launch Lab] ${g.cfg.brand.name} ${g.month}개월 시뮬레이션`, `시작 ${won(g.cfg.founder.capital)} → 잔고 ${won(Math.max(0, g.cash))}, 총매출 ${won(L.reduce((a, x) => a + x.revenue, 0))}`, ...V.diagnose(g).map(x => `- ${x[0]}`), '시장 데이터 출처: GenRank.com / 매출과 난이도는 Launch Lab 계산값'].join('\n');
    try { await navigator.clipboard.writeText(t); toast('결과를 복사했습니다'); } catch { toast('복사하지 못했습니다'); }
  },
  namecheck: async () => {
    const name = st.cfg.brand.name.trim(), hits = []; st.checking = true; draw(true);
    try {
      let same = false;
      for (const [id, m] of Object.entries(MARKETS)) if (m.index) for (const e of await Api.findBrand(name, m.index)) if (['exact', 'name', 'alias', 'sound'].includes(e.match?.kind)) {
        const eq = [e.name, ...(e.aliases || [])].some(x => String(x).toLowerCase().replace(/\s/g, '') === name.toLowerCase().replace(/\s/g, '')); same ||= eq; hits.push({ name: e.name, market: id });
      }
      st.cfg.brand.collision = same; st.names = { for: st.cfg.brand.name, hits: hits.slice(0, 8) };
    } catch (e) { st.names = { for: st.cfg.brand.name, error: e.message, hits: [] }; }
    st.checking = false; save(); if (st.screen === 'research') draw(true);
  },
};

document.addEventListener('click', e => {
  const b = e.target.closest('[data-act],[data-go]'); if (!b || b.disabled) return;
  if (b.dataset.go) return go(b.dataset.go);
  if (b.closest('form')) e.preventDefault();
  ACT[b.dataset.act]?.(b.dataset);
});
dlg.addEventListener('cancel', e => { if (dlg.querySelector('.choice')) e.preventDefault(); });
let cats;
document.addEventListener('input', async e => {
  const t = e.target, d = t.dataset;
  if (d.cfg || t.name && t.closest('#setup')) {
    const path = d.cfg || t.name, num = ['number', 'range'].includes(t.type);
    setPath(st.cfg, path, num ? Math.max(0, +t.value || 0) : t.value);
    if (path === 'brand.name') { delete st.cfg.brand.collision; st.names = null; }
    if (path === 'home') st.cfg.targets = st.cfg.targets.filter(x => x !== t.value);
    if (path === 'product.kind' || path === 'home') return draw(true);
    outs(); $('#econ').innerHTML = V.econ(st);
  } else if (d.plan) {
    setPath(st.plan, d.plan, t.type === 'checkbox' ? t.checked : t.type === 'select-one' ? t.value : Math.max(0, +t.value || 0));
    if (d.plan === 'autoOrder') { save(); return draw(true); }
    const o = V.planOut(st); document.querySelectorAll('[data-pout]').forEach(x => { x.textContent = o[x.dataset.pout]; });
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
document.addEventListener('change', e => { if (e.target.dataset.plan || e.target.dataset.cfg || e.target.dataset.asm || e.target.closest('#setup')) save(); });
document.addEventListener('submit', async e => {
  e.preventDefault(); if (e.target.id !== 'keyform') return;
  const i = $('#key'), m = $('#keymsg'), b = e.target.querySelector('.go'); m.className = ''; m.textContent = '젠랭크에 확인하는 중'; b.disabled = true;
  try {
    const r = await Api.saveKey(i.value); if (!i.value.trim()) throw new Error('키를 넣어 주세요.');
    i.value = ''; cats = null; st.sigFor = null; await refresh(); dlg.close(); draw(true); toast(r.saved ? '젠랭크에 연결했습니다' : '연결했습니다. 서버를 끄면 키를 다시 넣어야 합니다');
  } catch (err) { m.className = 'err'; m.textContent = err.message; b.disabled = false; }
});

restore(); await refresh(true); draw();

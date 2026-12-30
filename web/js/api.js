// 서버와 주고받기. 화면은 젠랭크 키를 읽을 수 없다.
import { signals, assumedSignals, pricesIn, priceSummary } from './genrank.js';
import { sampleSignals } from './sample.js';
import { MARKETS } from './markets.js';
export class ApiError extends Error { constructor(code, msg, wait) { super(msg); this.code = code; this.wait = wait; } }
const TEXT = {
  NO_KEY: '젠랭크 키가 없습니다. 오른쪽 위 "키 연결"에서 넣어 주세요.',
  UNAUTHORIZED: '젠랭크가 키를 거절했습니다. 키를 새로 발급했다면 다시 넣어 주세요.',
  QUOTA_EXCEEDED: '젠랭크에 물어볼 수 있는 횟수를 다 썼습니다.', BUSY: '오늘 이 사이트에서 새로 조사할 수 있는 횟수를 다 썼습니다.',
  RATE_LIMITED: '1분에 보낼 수 있는 요청을 넘었습니다.', OFFLINE: '젠랭크에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.',
  NOT_FOUND: '이 시장에는 이 분야 측정이 없습니다.', UNAVAILABLE: '젠랭크가 잠시 응답하지 않습니다.',
};
const sleep = ms => new Promise(r => setTimeout(r, ms));
export const SPENT = ['QUOTA_EXCEEDED', 'BUSY']; // 오늘은 다시 눌러도 같은 답이 온다
const when = s => (s > 100000 ? `${Math.round(s / 86400)}일 뒤` : s > 5400 ? `약 ${Math.round(s / 3600)}시간 뒤` : s > 0 ? '1시간쯤 뒤' : '한국 시간 밤 12시가 지나면');
const spent = (code, wait) => `${TEXT[code]} ${when(wait)}에 다시 받을 수 있습니다. 그때까지는 저장해 둔 분야만 실제 자료로 볼 수 있습니다.`.replace('지나면에', '지나면');
async function get(url) {
  let r, b;
  try { r = await fetch(url); b = await r.json(); } catch { const e = new ApiError('SERVER', '서버에 연결하지 못했습니다. 인터넷을 확인하고 다시 시도해 주세요.'); e.none = r?.status === 404; throw e; }
  if (!r.ok) throw new ApiError(b.code || 'ERROR', SPENT.includes(b.code) ? spent(b.code, b.retry_after_seconds) : TEXT[b.code] || b.error || '알 수 없는 오류', b.retry_after_seconds);
  return b;
}
// 서버 없이 화면만 올린 곳(GitHub Pages)은 이 주소가 없다고(404) 답한다. 그때는 예시 데이터로만 돈다.
// 서버가 있는데 잠깐 끊긴 것이면 몇 번 더 물어본다. 한 번 놓쳤다고 실제 자료를 두고 예시로 돌지 않게 한다
export async function status(first, wait = 700) {
  for (let n = 1; ; n++) {
    try { return await get('api/status'); } catch (e) { if (!first) throw e; if (e.none || n > 3) return { key: false, editable: false, demo: true, quota: {} }; await sleep(wait * n); }
  }
}
let kept = () => {};
export const onKept = fn => { kept = fn; }; // 서버가 보관본으로 답하기 시작하면 화면의 연결 표시도 바꾼다
const gr = async (path, language, q = {}) => { const b = await get(`api/gr${path}?${new URLSearchParams({ language, ...q })}`); if (b.saved) kept(); return b; };
export async function saveKey(key) {
  let r, b;
  try { r = await fetch('api/key', { method: 'POST', body: JSON.stringify({ key }) }); b = await r.json(); } catch { throw new ApiError('SERVER', '서버에 연결하지 못했습니다. 인터넷을 확인하고 다시 시도해 주세요.'); }
  if (!r.ok) throw new ApiError(b.code, b.error);
  return b;
}
export const categories = async () => { const r = await gr('/categories', 'ko'), L = r.data.categories || []; L.saved = !!r.saved; return L; };
export const findBrand = async (name, language) => (await gr('/entities/search', language, { q: name, limit: 5 })).data.entities || [];

async function patient(fn, say) { // 1분 제한은 기다렸다가 다시. 여러 사람이 함께 쓰면 몇 번 걸릴 수 있다
  for (let n = 0; ; n++) {
    try { return await fn(); } catch (e) {
      if (e.code !== 'RATE_LIMITED' || !(e.wait <= 65) || n >= 4) throw e;
      for (let s = Math.ceil(e.wait) + 1; s > 0; s--) { say(`젠랭크의 1분 제한 때문에 ${s}초 기다립니다`); await sleep(1000); }
    }
  }
}

// 이 분야를 물은 AI 답변에 적힌 가격 (질문 3개)
export async function answerPrices(key, say = () => {}) {
  const qs = ((await patient(() => gr(`/categories/${key}/questions`, 'ko', { limit: 100 }), say)).data.questions || []).filter(q => q.status !== 'retired');
  const rank = q => (/가격|가성비|비용|저렴|얼마/.test(q.text) ? 1e9 : 0) + (+q.signals?.naver_mobile || 0) + (+q.signals?.google || 0);
  const pick = qs.sort((a, b) => rank(b) - rank(a)).slice(0, 3), all = [];
  let week = null;
  for (const q of pick) { const d = (await patient(() => gr(`/questions/${q.slug}/results`, 'ko'), say)).data; week = d.week_start || week; for (const r of d.responses || []) all.push(...pricesIn(r.response_text, 'ko')); }
  return { sum: priceSummary(all), n: all.length, week, questions: pick.map(q => ({ text: q.text, slug: q.slug })) };
}

export async function loadSignals(cfg, useReal, say = () => {}, only) {
  // 고르지 않은 나라도 한 화면에서 비교하도록 모두 준비한다
  const ids = only || [cfg.home, ...Object.keys(MARKETS).filter(t => t !== cfg.home)], out = {};
  let done = 0; const total = ids.filter(id => MARKETS[id].index).length * 3;
  for (const id of ids) {
    const lang = MARKETS[id].index;
    if (!lang) { out[id] = assumedSignals(); continue; }
    if (!useReal || !cfg.product.category) { out[id] = sampleSignals(lang); continue; }
    const k = `/categories/${cfg.product.category.key}`, got = [];
    try {
      for (const [path, q, what] of [['/matrix', { limit: 50 }, '경쟁 브랜드'], ['/citations', { limit: 20, urls: 0 }, '인용 출처'], ['/questions', { limit: 100 }, '고객 질문']]) {
        const msg = `${MARKETS[id].name} ${what} 읽는 중`; say(msg, done / total);
        got.push(await patient(() => gr(k + path, lang, q), m => say(m, done / total))); done++;
      }
      out[id] = signals(got[0].data, got[1].data, got[2].data); out[id].stale = got.some(g => g.stale); out[id].saved = got.some(g => g.saved);
      if (!out[id].comp.length) { out[id] = { ...assumedSignals(), missing: true }; }
    } catch (e) {
      const later = SPENT.includes(e.code) && id !== ids[0]; // 첫 시장은 읽었는데 한도가 끝난 것. 나머지는 가정값으로 두고 나중에 다시 읽는다
      if (e.code !== 'NOT_FOUND' && !later) throw e;
      out[id] = { ...assumedSignals(), [later ? 'later' : 'missing']: true }; done += 3 - got.length;
    }
  }
  return out;
}

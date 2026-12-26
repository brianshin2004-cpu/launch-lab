// 서버와 주고받기. 화면은 젠랭크 키를 읽을 수 없다.
import { signals, assumedSignals } from './genrank.js';
import { sampleSignals } from './sample.js';
import { MARKETS } from './markets.js';
export class ApiError extends Error { constructor(code, msg, wait) { super(msg); this.code = code; this.wait = wait; } }
const TEXT = {
  NO_KEY: '젠랭크 키가 없습니다. 오른쪽 위 "키 연결"에서 넣어 주세요.',
  UNAUTHORIZED: '젠랭크가 키를 거절했습니다. 키를 새로 발급했다면 다시 넣어 주세요.',
  QUOTA_EXCEEDED: '오늘 또는 이번 달 젠랭크 사용량을 다 썼습니다. 이미 받은 분야는 계속 볼 수 있습니다.',
  BUSY: '오늘 이 사이트에서 새로 조사할 수 있는 횟수를 다 썼습니다. 이미 조사된 분야는 볼 수 있습니다.',
  RATE_LIMITED: '1분에 보낼 수 있는 요청을 넘었습니다.', OFFLINE: '젠랭크에 연결하지 못했습니다. 인터넷 연결을 확인해 주세요.',
  NOT_FOUND: '이 시장에는 이 분야 측정이 없습니다.', UNAVAILABLE: '젠랭크가 잠시 응답하지 않습니다.',
};
async function get(url) {
  let r, b;
  try { r = await fetch(url); b = await r.json(); } catch { throw new ApiError('SERVER', 'Launch Lab 서버가 꺼져 있습니다. 서버를 다시 켜 주세요.'); }
  if (!r.ok) throw new ApiError(b.code || 'ERROR', TEXT[b.code] || b.error || '알 수 없는 오류', b.retry_after_seconds);
  return b;
}
// 서버 없이 화면만 올린 곳(GitHub Pages)에서는 예시 데이터로만 돈다
export async function status(first) {
  try { return await get('api/status'); } catch (e) { if (first) return { key: false, editable: false, demo: true, quota: {} }; throw e; }
}
const gr = (path, language, q = {}) => get(`api/gr${path}?${new URLSearchParams({ language, ...q })}`);
export async function saveKey(key) {
  let r, b;
  try { r = await fetch('api/key', { method: 'POST', body: JSON.stringify({ key }) }); b = await r.json(); } catch { throw new ApiError('SERVER', 'Launch Lab 서버가 꺼져 있습니다.'); }
  if (!r.ok) throw new ApiError(b.code, b.error);
  return b;
}
export const categories = async () => (await gr('/categories', 'ko')).data.categories || [];
export const findBrand = async (name, language) => (await gr('/entities/search', language, { q: name, limit: 5 })).data.entities || [];

const sleep = ms => new Promise(r => setTimeout(r, ms));
async function patient(fn, say) { // 1분 제한은 기다렸다가 한 번 더
  try { return await fn(); } catch (e) {
    if (e.code !== 'RATE_LIMITED' || !(e.wait <= 65)) throw e;
    for (let s = Math.ceil(e.wait) + 1; s > 0; s--) { say(`젠랭크의 1분 제한 때문에 ${s}초 기다립니다`); await sleep(1000); }
    return fn();
  }
}

export async function loadSignals(cfg, useReal, say = () => {}) {
  const ids = [cfg.home, ...cfg.targets.filter(t => t !== cfg.home)], out = {};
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
      out[id] = signals(got[0].data, got[1].data, got[2].data); out[id].stale = got.some(g => g.stale);
      if (!out[id].comp.length) { out[id] = { ...assumedSignals(), missing: true }; }
    } catch (e) {
      if (e.code !== 'NOT_FOUND') throw e;
      out[id] = { ...assumedSignals(), missing: true }; done += 3 - got.length;
    }
  }
  return out;
}

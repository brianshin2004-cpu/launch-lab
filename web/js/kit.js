// 사건을 쓰는 도구. 사건 파일(events.js, tales.js)이 함께 쓴다
import { cut, last, openIds, modOf, joyOf } from './state.js';
export const abroad = s => openIds(s).filter(id => id !== s.cfg.home), goods = s => s.cfg.product.kind === 'goods', K = s => s.cfg.product.kind, H = s => s.markets[s.cfg.home];
export const all = (s, k, f) => openIds(s).forEach(id => { s.markets[id][k] = cut(f(s.markets[id][k]), 0, 1); });
export const joy = (s, d) => { s.joy = cut(joyOf(s) + d, 0, 100); }, trust = (s, d) => all(s, 'trust', x => x + d / 100), craft = (s, d) => { s.quality = cut(s.quality + d, 5, 100); };
export const mod = (s, k, v, left) => s.mods.push({ k, v, left }), fans = (s, add) => { H(s).fans = Math.max(0, (H(s).fans || 0) + add); }, crowd = s => openIds(s).reduce((a, id) => a + (s.markets[id].fans || 0), 0);
export const later = (s, id, wait, n) => (s.story ||= []).push({ at: s.month + wait, id, n });
export const missed = s => Math.max(12, Math.round(last(s)?.lost || 0)), num = (s, d) => Math.max(1, Math.round(s.ctx?.n || d));
export const month = s => Math.max(1, last(s)?.orders || 1), once = (s, id) => s.seen?.[id] == null;
export const buys = (s, f, lo, hi) => cut(Math.round(month(s) * f / 5) * 5, lo, hi); // 지난달 판매량에 맞춘 수량
export const tie = (s, who) => s.bond?.[who] || 0; // 인물과의 사이. 선택의 tie가 쌓인다
export const part = (s, x) => { s.flags.share = 1 - (1 - (s.flags.share || 0)) * (1 - x); }; // 이익을 나눌 사람이 늘어난다

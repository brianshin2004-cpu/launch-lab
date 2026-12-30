// 초기화의 범위. 이 앱이 만든 저장 칸만 이름으로 지운다. localStorage.clear() 는 쓰지 않는다
import { store } from './fmt.js';
import { KEY as ORDERS } from './order.js';
import { KEY as LETTERS } from './future.js';
import { KEY as NOTES } from './notes.js';
export const SAVES = ['launchlab.v1', ORDERS, LETTERS, NOTES];
export function wipeAll(box = store()) { for (const k of SAVES) try { box.removeItem(k); } catch { /* 저장을 막아 둔 브라우저 */ } }
// 현재 게임만: 하던 판과 그 계획만 비운다. 도감과 기록(album), 테스트 결과(me), 편지, 계산서, 노트, 설정은 그대로
export function freshGame(st) { return Object.assign(st, { game: null, plan: null, cfg: null, signals: null, sigFor: null, draft: null, road: [], log: [], snaps: [], swing: null, strats: null, adv: null, advFor: null, tips: null, scout: null, fork: null, weigh: null, was: null, monthly: null, then: null, view: 'todo' }); }

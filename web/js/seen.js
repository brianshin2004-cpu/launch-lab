// GenRank가 잰 값과, 그 값을 잰 페이지로 가는 링크. "원본"을 따로 달지 않고 숫자 옆에 있는 낱말을 링크로 쓴다
import { h, int } from './ui.js';
import { josa } from './fmt.js';
import { link } from './genrank.js';
import * as O from './order.js';

const to = (kind, id, t) => h`<a href="${link('ko', kind, id)}" target="_blank" rel="noopener">${t}</a>`;
export const ask = (seat, t) => to('q', seat.slug, t), cat = (seat, t) => to('c', seat.key, t); // ask: 이 질문의 답변, cat: 이 분야의 순위
// "노트북 들어가는 출근용 가방" -> "가방", "가장 좋은 노트와 다이어리" -> "노트와 다이어리"
export const noun = text => { const w = O.thing(text).split(' '); return w.slice(/[와과]$/.test(w.at(-2) || '') ? -2 : -1).join(' '); };
// 찾는 횟수보다 AI가 부른 이름이 많은 물건. volume: 이 질문의 월 검색 수, found: 4주 동안 AI들이 부른 이름 수. 검색 수는 사람 수도 판매량도 아니다
export const rare = seat => seat?.volume > 0 && seat.found > seat.volume ? [`이 ${josa(noun(seat.text), '을', '를')} 찾는 검색은 한 달 ${int(seat.volume)}번인데, AI가 부른 이름은`, `${int(seat.found)}개`] : null;
// 그런 물건이 몇 개인가. 매번 다시 세고, 절반보다 적어지면(most) 앞세워 말하지 않는다
export function crowd(seats) { const L = (seats || []).filter(x => x.volume > 0 && x.found > 0), n = L.filter(rare).length; return L.length < 10 ? null : { q: L.length, n, most: n * 2 >= L.length }; }
export const counted = seat => h`<p class="small1">${ask(seat, `조건은 GenRank.com ${O.said(seat.nw || seat.week)} 주 답변에서 셈`)}</p>`;
export const fieldLink = (index, key, week) => key && link(index, 'c', key) ? h` <a href="${link(index, 'c', key)}" target="_blank" rel="noopener">GenRank.com의 이 분야</a>${week ? `, ${+week.slice(5, 7)}월 ${+week.slice(8, 10)}일 주` : ''}.` : ''; // 게임 속 경쟁 브랜드의 횟수가 나온 곳

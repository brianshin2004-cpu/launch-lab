// 첫 달 같이 하기. 설명을 먼저 읽히지 않고, 지금 누를 곳 하나만 짚어 준다. 직접 누르면 다음으로 넘어간다.
// st.tour: 없음(아직) | 'on'(첫 달을 고르는 중) | 'num'(한 달을 보낸 뒤 숫자 하나 눌러 보기) | 'off'(마쳤거나 건너뜀)
import { h, raw } from './ui.js';
import { faceSvg } from './pixel.js';
import { BUZZ, buzzOf, canBuzz } from './buzz.js';

export const STEPS = {
  buzz: '어디에 알릴까요? 아래에서 하나를 눌러 보세요.',
  project: '좋아요. 이번 달에 할 일도 하나 눌러 보세요.',
  run: '준비가 끝났습니다. 눌러서 한 달을 보내 보세요.',
  num: '한 달이 지났습니다. 통장 잔고를 눌러 보세요. 숫자마다 무슨 뜻인지 나옵니다.',
};
const ORDER = Object.keys(STEPS);
const some = g => BUZZ.some(b => b.opts.some(o => canBuzz(g, { ...buzzOf({ id: b.id, opt: o.id }), at: g.cfg.home })));

// 지금 짚어 줄 곳. 무엇을 골랐는지로 정하므로 순서를 바꿔 눌러도 어긋나지 않는다
export function tourAt(st) {
  const g = st.game; if (!g || g.over || g.pending) return null;
  if (st.tour === 'num') return g.month ? 'num' : null; if (st.tour !== 'on') return null;
  if (!st.plan.buzz && some(g)) return 'buzz';
  return !st.plan.project && st.tips?.projects?.length ? 'project' : 'run';
}
// 짚어 줄 곳 바로 옆에 붙는 말풍선. 그 차례가 아니면 비어 있다
export function coach(st, id) {
  if (tourAt(st) !== id) return ''; const n = ORDER.indexOf(id) + 1;
  return h`<div class="nudge coach" id="coach" role="note">${raw(faceSvg('mori', 'happy'))}<div><p>${STEPS[id]}</p><div class="row between"><span class="tiny sub" aria-label="${ORDER.length}단계 가운데 ${n}단계">${n} / ${ORDER.length}</span><button class="link" data-act="untour">안내 건너뛰기</button></div></div></div>`;
}
// 처음 쓰는 곳에서 한 번만 나오는 말풍선. st.hints: 이미 본 것. all: 안내를 건너뛴 사람에게는 꺼내지 않는다
export const HINTS = {
  scout: ['경쟁이 시작되면 저를 부르세요. 실제 AI 추천 횟수를 보고 덜 굳은 시장을 찾고, 옮기면 어떻게 될지 먼저 보여 드립니다.', 'mori'],
  market: ['지난달에 왜 이만큼 팔렸는지 나옵니다. 구매율을 깎는 것 옆의 단추로 가격이나 글 쓸 곳을 바로 고칠 수 있습니다.', 'mori'],
  books: ['통장이 어떻게 움직였는지 보는 곳입니다. 업적을 이루면 경영에 쓰이는 보상도 받습니다.', 'mori'],
};
export const hinted = (st, id) => !!(st.hints?.all || st.hints?.[id]) || !!tourAt(st) || !st.game?.month || st.game.over;
export const hint = (st, id) => hinted(st, id) ? '' : h`<div class="nudge coach first1" role="note">${raw(faceSvg('mori', 'happy'))}<div><p>${HINTS[id][0]}</p><div class="row between"><span class="tiny sub">처음 한 번만 나옵니다</span><button class="link" data-act="hint" data-id="${id}">알겠어요</button></div></div></div>`;
export const here = (st, id) => (tourAt(st) === id ? 'here' : '');
export const spent = tour => ({ on: 'num', num: 'off' }[tour] || tour); // 한 달을 실행하면 다음으로

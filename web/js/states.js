// 기다릴 때, 늦을 때, 젠랭크가 답하지 않을 때, 측정값이 비었을 때 보이는 화면을 모두 여기에 둔다.
// 어느 경우에도 숫자를 지어내서 채우지 않고, 까닭과 다음에 누를 단추를 함께 보인다. 시험은 tests/states.test.js
import { h } from './ui.js';
import { page } from './places.js';
import { SPENT } from './api.js';

export const LATE = 5000; // 이만큼(0.001초 단위) 답이 없으면 늦는다고 알린다

// 1. 기다리는 동안: 무엇을 받는 중인지와 진행 막대
export const loading = (msg, value) => h`<div class="load">
  <h2>시장을 조사하고 있습니다</h2>
  <progress max="1" value="${value || 0}"></progress>
  <p class="sub" aria-live="polite">${msg}</p>
</div>`;

// 2. 응답이 늦을 때: 기다리는 화면 아래에 까닭을 덧붙인다
export const late = () => h`<p class="late sub" role="status">응답이 늦습니다. 서버가 깨어나거나 젠랭크의 1분 제한을 기다리는 중일 수 있습니다. 이 화면을 그대로 두면 이어집니다.</p>`;

// 3. API 오류: 받지 못한 까닭과 다시 시도. 오늘 한도를 다 썼으면 다시 눌러도 같으므로 저장해 둔 분야를 권한다
export const failed = (msg, code, editable) => {
  const spent = SPENT.includes(code), badKey = ['NO_KEY', 'UNAUTHORIZED'].includes(code) && editable;
  return h`<div class="load" role="alert">
  <h2>${spent ? '오늘은 이 분야를 새로 조사할 수 없습니다' : '실제 데이터를 받지 못했습니다'}</h2>
  <p>${msg}</p>
  <div class="row" style="justify-content:center">
    ${spent ? h`<button class="btn go" data-go="setup">저장해 둔 분야 고르기</button>` : h`<button class="btn go" data-act="research">다시 시도</button>`}
    ${badKey ? h`<button class="btn" data-act="settings">키 연결</button>` : ''}
    <button class="btn" data-act="usesample">예시 데이터로 계속</button>
  </div>
</div>`;
};

// 4. 빈 결과: 측정값이 없으면 수량을 계산하지 않는다고 말하고, 할 수 있는 일을 준다
export const empty = () => h`<div class="mymsg" role="status">
  <p><b>지금은 AI 추천 측정값이 비어 있어 수량을 계산하지 못합니다.</b></p>
  <p>없는 값을 지어내서 채우지 않습니다. 잠시 뒤 다시 불러와 주세요. 게임은 예시 데이터로 지금도 할 수 있습니다.</p>
</div>
<button type="button" class="cta" data-act="reload">다시 불러오기</button>
<a class="line2" href="${page('market')}">저장된 시장 분석 보기</a>`;

// 주소. 화면이 바뀌면 주소도 바뀌어, 새로 고치거나 주소를 보내도 같은 곳이 열린다
export const SITE = 'https://launch-lab-x0og.onrender.com';
const PAGE = { quiz: 'test', shopnew: 'simulation', setup: 'simulation', research: 'simulation', compare: 'simulation', play: 'simulation', result: 'simulation' };
const NAME = { test: '창업가 유형 테스트 | 나도 CEO 재질일까?', simulation: '24개월 창업 시뮬레이션 | Launch Lab', '': '내일 첫 재고, 몇 개 주문할까? | Launch Lab' };
export const root = () => location.pathname.replace(/(test|simulation|letter|index\.html)$/, '');
export const served = () => root() === '/'; // 화면 파일만 올린 곳(GitHub Pages)에는 주소마다 답해 줄 서버가 없다
let tail = ''; export const keepDemo = () => { tail = '?demo'; }; // 시연 모드는 새로 고쳐도 이어지게 주소에 남겨 둔다
export const urlOf = screen => (served() ? `/${PAGE[screen] || ''}` : root()) + tail;
export const titleOf = screen => NAME[PAGE[screen] || ''];
export const page = p => served() ? `/${p}` : `${SITE}/${p}`; // 서버가 그려 주는 페이지로 가는 주소
export const entry = () => served() ? location.pathname.slice(1) : '';

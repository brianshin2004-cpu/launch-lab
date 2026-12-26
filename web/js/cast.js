// 등장인물. 모두 지어낸 사람이다. 생김새는 pixel.js의 WHO에 같은 이름으로 있다
export const CAST = {
  mori: { name: '모리', role: '경영 파트너' },
  maker: { name: '박 공장장', role: '물건을 만들어 주는 공장' },
  fan: { name: '은지', role: '첫 단골손님' },
  star: { name: '리나', role: '인플루언서' },
  rival: { name: '태오', role: '라이벌 사장님' },
  yujin: { name: '유진', role: '까다로운 고객' },
  post: { name: '민수 기사님', role: '택배 기사' },
  senior: { name: '오 선배', role: '먼저 창업한 선배' },
};
// 오래 가는 사이. 선택이 쌓이면 부르는 이름이 바뀌고, 이어지는 사건도 달라진다
const TIES = { rival: ['앙숙', '라이벌 사장님', '협업 파트너'], star: ['등 돌린 사이', '인플루언서', '우리 편 인플루언서'], yujin: ['돌아선 고객', '까다로운 고객', '제일 든든한 팬'] };
export const FRIENDS = Object.keys(TIES);
export const roleOf = (id, s) => { const v = s?.bond?.[id] || 0; return TIES[id] ? TIES[id][v <= -2 ? 0 : v >= 2 ? 2 : 1] : CAST[id]?.role; };

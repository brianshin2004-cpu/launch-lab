// 처음 창업하는 사람을 위한 출발값. 시세 조사가 아니라 Launch Lab이 정한 가정값이다. [낮음, 보통, 높음]
export const TYPES = {
  goods: {
    scent: { name: '향·화장품', price: [15000, 36000, 80000], cost: [4000, 9000, 20000], batch: 150, eg: '고체 향 20g' },
    food: { name: '식품·간식', price: [8000, 18000, 35000], cost: [3000, 7000, 14000], batch: 300, eg: '쌀 과자 선물 상자' },
    fashion: { name: '패션·잡화', price: [20000, 45000, 120000], cost: [8000, 16000, 45000], batch: 100, eg: '캔버스 가방' },
    home: { name: '생활용품', price: [10000, 25000, 60000], cost: [4000, 9000, 22000], batch: 200, eg: '접이식 독서대' },
    hobby: { name: '문구·취미', price: [5000, 15000, 40000], cost: [1500, 5000, 14000], batch: 300, eg: '스티커와 메모지 묶음' },
  },
  digital: {
    template: { name: '템플릿·서식', price: [9000, 29000, 79000], cost: [0, 0, 1000], eg: '영상 편집 템플릿' },
    course: { name: '전자책·강의', price: [29000, 89000, 250000], cost: [0, 2000, 10000], eg: '퇴근 후 사진 강의' },
    app: { name: '유료 앱·게임', price: [2900, 6900, 19000], cost: [0, 300, 1000], eg: '집중 타이머 앱' },
    asset: { name: '음원·그래픽 소재', price: [12000, 35000, 90000], cost: [0, 0, 2000], eg: '배경 음악 묶음' },
  },
  saas: {
    personal: { name: '개인용 구독 앱', price: [4900, 9900, 19000], cost: [100, 500, 2000], eg: '습관 기록 앱' },
    shop: { name: '가게·소상공인 도구', price: [15000, 29000, 59000], cost: [500, 1500, 5000], eg: '예약 페이지' },
    team: { name: '팀·전문가 도구', price: [29000, 59000, 150000], cost: [1000, 4000, 15000], eg: '계약서 관리 도구' },
  },
  service: {
    coach: { name: '1:1 상담·코칭', price: [50000, 120000, 300000], cost: [0, 3000, 15000], eg: '이력서 상담 1회' },
    make: { name: '디자인·제작 대행', price: [150000, 400000, 1500000], cost: [5000, 20000, 100000], eg: '로고 디자인' },
    write: { name: '번역·글쓰기', price: [30000, 90000, 300000], cost: [0, 3000, 20000], eg: '상품 설명 번역' },
  },
};

// 완성도: 점수마다 무엇을 끝낸 상태인지
const L = [25, 40, 55, 70, 85];
const STEPS = {
  goods: ['아이디어와 그림만 있음', '손으로 만든 시제품이 있음', '10명이 써 봤고 고칠 점을 앎', '모르는 사람에게 팔아 봤고 큰 불만이 없음', '여러 번 고쳤고 다시 사는 사람이 있음'],
  digital: ['기획과 시안만 있음', '내가 직접 쓰는 첫 버전이 있음', '10명이 써 봤고 고칠 점을 앎', '공개했고 큰 오류가 없음', '꾸준히 쓰고 추천하는 사람이 있음'],
  service: ['무엇을 팔지 정했음', '무료로 한두 번 해 봤음', '아는 사람에게 해 주고 의견을 받았음', '돈을 받고 3번 이상 했음', '좋은 후기와 재의뢰가 있음'],
};
export const qualitySteps = kind => (STEPS[kind] || STEPS.digital).map((text, i) => ({ at: L[i], text }));
export const nearStep = q => L.reduce((a, b) => Math.abs(b - q) < Math.abs(a - q) ? b : a);
export const stepOf = (kind, q) => { const s = qualitySteps(kind); let i = -1; s.forEach((x, k) => { if (q >= x.at) i = k; }); return { now: s[i] || null, next: s[i + 1] || null }; };

// 제품 종류마다 실제로 쓰는 판매처. 수수료 숫자는 markets.js 의 CHANNELS
export const CHANNEL_TEXT = {
  goods: { own: ['내 쇼핑몰', '수수료 3.5%. 손님을 직접 모아야 합니다.'], market: ['오픈마켓', '쿠팡·아마존 같은 곳. 방문이 많고 수수료 15%.'], both: ['둘 다', '수수료 평균 9.5%. 관리 시간이 더 듭니다.'] },
  digital: { own: ['내 웹사이트', '수수료 3.5%. 파일을 직접 전달합니다.'], store: ['앱스토어', '앱스토어·구글 플레이. 수수료 15%, 믿고 결제합니다.'], market: ['디지털 마켓', '템플릿·강의 플랫폼. 방문이 많고 수수료 15%.'], both: ['웹과 플랫폼', '수수료 평균 9.5%. 관리 시간이 더 듭니다.'] },
  saas: { own: ['웹에서 바로 가입', '수수료 3.5%. 가장 많이 남습니다.'], store: ['앱스토어', '앱스토어·구글 플레이 구독. 수수료 15%.'], market: ['업무 도구 마켓', '쇼핑몰·협업 도구의 추가 앱 장터. 수수료 15%.'], both: ['웹과 플랫폼', '수수료 평균 9.5%. 관리 시간이 더 듭니다.'] },
  service: { own: ['내 웹사이트', '수수료 3.5%. 단골을 만들기 좋습니다.'], market: ['재능 마켓', '크몽·업워크 같은 곳. 문의가 많고 수수료 15%.'], both: ['둘 다', '수수료 평균 9.5%. 관리 시간이 더 듭니다.'] },
};
export const channelName = cfg => (CHANNEL_TEXT[cfg.product.kind][cfg.channel] || CHANNEL_TEXT[cfg.product.kind].own)[0];

// 돈과 시간의 추천 범위 [낮음, 보통, 높음]
export const MONEY = {
  'founder.capital': { goods: [8e6, 2e7, 5e7], digital: [2e6, 8e6, 2e7], saas: [5e6, 15e6, 4e7], service: [1e6, 5e6, 15e6] },
  'founder.living': [1e6, 1.6e6, 3e6],
};

export const typeOf = p => TYPES[p.kind][p.type] || Object.values(TYPES[p.kind])[0];
export function rangeOf(cfg, path) {
  const p = cfg.product, t = typeOf(p);
  if (path === 'product.price' || path === 'product.refPrice') return t.price;
  if (path === 'product.cost') return t.cost;
  if (path === 'product.firstBatch') return [Math.round(t.batch * 0.3 / 10) * 10, t.batch, t.batch * 3];
  const m = MONEY[path]; return m ? (Array.isArray(m) ? m : m[p.kind]) : null;
}
export function defaultsFor(kind, type) {
  const k = TYPES[kind][type] ? type : Object.keys(TYPES[kind])[0], t = TYPES[kind][k];
  return { kind, type: k, price: t.price[1], cost: t.cost[1], refPrice: t.price[1], firstBatch: t.batch || 0 };
}
// 종류를 바꾸면 숫자도 그 종류의 출발값으로 바꾼다. 전에 적던 값은 따로 두었다가 돌아오면 되살린다.
export function switchKind(cfg, kind, type) {
  const p = cfg.product, key = x => `${x.kind}/${x.type || ''}`, keep = ['kind', 'type', 'price', 'cost', 'refPrice', 'firstBatch'];
  cfg.drafts ||= {};
  cfg.drafts[key(p)] = Object.fromEntries(keep.map(k => [k, p[k]]));
  const d = defaultsFor(kind, type), old = cfg.drafts[key(d)];
  Object.assign(p, old || d);
  if (!CHANNEL_TEXT[kind][cfg.channel]) cfg.channel = 'own';
  if (kind !== 'goods') cfg.ship = 'direct';
  return !!old;
}

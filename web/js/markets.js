// 시장 가정값. 통계가 아니라 시뮬레이션용 기본값이며 '가정값' 화면에서 고칠 수 있다.
// index: 젠랭크 지수 언어(ko/en/ja). null이면 젠랭크 데이터가 없는 시장.
export const MARKETS = {
  KR: { name: '한국', index: 'ko', lat: 36.5, lon: 128, demand: 1.0, cpc: 1.0, ship: 9000, tax: 0.10, priceLevel: 1.0, fxVol: 0.022, entry: 600000 },
  US: { name: '북미', index: 'en', lat: 39, lon: -98, demand: 4.5, cpc: 2.2, ship: 19000, tax: 0.07, priceLevel: 1.35, fxVol: 0.022, entry: 2500000 },
  JP: { name: '일본', index: 'ja', lat: 36, lon: 138, demand: 1.9, cpc: 1.4, ship: 11000, tax: 0.10, priceLevel: 1.1, fxVol: 0.025, entry: 1800000 },
  GB: { name: '영국', index: null, lat: 54, lon: -2, demand: 1.3, cpc: 1.8, ship: 20000, tax: 0.20, priceLevel: 1.25, fxVol: 0.022, entry: 2200000 },
  DE: { name: '독일', index: null, lat: 51, lon: 10, demand: 1.6, cpc: 1.6, ship: 20000, tax: 0.19, priceLevel: 1.2, fxVol: 0.02, entry: 2600000 },
  SG: { name: '동남아', index: null, lat: 3, lon: 103, demand: 1.7, cpc: 0.6, ship: 12000, tax: 0.09, priceLevel: 0.75, fxVol: 0.018, entry: 1500000 },
  IN: { name: '인도', index: null, lat: 22, lon: 79, demand: 2.4, cpc: 0.35, ship: 15000, tax: 0.18, priceLevel: 0.5, fxVol: 0.018, entry: 1500000 },
  BR: { name: '브라질', index: null, lat: -12, lon: -51, demand: 1.4, cpc: 0.5, ship: 24000, tax: 0.25, priceLevel: 0.65, fxVol: 0.035, entry: 1900000 },
};

export const MARKET_FIELDS = {
  demand: ['수요 크기', '한국을 1로 볼 때'], cpc: ['광고 단가', '한국을 1로 볼 때'],
  ship: ['해외 배송비', '한 건, 원'], tax: ['세금·관세', '판매가 대비 비율'],
  priceLevel: ['가격 수준', '한국을 1로 볼 때'], fxVol: ['환율 흔들림', '한 달 표준편차'],
  entry: ['진출 비용', '번역·인증·상표, 원'],
};

// 제품 종류별 가정값
export const KINDS = {
  goods:   { name: '실물 상품',     conv: 0.019, cpc: 420, hours: 0.16, repeat: 0.09, fade: 0.05, perUser: 0,    returns: 0.05, ref: 33000 },
  digital: { name: '디지털 상품',   conv: 0.0065, cpc: 420, hours: 0.03, repeat: 0.035, fade: 0.05, perUser: 0,    returns: 0.03, ref: 42000 },
  saas:    { name: '구독 소프트웨어', conv: 0.0038, cpc: 650, hours: 0.1, repeat: 0,    fade: 0.065, perUser: 700, returns: 0.01, ref: 22000 },
  service: { name: '온라인 서비스', conv: 0.007, cpc: 700, hours: 3.0,  repeat: 0.12, fade: 0.05, perUser: 0,    returns: 0.02, ref: 100000 },
};

export const TONES = {
  value:   { name: '가성비',     elastic: 1.9, note: '싸면 잘 팔리고, 비싸지면 빨리 떠납니다.' },
  premium: { name: '프리미엄',   elastic: 0.9, note: '비싸도 버티지만 완성도가 낮으면 외면받습니다.' },
  expert:  { name: '전문가용',   elastic: 1.1, note: '신뢰가 쌓일수록 구매율이 크게 오릅니다.' },
  ethical: { name: '가치·친환경', elastic: 1.2, note: '입소문이 잘 퍼지지만 원가 부담이 있습니다.' },
};

export const CHANNELS = {
  own:    { fee: 0.035, reach: 1.0,  trust: 0 },
  store:  { fee: 0.15,  reach: 1.25, trust: 0.15 },
  market: { fee: 0.15,  reach: 1.4,  trust: 0.1 },
  both:   { fee: 0.095, reach: 1.25, trust: 0.05 },
};

export const SHIPS = {
  direct: { name: '직접 포장·발송', hours: 1.0, cost: 1.0,  fixed: 0,      note: '고정비가 없지만 내 시간을 씁니다.' },
  tpl:    { name: '물류 대행',      hours: 0.3, cost: 0.9,  fixed: 350000, note: '월 35만원, 포장 시간이 70% 줄어듭니다.' },
  local:  { name: '현지 창고',      hours: 0.3, cost: 0.55, fixed: 700000, note: '월 70만원, 배송비가 절반이고 빨리 도착합니다.' },
};

export const STRENGTHS = { product: '제품 만들기', content: '콘텐츠·홍보', sales: '영업·제휴', support: '운영·응대' };

export const SOURCE_TYPES = {
  portal: '포털', social: 'SNS', community: '커뮤니티', directory: '목록·리뷰 사이트', shopping: '쇼핑몰',
  media: '언론·매체', reference: '백과·자료', public: '공공기관', other: '기업·개인 사이트',
};

export const RULES = 2; // 게임 규칙의 판. 2부터 갈수록 어려워진다. 그 전에 연 가게와 받은 편지에는 이 숫자가 없다
// 갈수록 어려워지는 규칙. 처음 여섯 달은 적응할 시간이고, 그 뒤 열두 달에 걸쳐 서서히 세진다. 모두 통계가 아닌 가정값이다
export const HARD = {
  calm: 6, ramp: 12, // 이만큼 조용하다가 이만큼에 걸쳐 최대가 된다 (달)
  open: 1.7, // 문을 연 지 넉 달까지는 새 가게라 홍보가 더 잘 퍼진다 (홍보로 오는 방문에 곱한다)
  rival: 0.68, shield: 0.72, // 경쟁이 구매율을 깎는 최대 비율, 완성도와 신뢰로 막을 수 있는 몫
  cpc: 0.7, // 광고 단가가 오르는 최대 비율
  stale: 0.9, // 완성도가 달마다 더 뒤처지는 점수
  loyal: 0.7, // 경쟁이 단골의 재구매와 입소문까지 깎는 정도 (구매율이 깎인 것의 몇 배인가)
  floor: 2.5e6, size: { goods: 0.1, digital: 0.24, saas: 0.2, service: 0.42 }, // 석 달 평균 매출이 floor를 넘으면 넘은 만큼의 이 비율이 규모 유지비로 나간다. 사람 손이 드는 일일수록 크다
  hush: 0.6, forget: 5, // 홍보도 과제도 없이 보낸 달이 이어지면 방문이 줄어드는 최대 비율과 거기까지 걸리는 달
  side: 0.3, // 가게 일이 늘어 다른 수입을 줄이는 최대 비율. 주 20시간 아래로 일하면 줄지 않고, 35시간이면 다 줄인다
  store: 0.03, free: 3, // 창고에 남은 물건값의 이 비율이 보관비. 처음 석 달은 방에 쌓아 두어 0원
};

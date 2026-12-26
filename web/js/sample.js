// 키가 없을 때 쓰는 예시. 브랜드와 수치는 모두 지어낸 것이며 젠랭크 데이터가 아니다.
import { signals } from './genrank.js';

const NAMES = {
  ko: ['가온랩', '모아담', '하루결', '도담상회', '비온뒤', '새벽공방', '오늘의결', '느린손', '달맞이', '푸른틀', '온기사', '작은숲'],
  en: ['Northpine', 'Alder & Co', 'Everkin', 'Mossline', 'Brightfold', 'Harrow Lane', 'Oakmere', 'Tidewell', 'Fernway', 'Kitebird', 'Lumen Row', 'Papertrail'],
  ja: ['あおば堂', 'ミナモ', 'つむぎや', 'ハレノヒ', '小径舎', 'ソラリス工房', 'ゆらり', '木漏れ日', 'カゼノネ', 'しずく屋', 'ハナウタ', '月白'],
};
const SHAPE = {
  ko: { top: 0.42, decay: 0.8, vol: 42000, types: { community: 0.46, portal: 0.41, shopping: 0.3, media: 0.27, social: 0.18, other: 0.35, directory: 0.12, reference: 0.09, public: 0.04 } },
  en: { top: 0.63, decay: 0.84, vol: 310000, types: { media: 0.52, community: 0.44, other: 0.4, directory: 0.31, shopping: 0.25, social: 0.21, reference: 0.13, portal: 0.03, public: 0.03 } },
  ja: { top: 0.35, decay: 0.78, vol: 88000, types: { shopping: 0.44, other: 0.42, media: 0.38, directory: 0.33, community: 0.16, social: 0.15, reference: 0.1, portal: 0.08, public: 0.05 } },
};
const Q = {
  ko: ['처음 사는 사람에게 좋은 브랜드는?', '선물하기 좋은 제품 추천', '가격 대비 만족도가 높은 곳', '작은 브랜드 중에 믿을 만한 곳', '비슷한 제품끼리 비교해 줘', '정기 구매하기 좋은 곳'],
  en: ['Best brands for first-time buyers', 'Best gifts in this category', 'Which small brands are worth it?', 'Affordable alternatives to big names', 'Compare the top options', 'Best brands that ship worldwide'],
  ja: ['初めて買う人におすすめのブランドは?', 'ギフトに向いている商品は?', 'コスパのよいブランドは?', '小さなブランドでおすすめは?', '人気の商品を比較して', '長く使えるものはどれ?'],
};

export function sampleSignals(index) {
  const z = SHAPE[index], trials = 480;
  const matrix = {
    surfaces: ['예시 AI 1', '예시 AI 2', '예시 AI 3', '예시 AI 4', '예시 AI 5', '예시 AI 6'].map(name => ({ name })),
    rows: NAMES[index].map((name, i) => ({ name, rank: i + 1, total: { trials, mentions: Math.round(trials * z.top * z.decay ** i) } })),
  };
  const citations = { types: Object.entries(z.types).map(([type, s]) => ({ type, by_model: [{ answers: 400, responses: Math.round(400 * s) }] })), domains: [] };
  const questions = { questions: Q[index].map((text, i) => ({ text, status: 'active', signals: { google: Math.round(z.vol * 0.5 ** (i + 1)) } })) };
  return signals(matrix, citations, questions, 'sample');
}

export const PRESETS = [
  { id: 'scent', title: '손으로 만든 향', sub: '실물 상품 · 한국에서 북미, 일본으로', cfg: {
    brand: { name: 'Onsol', line: '숲 냄새를 담은 고체 향', tone: 'premium' },
    product: { name: '고체 향 20g', kind: 'goods', type: 'scent', category: null, price: 38000, cost: 9000, refPrice: 36000, quality: 55, firstBatch: 150 },
    founder: { capital: 25000000, living: 1600000, salary: 800000, hours: 40, strength: 'product' },
    channel: 'both', ship: 'direct', home: 'KR', targets: ['US', 'JP'] } },
  { id: 'saas', title: '작은 가게용 예약 앱', sub: '구독 소프트웨어 · 한국에서 일본, 영국으로', cfg: {
    brand: { name: 'Tably', line: '1분 만에 만드는 예약 페이지', tone: 'value' },
    product: { name: '월 구독', kind: 'saas', type: 'shop', category: null, price: 19000, cost: 500, refPrice: 22000, quality: 40, firstBatch: 0 },
    founder: { capital: 18000000, living: 1500000, salary: 1000000, hours: 45, strength: 'product' },
    channel: 'own', ship: 'direct', home: 'KR', targets: ['JP', 'GB'] } },
  { id: 'class', title: '영상 편집 템플릿', sub: '디지털 상품 · 한국에서 북미로', cfg: {
    brand: { name: '컷노트', line: '혼자 만드는 사람을 위한 편집 틀', tone: 'expert' },
    product: { name: '템플릿 묶음', kind: 'digital', type: 'template', category: null, price: 49000, cost: 0, refPrice: 45000, quality: 55, firstBatch: 0 },
    founder: { capital: 8000000, living: 1400000, salary: 1400000, hours: 25, strength: 'content' },
    channel: 'own', ship: 'direct', home: 'KR', targets: ['US'] } },
];

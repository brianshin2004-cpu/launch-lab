// 창업가 유형 테스트, 아이템 추천, 궁합. 화면을 모르는 순수 계산. 재미로 보는 테스트이며 심리 검사가 아니다.
import { TYPES as MADE, MONEY, defaultsFor, CHANNEL_TEXT } from './guide.js';

// 세 갈래: 만들기 P / 알리기 T, 지르기 G / 재보기 C, 한 우물 F / 판 키우기 W. 갈래마다 질문이 3개라 동점이 없다.
export const QUESTIONS = [
  { q: '자다가 번쩍, 사업 아이디어가 떠올랐다!', a: [['바로 일어나 시제품부터 만들어 본다', 'P'], ['단톡방에 올려 반응부터 본다', 'T']] },
  { q: '통장에 300만원이 생겼다. 마침 좋은 기회도 왔다.', a: [['이런 기회는 또 안 온다. 전부 건다', 'G'], ['석 달 버틸 돈은 남기고 건다', 'C']] },
  { q: '첫 손님이 별 두 개를 남겼다.', a: [['제품을 뜯어서 어디가 문제인지 찾는다', 'P'], ['바로 연락해서 단골로 만들어 버린다', 'T']] },
  { q: '가게 앞에 줄이 생겼다. 다음은?', a: [['메뉴는 그대로. 이 맛 하나로 간다', 'F'], ['옆 동네, 옆 나라에도 가게를 낸다', 'W']] },
  { q: '경쟁 가게가 반값 할인을 시작했다.', a: [['더 화끈한 이벤트로 맞불을 놓는다', 'G'], ['계산기부터 두드려 본다', 'C']] },
  { q: '릴스 하나가 조회수 100만을 찍었다!', a: [['그 제품 하나에 모든 걸 건다', 'F'], ['이 기세로 신상 세 개를 더 낸다', 'W']] },
  { q: '출시 전날 밤, 나는?', a: [['포장 끈 길이까지 다시 잰다', 'PC'], ['예고 영상을 하나 더 올린다', 'TG']] },
  { q: '10년 뒤의 나는?', a: [['아는 사람은 다 아는 가게의 주인', 'F'], ['공항마다 매장이 있는 회사의 대표', 'W']] },
];
export const INTERESTS = { beauty: '향·뷰티', food: '먹는 것', fashion: '패션·소품', home: '집 꾸미기', hobby: '문구·취미', fit: '운동·건강', pet: '반려동물', content: '영상·음악', study: '공부·일', travel: '여행' };
export const STYLES = { goods: ['손에 잡히는 물건', '만들고 포장해서 보냅니다'], digital: ['화면 속 상품', '앱, 템플릿, 전자책처럼 한 번 만들어 계속 팝니다'], service: ['내 재능', '상담하고 대신 만들어 줍니다'], any: ['아무거나 좋아요', '유형에 맞춰 골라 주세요'] };
export const STEPS = QUESTIONS.length + 2;

export const CEO = {
  PGF: { name: '밤샘 공방 장인', line: '꽂히면 새벽 세 시까지 만듭니다', good: '한 번 시작한 제품은 끝을 봅니다.', care: '만드느라 알리는 걸 잊습니다. 좋은 제품도 말하지 않으면 모릅니다.', strength: 'product', time: [45, 25, 5, 25], ads: 300000 },
  PGW: { name: '신상 폭격기', line: '이번 달에도 신제품이 나옵니다', good: '아이디어를 물건으로 바꾸는 속도가 빠릅니다.', care: '벌여 놓은 일이 많아집니다. 잘 팔리는 하나를 먼저 고르세요.', strength: 'product', time: [40, 30, 10, 20], ads: 400000 },
  PCF: { name: '완벽주의 연구소장', line: '0.1mm 차이를 알아봅니다', good: '환불이 적고 단골이 오래 남습니다.', care: '완벽해질 때까지 출시를 미룹니다. 60점이면 일단 파세요.', strength: 'product', time: [45, 25, 5, 25], ads: 150000 },
  PCW: { name: '조용한 제국 설계자', line: '말은 없는데 지도에 핀이 늘어납니다', good: '제품도 확장도 순서대로 착착 진행합니다.', care: '계획표만 두꺼워질 수 있습니다. 첫 달에는 일단 하나를 팔아 보세요.', strength: 'product', time: [35, 35, 10, 20], ads: 200000 },
  TGF: { name: '동네 인싸 사장님', line: '손님 이름을 다 외웁니다', good: '한 번 온 사람을 팬으로 만듭니다.', care: '덤을 너무 줍니다. 하나 팔면 얼마가 남는지 가끔 확인하세요.', strength: 'support', time: [15, 45, 15, 25], ads: 300000 },
  TGW: { name: '바이럴 사냥꾼', line: '유행 냄새를 제일 먼저 맡습니다', good: '돈 없이도 사람을 모읍니다.', care: '조회수와 매출은 다릅니다. 터진 다음 날 팔 물건이 있어야 합니다.', strength: 'content', time: [15, 50, 15, 20], ads: 300000 },
  TCF: { name: '단골 수집가', line: '열 명이 백 번 오는 가게를 만듭니다', good: '재구매가 많아 매출이 흔들리지 않습니다.', care: '새 손님이 끊길 수 있습니다. 한 달에 한 번은 낯선 곳에 알리세요.', strength: 'support', time: [20, 40, 10, 30], ads: 150000 },
  TCW: { name: '숫자 보는 전략가', line: '감으로 말하면 엑셀로 답합니다', good: '돈이 새는 곳을 먼저 찾습니다.', care: '재는 동안 유행이 지나갑니다. 작은 돈으로 빨리 시험하세요.', strength: 'sales', time: [20, 40, 20, 20], ads: 200000 },
};
export const STATS = ['제작력', '말발', '배짱', '꼼꼼함', '야망'];

export function scoreOf(picks) { // picks: 질문마다 0 또는 1
  const n = { P: 0, T: 0, G: 0, C: 0, F: 0, W: 0 };
  QUESTIONS.forEach((x, i) => { for (const k of x.a[picks[i] ? 1 : 0][1]) n[k]++; });
  const code = (n.P > n.T ? 'P' : 'T') + (n.G > n.C ? 'G' : 'C') + (n.F > n.W ? 'F' : 'W');
  const s = (a, plus = 0) => Math.min(10, 3 + a * 2 + plus);
  return { code, stats: [s(n.P, n.F === 3 ? 1 : 0), s(n.T, n.G === 3 ? 1 : 0), s(n.G), s(n.C, n.P === 3 ? 1 : 0), s(n.W)] };
}

// 이름, 종류, 세부, 관심사, 어울리는 갈래, 한 줄, 겨룰 젠랭크 분야(앞의 것부터)
const I = (id, name, kind, type, tags, fit, line, cats) => ({ id, name, kind, type, tags, fit, line, cats: cats.split(' ') });
export const ITEMS = [
  I('balm', '주머니 고체 향수', 'goods', 'scent', ['beauty', 'travel'], 'TF', '지하철에서 몰래 바르는 향', 'products-beauty-fragrance'),
  I('cream', '우리 동네 재료 핸드크림', 'goods', 'scent', ['beauty', 'home'], 'PF', '재료 이야기가 있는 핸드크림', 'products-beauty-bath products-beauty-skincare'),
  I('candle', '비 오는 날 캔들', 'goods', 'scent', ['home', 'beauty'], 'PG', '날씨별로 고르는 향초', 'products-home-decor products-beauty-fragrance'),
  I('granola', '야식용 그래놀라', 'goods', 'food', ['food', 'fit'], 'TG', '밤 열한 시에 먹어도 덜 미안한 간식', 'products-food-breakfast products-food-snacks'),
  I('cracker', '할머니 쌀과자 상자', 'goods', 'food', ['food', 'travel'], 'CF', '외국 친구에게 주기 좋은 선물', 'products-food-snacks'),
  I('sauce', '딱 세 방울 매운 소스', 'goods', 'food', ['food', 'content'], 'TW', '먹방 찍기 좋은 매운맛', 'products-food-condiments'),
  I('bag', '손바닥만 하게 접히는 장바구니', 'goods', 'fashion', ['fashion', 'home', 'travel'], 'PW', '주머니에 넣는 가방', 'products-fashion-bags products-fashion-accessories'),
  I('socks', '일부러 짝짝이 양말', 'goods', 'fashion', ['fashion', 'hobby'], 'TG', '신으면 꼭 한마디 듣는 양말', 'products-fashion-underwear products-fashion-accessories'),
  I('strap', '이름 새긴 폰 스트랩', 'goods', 'fashion', ['fashion', 'content'], 'TF', '사진마다 같이 찍히는 소품', 'products-electronics-phone-accessories'),
  I('lamp', '책상 위 노을 조명', 'goods', 'home', ['home', 'study'], 'PC', '퇴근한 기분이 나는 불빛', 'products-home-lighting products-home-decor'),
  I('walk', '강아지 산책 가방', 'goods', 'home', ['pet', 'fashion'], 'TF', '간식, 물, 봉투가 한 번에', 'products-pets-walking products-pets'),
  I('cat', '고양이 택배 상자 집', 'goods', 'home', ['pet', 'home'], 'PG', '결국 상자를 좋아하는 고양이를 위해', 'products-pets-beds products-pets-toys'),
  I('band', '의자에서 하는 운동 밴드', 'goods', 'home', ['fit', 'study'], 'CW', '회의 중에도 하는 하체 운동', 'products-sports-fitness'),
  I('pouch', '3박 4일 여행 파우치', 'goods', 'home', ['travel', 'beauty'], 'CW', '짐 싸는 시간을 반으로', 'products-fashion-luggage products-home-storage'),
  I('sticker', '다이어리 스티커 묶음', 'goods', 'hobby', ['hobby', 'study'], 'PF', '한 장이면 하루가 예뻐지는 스티커', 'products-office-notebooks products-office'),
  I('knit', '첫 뜨개 키트', 'goods', 'hobby', ['hobby', 'home'], 'PC', '주말 하나면 완성', 'products-office-art'),
  I('reel', '릴스 편집 템플릿', 'digital', 'template', ['content', 'fashion'], 'TG', '사진만 넣으면 끝나는 영상', 'software-creative-videoediting software-creative-graphics'),
  I('planner', '작심삼일 플래너', 'digital', 'template', ['study', 'hobby'], 'PC', '3일마다 다시 시작하는 계획표', 'software-productivity-todo products-office-notebooks'),
  I('room', '원룸 꾸미기 도면집', 'digital', 'template', ['home', 'hobby'], 'PF', '가구를 사기 전에 놓아 보는 도면', 'products-home-decor products-home-furniture'),
  I('map', '동네 사람이 쓴 여행 지도', 'digital', 'course', ['travel', 'food'], 'TW', '관광지가 하나도 없는 여행', 'services-travel-booking'),
  I('recipe', '전자레인지 요리책', 'digital', 'course', ['food', 'study'], 'CF', '불 없이 만드는 30가지', 'content-recipes'),
  I('makeup', '5분 화장 강의', 'digital', 'course', ['beauty', 'content'], 'TF', '늦잠 잔 날의 순서표', 'products-beauty-makeup people-educators'),
  I('bgm', '브이로그 배경 음악', 'digital', 'asset', ['content', 'hobby'], 'PW', '저작권 걱정 없는 노래 묶음', 'software-entertainment-musicstreaming'),
  I('focus', '물고기 키우는 집중 앱', 'digital', 'app', ['study', 'pet'], 'PW', '딴짓하면 물고기가 삐집니다', 'software-productivity-todo software-education'),
  I('petlog', '반려동물 건강 수첩 앱', 'saas', 'personal', ['pet', 'fit'], 'CF', '병원에서 바로 보여 주는 기록', 'products-pets-health services-pets'),
  I('sweat', '친구와 벌금 내는 운동 앱', 'saas', 'personal', ['fit', 'content'], 'TG', '안 가면 친구에게 커피를 삽니다', 'software-health-fitness'),
  I('closet', '내 옷장 앱', 'saas', 'personal', ['fashion', 'home'], 'PW', '똑같은 검은 티를 또 사지 않게', 'products-fashion'),
  I('booking', '작은 가게 예약 페이지', 'saas', 'shop', ['food', 'beauty', 'study'], 'CW', '전화 대신 링크 하나', 'software-industry-booking'),
  I('resume', '이력서 첫 줄 고쳐 주기', 'service', 'coach', ['study'], 'CF', '첫 줄만 봐도 만나고 싶게', 'software-hr-jobs services-professional-staffing'),
  I('color', '화상 퍼스널 컬러 상담', 'service', 'coach', ['beauty', 'fashion'], 'TF', '카메라 앞에서 30분', 'services-beauty'),
  I('coach', '온라인 자세 교정', 'service', 'coach', ['fit', 'study'], 'CF', '거북목 탈출 4주', 'services-fitness-yoga services-fitness'),
  I('trip', '취향 맞춤 여행 일정', 'service', 'write', ['travel', 'food'], 'TC', '대신 짜 주는 3박 4일', 'services-travel-booking'),
  I('shoot', '가게 릴스 대신 찍기', 'service', 'make', ['content', 'food'], 'TG', '사장님은 장사만 하세요', 'services-professional-marketing software-creative-videoediting'),
  I('portrait', '반려동물 초상화', 'service', 'make', ['pet', 'hobby'], 'PF', '사진을 보내면 그려 드립니다', 'services-events-photography services-pets'),
  I('interior', '방 사진 보고 가구 골라 주기', 'service', 'coach', ['home', 'hobby'], 'PC', '예산 안에서 다섯 개만', 'services-home-remodeling products-home-furniture'),
];
export const itemOf = id => ITEMS.find(x => x.id === id) || null;

export function recommend(me, n = 3) {
  const style = x => me.style === 'any' || !me.style ? 0.6 : me.style === 'digital' ? (['digital', 'saas'].includes(x.kind) ? 9 : 0) : x.kind === me.style ? 9 : 0; // 고른 종류가 가장 먼저
  const list = ITEMS.map((x, i) => {
    const hit = x.tags.filter(t => me.likes.includes(t)), fit = [...x.fit].filter(c => me.code.includes(c));
    const why = [hit.length ? `${hit.map(t => INTERESTS[t]).join(', ')} 취향에 맞음` : '', fit.length ? { P: '만드는 재미가 큼', T: '보여 주기 좋음', G: '빨리 내놓을 수 있음', C: '차근차근 준비하기 좋음', F: '하나로 오래 팔기 좋음', W: '여러 곳으로 넓히기 좋음' }[fit[0]] : ''].filter(Boolean);
    return { ...x, score: hit.length * 2.4 - (x.tags.length - hit.length) * 0.15 + fit.length * 0.7 + style(x) - i * 1e-4, why };
  }).sort((a, b) => b.score - a.score);
  // 비슷한 것만 나오지 않게: 아직 안 나온 취향을 먼저, 세 개씩 볼 때 같은 세부 종류는 한 번만
  const out = [], left = [...list];
  while (out.length < n && left.length) {
    const page = out.slice(out.length - out.length % 3), seen = new Set(page.flatMap(y => y.tags.filter(t => me.likes.includes(t))));
    const v = x => x.score + x.tags.filter(t => me.likes.includes(t) && !seen.has(t)).length * 1.5 - (page.some(y => y.type === x.type) ? 1.8 : 0);
    out.push(left.splice(left.reduce((b, x, i) => v(x) > v(left[b]) ? i : b, 0), 1)[0]);
  }
  return out;
}

const HEAD = ['느린', '작은', '푸른', '오늘', '몽글', '반짝', '수상한', '다정한', '심야', '첫눈'], TAIL = ['상점', '연구소', '공방', '클럽', '서랍', '정거장', '마켓', '다방'];
const EN = ['Moru', 'Pobi', 'Nuvo', 'Haru', 'Onde', 'Tori', 'Milo', 'Bami', 'Sool', 'Kiki'], EN2 = ['Lab', '& Co', 'Club', 'Works', 'Goods', 'Days'];
export const nameIdea = r => r() < 0.5 ? `${HEAD[Math.floor(r() * HEAD.length)]}${TAIL[Math.floor(r() * TAIL.length)]}` : `${EN[Math.floor(r() * EN.length)]} ${EN2[Math.floor(r() * EN2.length)]}`;

// 가볍게 시작할 때: 추천값으로 채운 설정
export function quickCfg(item, { brand, tone = 'value', price, color = 0, code }) {
  const d = defaultsFor(item.kind, item.type), c = CEO[code];
  return {
    brand: { name: brand, line: item.line || '', tone },
    product: { ...d, name: item.name, category: null, price: price || d.price, quality: 40 },
    founder: { capital: MONEY['founder.capital'][item.kind][1], living: 1600000, salary: 1000000, hours: 35, strength: c?.strength || 'content' },
    channel: CHANNEL_TEXT[item.kind].store ? 'store' : 'both', ship: 'direct', home: 'KR', targets: [], look: color, item: itemOf(item.id) ? item.id : null, quick: true,
  };
}
// 시장 탐정의 발견을 첫 달 계획으로 바꾼다. 글은 AI가 이 분야 답에서 가장 많이 인용한 곳에 쓴다
export const TACTICS = {
  write: { name: '글로 승부', note: '일하는 시간의 절반을 글에 씁니다. 광고비는 월 10만원만. AI 추천이 먼저 오릅니다.' },
  ads: { name: '광고로 승부', note: '광고비 월 90만원으로 시작합니다. 손님은 빨리 오지만 통장도 빨리 줄어듭니다.' },
  own: { name: '내 유형대로', note: '유형 테스트에서 나온 시간과 광고비로 시작합니다.' },
};
export function tactic(plan, how, home, cites = []) {
  if (how === 'write') { plan.time = { product: 25, content: 50, sales: 5, support: 20 }; plan.ads[home] = 100000; if (cites.length) plan.focus = cites; }
  if (how === 'ads') { plan.time = { product: 25, content: 20, sales: 20, support: 35 }; plan.ads[home] = 900000; }
  return plan;
}
// "암막 커튼 추천해 줘" -> "암막 커튼". 물건 이름으로 떨어지지 않으면 비운다
export const askName = t => { const m = String(t).match(/^(.{2,30}) 추천해 줘$/); return m && !/(브랜드|거|곳|것|예쁜|좋은)$/.test(m[1]) ? m[1] : ''; };
export const firstPlan = (plan, code) => { const c = CEO[code]; if (c) { ['product', 'content', 'sales', 'support'].forEach((k, i) => { plan.time[k] = c.time[i]; }); plan.ads.KR = c.ads; } return plan; };
// 좋아하는 제품을 직접 적었을 때 종류를 짐작한다
export function guessKind(text) {
  const t = String(text), has = r => r.test(t);
  if (has(/상담|코칭|과외|레슨|컨설팅/)) return ['service', 'coach']; if (has(/대행|제작|촬영|디자인|초상화/)) return ['service', 'make']; if (has(/번역|글쓰기|대필/)) return ['service', 'write'];
  if (has(/구독|기록 ?앱|관리 ?앱/)) return ['saas', 'personal']; if (has(/앱|게임/)) return ['digital', 'app']; if (has(/템플릿|서식|노션/)) return ['digital', 'template']; if (has(/강의|전자책|클래스/)) return ['digital', 'course']; if (has(/음악|폰트|그래픽|이모티콘/)) return ['digital', 'asset'];
  if (has(/향|비누|크림|화장|립|캔들|로션|샴푸|뷰티/)) return ['goods', 'scent']; if (has(/빵|쿠키|과자|커피|차|소스|간식|떡|잼|음료|초콜릿|케이크|밀키트|김치/)) return ['goods', 'food'];
  if (has(/옷|티셔츠|가방|양말|모자|신발|반지|목걸이|귀걸이|키링|지갑|주얼리/)) return ['goods', 'fashion']; if (has(/스티커|노트|펜|다이어리|엽서|키트|뜨개|인형|보드/)) return ['goods', 'hobby'];
  return ['goods', 'home'];
}
// 종류만 알 때 겨룰 젠랭크 분야
const BY_TYPE = {
  scent: ['products-beauty-skincare', 'products-beauty-fragrance'], food: ['products-food-snacks', 'products-food-condiments'], fashion: ['products-fashion-accessories', 'products-fashion-bags'], home: ['products-home-decor', 'products-home-storage'], hobby: ['products-office-notebooks', 'products-office-art'],
  template: ['software-creative-graphics', 'software-productivity-todo'], course: ['services-education-online'], app: ['software-productivity-todo', 'software-education'], asset: ['software-creative-graphics'],
  personal: ['software-health-fitness', 'software-productivity-todo'], shop: ['software-industry-booking'], team: ['software-productivity-todo', 'software-marketing'], coach: ['people-educators', 'services-fitness'], make: ['services-professional-marketing'], write: ['services-freelance', 'services-professional-marketing'],
};
// 젠랭크 분야 목록에서 고를 만한 것. 우리말은 끝 낱말이 물건 이름이라 끝 낱말만 맞춰 본다 (앞 낱말까지 보면 '동네 핸드크림'이 '동네'에 붙는다)
export function pickCats(d, list) {
  const has = list.filter(c => (c.saved || c.brands >= 5) && c.name_ko), by = k => has.find(c => c.key === k), w = String(d.name || '').trim().split(/\s+/).pop(), hit = [];
  if (!d.item && w.length > 1) for (const c of has) { const t = c.name_ko.split(/[\s,·]+|및/).filter(x => x.length > 1), v = t.some(x => x === w) ? 3 : t.some(x => w.endsWith(x)) ? 2 : t.some(x => x.endsWith(w)) ? 1 : 0; if (v) hit.push([v * 10 + (t.length === 1 ? 5 : 0) + c.level, c]); }
  const best = hit.sort((a, b) => b[0] - a[0] || (b[1].brands || 0) - (a[1].brands || 0)).slice(0, 2).map(x => x[1]);
  return [...new Set([by(d.category?.key), ...best, ...(itemOf(d.item)?.cats || BY_TYPE[d.type] || []).map(by)])].filter(Boolean).slice(0, 4).map(c => ({ key: c.key, name: c.name_ko, brands: c.brands }));
}
export const kindName = (kind, type) => MADE[kind][type].name;

export function match(a, b) { // 창업 궁합
  const same = i => a.code[i] === b.code[i], pt = !same(0), gc = !same(1), fw = same(2);
  const near = a.stats.reduce((s, x, i) => s + Math.min(3, Math.abs(x - b.stats[i])), 0); // 0~15
  const score = Math.max(41, Math.min(97, 40 + (pt ? 22 : 6) + (gc ? 12 : 5) + (fw ? 18 : 2) + Math.round(near / 5)));
  // 누가 링크를 열어도 같은 역할이 나오게, 순서가 아니라 점수로 정한다
  const i = a.code[0] === 'P' ? 0 : 1, lead = pt ? (a.code[0] === 'P' ? 'a' : 'b') : a.stats[i] !== b.stats[i] ? (a.stats[i] > b.stats[i] ? 'a' : 'b') : `${a.code}${a.stats}` >= `${b.code}${b.stats}` ? 'a' : 'b', other = lead === 'a' ? 'b' : 'a';
  const [r1, r2] = pt ? ['제품 담당', '홍보 담당'] : a.code[0] === 'P' ? ['제품 담당', '품질 담당'] : ['영상 담당', '손님 담당'], role = { [lead]: r1, [other]: r2 };
  const title = score >= 88 ? '오늘 사업자 등록하러 가세요' : score >= 74 ? '꽤 좋은 동업자입니다' : score >= 62 ? '계약서부터 쓰고 시작하세요' : '친구로 남는 게 이득입니다';
  return { score, title, role,
    good: pt ? '한 명은 만들고 한 명은 알립니다. 일이 겹치지 않습니다.' : a.code[0] === 'P' ? '제품 이야기만으로 밤을 새울 수 있습니다.' : '가게 문을 열기도 전에 소문부터 납니다.',
    fight: !fw ? '한 명은 한 가게를 지키고 싶고, 한 명은 2호점을 보러 다닙니다. 언제 넓힐지 먼저 정하세요.' : gc ? '한 명은 지르고 한 명은 영수증을 모읍니다. 큰돈은 둘 다 찬성할 때만 쓰세요.' : a.code[1] === 'G' ? '둘 다 지르는 편입니다. 말려 줄 사람이 없으니 한 달 예산을 미리 정하세요.' : '둘 다 신중합니다. 출시 날짜를 못 박지 않으면 내년에도 회의 중입니다.',
    todo: pt ? '역할은 이미 나뉘었습니다. 이제 무엇을 팔지만 정하면 됩니다.' : a.code[0] === 'P' ? '알릴 사람이 없습니다. 인플루언서 협업부터 알아보세요.' : '만들 사람이 없습니다. 만들어 줄 공장이나 디지털 상품을 찾으세요.' };
}

// 링크에 담는 친구 정보. 주소의 # 뒤라서 서버로 가지 않는다. 받은 값은 모두 확인하고 쓴다.
const b64 = s => btoa(String.fromCharCode(...new TextEncoder().encode(s))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
export const unb = s => new TextDecoder().decode(Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0)));
export const text = (x, n) => String(x ?? '').replace(/[\u0000-\u001f\u200b-\u200f\u202a-\u202e]/g, '').trim().slice(0, n);
const int = (x, a, b) => Number.isFinite(+x) ? Math.round(Math.min(b, Math.max(a, +x))) : null;
export const pack = o => b64(JSON.stringify(o));
export function unpack(hash) {
  const m = /^#(ceo|vs)=([A-Za-z0-9_-]{8,900})$/.exec(hash || ''); if (!m) return null;
  try {
    const d = JSON.parse(unb(m[2])), n = text(d.n, 10) || '친구';
    if (m[1] === 'ceo') return CEO[d.t] && Object.hasOwn(CEO, d.t) && Array.isArray(d.s) && d.s.length === 5 && d.s.every(x => int(x, 1, 10) === x) ? { kind: 'ceo', name: n, code: d.t, stats: d.s } : null;
    const r = { kind: 'vs', name: n, brand: text(d.b, 40) || '이름 없는 가게', item: itemOf(d.i)?.id || null, seed: int(d.e, -2147483648, 2147483647), cash: int(d.c, -1e12, 1e12), revenue: int(d.r, 0, 1e13), rank: d.k == null ? null : int(d.k, 1, 999), months: int(d.m, 1, 24), level: int(d.l, 0, 4), code: typeof d.t === 'string' && Object.hasOwn(CEO, d.t) ? d.t : null, fans: d.f == null ? null : int(d.f, 0, 1e9), joy: int(d.j ?? 70, 0, 100), top: d.p == null ? null : int(d.p, 1, 100) };
    return r.cash == null || r.revenue == null || r.months == null ? null : r;
  } catch { return null; }
}

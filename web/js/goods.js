// 안 팔린 물건 여덟 가지. 젠랭크 분야마다 하나씩 직접 그린 그림이고, 한 글자 = 네모 하나다. 누르면 공장에 물을 조건을 되묻는다
import { INK, grid, outline } from './pixel.js';
const HAND = { K: INK, W: '#ffffff', P: '#ee9a86', C: '#7d8894', D: '#b8860f', Y: '#ffd84d', G: '#fff3bd', T: '#f3e6c4', N: '#2a9d8f', E: '#1f7a70', S: '#e4572e', L: '#f4b9a4', M: '#d9735a', A: '#8fd3ee', U: '#4f9fc4', R: '#d9481c', O: '#ffc23d', H: '#8a5a33', B: '#c9803b', V: '#3a6ea5' };
const ART = {
  'products-home-lighting': ['....YYYYYYYY....', '....YYYYYYYY....', '...YYYYYYYYYY...', '...YYKYYYYKYY...', '..YYYKYYYYKYYY..', '..YYPPYKKYPPYY..', '.YYYYYYYYYYYYYY.', '.YYYYYYYYYYYYYY.', '.DDDDDDDDDDDDDD.', '.....GGGGGG..C..', '......GGGG...C..', '.......CC....D..', '.......CC.......', '.......CC.......', '....CCCCCCCC....', '...CCCCCCCCCC...'], // 스탠드: 네모난 갓, 줄, 가는 기둥, 납작한 받침
  'products-home-decor': ['..T.TT.TT.TT.T..', '..TTTTTTTTTTTT..', '.NNNNNNNNNNNNNN.', '.NTNNTNTTNTNNTN.', '.NNNNNNNNNNNNNN.', '.NNNKNNNNNNKNNN.', '.NNNKNNNNNNKNNN.', '.NNPPNNKKNNPPNN.', '.NNNNNNNNNNNNNN.', '.NTNNTNTTNTNNTN.', '.NNNNNNNNNNNNNN.', '.EEEEEEEEEEEEEE.', '..TTTTTTTTTTTT..', '..T.TT.TT.TT.T..'], // 술 달린 천
  'products-beauty-fragrance': ['.....CCCCCC.....', '.....CCCCCC.....', '......GGGG......', '......GGGG......', '..LLLLLLLLLLLL..', '..LWWLLLLLLLLL..', '..LWLLLLLLLLLL..', '..LLLKLLLLKLLL..', '..LLLKLLLLKLLL..', '..LPPLLKKLLPPL..', '..MMMMMMMMMMMM..', '..MMMMMMMMMMMM..', '..MMMMMMMMMMMM..', '..MMMMMMMMMMMM..'], // 향수병
  'products-beauty-bath': ['..CCCCCCCC......', '..C....CC.......', '.......CC.......', '.....CCCCCC.....', '...UUUUUUUUUU...', '..AAAAAAAAAAAA..', '..AAAAAAAAAAAA..', '..AAAKAAAAKAAA..', '..AAAKAAAAKAAA..', '..AAPPAKKAPPAA..', '..AAAAAAAAAAAA..', '..WWWWWWWWWWWW..', '..WWUUUUUUUUWW..', '..WWWWWWWWWWWW..', '..AAAAAAAAAAAA..', '..UUUUUUUUUUUU..'], // 눌러 쓰는 통
  'products-food-snacks': ['.RORORORRORORORO', '.RRRRRRRRRRRRRR.', '..RRRRRRRRRRRR..', '..RROOOOOOOORR..', '..RROOWWWWOORR..', '..RROOOOOOOORR..', '..RRRRRRRRRRRR..', '..RRKRRRRRRKRR..', '..RRKRRRRRRKRR..', '..RPPRRKKRRPPR..', '..RRRRRRRRRRRR..', '..RRRRRRRRRRRR..', '.RRRRRRRRRRRRRR.', '.RORORORRORORORO'].map(r => r.slice(0, 15) + '.'), // 과자 봉지
  'products-fashion-bags': ['.....HHHHHH.....', '....HH....HH....', '...HH......HH...', '...H........H...', '.BBBBBBBBBBBBBB.', '.BBBBBBBBBBBBBB.', '.BBBKBBBBBBKBBB.', '.BBBKBBBBBBKBBB.', '.BBPPBBKKBBPPBB.', '.HHHHHHHHHHHHHH.', '.BBBBBBOOBBBBBB.', '.BBBBBBOOBBBBBB.', '.BBBBBBBBBBBBBB.', '.HHHHHHHHHHHHHH.'], // 가방
  'products-office-notebooks': ['..VVVVVVVVVVVV..', '.CVVVVVVVVVVVVW.', '..VVVVVVVVVVVVW.', '.CVVWWWWWWWWVVW.', '..VVWWWWWWWWVVW.', '.CVVVVVVVVVVVVW.', '..VVVKVVVVKVVVW.', '.CVVVKVVVVKVVVW.', '..VVPPVKKVPPVVW.', '.CVVVVVVVVVVVVW.', '..VVVVVVVVVVVVW.', '.CVVVVVVVVVVVVW.', '..VVVVVVVVVVVVW.', '...WWWWWWWWWWWW.'], // 스프링 노트
  'products-pets-toys': ['.OOO........OOO.', 'OOOOO......OOOOO', 'OOOOO......OOOOO', 'OOOOOOOOOOOOOOOO', '.OOOOOOOOOOOOOO.', '..OOKOOOOOOKOO..', '..OOKOOOOOOKOO..', '.OPPOOOKKOOOPPO.', 'OOOOOOOOOOOOOOOO', 'OOOOO......OOOOO', 'OOOOO......OOOOO', '.DDD........DDD.'], // 뼈다귀 장난감
};
export const KEYS = Object.keys(ART), SIDE = 18;
export const rects = key => { const a = ART[key] || ART[KEYS[0]]; return outline(grid(a, HAND, 1, 1 + Math.floor((16 - a.length) / 2))); }; // 18 x 18 칸

// 젠랭크 답변에서 찾은 조건(seat.needs)을 물건의 말로. 물음으로만 쓴다: 그 조건이 없어서 안 팔렸다는 뜻이 아니다
export const ASKS = {
  '선물 포장': '저 선물 상자에 담아 줘요?', '물세탁': '저 집에서 물세탁 돼요?', '짧은 털(단모)': '저 털 짧은 편이에요?', '크기 선택': '저 다른 크기도 있어요?', '설치 방법': '저 못 안 박고 달 수 있어요?', '빛 차단율': '저 빛 얼마나 막아요?', '맞춤 크기': '저 창문 크기에 맞춰 줘요?',
  '밝기 조절': '저 밝기 조절 돼요?', '무선 충전식': '저 충전식이에요?', '따뜻한 빛': '저 불빛 따뜻한 색이에요?', '갓 크기': '제 갓 지름 몇 cm예요?', '줄 길이': '제 줄 길이 조절돼요?', '눈부심 줄임': '저 안 눈부셔요?', '길이 선택': '저 다른 길이도 있어요?', '빛 색 선택': '저 빛 색 고를 수 있어요?', '이어 붙이기': '저 몇 개까지 이어져요?',
  '은은한 향': '저 향 은은한 편이에요?', '작은 용기': '저 주머니에 들어가요?', '시트러스 향': '저한테 레몬 향 나요?', '바다 향': '저한테 바다 향 나요?', '머스크 잔향': '저 끝에 머스크 향 남아요?', '향료 농도(EDP)': '저 향료 몇 %예요?', '우디 향': '저한테 나무 향 나요?', '머스크·앰버 잔향': '저 끝에 머스크 향 남아요?', '머스크 향': '저한테 머스크 향 나요?',
  '보습': '저한테 보습 성분 들었어요?', '보습 성분': '저한테 보습 성분 들었어요?', '대용량': '저 큰 통도 있어요?', '민감 피부': '저 피부 자극 시험 했어요?', '끈적임 적음': '저 안 끈적여요?', '자극 적음': '저 피부 자극 시험 했어요?', '알갱이 종류': '제 알갱이 얼마나 고와요?',
  '단백질 함량': '저 단백질 몇 g이에요?', '당류 낮음': '저 당류 몇 g이에요?', '칼로리': '저 몇 kcal예요?', '낱개 포장': '저 하나씩 포장돼요?', '부스러기 적음': '저 부스러기 안 떨어져요?', '묶음 구성': '저 한 상자에 몇 개예요?', '바삭한 식감': '저 끝까지 바삭해요?', '짭짤한 맛': '저 짭짤한 맛도 있어요?', '오징어·해물 맛': '저 오징어 맛도 있어요?',
  '가벼움': '저 몇 g이에요?', '나눠 담는 칸': '제 안에 칸 몇 개예요?', '지퍼·잠금': '저 지퍼로 잠겨요?', '가죽': '저 무슨 가죽이에요?', '카드 칸 수': '저 카드 몇 장 들어가요?', '지퍼': '저 지퍼 달린 것도 있어요?', '노트북 크기': '저 몇 인치 노트북까지 들어가요?', '무게': '저 몇 g이에요?', '노트북 보호 칸': '저 노트북 칸에 쿠션 있어요?',
  '날짜 없는 만년형': '저 날짜 없는 만년형이에요?', 'A5 크기': '저 A5예요?', '속지 구성': '제 속지 몇 쪽이에요?', '월간·주간 구성': '저 월간, 주간 다 있어요?', '종이 품질': '제 종이 뒤에 안 비쳐요?', '10분 단위 칸': '저 10분 칸 있어요?', '종이': '제 종이 뒤에 안 비쳐요?', '과목별 칸': '저 과목별 칸 있어요?',
  '간식 넣는 칸': '저 간식 숨길 칸 몇 개예요?', '난이도 조절': '저 난이도 바꿀 수 있어요?', '소재': '저 뭘로 만들었어요?', '몸무게별 크기': '저 몇 kg 강아지까지 써요?', '고무 소재': '저 고무예요?', '삼킴 위험': '저 물어뜯어도 조각 안 떨어져요?', '실 풀림': '저 실 안 풀려요?', '면 소재': '저 천연 면이에요?',
};
const asking = ([t]) => `${ASKS[t] || `저 "${t}" 돼요?`} 공장에 안 물어보셨죠.`;
// 누를 때마다 다음 말. 물을 조건을 공통 대사 사이에 섞는다. 단추 얘기는 정말 덮였을 때만
export function lines({ left, needs, covered }) {
  const own = (needs || []).map(asking), say = [...(covered ? ['보내기 단추요? 제 밑에 있어요.'] : []), ...(left > 1 ? [`밀지 마세요. 뒤에 ${left - 1}개 더 있어요.`] : []), '사장님, 저 언제 나가요?'], out = [];
  for (let i = 0; i < Math.max(own.length, say.length); i++) out.push(...own.slice(i, i + 1), ...say.slice(i, i + 1)); return out;
}

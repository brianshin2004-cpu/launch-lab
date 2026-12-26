// 기획안의 이벤트: 대박, 위기, 딜레마, 코믹. 그리고 태오·리나·유진과의 사이가 부르는 이야기, 통장이 바닥난 날의 회생 이야기
import { last, pay, sell, unitCost, fund } from './state.js';
import { won, int, josa } from './fmt.js';
import { abroad, goods, K, H, joy, trust, craft, mod, fans, crowd, later, month, once, buys, tie, part } from './kit.js';

const name = s => s.cfg.product.name, repay = (s, back, rate) => { for (let i = 1; i <= 12; i++) s.later.push({ at: s.month + i, cash: -back * (1 + rate) / 12, cost: back * rate / 12, fund: true, why: '긴급 대출 상환' }); };
export const TALES = [
  // 대박
  { id: 'celeb', who: 'star', art: 'phone', mood: 'wow', title: '유명 연예인이 우리 제품을 쓰고 있습니다', when: s => once(s, 'celeb') && s.month > 3 && H(s).trust > 0.25 ? 2 : 0, text: s => `공항에서 찍힌 사진에 ${josa(name(s), '이', '가')} 보입니다. 리나가 먼저 알아봤습니다. "이거 사장님네 거 맞죠?"`,
    choices: [
      { label: '사진을 광고에 바로 쓴다', lean: 'cash', hint: '공짜 광고입니다. 허락 없이 얼굴을 쓰면 연락이 올 수 있습니다.', fx: (s, r) => { mod(s, 'visits', 1.6, 2); if (r() < 0.5) { pay(s, 2e6); trust(s, -5); return '사흘 뒤 소속사에서 연락이 왔습니다. 사진을 내리고 합의금을 냈습니다.'; } return '주문 메모마다 연예인 이름이 적혀 있었습니다.'; } },
      { label: '"저희 제품 맞습니다"라고만 답한다', lean: 'craft', hint: '사실만 말합니다. 천천히, 오래 알려집니다.', fx: s => { mod(s, 'visits', 1.3, 2); trust(s, 3); fans(s, 60 + crowd(s) * 0.08); return '담백해서 더 믿음이 간다는 댓글이 달렸습니다.'; } },
      { label: '소속사에 정식으로 제안한다', lean: 'grow', hint: '150만원을 들여 제안서를 보냅니다. 성사되면 크지만 답이 없을 수도 있습니다.', fx: (s, r) => { pay(s, 1.5e6); if (r() < 0.4) { mod(s, 'visits', 1.8, 3); trust(s, 8); return '"본인이 정말 좋아한대요." 정식 사진을 받았습니다.'; } return '"검토하겠습니다"가 마지막 답이었습니다.'; } },
    ], def: 1 },
  { id: 'seabulk', who: 'post', art: 'cargo', mood: 'wow', title: '해외에서 단체 주문이 왔습니다', when: s => once(s, 'seabulk') && s.month > 4 && K(s) !== 'saas' && month(s) > 12 ? 2.5 : 0, text: s => `번역기를 돌린 메일입니다. "안녕 존경하는 사장. 우리는 ${int(buys(s, 1.2, 30, 1500))}${goods(s) ? '개' : '명분'}를 원한다. 매우 진심이다."`,
    choices: [
      { label: '돈을 다 받으면 시작한다', lean: 'craft', hint: '떼일 걱정이 없습니다. 상대가 떠날 수도 있습니다.', fx: (s, r) => { const n = buys(s, 1.2, 30, 1500); if (r() < 0.55) { const x = sell(s, n, { mul: 0.8, make: unitCost(s), arrive: false }); s.energy -= 10; trust(s, 2); return `정말 진심이었습니다. ${josa(won(x), '이', '가')} 남았습니다.`; } return '답장이 끊겼습니다. 진심의 크기는 거기까지였습니다.'; } },
      { label: '절반만 받고 바로 만든다', lean: 'grow', hint: '거래가 성사되기 쉽습니다. 나머지 절반은 믿음의 영역입니다.', fx: (s, r) => { const n = buys(s, 1.2, 30, 1500); s.energy -= 12; if (r() < 0.75) { const x = sell(s, n, { mul: 0.85, make: unitCost(s), arrive: false }); trust(s, 3); return `잔금까지 들어왔습니다. ${josa(won(x), '이', '가')} 남았습니다.`; } sell(s, n, { mul: 0.425, make: unitCost(s), arrive: false }); return '물건은 떠났고 잔금은 오지 않았습니다.'; } },
      { label: '지금 할 수 있는 만큼만 판다', lean: 'cash', hint: '무리하지 않습니다. 작게 벌고 끝냅니다.', fx: s => { const n = goods(s) ? Math.min(Math.floor(s.stock), buys(s, 0.6, 15, 700)) : buys(s, 0.4, 10, 500); if (n < 1) return '창고가 비어 있어 다음을 기약했습니다.'; if (goods(s)) s.stock -= n; const x = sell(s, n, { mul: 0.9, arrive: false }); s.energy -= 5; return `${int(n)}${goods(s) ? '개' : '명분'}만 팔고 ${josa(won(x), '을', '를')} 남겼습니다.`; } },
    ], def: 2 },
  { id: 'seacreator', who: 'star', art: 'screen', mood: 'happy', title: '해외 크리에이터가 우리를 리뷰했습니다', when: s => once(s, 'seacreator') && s.month > 4 && s.quality > 50 ? 2.5 : 0, text: s => `12분짜리 영상에서 9분 동안 ${name(s)} 이야기를 합니다. 댓글의 절반은 "어디서 사요?"입니다.`,
    choices: [
      { label: '자막을 달아 우리 채널에 올린다', lean: 'craft', hint: '밤새 번역합니다. 국내 손님도 다시 보게 됩니다.', fx: s => { s.energy -= 10; trust(s, 5); mod(s, 'visits', 1.2, 2); fans(s, 60 + crowd(s) * 0.06); return '"역수입"이라는 말을 처음 들어 봤습니다.'; } },
      { label: '해외에서 살 수 있게 준비한다', lean: 'grow', hint: '100만원으로 안내문과 결제를 준비합니다. 다음에 여는 나라의 진출 비용이 절반이 됩니다.', fx: s => { pay(s, 1e6); s.flags.landing = 0.5; if (abroad(s).length) mod(s, 'abroad', 1.5, 3); fans(s, 80); return '영어 안내문을 만들었습니다. 다음 나라로 가는 길이 반쯤 열렸습니다.'; } },
      { label: '고맙다는 댓글만 남긴다', lean: 'self', hint: '돈도 시간도 들지 않습니다.', fx: s => { fans(s, 30 + crowd(s) * 0.03); joy(s, 1); return '댓글에 하트 4천 개가 달렸습니다. 매출은 그대로입니다.'; } },
    ], def: 0 },
  { id: 'trend', who: 'fan', art: 'phone', mood: 'wow', title: '우리 제품이 유행이 됐습니다', when: s => once(s, 'trend') && s.month > 5 && s.month < 20 && month(s) > 30 && s.quality > 50 ? 2.5 : 0, text: s => `은지 님이 화면을 보내왔습니다. "${name(s)} 없는 사람 나야 나"라는 글이 유행입니다. 언제까지 갈지는 아무도 모릅니다.`,
    choices: [
      { label: '크게 늘려 준비한다', lean: 'grow', hint: '들어오는 관심을 모두 잡습니다. 유행이 끝나면 남은 것은 내 몫입니다.', fx: s => { mod(s, 'visits', 1.6, 3); later(s, 'fad', 4, 1); if (goods(s)) { const n = buys(s, 2.2, 60, 2500); pay(s, n * unitCost(s)); s.incoming.push({ at: s.month + 1, n }); return `${int(n)}개를 한 번에 주문했습니다. 공장장이 "정말요?"라고 두 번 물었습니다.`; } pay(s, 1.2e6); mod(s, 'hours', 1.25, 3); return '석 달 동안 도와줄 사람을 구했습니다.'; } },
      { label: '값을 조금 올린다', lean: 'cash', hint: '유행하는 동안 더 남깁니다. 오래된 손님은 서운합니다.', fx: s => { mod(s, 'visits', 1.4, 3); mod(s, 'price', 1.12, 3); joy(s, -5); later(s, 'fad', 4, 1); return '"유행 타더니 변했네"라는 댓글과 주문이 같이 늘었습니다.'; } },
      { label: '하던 대로 한다', lean: 'craft', hint: '들뜨지 않습니다. 조금 덜 벌고 이름은 남습니다.', fx: s => { mod(s, 'visits', 1.3, 3); trust(s, 4); later(s, 'fad', 5, 1); return '유행어 옆에서 조용히 포장을 했습니다.'; } },
    ], def: 2 },
  // 위기
  { id: 'fad', who: 'mori', art: 'pile', mood: 'worry', title: '유행이 끝났습니다', when: s => once(s, 'fad') && s.month > 11 && month(s) > 40 ? 2 : 0, text: s => `"${name(s)} 아직도 써?"라는 글이 보입니다. ${goods(s) ? `창고에는 ${int(s.stock)}개가 남아 있습니다.` : '새 문의가 눈에 띄게 줄었습니다.'}`,
    choices: [
      { label: '싸게 정리한다', lean: 'cash', hint: '묶인 돈을 빨리 풉니다. 제값 낸 손님은 기분이 상합니다.', fx: s => { mod(s, 'visits', 0.85, 2); joy(s, -4); if (goods(s)) { const n = Math.floor(s.stock * 0.6); if (n < 1) return '정리할 재고도 없었습니다.'; s.stock -= n; const x = sell(s, n, { mul: 0.6, arrive: false }); return `${int(n)}개를 정리하고 ${josa(won(x), '을', '를')} 건졌습니다.`; } mod(s, 'price', 0.85, 2); return '두 달 동안 싸게 팔기로 했습니다.'; } },
      { label: '새로운 쓸모를 알린다', lean: 'grow', hint: '기력을 써서 다시 불을 붙여 봅니다. 안 붙을 수도 있습니다.', fx: (s, r) => { s.energy -= 10; if (r() < 0.5) { mod(s, 'visits', 1.15, 3); fans(s, 50); return '"이렇게도 쓰네?" 불씨가 살아났습니다.'; } mod(s, 'visits', 0.82, 3); return '아무도 묻지 않은 활용법 7가지가 됐습니다.'; } },
      { label: '다음 제품을 준비한다', lean: 'craft', hint: '80만원. 지금의 하락은 받아들이고 완성도를 올립니다.', fx: s => { pay(s, 8e5); mod(s, 'visits', 0.82, 2); craft(s, 7); return '유행이 아니라 습관이 될 물건을 그리기 시작했습니다.'; } },
    ], def: 2 },
  // 딜레마
  { id: 'expand', who: 'senior', art: 'cargo', mood: 'calm', title: '국내를 넓힐까요, 해외로 나갈까요', when: s => once(s, 'expand') && s.month >= 7 && s.month <= 19 && s.cash > s.cfg.founder.capital ? 5 : 0, text: s => `통장에 ${josa(won(s.cash), '이', '가')} 있습니다. 오 선배가 말합니다. "둘 다는 못 해. 나도 둘 다 하다가 지금 네 앞에 있는 거야."`,
    choices: [
      { label: '국내에 더 깊이 들어간다', lean: 'care', hint: '300만원으로 국내에서 만날 곳을 늘립니다. 아는 시장이라 덜 위험합니다.', fx: s => { pay(s, 3e6); mod(s, 'visits', 1.3, 5); trust(s, 5); return '편집숍 세 곳에 우리 자리가 생겼습니다.'; } },
      { label: '해외 진출을 준비한다', lean: 'grow', hint: '150만원으로 조사와 번역을 마칩니다. 다음에 여는 나라의 진출 비용이 절반이 됩니다.', fx: s => { pay(s, 1.5e6); s.flags.landing = 0.5; s.energy -= 6; return '지도에 핀을 꽂았습니다. 나라를 여는 것은 운영 화면에서 정합니다.'; } },
      { label: '지금 가게를 다진다', lean: 'craft', hint: '아무 데도 가지 않고 제품과 몸을 돌봅니다.', fx: s => { craft(s, 4); s.energy += 8; return '넓히지 않는 것도 결정이었습니다.'; } },
    ], def: 2 },
  { id: 'buyout', money: true, ask: '지금 받는 큰돈과 앞으로 벌 돈 중 어느 쪽을 믿나요? 판 뒤에도 매일 출근하고 싶을까요?', who: 'senior', art: 'coin', mood: 'wow', title: '대기업이 브랜드를 사겠다고 합니다', when: s => once(s, 'buyout') && s.month >= 12 && last(s)?.revenue > 4e6 ? 6 : 0, text: s => `회의실 물이 유리병에 담겨 나왔습니다. 브랜드의 절반을 ${won(Math.round(last(s).revenue * 4 / 1e6) * 1e6)}에 사겠다고 합니다.`,
    choices: [
      { label: '절반을 판다', lean: 'cash', hint: '큰돈이 들어오고, 앞으로 이익의 절반을 나눕니다. 단골은 걱정합니다.', fx: s => { fund(s, Math.round(last(s).revenue * 4 / 1e6) * 1e6); part(s, 0.5); joy(s, -5); return '도장을 찍고 나오는 길에 붕어빵을 사 먹었습니다. 맛은 같았습니다.'; } },
      { label: '판매만 맡긴다', lean: 'grow', hint: '브랜드는 지키고 대기업 매장에서 팝니다. 떼어 주는 몫이 있습니다.', fx: s => { mod(s, 'visits', 1.4, 5); mod(s, 'price', 0.88, 5); return '대기업 매장 한 칸에 우리 이름이 붙었습니다.'; } },
      { label: '거절한다', lean: 'craft', hint: '돈은 들어오지 않습니다. 단골이 자랑스러워합니다.', fx: s => { trust(s, 5); joy(s, 5); fans(s, 60); return '"팔지 않습니다"라는 글이 이번 달 가장 많은 하트를 받았습니다.'; } },
    ], def: 2 },
  { id: 'cofound', money: true, ask: '좋은 친구와 좋은 동업자는 같은 사람일까요? 헤어질 때의 약속도 지금 적을 수 있나요?', who: 'fan', art: 'paper', mood: 'happy', title: '친구가 같이 하자고 합니다', when: s => once(s, 'cofound') && s.month >= 4 && s.month <= 15 && month(s) > 8 ? 3.5 : 0, text: s => '"나 퇴사했어. 너랑 하려고." 친구는 이미 명함을 만들어 왔습니다. 직함은 공동대표입니다.',
    choices: [
      { label: '공동대표로 함께한다', lean: 'care', hint: '일할 시간이 크게 늘고, 앞으로 이익의 25%를 나눕니다.', fx: s => { part(s, 0.25); mod(s, 'hours', 1.35, Math.max(1, 24 - s.month)); s.energy += 8; return '첫날부터 점심 메뉴로 40분을 싸웠습니다. 일은 두 배로 빨라졌습니다.'; } },
      { label: '일한 만큼만 돈을 준다', lean: 'cash', hint: '석 달만 해 보기로 합니다. 다달이 품삯이 나갑니다.', fx: s => { for (let i = 1; i <= 3; i++) s.later.push({ at: s.month + i, cash: -6e5, why: '친구 품삯' }); mod(s, 'hours', 1.25, 3); return '명함의 "공동대표" 위에 스티커를 붙였습니다.'; } },
      { label: '친구로 남자고 한다', lean: 'craft', hint: '바뀌는 것은 없습니다. 술값은 내가 냅니다.', fx: s => { pay(s, 5e4); s.energy += 4; return '친구는 다음 날 다른 회사에 합격했습니다.'; } },
    ], def: 2 },
  { id: 'hire', who: 'mori', art: 'paper', mood: 'calm', title: '직원을 뽑을 때가 됐을까요', when: s => once(s, 'hire') && s.month >= 5 && s.month <= 18 && (last(s)?.lost >= 5 || month(s) > 45) ? 5 : 0, text: s => `이번 달 주문은 ${int(month(s))}건, 놓친 주문은 ${int(last(s)?.lost || 0)}건입니다. 월급날은 매출과 상관없이 옵니다.`,
    choices: [
      { label: '정직원을 뽑는다', lean: 'grow', hint: '한 해 동안 달마다 230만원이 나갑니다. 일할 시간이 크게 늘어납니다.', fx: s => { for (let i = 1; i <= 12; i++) s.later.push({ at: s.month + i, cash: -2.3e6, why: '직원 월급' }); mod(s, 'hours', 1.7, 12); s.energy += 8; return '"대표님"이라고 불렸습니다. 뒤를 돌아봤습니다.'; } },
      { label: '주 이틀만 부탁한다', lean: 'care', hint: '여섯 달 동안 달마다 80만원이 나갑니다. 바쁜 날만 숨을 돌립니다.', fx: s => { for (let i = 1; i <= 6; i++) s.later.push({ at: s.month + i, cash: -8e5, why: '직원 월급' }); mod(s, 'hours', 1.28, 6); s.energy += 5; return '화요일과 목요일이 좋아졌습니다.'; } },
      { label: '혼자 더 해 본다', lean: 'cash', hint: '돈은 안 나갑니다. 나만 나갑니다.', fx: s => { s.energy -= 6; return '직원 1호는 여전히 저입니다. 2호도 저입니다.'; } },
    ], def: 2 },
  // 코믹
  { id: 'typo', who: 'fan', art: 'tag', mood: 'wow', title: '광고 오타가 유행어가 됐습니다', when: s => once(s, 'typo') && s.month > 1 ? 2.2 : 0, text: s => '"무료배송"을 "무료배신"으로 올렸습니다. 댓글 2천 개가 배신을 기다리고 있습니다.',
    choices: [
      { label: '"무료배신" 행사를 연다', lean: 'grow', hint: '30만원. 이왕 이렇게 된 거 끝까지 갑니다.', fx: s => { pay(s, 3e5); fans(s, 130 + crowd(s) * 0.12); mod(s, 'visits', 1.35, 2); return '상자마다 "배신입니다. 사은품이 없습니다."라고 적고 사은품을 넣었습니다.'; } },
      { label: '"무료배신"을 상표로 낸다', lean: 'cash', hint: '40만원. 농담을 재산으로 만듭니다.', fx: s => { pay(s, 4e5); fans(s, 50 + crowd(s) * 0.05); mod(s, 'conv', 1.06, 6); return '출원서의 사유 칸에 "실수"라고 적었습니다.'; } },
      { label: '얼른 고치고 사과한다', lean: 'craft', hint: '믿음직해 보입니다. 조금 아깝습니다.', fx: s => { trust(s, 3); return '정정했습니다. "배신 돌려줘요"라는 댓글이 가장 위에 있습니다.'; } },
    ], def: 2 },
  { id: 'mascot', who: 'maker', art: 'box', mood: 'happy', title: '실수로 브랜드 캐릭터가 태어났습니다', when: s => once(s, 'mascot') && s.month > 2 ? 2.2 : 0, text: s => `${goods(s) ? '상자 인쇄가 번져' : '로고 파일이 깨져'} 눈 두 개 달린 얼룩이 생겼습니다. 손님들이 벌써 이름을 지었습니다. "얼룩이"랍니다.`,
    choices: [
      { label: '얼룩이를 정식 캐릭터로 삼는다', lean: 'craft', hint: '60만원. 이름과 얼굴이 있는 브랜드가 됩니다.', fx: s => { pay(s, 6e5); s.flags.mascot = 1; fans(s, 110 + crowd(s) * 0.1); joy(s, 5); return '얼룩이의 직급은 이사로 정했습니다. 사장보다 인기가 많습니다.'; } },
      { label: '스티커로 만들어 덤으로 준다', lean: 'care', hint: '20만원. 이미 산 손님이 좋아합니다.', fx: s => { pay(s, 2e5); joy(s, 6); fans(s, 30); return '노트북마다 얼룩이가 붙기 시작했습니다.'; } },
      { label: '다시 만들어 달라고 따진다', lean: 'cash', hint: '잘못된 값을 돌려받습니다. 얼룩이는 사라집니다.', fx: s => { pay(s, -3e5); joy(s, -3); return '깨끗한 로고를 받았습니다. "얼룩이 어디 갔어요?"라는 문의가 왔습니다.'; } },
    ], def: 1 },
  { id: 'spy', who: 'rival', art: 'gift', mood: 'wow', title: '라이벌 사장이 우리 단골이었습니다', when: s => once(s, 'spy') && s.month > 3 && month(s) > 12 ? 2.8 : 0, text: s => '받는 사람 "태*", 벌써 열한 번째 주문입니다. 배송 메모는 "문 앞에 조용히"입니다.',
    choices: [
      { label: '손편지를 넣어 보낸다', tie: 2, lean: 'care', hint: '"늘 고맙습니다, 사장님." 돈은 거의 들지 않습니다.', fx: s => { s.energy -= 2; joy(s, 2); return '다음 날 태오가 커피를 들고 왔습니다. "...맛있더라고요. 아니, 좋더라고요."'; } },
      { label: '신제품을 몰래 먼저 보내 본다', tie: 1, lean: 'craft', hint: '업계 사람의 솔직한 평을 듣습니다. 베낄 틈도 줍니다.', fx: (s, r) => { craft(s, 5); if (r() < 0.3) { mod(s, 'conv', 0.93, 2); return '고칠 점 열네 개가 돌아왔습니다. 두 주 뒤 태오네에도 비슷한 것이 나왔습니다.'; } return '고칠 점 열네 개가 돌아왔습니다. 전부 맞는 말이었습니다.'; } },
      { label: '"태오도 쓰는 제품"이라고 알린다', tie: -2, lean: 'grow', hint: '크게 웃깁니다. 태오는 웃지 않습니다.', fx: s => { fans(s, 90 + crowd(s) * 0.1); mod(s, 'visits', 1.25, 2); trust(s, -2); return '그날 밤 열두 번째 주문이 취소됐습니다.'; } },
    ], def: 0 },
  { id: 'million', who: 'star', art: 'phone', mood: 'wow', title: '조회수 100만, 판매량 3개', when: s => once(s, 'million') && s.month > 2 && crowd(s) > 60 ? 2.6 : 0, text: s => '영상 뒤로 지나간 고양이가 너무 귀여웠습니다. 제품이 나왔다는 것을 아는 사람은 세 명입니다.',
    choices: [
      { label: '고양이를 전속 모델로 모신다', lean: 'grow', hint: '20만원. 출연료는 간식입니다.', fx: s => { pay(s, 2e5); fans(s, 180 + crowd(s) * 0.15); mod(s, 'visits', 1.2, 2); return '계약서에 발도장을 받았습니다. 휴가는 하루 스무 시간입니다.'; } },
      { label: '제품이 보이게 다시 찍는다', lean: 'craft', hint: '기력을 씁니다. 덜 웃기고 더 팔립니다.', fx: s => { s.energy -= 10; mod(s, 'conv', 1.15, 2); return '조회수는 4천 회, 주문은 마흔 건이었습니다.'; } },
      { label: '댓글에 구매 링크를 단다', lean: 'cash', hint: '돈은 안 듭니다. 분위기가 식을 수 있습니다.', fx: (s, r) => { if (r() < 0.5) { mod(s, 'visits', 1.12, 1); return '몇 명이 눌러 봤습니다. 세 명은 아니었습니다.'; } joy(s, -2); return '"고양이 보러 왔는데 광고네"라는 댓글이 1등이 됐습니다.'; } },
    ], def: 1 },
  { id: 'misuse', who: 'yujin', art: 'star', mood: 'wow', title: '그렇게 쓰는 물건이 아닌데요', when: s => once(s, 'misuse') && s.month > 3 && month(s) > 10 ? 2.4 : 0, text: s => goods(s) ? `유진 님의 후기입니다. "${name(s)}, 냄비 받침으로 최고예요. 별 다섯 개." 도움이 됐다는 사람이 800명입니다.` : `유진 님의 후기입니다. "${name(s)}, 틀어 놓으면 고양이가 잡니다. 별 다섯 개." 도움이 됐다는 사람이 800명입니다.`,
    choices: [
      { label: '새 사용법으로 같이 판다', tie: 1, lean: 'grow', hint: '웃으면서 새 손님을 만납니다. 원래 쓸모가 흐려질 수 있습니다.', fx: s => { mod(s, 'visits', 1.3, 3); trust(s, -2); fans(s, 60); return '상품 설명에 "의외로 이것도 됩니다"를 추가했습니다.'; } },
      { label: '그렇게 써도 되는지 시험한다', tie: 2, lean: 'craft', hint: '50만원. 괜찮은지 확인하고 결과를 알립니다.', fx: s => { pay(s, 5e5); trust(s, 6); craft(s, 2); return '시험 보고서를 올렸습니다. 유진 님이 표에서 오타를 하나 찾아 줬습니다.'; } },
      { label: '권하지 않는다고 적는다', tie: -1, lean: 'cash', hint: '문제가 생길 일을 막습니다. 조금 재미없는 가게가 됩니다.', fx: s => { trust(s, 2); joy(s, -2); return '유진 님이 후기를 고쳤습니다. "사장님이 하지 말래요. 별 네 개."'; } },
    ], def: 1 },
  // 사이가 깊어지면 (또는 틀어지면) 생기는 일
  { id: 'picky', who: 'yujin', art: 'paper', mood: 'worry', title: '유진 님의 문의가 도착했습니다', when: s => once(s, 'picky') && s.month > 1 && month(s) > 6 ? 5 : 0, text: s => `${goods(s) ? '"포장 테이프가 3mm 비뚤어졌습니다." 사진 여섯 장과 자를 댄 사진이 붙어 있습니다.' : '"안내문 4쪽 둘째 줄 띄어쓰기가 틀렸습니다." 고친 문서까지 붙어 있습니다.'} 화난 것은 아니라고 합니다.`,
    choices: [
      { label: '하나씩 자세히 답한다', tie: 2, lean: 'care', hint: '저녁 시간을 다 씁니다. 까다로운 손님은 눈도 좋습니다.', fx: s => { s.energy -= 8; joy(s, 3); craft(s, 2); return '"답을 받을 줄은 몰랐습니다." 두 번째 메일은 조금 부드러웠습니다.'; } },
      { label: '점검표를 만들어 고친다', tie: 1, lean: 'craft', hint: '30만원. 다음부터 같은 일이 없게 합니다.', fx: s => { pay(s, 3e5); craft(s, 5); return '점검표 1번은 "테이프는 똑바로"입니다.'; } },
      { label: '정해진 문구로 답한다', tie: -2, lean: 'cash', hint: '시간을 아낍니다. 유진 님은 알아챕니다.', fx: s => { joy(s, -3); return '"복사해서 붙이셨네요." 글자 크기가 달랐습니다.'; } },
    ], def: 1 },
  { id: 'guard', who: 'yujin', art: 'star', mood: 'happy', title: '유진 님이 대신 싸우고 있습니다', when: s => once(s, 'guard') && tie(s, 'yujin') >= 2 ? 7 : 0, text: s => `우리를 헐뜯는 글마다 유진 님이 근거를 붙여 반박합니다. "${s.cfg.brand.name} 테이프는 0.5mm 안쪽입니다. 재 봤습니다."`,
    choices: [
      { label: '새 제품을 가장 먼저 보여 준다', tie: 1, lean: 'craft', hint: '가장 매서운 눈으로 점검받습니다.', fx: s => { craft(s, 6); joy(s, 2); s.energy -= 4; return '고칠 점은 두 개뿐이었습니다. 최고의 칭찬입니다.'; } },
      { label: '공식 체험단을 부탁한다', lean: 'grow', hint: '40만원. 유진 님이 통과시킨 제품이라는 말은 힘이 셉니다.', fx: s => { pay(s, 4e5); trust(s, 7); mod(s, 'conv', 1.08, 3); return '"유진이 통과시킴"이라는 말이 품질 표시가 됐습니다.'; } },
      { label: '고맙다고 전하고 말린다', lean: 'self', hint: '싸움이 커지지 않게 합니다.', fx: s => { joy(s, 4); return '"알겠습니다. 마지막으로 하나만요." 그 뒤로 여덟 개를 더 달았습니다.'; } },
    ], def: 2 },
  { id: 'duo', who: 'star', art: 'gift', mood: 'happy', title: '리나가 함께 만들자고 합니다', when: s => once(s, 'duo') && tie(s, 'star') >= 2 && s.month > 5 ? 7 : 0, text: s => '"광고 말고요. 제 이름 걸고 하나 만들고 싶어요. 망하면 같이 욕먹고요."',
    choices: [
      { label: '한정판을 함께 만든다', tie: 1, lean: 'grow', hint: '120만원과 기력. 리나의 팬이 찾아옵니다.', fx: s => { pay(s, 1.2e6); s.energy -= 10; mod(s, 'visits', 1.55, 2); fans(s, 200 + crowd(s) * 0.12); s.flags.star = s.month; return '색 하나를 고르는 데 여섯 시간이 걸렸습니다. 그 색이 제일 잘 팔립니다.'; } },
      { label: '판 만큼 나누기로 한다', lean: 'cash', hint: '먼저 나가는 돈은 없습니다. 두 달 동안 남는 돈이 줄어듭니다.', fx: s => { mod(s, 'visits', 1.4, 2); mod(s, 'price', 0.9, 2); s.flags.star = s.month; return '계약서는 두 장, 이모티콘은 서른 개였습니다.'; } },
      { label: '아직은 우리 힘으로 한다', tie: -1, lean: 'craft', hint: '이름을 빌리지 않습니다.', fx: s => { trust(s, 3); s.energy += 3; return '"멋있네. 근데 좀 아쉽네." 리나다운 답이었습니다.'; } },
    ], def: 2 },
  // 통장이 바닥난 날. 한 판에 한 번만 온다. 고르지 않으면(계산으로 돌릴 때는) 문을 닫는다
  { id: 'rescue', money: true, ask: '살려서 무엇을 다르게 할 생각인가요? 같은 방법으로 버티면 같은 날이 다시 옵니다.', who: 'senior', art: 'coin', mood: 'worry', title: '통장이 바닥났습니다', text: s => `${josa(won(Math.max(0, -s.cash)), '이', '가')} 모자랍니다. 오 선배가 전화를 받자마자 말합니다. "울 거면 울고, 살릴 거면 지금 정해. 기회는 한 번이야."`,
    choices: [
      { label: '팔 수 있는 것을 다 판다', lean: 'cash', hint: '재고와 장비를 헐값에 넘깁니다. 빚은 없지만 두 달 동안 일이 더딥니다.', fx: s => { const n = goods(s) ? Math.floor(s.stock) : 0; if (n) { s.stock = 0; sell(s, n, { mul: 0.5, ship: false, arrive: false }); } pay(s, -Math.max(1.5e6, s.cfg.founder.capital * 0.12)); craft(s, -8); mod(s, 'hours', 0.8, 2); return s.cash >= 0 ? '책상까지 팔았습니다. 바닥에 앉아 장부를 다시 폈습니다.' : '다 팔아도 모자랐습니다.'; } },
      { label: '긴급 대출을 받는다', lean: 'grow', hint: '급한 불을 끄고 한 해 동안 이자와 함께 갚습니다.', fx: s => { const x = Math.ceil((Math.max(0, -s.cash) + Math.max(4e6, s.cfg.founder.capital * 0.25)) / 1e5) * 1e5; fund(s, x); repay(s, x, 0.08); s.energy -= 8; joy(s, -1); return `${josa(won(x), '을', '를')} 빌렸습니다. 달력에 갚는 날 열두 개를 적었습니다.`; } },
      { label: '여기서 문을 닫는다', lean: 'self', hint: '손해를 더 키우지 않습니다. 기록과 업적은 남고, 새로 시작할 수 있습니다.', fx: s => { s.flags.closed = 1; return '마지막 손님에게 손편지를 보내고 불을 껐습니다.'; } },
    ], def: 2 },
];

// 이야기와 사건. when: 우연히 생길 가중치(0이면 안 생김), must: 이번 달에 꼭 정해야 하는 상황, 둘 다 없으면 앞선 선택이 부르는 후속 이야기
// fx(s, r): 상태를 바꾸고 결과 문장을 돌려준다. r()은 0~1 난수. lean: 이 선택이 무엇을 앞세우는가 (성적표의 의사결정 분석에 쓴다)
import { won, int, josa } from './fmt.js';
import { cut, last, pay, sell, unitCost, openIds, modOf, joyOf, fund } from './state.js';

export const LEANS = { cash: '곳간 지키기', care: '손님 먼저', grow: '기회 잡기', craft: '제품과 이름 지키기', self: '나를 돌보기' };
const abroad = s => openIds(s).filter(id => id !== s.cfg.home), goods = s => s.cfg.product.kind === 'goods', K = s => s.cfg.product.kind, H = s => s.markets[s.cfg.home];
const all = (s, k, f) => openIds(s).forEach(id => { s.markets[id][k] = cut(f(s.markets[id][k]), 0, 1); });
const joy = (s, d) => { s.joy = cut(joyOf(s) + d, 0, 100); }, trust = (s, d) => all(s, 'trust', x => x + d / 100), craft = (s, d) => { s.quality = cut(s.quality + d, 5, 100); };
const mod = (s, k, v, left) => s.mods.push({ k, v, left }), fans = (s, add) => { H(s).fans = Math.max(0, (H(s).fans || 0) + add); }, crowd = s => openIds(s).reduce((a, id) => a + (s.markets[id].fans || 0), 0);
const later = (s, id, wait, n) => (s.story ||= []).push({ at: s.month + wait, id, n });
const missed = s => Math.max(12, Math.round(last(s)?.lost || 0)), num = (s, d) => Math.max(1, Math.round(s.ctx?.n || d));
const month = s => Math.max(1, last(s)?.orders || 1), rich = (s, x) => s.cash > x, once = (s, id) => s.seen?.[id] == null;
const buys = (s, f, lo, hi) => cut(Math.round(month(s) * f / 5) * 5, lo, hi); // 지난달 판매량에 맞춘 수량

export const EVENTS = [
  // 꼭 정해야 하는 상황
  { id: 'rush', who: 'post', art: 'pile', mood: 'wow', title: s => last(s)?.buzz?.viral ? '사장님, 릴스가 터졌습니다!' : '주문은 왔는데 물건이 없습니다',
    must: s => goods(s) && last(s).lost >= 12 && last(s).lost > last(s).orders * 0.2 && (last(s).buzz?.viral ? s.stock < last(s).lost * 0.8 : last(s).limit === 'stock'), every: last => last?.buzz?.viral ? 1 : 3,
    text: s => { const x = last(s), n = missed(s); return `${x?.buzz?.viral ? `조회수 ${int(x.buzz.views)}회. ` : ''}이번 달 주문 ${int((x?.orders || 0) + n)}건 가운데 ${int(x?.orders || 0)}건만 보냈습니다. ${int(n)}명이 기다리는데 남은 재고는 ${s.stock >= 1 ? `${int(s.stock)}개뿐` : '0개'}입니다.`; },
    choices: [
      { label: '예약 판매로 바꾼다', lean: 'cash', hint: '돈을 먼저 받고 다음 달에 보냅니다. 열에 일곱은 기다려 줍니다. 공장이 늦으면 약속을 못 지킵니다.', fx: (s, r) => { const n = Math.round(missed(s) * 0.7), x = last(s).markets[s.cfg.home], paid = x?.price ?? s.cfg.product.price, late = r() < 0.35; sell(s, n, { ship: false, make: unitCost(s), arrive: false }); s.incoming.push({ at: s.month + (late ? 2 : 1), n }); s.owed.push({ at: s.month + (late ? 2 : 1), n, paid }); joy(s, -3); if (late) later(s, 'delay', 1, n); return `${int(n)}명이 예약했습니다. 공장에 같은 수량을 주문했습니다.`; } },
      { label: '긴급 생산을 맡긴다', lean: 'grow', hint: '남은 재고부터 보내고 모자란 만큼 급히 만듭니다. 만드는 값이 60% 비싸고 포장 일손도 필요합니다. 불량이 섞일 수 있습니다.', fx: (s, r) => { const n = Math.round(missed(s) * 0.95), use = Math.min(Math.floor(s.stock), n); s.stock -= use; sell(s, use, { make: 2500 }); sell(s, n - use, { make: unitCost(s) * 1.6 + 2500 }); s.energy -= 14; joy(s, 3); if (r() < 0.35) later(s, 'defect', 1, n - use); return `${use ? `재고 ${int(use)}개에 ${int(n - use)}개를 더 만들어` : '밤샘 포장 끝에'} ${int(n)}건을 모두 보냈습니다.`; } },
      { label: '품절 한정판이라고 알린다', lean: 'craft', hint: '지금은 더 팔지 않습니다. 갖고 싶어 하는 사람이 늘지만 못 산 사람은 서운합니다.', fx: (s, r) => { fans(s, 20 + missed(s) * 0.8 + crowd(s) * 0.05); trust(s, 3); joy(s, -6); mod(s, 'conv', 1.15, 2); if (r() < 0.45) later(s, 'resell', 1, missed(s)); return '"다음엔 꼭 산다"는 댓글이 줄을 이었습니다.'; } },
    ], def: 0 },
  { id: 'jam', who: 'mori', art: 'pile', mood: 'worry', title: s => last(s)?.buzz?.viral ? '릴스는 터졌는데 손이 두 개뿐입니다' : '주문이 손보다 빠릅니다',
    must: s => last(s).limit === 'time' && last(s).lost >= 8 && last(s).lost > last(s).orders * 0.4, every: last => last?.buzz?.viral ? 2 : 7,
    text: s => `${last(s)?.buzz?.viral ? `조회수 ${int(last(s).buzz.views)}회. ` : ''}이번 달 ${int(missed(s))}건을 처리하지 못했습니다. ${K(s) === 'service' ? '하루에 받을 수 있는 사람은 정해져 있습니다.' : goods(s) ? '답장도 포장도 혼자 하기에는 벅찹니다.' : '문의와 답장이 산처럼 밀려 있습니다.'}`,
    choices: [
      { label: '단기로 도와줄 사람을 부른다', lean: 'care', hint: '급하게 부르면 품삯이 비쌉니다. 밀린 일을 거의 끝냅니다.', fx: s => { let n = Math.round(missed(s) * 0.85); if (goods(s)) n = Math.min(n, s.stock); if (n < 1) { joy(s, -2); return '보낼 물건도 없어서 사람을 부르지 못했습니다.'; } if (goods(s)) s.stock -= n; const wage = K(s) === 'service' ? s.cfg.product.price * 0.7 : 9000; pay(s, n * wage + 4e5); sell(s, n); s.energy -= 5; joy(s, 2); return `둘이서 ${int(n)}건을 마쳤습니다.`; } },
      { label: '밤을 새워 직접 한다', lean: 'cash', hint: '돈은 아끼지만 기력을 크게 씁니다. 절반쯤 끝낼 수 있습니다.', fx: s => { let n = Math.round(missed(s) * 0.5); if (goods(s)) { n = Math.min(n, s.stock); s.stock -= n; } sell(s, n); s.energy -= 22; joy(s, -1); return n ? `${int(n)}건을 보냈습니다. 새벽 네 시였습니다.` : '보낼 물건이 없어 답장만 했습니다.'; } },
      { label: '이번 달 주문을 닫는다', lean: 'self', hint: '더 팔지 않고 받은 주문만 제대로 합니다. 돌아선 손님은 일부만 다시 옵니다.', fx: s => { s.energy += 10; trust(s, 2); joy(s, -3); mod(s, 'visits', 0.9, 1); return '"정성껏 하려고 잠시 닫습니다"라고 알렸습니다.'; } },
    ], def: 0 },
  { id: 'viral', who: 'star', art: 'phone', mood: 'wow', title: '알림이 멈추지 않습니다', must: s => !!last(s).buzz?.viral && last(s).lost < 8, every: 2,
    text: s => `${last(s)?.buzz?.title || '이번 영상'}, 조회수 ${int(last(s)?.buzz?.views || 100000)}회. 이 관심은 두 주쯤 갑니다.`,
    choices: [
      { label: '바로 후속편을 찍는다', lean: 'grow', hint: '기력을 써서 관심을 이어 갑니다. 급하게 찍으면 식상하다는 말도 듣습니다.', fx: (s, r) => { s.energy -= 14; if (r() < 0.7) { mod(s, 'visits', 1.4, 2); fans(s, 60 + crowd(s) * 0.15); return '2편도 잘됐습니다. 이제 얼굴을 알아보는 사람이 있습니다.'; } joy(s, -2); return '"똑같은 걸 또 올렸네"라는 댓글이 달렸습니다.'; } },
      { label: '본 사람에게 광고를 붙인다', lean: 'cash', hint: '80만원을 써서 구경꾼을 손님으로 바꿉니다.', fx: s => { pay(s, 8e5); mod(s, 'conv', 1.3, 2); return '영상을 본 사람에게만 제품을 다시 보여 줬습니다.'; } },
      { label: '댓글에 하나씩 답한다', lean: 'care', hint: '돈은 안 들고 시간이 듭니다. 팬이 오래 남습니다.', fx: s => { s.energy -= 8; joy(s, 5); trust(s, 4); fans(s, 30 + crowd(s) * 0.08); return '사흘 동안 답글만 썼습니다. 이름을 기억하는 손님이 생겼습니다.'; } },
    ], def: 2 },

  // 앞선 선택이 부르는 이야기
  { id: 'delay', who: 'maker', art: 'cargo', mood: 'worry', title: '공장이 한 달 늦는답니다', text: s => `"사장님, 기계가 멈췄어요." 예약한 ${int(num(s, 20))}명이 물건을 기다립니다.`,
    choices: [
      { label: '사실대로 알리고 쿠폰을 보낸다', lean: 'care', hint: '한 사람에 2,000원. 신뢰를 지킵니다.', fx: s => { pay(s, num(s, 20) * 2000); trust(s, 2); joy(s, -2); return '"미리 말해 줘서 고맙다"는 답이 더 많았습니다.'; } },
      { label: '다른 공장에 웃돈을 준다', lean: 'grow', hint: '만드는 값의 절반을 더 내고 이번 달에 보냅니다.', fx: s => { const n = num(s, 20); pay(s, n * unitCost(s) * 0.5); s.owed.forEach(o => { o.at = s.month + 1; }); s.incoming.forEach(o => { if (o.at === s.month + 1) return; o.at = s.month + 1; }); joy(s, 3); return '빠듯했지만 약속한 주에 보낼 수 있게 됐습니다.'; } },
      { label: '물어볼 때만 답한다', lean: 'cash', hint: '돈은 안 듭니다. 기다리던 손님이 먼저 알게 됩니다.', fx: s => { const o = s.owed.at(-1), n = o ? Math.round(o.n * 0.25) : 0; if (o) { o.n -= n; pay(s, n * o.paid); } joy(s, -9); trust(s, -5); return n ? `${int(n)}명이 예약을 취소하고 돈을 돌려받았습니다.` : '문의 글이 게시판을 덮었습니다.'; } },
    ], def: 0 },
  { id: 'defect', who: 'fan', art: 'box', mood: 'worry', title: '급하게 만든 물건에서 불량이 나왔습니다', text: s => `"사장님, 저만 이런가요?" 지난달 긴급 생산한 ${int(num(s, 20))}개 가운데 일부가 문제입니다.`,
    choices: [
      { label: '산 사람 모두에게 새로 보낸다', lean: 'care', hint: '만드는 값과 배송비가 한 번 더 듭니다.', fx: s => { pay(s, num(s, 20) * (unitCost(s) + 3500)); joy(s, 8); trust(s, 6); return '연락이 오기 전에 먼저 보냈습니다. 이 일이 오히려 후기가 됐습니다.'; } },
      { label: '연락한 사람만 바꿔 준다', lean: 'cash', hint: '열에 셋쯤 연락합니다. 말하지 않은 손님은 조용히 떠납니다.', fx: s => { pay(s, num(s, 20) * 0.3 * (unitCost(s) + 3500)); joy(s, -5); mod(s, 'repeat', 0.85, 3); return '연락한 손님은 만족했습니다. 나머지는 알 수 없습니다.'; } },
      { label: '검사 단계를 새로 만든다', lean: 'craft', hint: '50만원과 기력. 이번 손님에게는 사과만 하고 앞으로를 막습니다.', fx: s => { pay(s, 5e5); s.energy -= 8; craft(s, 6); joy(s, -4); return '보내기 전에 하나씩 확인하기로 했습니다.'; } },
    ], def: 1 },
  { id: 'resell', who: 'rival', art: 'tag', mood: 'wow', title: '한정판이 두 배 값에 되팔립니다', text: s => `중고 장터에 "${s.cfg.brand.name}" 물건이 올라왔습니다. 정가보다 두 배 비쌉니다.`,
    choices: [
      { label: '정가로 한 번 더 만든다', lean: 'care', hint: '물건을 더 만들어 못 산 손님에게 팝니다. 희소함은 사라집니다.', fx: s => { const n = Math.round(num(s, 20) * 0.6); sell(s, n, { make: unitCost(s) * 1.1 }); joy(s, 5); return `${int(n)}명이 정가에 샀습니다.`; } },
      { label: '다음 한정판을 예고한다', lean: 'grow', hint: '사고 싶은 마음을 더 키웁니다. 장사꾼 같다는 말도 듣습니다.', fx: s => { mod(s, 'visits', 1.25, 2); fans(s, 40 + crowd(s) * 0.06); joy(s, -5); return '알림 신청이 쌓였습니다.'; } },
      { label: '한 사람에 하나만 팔기로 한다', lean: 'craft', hint: '당장의 매출보다 규칙을 세웁니다.', fx: s => { trust(s, 5); joy(s, 2); mod(s, 'conv', 0.95, 2); return '"제대로 하는 가게"라는 말을 들었습니다.'; } },
    ], def: 0 },
  { id: 'regular2', who: 'fan', art: 'gift', mood: 'happy', title: '은지 님이 모임을 열고 싶답니다', text: s => '"이 가게 좋아하는 사람이 저 말고도 있더라고요." 스무 명쯤 모일 수 있다고 합니다.',
    choices: [
      { label: '작은 팬 모임을 연다', lean: 'care', hint: '30만원과 하루. 가장 오래 남을 손님을 만납니다.', fx: s => { pay(s, 3e5); s.energy -= 8; joy(s, 8); trust(s, 5); fans(s, 40 + crowd(s) * 0.05); return '스물세 명이 왔습니다. 다음 제품 이름을 같이 정했습니다.'; } },
      { label: '선물만 보낸다', lean: 'cash', hint: '10만원으로 고마움을 전합니다.', fx: s => { pay(s, 1e5); joy(s, 3); return '모임 사진에 우리 제품이 나란히 놓여 있었습니다.'; } },
      { label: '모임을 영상으로 찍는다', lean: 'grow', hint: '50만원. 홍보에는 좋지만 불편해하는 사람도 있습니다.', fx: (s, r) => { pay(s, 5e5); fans(s, 120 + crowd(s) * 0.12); mod(s, 'visits', 1.2, 1); if (r() < 0.4) { joy(s, -4); return '영상은 잘됐지만 몇 명은 찍히기 싫었다고 합니다.'; } joy(s, 3); return '웃음소리가 가득한 영상이 나왔습니다.'; } },
    ], def: 1 },
  { id: 'scandal', who: 'star', art: 'phone', mood: 'worry', title: '함께 일한 인플루언서가 구설에 올랐습니다', when: s => s.flags.star && s.month - s.flags.star <= 5 ? 4 : 0, text: s => '검색하면 우리 제품 사진이 같이 나옵니다. 사실인지는 아직 모릅니다.',
    choices: [
      { label: '협업 글을 내리고 알린다', lean: 'craft', hint: '팔로워 일부를 잃고 이름을 지킵니다.', fx: s => { fans(s, -crowd(s) * 0.1); trust(s, 2); return '짧은 안내문을 올렸습니다. 더 묻는 사람은 없었습니다.'; } },
      { label: '사실이 밝혀질 때까지 기다린다', lean: 'cash', hint: '잘 넘어갈 수도, 함께 비난받을 수도 있습니다.', fx: (s, r) => { if (r() < 0.55) { joy(s, 1); return '오해로 밝혀졌습니다. 성급하지 않길 잘했습니다.'; } trust(s, -9); joy(s, -6); mod(s, 'visits', 0.85, 2); return '사실로 밝혀졌습니다. "왜 가만히 있었냐"는 글이 이어졌습니다.'; } },
    ], def: 0 },

  // 우연히 생기는 일
  { id: 'regular', who: 'fan', art: 'gift', mood: 'happy', title: '첫 단골이 부탁을 합니다', when: s => once(s, 'regular') && s.month > 2 && (last(s)?.customers || 0) > 15 ? 6 : 0, text: s => `"${s.cfg.product.name}, 정말 좋은데 하나만 바꿔 주시면 안 돼요?" 은지 님은 세 번째 샀습니다.`,
    choices: [
      { label: '부탁한 대로 고친다', lean: 'care', hint: '시간을 써서 완성도를 올립니다. 이야기가 이어질 수 있습니다.', fx: s => { s.energy -= 9; craft(s, 5); joy(s, 5); later(s, 'regular2', 3); return '"진짜로 바꿔 주실 줄 몰랐어요."'; } },
      { label: '은지 님 것만 따로 만든다', lean: 'craft', hint: '15만원. 한 사람을 확실한 팬으로 만듭니다.', fx: s => { pay(s, 1.5e5); joy(s, 3); trust(s, 2); later(s, 'regular2', 2); return '은지 님이 받은 것을 여기저기 자랑했습니다.'; } },
      { label: '고맙지만 어렵다고 한다', lean: 'cash', hint: '하던 일에 집중합니다.', fx: s => { joy(s, -2); return '은지 님은 괜찮다고 했습니다.'; } },
    ], def: 0 },
  { id: 'material', who: 'maker', art: 'tag', mood: 'worry', title: '재료값이 올랐습니다', when: s => goods(s) && s.month > 3 && modOf(s, 'cost') === 1 ? 4 : 0, text: s => '"다음 달부터 12% 올려야 해요. 미안합니다." 박 공장장도 어쩔 수 없다고 합니다.',
    choices: [
      { label: '파는 가격에 반영한다', lean: 'cash', hint: '반년 동안 만드는 값이 12% 오르고, 가격을 7% 올려 메웁니다. 손님이 줄어듭니다.', fx: s => { mod(s, 'cost', 1.12, 6); mod(s, 'price', 1.07, 6); joy(s, -4); return '가격을 올린 이유를 상품 설명에 적었습니다.'; } },
      { label: '싼 재료로 바꾼다', lean: 'grow', hint: '만드는 값은 그대로입니다. 완성도가 떨어지고 알아채는 손님이 있습니다.', fx: s => { craft(s, -7); joy(s, -5); return '겉보기는 같습니다. 손끝이 예민한 손님은 압니다.'; } },
      { label: '미리 많이 사 둔다', lean: 'craft', hint: '지금 가격으로 한꺼번에 주문합니다. 현금이 재고로 묶입니다.', fx: s => { const n = buys(s, 2, 40, 1500), x = n * unitCost(s); pay(s, x); s.incoming.push({ at: s.month + 1, n }); return `${int(n)}개를 옛 가격에 주문했습니다. ${josa(won(x), '이', '가')} 나갔습니다.`; } },
    ], def: 0 },
  { id: 'eco', who: 'fan', art: 'box', mood: 'calm', title: '포장이 너무 크다는 말이 나옵니다', when: s => goods(s) && once(s, 'eco') && (last(s)?.orders || 0) > 20 ? 3 : 0, text: s => '"물건보다 비닐이 더 많아요." 같은 댓글이 벌써 일곱 개입니다.',
    choices: [
      { label: '종이 포장으로 바꾼다', lean: 'care', hint: '반년 동안 만드는 값이 4% 오르고 손님이 좋아합니다.', fx: s => { mod(s, 'cost', 1.04, 6); joy(s, 6); trust(s, 3); return '상자를 줄이고 비닐을 없앴습니다.'; } },
      { label: '포장을 줄여 비용도 아낀다', lean: 'cash', hint: '석 달 동안 만드는 값이 3% 줄지만 깨지는 물건이 생깁니다.', fx: s => { mod(s, 'cost', 0.97, 3); mod(s, 'refund', 1.35, 3); joy(s, 1); return '상자가 가벼워졌습니다. 모서리가 찌그러진 것도 있습니다.'; } },
      { label: '그대로 두고 이유를 설명한다', lean: 'craft', hint: '돈은 안 듭니다. 납득하는 사람도, 아닌 사람도 있습니다.', fx: (s, r) => { if (r() < 0.5) { trust(s, 2); return '깨지지 않게 하려는 이유를 듣고 이해해 줬습니다.'; } joy(s, -4); return '변명이라는 답글이 더 많았습니다.'; } },
    ], def: 0 },
  { id: 'refund', who: 'mori', art: 'paper', mood: 'worry', title: '다 써 놓고 환불해 달랍니다', when: s => month(s) > 12 ? 3 : 0, text: s => `${goods(s) ? '포장은 뜯겼고 절반은 쓴 흔적이 있습니다.' : '끝까지 다 쓴 기록이 남아 있습니다.'} 후기를 남기겠다는 말도 했습니다.`,
    choices: [
      { label: '이번만 환불해 준다', lean: 'care', hint: '돈을 돌려주고 조용히 끝냅니다. 따라 하는 사람이 생길 수 있습니다.', fx: s => { pay(s, s.cfg.product.price * 2); joy(s, 1); mod(s, 'refund', 1.25, 2); return '고맙다는 말은 없었습니다.'; } },
      { label: '규정대로 거절한다', lean: 'craft', hint: '원칙을 지킵니다. 나쁜 후기가 달릴 수 있습니다.', fx: (s, r) => { s.energy -= 6; if (r() < 0.45) { trust(s, -4); return '별점 1점이 달렸습니다. 다른 손님이 대신 반박해 줬습니다.'; } trust(s, 2); return '규정을 차분히 알리자 더 말하지 않았습니다.'; } },
      { label: '다음에 쓸 쿠폰을 준다', lean: 'cash', hint: '서로 조금씩 물러섭니다.', fx: s => { pay(s, s.cfg.product.price * 0.5); s.energy -= 3; return '쿠폰은 두 달 뒤에 쓰였습니다.'; } },
    ], def: 2 },
  { id: 'invest', money: true, ask: '들어오는 돈은 확실하고, 나눠야 할 돈은 앞으로의 성적에 달렸습니다. 혼자 모든 것을 정하는 값은 얼마쯤일까요?', who: 'senior', art: 'coin', mood: 'happy', title: '오 선배가 투자하겠답니다', when: s => once(s, 'invest') && s.month >= 7 && s.month <= 18 && last(s)?.revenue > 2.5e6 ? 6 : 0, text: s => '"2천만원 넣을게. 대신 앞으로 달마다 남는 돈의 15%는 내 몫이야."',
    choices: [
      { label: '받는다', lean: 'grow', hint: '2,000만원이 들어오고, 이익이 날 때마다 15%를 나눕니다.', fx: s => { fund(s, 2e7); s.flags.share = 0.15; return '계약서에 도장을 찍었습니다. 이제 혼자만의 가게가 아닙니다.'; } },
      { label: '절반만 받는다', lean: 'cash', hint: '1,000만원이 들어오고, 이익의 8%를 나눕니다.', fx: s => { fund(s, 1e7); s.flags.share = 0.08; return '선배는 웃으며 그러자고 했습니다.'; } },
      { label: '혼자 가 보겠다고 한다', lean: 'craft', hint: '돈은 없지만 모든 결정이 내 것입니다.', fx: s => { s.energy += 5; return '"그 말 할 줄 알았다." 선배가 거래처를 하나 소개해 줬습니다.'; } },
    ], def: 2 },
  { id: 'loan', money: true, ask: '빌린 돈은 시간을 사는 돈입니다. 그 시간에 무엇을 바꿀 생각인가요?', who: 'mori', art: 'paper', mood: 'calm', title: '소상공인 대출 공고가 떴습니다', when: s => once(s, 'loan') && s.month > 2 && s.month < 16 && s.cash < s.cfg.founder.capital * 0.45 ? 8 : 0, text: s => `통장에 ${josa(won(Math.max(0, s.cash)), '이', '가')} 남았습니다. 서류를 내면 빌릴 수 있습니다. 이자는 1년에 5%로 잡았습니다.`,
    choices: [
      { label: '1,000만원을 빌린다', lean: 'grow', hint: '1년 동안 달마다 약 88만원을 갚습니다.', fx: s => { fund(s, 1e7); for (let i = 1; i <= 12; i++) s.later.push({ at: s.month + i, cash: -8.75e5, cost: 41667, fund: true, why: '대출 상환' }); s.energy -= 5; return '일주일 만에 돈이 들어왔습니다. 갚을 날도 정해졌습니다.'; } },
      { label: '400만원만 빌린다', lean: 'cash', hint: '1년 동안 달마다 35만원을 갚습니다.', fx: s => { fund(s, 4e6); for (let i = 1; i <= 12; i++) s.later.push({ at: s.month + i, cash: -3.5e5, cost: 16667, fund: true, why: '대출 상환' }); s.energy -= 5; return '급한 불을 끌 만큼만 빌렸습니다.'; } },
      { label: '빌리지 않고 버틴다', lean: 'craft', hint: '갚을 돈은 없지만 여유도 없습니다.', fx: s => { s.energy -= 4; return '가계부를 처음부터 다시 봤습니다.'; } },
    ], def: 1 },
  { id: 'press', who: 'senior', art: 'paper', mood: 'happy', title: '잡지에서 취재를 오겠답니다', when: s => H(s).trust > 0.3 && s.month > 4 ? 2.5 : 0, text: s => '한 쪽짜리 기사입니다. 무엇을 이야기할지는 제가 정할 수 있습니다.',
    choices: [
      { label: '창업한 이야기를 한다', lean: 'craft', hint: '믿음이 쌓이고, 기사는 AI 답변에도 인용될 수 있습니다.', fx: s => { trust(s, 5); H(s).aiPush = (H(s).aiPush || 0) + 0.12; s.energy -= 5; return '제목은 "혼자서도 됩니다"였습니다.'; } },
      { label: '신제품 자랑을 한다', lean: 'grow', hint: '두 달 동안 찾아오는 사람이 늘어납니다.', fx: s => { mod(s, 'visits', 1.25, 2); s.energy -= 5; return '기사를 보고 왔다는 손님이 이어졌습니다.'; } },
      { label: '바빠서 다음에 하자고 한다', lean: 'self', hint: '기력을 아낍니다.', fx: s => { s.energy += 4; return '기자는 명함을 두고 갔습니다.'; } },
    ], def: 0 },
  { id: 'mom', who: 'post', art: 'food', mood: 'happy', title: '집에서 반찬이 왔습니다', when: s => s.energy < 75 && s.month > 3 ? 2.5 : 0, text: s => '상자 안에 쪽지가 있습니다. "밥은 먹고 다니니. 주말에 한번 와라."',
    choices: [
      { label: '주말에 집에 다녀온다', lean: 'self', hint: '기력을 되찾습니다. 이번 주 일은 밀립니다.', fx: s => { s.energy += 18; mod(s, 'hours', 0.9, 1); return '하루 종일 잤습니다. 월요일 아침이 달랐습니다.'; } },
      { label: '전화만 드린다', lean: 'cash', hint: '조금 힘이 납니다.', fx: s => { s.energy += 6; return '목소리만 들어도 힘이 났습니다.'; } },
    ], def: 0 },
  { id: 'team', who: 'rival', art: 'gift', mood: 'calm', title: '강 대표가 함께하자고 합니다', when: s => (s.seen?.discount != null || s.seen?.copycat != null) && once(s, 'team') ? 4 : 0, text: s => '"싸워서 둘 다 손해잖아요. 묶음 상품 하나 같이 내죠."',
    choices: [
      { label: '반반씩 내고 함께한다', lean: 'grow', hint: '60만원. 두 달 동안 서로의 손님을 만납니다.', fx: s => { pay(s, 6e5); mod(s, 'visits', 1.3, 2); H(s).network += 20; return '강 대표네 손님이 우리 가게도 찾았습니다.'; } },
      { label: '우리 쪽에 유리하게 바꾼다', lean: 'cash', hint: '받아들이면 돈이 덜 들지만 거절당할 수 있습니다.', fx: (s, r) => { if (r() < 0.5) { pay(s, 2e5); mod(s, 'visits', 1.22, 2); return '강 대표가 한숨을 쉬더니 악수했습니다.'; } s.energy -= 5; return '"그럼 없던 일로 하죠." 시간만 썼습니다.'; } },
      { label: '우리 색을 지키겠다고 한다', lean: 'craft', hint: '손님이 우리를 더 또렷하게 기억합니다.', fx: s => { trust(s, 3); return '강 대표는 아쉬워했지만 단골들은 좋아했습니다.'; } },
    ], def: 0 },
  { id: 'discount', who: 'rival', art: 'tag', mood: 'worry', title: '강 대표네가 가격을 크게 내렸습니다', when: s => 3,
    text: s => '두 달짜리 할인 행사로 보입니다. 손님이 가격을 비교하기 시작했습니다.',
    choices: [
      { label: '가격을 지킨다', lean: 'craft', hint: '두 달 동안 손님을 조금 빼앗깁니다.', fx: s => { mod(s, 'conv', s.cfg.brand.tone === 'premium' ? 0.93 : 0.8, 2); trust(s, 1); return '가격을 지켰습니다. 당분간 덜 팔립니다.'; } },
      { label: '따라서 할인한다', lean: 'grow', hint: '두 달 동안 15% 싸게 팝니다. 제값 주고 산 손님은 서운합니다.', fx: s => { mod(s, 'price', 0.85, 2); joy(s, -3); return '두 달 동안 15% 할인합니다.'; } },
      { label: '덤을 준다', lean: 'care', hint: '30만원으로 손님을 붙잡습니다.', fx: s => { pay(s, 3e5); mod(s, 'conv', 0.94, 2); joy(s, 3); return '작은 사은품이 손님을 붙잡았습니다.'; } },
    ], def: 2 },
  { id: 'customs', who: 'post', art: 'cargo', mood: 'worry', title: '해외 통관이 막혔습니다', when: s => goods(s) && abroad(s).length ? 3 : 0,
    text: s => '서류 문제로 해외 주문 상자가 세관에 멈춰 있습니다.',
    choices: [
      { label: '관세사에게 맡긴다', lean: 'care', hint: '60만원, 빨리 풀립니다.', fx: s => { pay(s, 6e5); return '일주일 만에 통관을 마쳤습니다.'; } },
      { label: '직접 해결한다', lean: 'cash', hint: '돈은 안 들지만 오래 걸립니다.', fx: s => { s.energy -= 14; joy(s, -4); abroad(s).forEach(id => { s.markets[id].trust *= 0.88; }); return '3주가 걸렸습니다. 해외 손님의 신뢰가 떨어졌습니다.'; } },
    ], def: 0 },
  { id: 'influencer', who: 'star', art: 'phone', mood: 'happy', title: '제이가 제품을 궁금해합니다', when: s => 3,
    text: s => `"${s.cfg.brand.name}" 제품을 보내 주면 써 보고 솔직하게 말하겠다고 합니다. 돈은 받지 않습니다.`,
    choices: [
      { label: '보내 준다', lean: 'grow', hint: `완성도가 높을수록 좋은 말을 들을 가능성이 큽니다.`, fx: (s, r) => { if (s.quality / 100 > 0.25 + r() * 0.5) { mod(s, 'visits', 1.45, 2); trust(s, 8); fans(s, 60 + crowd(s) * 0.05); return '"이건 제 돈 주고 또 살 거예요." 두 달 동안 방문이 늘어납니다.'; } trust(s, -10); joy(s, -3); return '단점이 크게 다뤄졌습니다. 신뢰가 떨어졌습니다.'; } },
      { label: '고친 다음에 보낸다', lean: 'craft', hint: '이번 기회는 넘기고 제품을 다듬습니다.', fx: s => { s.energy -= 6; craft(s, 4); return '약점부터 손봤습니다. 제이는 기다리겠다고 했습니다.'; } },
      { label: '정중히 거절한다', lean: 'cash', hint: '아무 일도 없습니다.', fx: () => '다음 기회를 보기로 했습니다.' },
    ], def: 0 },
  { id: 'payhold', who: 'mori', art: 'coin', mood: 'worry', title: '결제 회사가 정산을 멈췄습니다', when: s => last(s)?.revenue > 3e6 ? 2 : 0,
    text: s => '매출이 갑자기 늘어 확인이 필요하다고 합니다. 장사가 잘돼도 통장은 빌 수 있습니다.',
    choices: [
      { label: '서류를 바로 낸다', lean: 'cash', hint: '이번 달 매출의 20%가 다음 달로 밀립니다.', fx: s => { const x = last(s).revenue * 0.2; fund(s, -x); s.later.push({ at: s.month + 1, cash: x, fund: true, why: '밀린 정산' }); return `${josa(won(x), '이', '가')} 다음 달에 들어옵니다.`; } },
      { label: '결제 회사를 바꾼다', lean: 'grow', hint: '80만원. 한 달 동안 결제가 불편해집니다.', fx: s => { pay(s, 8e5); mod(s, 'conv', 0.85, 1); return '새 결제 회사로 옮겼습니다.'; } },
    ], def: 0 },
  { id: 'badreview', who: 'fan', art: 'star', mood: 'worry', title: '별점 1점 리뷰가 퍼지고 있습니다', when: s => s.quality < 65 && last(s)?.orders > 10 ? 4 : 1,
    text: s => '같은 불만이 여러 번 올라왔습니다. 단골도 걱정하는 눈치입니다.',
    choices: [
      { label: '환불하고 고친다', lean: 'care', hint: '50만원. 완성도도 조금 오릅니다.', fx: s => { pay(s, 5e5); craft(s, 4); trust(s, -2); joy(s, 4); return '빠르게 대응해 피해를 줄였습니다.'; } },
      { label: '제품 설명을 솔직하게 바꾼다', lean: 'craft', hint: '맞지 않는 사람은 사지 않게 합니다. 구매율이 잠시 떨어집니다.', fx: s => { mod(s, 'conv', 0.9, 2); joy(s, 2); trust(s, 2); return '"이런 분께는 맞지 않습니다"라고 적었습니다.'; } },
      { label: '해명 글을 올린다', lean: 'cash', hint: '돈은 안 듭니다. 관심을 더 끌 수 있습니다.', fx: s => { trust(s, -9); joy(s, -4); return '해명이 오히려 관심을 키웠습니다.'; } },
    ], def: 0 },
  { id: 'trademark', who: 'senior', art: 'paper', mood: 'worry', title: '비슷한 이름의 회사가 연락해 왔습니다', when: s => (s.cfg.brand.collision ? 6 : 1) * (s.flags.trademark ? 0 : 1),
    text: s => `"${s.cfg.brand.name}"이라는 이름이 자기 상표와 비슷하다고 합니다.`,
    choices: [
      { label: '변리사와 대응한다', lean: 'craft', hint: '250만원으로 이름을 지킵니다.', fx: s => { pay(s, 2.5e6); s.flags.trademark = 1; return '이름을 지켰습니다.'; } },
      { label: '이름을 조금 바꾼다', lean: 'cash', hint: '70만원. AI와 손님이 알던 이름을 일부 잃습니다.', fx: s => { pay(s, 7e5); s.flags.trademark = 1; all(s, 'ai', x => x * 0.6); all(s, 'trust', x => x * 0.85); return '이름을 다듬었습니다. AI 추천이 줄었습니다.'; } },
    ], def: 0 },
  { id: 'aishift', who: 'mori', art: 'screen', mood: 'worry', title: 'AI 서비스가 추천 방식을 바꿨습니다', when: s => 3,
    text: s => '답변에 인용하는 사이트가 바뀌면서 추천 순서가 흔들립니다.',
    choices: [
      { label: '글을 새로 고친다', lean: 'craft', hint: '기력을 쓰고 하락을 막습니다.', fx: s => { s.energy -= 10; all(s, 'ai', x => x * 0.97); return '핵심 글을 고쳐 하락을 막았습니다.'; } },
      { label: '글쓰기를 맡긴다', lean: 'grow', hint: '60만원. 새 기준에 맞춘 글로 순위를 노립니다.', fx: s => { pay(s, 6e5); all(s, 'ai', x => x * 0.95); H(s).aiPush = (H(s).aiPush || 0) + 0.14; return '새 글 네 편을 올렸습니다. 다음 달부터 효과가 나옵니다.'; } },
      { label: '지켜본다', lean: 'cash', hint: '오를 수도, 내릴 수도 있습니다.', fx: (s, r) => { const k = 0.6 + r() * 0.7; all(s, 'ai', x => x * k); return k > 1 ? '운이 좋았습니다. AI 추천이 늘었습니다.' : 'AI 추천이 줄었습니다.'; } },
    ], def: 0 },
  { id: 'bulk', who: 'senior', art: 'pile', mood: 'wow', title: '대량 주문 문의가 왔습니다', when: s => last(s)?.orders > 15 && K(s) !== 'saas' ? 2 : 0,
    text: s => `한 회사가 ${int(buys(s, 0.6, 20, 2000))}개를 30% 싸게 사겠다고 합니다.${goods(s) ? ` 지금 재고는 ${int(s.stock)}개입니다.` : ''}`,
    choices: [
      { label: '받는다', lean: 'cash', hint: '목돈이 들어오고 기력을 씁니다. 물건이라면 재고도 나갑니다.', fx: s => { const n = buys(s, 0.6, 20, 2000); if (goods(s) && s.stock < n) { s.energy -= 4; return '재고가 모자라 거절해야 했습니다.'; } if (goods(s)) s.stock -= n; const x = sell(s, n, { mul: 0.7, arrive: false }); s.energy -= 12; return `${int(n)}개를 팔아 ${josa(won(x), '이', '가')} 남았습니다.`; } },
      { label: '제값이면 하겠다고 한다', lean: 'craft', hint: '받아들이면 이익이 크지만 셋 중 하나쯤만 성사됩니다.', fx: (s, r) => { const n = buys(s, 0.6, 20, 2000); if (r() > 0.35 || (goods(s) && s.stock < n)) return '"생각해 볼게요." 그 뒤로 연락이 없었습니다.'; if (goods(s)) s.stock -= n; sell(s, n, { mul: 0.95, arrive: false }); s.energy -= 10; return `제값에 가깝게 ${int(n)}개를 팔았습니다.`; } },
      { label: '거절한다', lean: 'care', hint: '원래 손님에게 집중합니다.', fx: s => { joy(s, 1); return '하던 일에 집중하기로 했습니다.'; } },
    ], def: 0 },
  { id: 'sick', who: 'mori', art: 'food', mood: 'worry', title: '몸이 신호를 보냅니다', when: s => s.energy < 45 ? 6 : 0,
    text: s => '두통이 며칠째 이어집니다. 대신 일할 사람이 없습니다.',
    choices: [
      { label: '일주일 쉰다', lean: 'self', hint: '기력을 되찾습니다. 이번 달 일이 밀립니다.', fx: s => { s.energy += 22; mod(s, 'hours', 0.8, 1); joy(s, -1); return '쉬고 나니 머리가 맑아졌습니다.'; } },
      { label: '일을 맡기고 쉰다', lean: 'care', hint: '60만원. 손님은 불편을 느끼지 못합니다.', fx: s => { pay(s, 6e5); s.energy += 18; return '아는 동생이 일주일 동안 가게를 봐 줬습니다.'; } },
      { label: '참고 일한다', lean: 'cash', hint: '기력이 더 떨어집니다.', fx: s => { s.energy -= 15; return '일은 했지만 몸이 더 나빠졌습니다.'; } },
    ], def: 0 },
  { id: 'copycat', who: 'rival', art: 'screen', mood: 'wow', title: '똑같은 제품이 나타났습니다', when: s => s.month > 6 && last(s)?.orders > 25 ? 3 : 0,
    text: s => '사진까지 베낀 판매자가 더 싸게 팔고 있습니다.',
    choices: [
      { label: '신고하고 기록을 남긴다', lean: 'cash', hint: '40만원과 기력.', fx: s => { pay(s, 4e5); s.energy -= 6; return '두 주 만에 내려갔습니다.'; } },
      { label: '제품으로 앞서간다', lean: 'craft', hint: '석 달 동안 손님을 조금 나눠 갖지만 완성도가 오릅니다.', fx: s => { mod(s, 'conv', 0.88, 3); craft(s, 4); return '다음 버전으로 차이를 벌리기로 했습니다.'; } },
      { label: '"원조"라고 재미있게 알린다', lean: 'grow', hint: '웃음을 살 수도, 옹졸해 보일 수도 있습니다.', fx: (s, r) => { mod(s, 'conv', 0.94, 2); if (r() < 0.6) { fans(s, 80 + crowd(s) * 0.08); return '"베낄 만큼 좋다는 뜻"이라는 글이 널리 퍼졌습니다.'; } trust(s, -3); return '싸움 구경만 시켜 준 셈이 됐습니다.'; } },
    ], def: 0 },
  { id: 'cert', who: 'post', art: 'paper', mood: 'worry', title: '해외 인증 서류를 요구받았습니다', when: s => abroad(s).length && !s.flags.cert ? 2 : 0,
    text: s => '현지 판매를 계속하려면 서류를 내야 합니다.',
    choices: [
      { label: '인증을 받는다', lean: 'craft', hint: '180만원. 해외 신뢰가 오릅니다.', fx: s => { pay(s, 1.8e6); s.flags.cert = 1; abroad(s).forEach(id => { s.markets[id].trust = Math.min(1, s.markets[id].trust + 0.1); }); return '인증을 받았습니다.'; } },
      { label: '두 달 판매를 멈춘다', lean: 'cash', hint: '돈은 아끼고 해외 방문이 크게 줄어듭니다.', fx: s => { mod(s, 'abroad', 0.15, 2); return '해외 판매를 잠시 멈췄습니다.'; } },
    ], def: 0 },
  { id: 'outage', who: 'mori', art: 'screen', mood: 'worry', title: '서비스가 하루 동안 멈췄습니다', when: s => ['saas', 'digital'].includes(K(s)) ? 3 : 0,
    text: s => '새벽에 서버가 멈췄고 아침에야 알았습니다. 그사이 문의가 쌓였습니다.',
    choices: [
      { label: '보상하고 점검한다', lean: 'care', hint: '40만원.', fx: s => { pay(s, 4e5); craft(s, 2); joy(s, 3); return '이용자에게 보상하고 감시 도구를 달았습니다.'; } },
      { label: '왜 멈췄는지 자세히 쓴다', lean: 'craft', hint: '기력을 씁니다. 믿음이 가는 글이 됩니다.', fx: s => { s.energy -= 9; trust(s, 2); joy(s, -1); return '담담하게 쓴 글을 개발자들이 돌려 봤습니다.'; } },
      { label: '사과만 한다', lean: 'cash', hint: '돈과 시간을 아낍니다. 떠나는 사람이 생깁니다.', fx: s => { trust(s, -7); joy(s, -7); return '몇몇 이용자가 떠났습니다.'; } },
    ], def: 0 },
];
export const titleOf = (e, s) => typeof e.title === 'function' ? e.title(s) : e.title;

// 브랜드 SNS: 이번 달 글, 가게 형편을 비추는 댓글, 그리고 답글. 답글은 만족도, 신뢰, 팔로워를 실제로 움직인다
import { cut, last, joyOf, openIds, pay, perk } from './state.js';
import { int } from './fmt.js';

// 브랜드 말투 네 가지. fit: 이 말투가 잘 어울리는 가게 분위기(markets.js의 TONES)
export const TONES = {
  warm: ['단골들의 최애 사장님', '친근하고 인간적으로', 'ethical'], witty: ['알고리즘의 자식', '밈과 유머로', 'value'],
  cool: ['취향 확고한 브랜드', '짧고 시크하게', 'premium'], real: ['사장님도 먹고살아야죠', '솔직하고 현실적으로', 'expert'],
};
export const fits = (s, k) => TONES[k]?.[2] === s.cfg.brand.tone;
const hash = (a, b) => { let x = Math.imul((a | 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 17, 1597334677); x = Math.imul(x ^ (x >>> 15), 2246822507); return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
const NICK = ['모모', '하늘곰', '빵순이', '늦잠왕', '도토리', '라떼한잔', '구름이', '참새', '밤산책', '콩떡', '초록이', '연필깎이', '새벽반', '귤박사'];
export const fansNow = s => openIds(s).reduce((a, id) => a + (s.markets[id].fans || 0), 0);

// 같은 말투를 네 번 넘게, 열 번 중 여섯 번 이상 쓰면 브랜드 이미지로 굳는다
export function voiceOf(s) { const v = s.voice || {}, n = Object.values(v).reduce((a, b) => a + b, 0), [k, m] = Object.entries(v).sort((a, b) => b[1] - a[1])[0] || [null, 0]; return { k, n, m, steady: m >= 4 && m / n >= 0.6 }; }
// 굳은 이미지가 달마다 하는 일. 가게 분위기와 맞으면 효과가 커진다
export function image(s) {
  const v = voiceOf(s), o = { repeat: 1, fan: 1, conv: 1, refund: 1 }; if (!v.steady) return o; const f = fits(s, v.k);
  if (v.k === 'warm') o.repeat = f ? 1.16 : 1.1; else if (v.k === 'witty') o.fan = f ? 1.25 : 1.15; else if (v.k === 'cool') o.conv = f ? 1.08 : 1.03; else { o.refund = f ? 0.75 : 0.85; o.conv = f ? 1.04 : 1.02; }
  return o;
}
const GAIN = { repeat: '재구매', fan: '새 팔로워', conv: '구매율', refund: '환불' };
export const imageText = s => Object.entries(image(s)).filter(([, v]) => v !== 1).map(([k, v]) => `${GAIN[k]} ${v > 1 ? '+' : '-'}${Math.round(Math.abs(v - 1) * 100)}%`).join(', ');

// w: 지금 형편에서 이 댓글이 달릴 가중치. mood: bad(불만), good(칭찬), ask(질문), fun(드립). t2, a2: 물건이 아닌 업종에서 쓰는 말
const NOTES = [
  { id: 'miss', kind: '품절', mood: 'bad', w: (s, x) => x.lost >= 3 ? 6 : 0, t: ['사려고 했는데 못 샀어요. 언제 다시 되나요?', '벌써 두 번째 놓쳤어요. 알림이라도 주시면 안 돼요?'], a: { warm: '기다리게 해서 죄송해요. 다시 열리면 제일 먼저 알려 드릴게요.', witty: '저도 제 가게 앞에 줄 서 있어요. 진짜예요.', cool: '다음 주. 놓치지 마세요.', real: '혼자 하다 보니 손이 모자랐습니다. 다음 주 화요일 오전 10시에 다시 엽니다.' } },
  { id: 'wait', kind: '배송', mood: 'bad', w: s => s.owed?.length ? 5 : 0, t: ['예약한 거 언제 오나요?', '돈은 냈는데 소식이 없어요.'], a: { warm: '많이 기다리셨죠. 보내는 날 바로 연락드릴게요.', witty: '지금 상자 안에서 준비 운동 중입니다.', cool: '다음 달 첫 주. 기다린 만큼 좋습니다.', real: '돈은 공장에 보냈고 물건은 다음 달 첫 주에 옵니다. 숨기는 것 없습니다.' } },
  { id: 'poor', kind: '품질', mood: 'bad', w: s => s.quality < 52 ? 3 : 0, t: ['기대보다 마감이 아쉬워요.', '사진이랑 조금 달라요.'], a: { warm: '속상하셨겠어요. 바로 바꿔 드리고 꼭 고칠게요.', witty: '사진이 너무 잘 나온 걸로 해 주시면 안 될까요?', cool: '알고 있습니다. 다음 판은 다릅니다.', real: '맞습니다. 이번 판은 저도 아쉽습니다. 다음 생산부터 바꿉니다.' }, t2: ['기대보다 완성도가 아쉬워요.', '소개랑 조금 달라요.'], a2: { warm: '속상하셨겠어요. 바로 살펴보고 꼭 고칠게요.', witty: '소개 글이 너무 잘 나온 걸로 해 주시면 안 될까요?', real: '맞습니다. 저도 아쉽습니다. 이번 주 안에 고칩니다.' } },
  { id: 'versus', kind: '비교', mood: 'bad', w: (s, x) => (x.markets[s.cfg.home]?.f.price || 1) < 0.85 ? 3 : 1.4, t: ['태오네는 더 싸던데 뭐가 달라요?', '예쁜데 가격이 조금 세네요. 옆 가게랑 비교 중이에요.'], a: { warm: '고민되실 만해요. 두 곳 다 써 보시고 마음 가는 쪽으로 고르셔도 좋아요.', witty: '태오네 사장님도 저희 거 쓰세요. 쉿.', cool: '비교해 보세요. 돌아오실 겁니다.', real: '재료값이 더 듭니다. 깎으면 제 월세가 밀립니다.' }, a2: { real: '시간이 더 듭니다. 깎으면 제 월세가 밀립니다.' } },
  { id: 'rumor', kind: '오해', mood: 'bad', w: s => (s.seen?.scandal != null || s.seen?.badreview != null ? 3 : 1.2), t: ['여기 해외 제품에 이름만 바꿔 단 거라던데요?', '후기 다 사장님 친구가 쓴 거라면서요?'], a: { warm: '그런 말이 돌았군요. 궁금하신 건 다 보여 드릴게요. 놀러 오세요.', witty: '제 친구가 그렇게 많았으면 좋겠습니다.', cool: '아닙니다. 과정은 고정 글에 있습니다.', real: '아닙니다. 만드는 과정과 영수증을 고정 글에 올렸습니다. 친구는 두 명입니다.' }, t2: ['여기 다른 데 거 그대로 가져온 거라던데요?', '후기 다 사장님 친구가 쓴 거라면서요?'], a2: {} },
  { id: 'love', kind: '칭찬', mood: 'good', w: s => joyOf(s) > 72 ? 4 : 1, t: ['선물했는데 저보다 더 좋아해요.', '두 번째 샀어요. 이제 없으면 안 돼요.', '포장 뜯다가 기분이 좋아졌어요.'], a: { warm: '이 댓글 캡처해서 냉장고에 붙였어요. 고맙습니다.', witty: '세 번째는 언제쯤 오실까요? 그냥 여쭤봅니다.', cool: '안목이 좋으시네요.', real: '덕분에 이번 달 월세 냈습니다. 진심으로 고맙습니다.' }, t2: ['친구에게 알려 줬더니 저보다 더 좋아해요.', '두 번째예요. 이제 없으면 안 돼요.', '덕분에 하루가 가벼워졌어요.'] },
  { id: 'proud', kind: '칭찬', mood: 'good', w: s => fansNow(s) > 500 ? 2 : 0.6, t: ['작을 때부터 봤는데 많이 컸네요!', '친구한테 추천했더니 벌써 샀대요.'], a: { warm: '처음부터 봐 주셔서 여기까지 왔어요.', witty: '그 친구분께 저희 대신 밥 한번 사 주세요.', cool: '아직 시작입니다.', real: '통장은 그때나 지금이나 비슷합니다. 그래도 고맙습니다.' } },
  { id: 'how', kind: '질문', mood: 'ask', w: () => 1.2, t: ['혼자 하시는 거예요? 대단해요.', '이거 하려면 얼마나 있어야 해요?', '다음 제품은 뭐예요?'], a: { warm: '네, 혼자예요. 이렇게 물어봐 주시면 힘이 나요.', witty: '저랑 저를 응원하는 저, 이렇게 둘입니다.', cool: '곧 보시게 됩니다.', real: '생각한 돈의 두 배, 생각한 시간의 세 배가 들었습니다.' } },
  { id: 'sea', kind: '해외 문의', mood: 'ask', w: s => openIds(s).length > 1 ? 3 : 1.7, t: ['Do you ship overseas?', '해외에 사는 언니한테 보내고 싶어요.', 'I need this. Please come to my country.'], a: { warm: '멀리까지 마음을 보내시네요. 방법을 꼭 찾아볼게요.', witty: '비행기 옆자리에 태워 보내고 싶네요.', cool: 'Soon.', real: '보낼 수는 있는데 배송비가 물건값만 합니다. 그래도 괜찮으시면 안내해 드릴게요.' }, t2: ['Is it available overseas?', '해외에 사는 언니도 쓸 수 있어요?', 'I need this. Please come to my country.'], a2: { warm: '멀리서도 쓰실 수 있게 방법을 꼭 찾아볼게요.', witty: '비행기보다 먼저 도착해 보겠습니다.', real: '쓸 수는 있는데 안내가 아직 한국어뿐입니다. 번역하는 중입니다.' } },
  { id: 'meme', kind: '드립', mood: 'fun', w: () => 1.8, t: ['통장: 안 돼. 나: 돼.', '이거 사면 제 인생도 바뀌나요?', '엄마가 이거 또 사면 집 나가래요. 짐 싸는 중.'], a: { warm: '통장님께도 안부 전해 주세요. 천천히 오셔도 돼요.', witty: '짐 쌀 때 이것도 넣으세요. 가볍습니다.', cool: '인생은 모르겠고 책상은 바뀝니다.', real: '저도 통장이 안 된다고 하는데 만들고 있습니다.' }, a2: { witty: '짐은 가볍게. 저희 건 무게가 없습니다.', cool: '인생은 모르겠고 하루는 바뀝니다.' } },
  { id: 'odd', kind: '뜻밖의 활용', mood: 'fun', w: (s, x) => (x.orders > 8 ? 1.8 : 0.3), t: ['이거 냄비 받침으로 최고예요.', '고양이가 상자만 써요. 상자만 팔아 주세요.', '문 고정할 때 딱이에요. 별 다섯 개.'], a: { warm: '쓰시는 분이 편하면 그게 맞는 사용법이에요. 사진 보고 한참 웃었어요.', witty: '상자를 사시면 제품을 덤으로 드립니다.', cool: '쓰임은 고르는 사람의 몫입니다.', real: '그 용도로는 시험을 안 해 봤습니다. 뜨거운 것만 조심해 주세요.' }, t2: ['이거 틀어 놓으면 고양이가 자요.', '잠 안 올 때 보면 최고예요.', '부부 싸움 말릴 때 썼어요. 별 다섯 개.'], a2: { witty: '고양이 요금은 따로 받지 않습니다.', real: '그런 효과는 약속드릴 수 없습니다. 그래도 다행입니다.' } },
];
const POSTS = { reels: ['만드는 손만 40초', '찍다가 웃어서 열두 번 다시 찍음', '이 노래 나만 계속 들려?'], collab: ['오늘은 다른 분이 대신 말해 줍니다', '솔직하게 써 달라고 했더니 정말 솔직함'], live: ['지금 켭니다. 질문 다 받아요', '한 시간만 수다 떨어요'], popup: ['주말에 직접 만나요', '탁자 하나, 의자 하나, 저 하나'], none: ['오늘의 작업대', '비 오는 날의 포장', '조용한 화요일', '새벽 배송 준비'], none2: ['오늘의 작업대', '비 오는 날의 작업', '조용한 화요일', '새벽까지 다듬는 중'] };
export const KINDS_OF = [...new Set(NOTES.map(n => n.kind))];

export function feedOf(s) { // 화면에 보일 이번 달 글과 댓글. 같은 달에는 늘 같다
  const x = last(s), was = k => s.ledger[s.ledger.length - 1 - k]?.sns?.id; if (!x) return null; const r = k => hash(s.seed, x.month * 31 + k), fans = x.fans || 0, kind = x.buzz?.id || 'none', goods = s.cfg.product.kind === 'goods', posts = POSTS[kind === 'none' && !goods ? 'none2' : kind], says = n => goods ? n.t : n.t2 || n.t;
  const list = NOTES.map(n => ({ n, w: Math.max(0, n.w(s, x)) * (was(1) === n.id ? 0.12 : was(2) === n.id ? 0.4 : 1) * (0.5 + hash(s.seed + n.id.length * 7 + n.id.charCodeAt(0), x.month)) })).filter(y => y.w > 0).sort((a, b) => b.w - a.w), first = list[0].n, second = (list.find(y => y.n.mood !== first.mood) || list[1]).n;
  const note = (n, k) => ({ id: n.id, mood: n.mood, kind: n.kind, by: NICK[Math.floor(r(k) * NICK.length)], text: says(n)[(x.month + (s.seed & 7)) % says(n).length] }), one = note(first, 3), two = note(second, 7); if (two.by === one.by) two.by = NICK[(NICK.indexOf(one.by) + 5) % NICK.length];
  return { month: x.month, kind, text: posts[(x.month + (s.seed & 3)) % posts.length], likes: Math.round((x.buzz?.views || 0) * 0.04 + fans * (0.05 + 0.05 * r(2)) + 3 + r(5) * 9), ask: { ...one, a: goods ? first.a : { ...first.a, ...first.a2 } }, other: two };
}

const COUPON = 20000; // 화난 손님에게 친근하게 답하면 쿠폰을 보낸다
export function answer(s, tone, r) { // 답글을 달고 결과를 돌려준다. 가게 분위기와 맞는 말투는 효과가 조금 더 크다
  const f = feedOf(s); if (!f || !TONES[tone]) return null; const { mood, id, a, by } = f.ask, home = s.markets[s.cfg.home], fans = fansNow(s), up = fits(s, tone) ? 1.35 : 1;
  const joy = d => { s.joy = cut(joyOf(s) + (d > 0 ? d * up : d), 0, 100); }, trust = d => { home.trust = cut(home.trust + (d > 0 ? d * up : d) / 100, 0.02, 1); }, add = n => { home.fans = Math.max(0, (home.fans || 0) + (n > 0 ? n * up : n)); };
  (s.voice ||= {})[tone] = (s.voice[tone] || 0) + 1; if (!perk(s, 'reply')) s.energy -= 1.5; let text, cost = 0;
  if (mood === 'bad') {
    if (tone === 'warm') { pay(s, COUPON); cost = COUPON; joy(2); text = `${by} 님이 쿠폰을 받고 기다려 보겠다고 했습니다.`; }
    else if (tone === 'witty') { if (r() < 0.5) { add(12 + fans * 0.03); text = '댓글 창이 웃음바다가 됐습니다.'; } else { joy(-2); text = `${by} 님이 "농담할 때가 아닌데요"라고 답했습니다.`; } }
    else if (tone === 'cool') { if (r() < 0.6) { trust(2); text = '짧은 답이 오히려 자신 있어 보였습니다.'; } else { joy(-2); text = `"차갑네요." ${by} 님이 조용히 나갔습니다.`; } }
    else { trust(1.5); joy(1); text = '숨기지 않는 답글을 보고 다른 손님도 안심했습니다.'; }
  } else if (mood === 'good') {
    if (tone === 'warm') { joy(1.5); text = `${by} 님이 하트를 눌렀습니다.`; }
    else if (tone === 'witty') { add(10 + fans * 0.025); text = '답글이 재미있다며 새로 온 사람이 있습니다.'; }
    else if (tone === 'cool') { trust(1); add(5 + fans * 0.01); text = '"이 집 말투 뭐야"라며 캡처가 돌았습니다.'; }
    else { trust(1.5); text = '솔직해서 응원한다는 답이 이어졌습니다.'; }
  } else if (mood === 'fun') {
    if (tone === 'warm') { joy(1.5); text = `${by} 님이 다음 농담을 준비하겠다고 했습니다.`; }
    else if (tone === 'witty') { add(16 + fans * 0.035); text = '드립에 드립으로 답했더니 댓글이 백 개로 늘었습니다.'; }
    else if (tone === 'cool') { add(9 + fans * 0.02); trust(0.5); text = '무표정한 답이 제일 웃기다고 합니다.'; }
    else { joy(1); trust(1); text = '"사장님 힘내세요"라는 답이 달렸습니다.'; }
  } else if (tone === 'warm') { joy(1.5); trust(0.5); text = '이야기가 길게 이어졌습니다.'; }
  else if (tone === 'witty') { add(8 + fans * 0.02); text = `답글에 하트가 ${int(6 + fans * 0.01)}개 달렸습니다.`; }
  else if (tone === 'cool') { trust(1); add(4 + fans * 0.01); text = '궁금해하는 사람이 늘었습니다.'; }
  else { trust(1.8); text = '솔직한 답이 여러 곳에 공유됐습니다.'; }
  return { id, kind: f.ask.kind, tone, mood, by, ask: f.ask.text, said: a[tone], result: text, ...(cost ? { cost } : {}) };
}

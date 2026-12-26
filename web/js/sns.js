// 브랜드 SNS: 이번 달 글, 가게 형편을 비추는 댓글, 그리고 답글. 답글은 만족도, 신뢰, 팔로워를 실제로 움직인다
import { cut, last, joyOf, openIds, pay } from './state.js';
import { int } from './fmt.js';

export const TONES = { warm: ['다정하게', '마음을 먼저'], witty: ['재치 있게', '웃음을 노리고'], pro: ['또박또박', '사실과 날짜로'] };
const hash = (a, b) => { let x = Math.imul((a | 0) ^ 0x9e3779b9, 2654435761) ^ Math.imul(b + 17, 1597334677); x = Math.imul(x ^ (x >>> 15), 2246822507); return ((x ^ (x >>> 13)) >>> 0) / 4294967296; };
const NICK = ['모모', '하늘곰', '빵순이', '늦잠왕', '도토리', '라떼한잔', '구름이', '참새', '밤산책', '콩떡', '초록이', '연필깎이', '새벽반', '귤박사'];
export const fansNow = s => openIds(s).reduce((a, id) => a + (s.markets[id].fans || 0), 0);

// 같은 말투를 네 번 넘게, 열 번 중 여섯 번 이상 쓰면 "말투가 있는 브랜드"가 된다
export function voiceOf(s) { const v = s.voice || {}, n = Object.values(v).reduce((a, b) => a + b, 0), [k, m] = Object.entries(v).sort((a, b) => b[1] - a[1])[0] || [null, 0]; return { k, n, m, steady: m >= 4 && m / n >= 0.6 }; }
export const steady = s => voiceOf(s).steady;

// w: 지금 형편에서 이 댓글이 달릴 가중치. mood: bad(불만), good(칭찬), ask(질문). t2, a2: 물건이 아닌 업종에서 쓰는 말
const NOTES = [
  { id: 'miss', mood: 'bad', w: (s, x) => x.lost >= 3 ? 6 : 0, t: ['사려고 했는데 못 샀어요. 언제 다시 되나요?', '벌써 두 번째 놓쳤어요. 알림이라도 주시면 안 돼요?'], a: { warm: '기다리게 해서 죄송해요. 다시 열리면 제일 먼저 알려 드릴게요.', witty: '저도 제 가게 앞에 줄 서 있어요. 진짜예요.', pro: '다음 주 화요일 오전 10시에 다시 엽니다. 한 분에 하나씩입니다.' }, a2: { pro: '다음 주 화요일 오전 10시에 다시 엽니다. 신청하신 순서대로 받습니다.' } },
  { id: 'wait', mood: 'bad', w: s => s.owed?.length ? 5 : 0, t: ['예약한 거 언제 오나요?', '돈은 냈는데 소식이 없어요.'], a: { warm: '많이 기다리셨죠. 보내는 날 바로 연락드릴게요.', witty: '지금 상자 안에서 준비 운동 중입니다.', pro: '예약하신 물건은 다음 달 첫 주에 보냅니다. 번호는 문자로 드립니다.' } },
  { id: 'poor', mood: 'bad', w: s => s.quality < 52 ? 3 : 0, t: ['기대보다 마감이 아쉬워요.', '사진이랑 조금 달라요.'], a: { warm: '속상하셨겠어요. 바로 바꿔 드리고 꼭 고칠게요.', witty: '사진이 너무 잘 나온 걸로 해 주시면 안 될까요?', pro: '어느 부분인지 알려 주시면 다음 생산부터 바꾸겠습니다.' }, t2: ['기대보다 완성도가 아쉬워요.', '소개랑 조금 달라요.'], a2: { warm: '속상하셨겠어요. 바로 살펴보고 꼭 고칠게요.', witty: '소개 글이 너무 잘 나온 걸로 해 주시면 안 될까요?', pro: '어느 부분인지 알려 주시면 이번 주 안에 고치겠습니다.' } },
  { id: 'dear', mood: 'bad', w: (s, x) => (x.markets[s.cfg.home]?.f.price || 1) < 0.85 ? 3 : 0.4, t: ['예쁜데 가격이 조금 세네요.', '비슷한 게 더 싸던데 뭐가 달라요?'], a: { warm: '고민되실 만해요. 오래 쓰실 수 있게 만들었어요.', witty: '커피 몇 잔만 참으시면, 아니 참지 마세요. 둘 다 하세요.', pro: '재료와 만드는 순서를 글로 정리해 뒀습니다. 비교해 보시고 정하세요.' }, a2: { pro: '무엇이 다른지 글로 정리해 뒀습니다. 비교해 보시고 정하세요.' } },
  { id: 'love', mood: 'good', w: s => joyOf(s) > 72 ? 4 : 1, t: ['선물했는데 저보다 더 좋아해요.', '두 번째 샀어요. 이제 없으면 안 돼요.', '포장 뜯다가 기분이 좋아졌어요.'], a: { warm: '이 댓글 캡처해서 냉장고에 붙였어요. 고맙습니다.', witty: '세 번째는 언제쯤 오실까요? 그냥 여쭤봅니다.', pro: '고맙습니다. 오래 쓰는 방법도 정리해 두었으니 함께 봐 주세요.' }, t2: ['친구에게 알려 줬더니 저보다 더 좋아해요.', '두 번째예요. 이제 없으면 안 돼요.', '덕분에 하루가 가벼워졌어요.'], a2: { pro: '고맙습니다. 더 잘 쓰는 방법도 정리해 두었으니 함께 봐 주세요.' } },
  { id: 'proud', mood: 'good', w: s => fansNow(s) > 500 ? 2 : 0.6, t: ['작을 때부터 봤는데 많이 컸네요!', '친구한테 추천했더니 벌써 샀대요.'], a: { warm: '처음부터 봐 주셔서 여기까지 왔어요.', witty: '그 친구분께 저희 대신 밥 한번 사 주세요.', pro: '추천해 주신 분들 덕분입니다. 이번 달 이야기도 곧 올리겠습니다.' } },
  { id: 'how', mood: 'ask', w: () => 1.6, t: ['혼자 하시는 거예요? 대단해요.', '이거 하려면 얼마나 있어야 해요?', '다음 제품은 뭐예요?'], a: { warm: '네, 혼자예요. 이렇게 물어봐 주시면 힘이 나요.', witty: '저랑 저를 응원하는 저, 이렇게 둘입니다.', pro: '준비 과정을 글로 정리하고 있습니다. 다음 주에 올리겠습니다.' } },
  { id: 'sea', mood: 'ask', w: s => openIds(s).length > 1 ? 2.5 : 0.7, t: ['Do you ship overseas?', '해외에 사는 언니한테 보내고 싶어요.'], a: { warm: '멀리까지 마음을 보내시네요. 방법을 꼭 찾아볼게요.', witty: '비행기 옆자리에 태워 보내고 싶네요.', pro: '보낼 수 있는 나라와 배송비를 안내문에 적어 두었습니다.' }, t2: ['Is it available overseas?', '해외에 사는 언니도 쓸 수 있어요?'], a2: { warm: '멀리서도 쓰실 수 있게 방법을 꼭 찾아볼게요.', witty: '비행기보다 먼저 도착해 보겠습니다.', pro: '쓸 수 있는 나라를 안내문에 적어 두었습니다.' } },
];
const POSTS = { reels: ['만드는 손만 40초', '찍다가 웃어서 열두 번 다시 찍음', '이 노래 나만 계속 들려?'], collab: ['오늘은 다른 분이 대신 말해 줍니다', '솔직하게 써 달라고 했더니 정말 솔직함'], live: ['지금 켭니다. 질문 다 받아요', '한 시간만 수다 떨어요'], popup: ['주말에 직접 만나요', '탁자 하나, 의자 하나, 저 하나'], none: ['오늘의 작업대', '비 오는 날의 포장', '조용한 화요일', '새벽 배송 준비'], none2: ['오늘의 작업대', '비 오는 날의 작업', '조용한 화요일', '새벽까지 다듬는 중'] };

export function feedOf(s) { // 화면에 보일 이번 달 글과 댓글. 같은 달에는 늘 같다
  const x = last(s), was = k => s.ledger[s.ledger.length - 1 - k]?.sns?.id; if (!x) return null; const r = k => hash(s.seed, x.month * 31 + k), fans = x.fans || 0, kind = x.buzz?.id || 'none', goods = s.cfg.product.kind === 'goods', posts = POSTS[kind === 'none' && !goods ? 'none2' : kind], says = n => goods ? n.t : n.t2 || n.t;
  const list = NOTES.map(n => ({ n, w: Math.max(0, n.w(s, x)) * (was(1) === n.id ? 0.12 : was(2) === n.id ? 0.4 : 1) * (0.5 + hash(s.seed + n.id.length * 7 + n.id.charCodeAt(0), x.month)) })).filter(y => y.w > 0).sort((a, b) => b.w - a.w), first = list[0].n, second = (list.find(y => y.n.mood !== first.mood) || list[1]).n;
  const note = (n, k) => ({ id: n.id, mood: n.mood, by: NICK[Math.floor(r(k) * NICK.length)], text: says(n)[(x.month + (s.seed & 7)) % says(n).length] }), one = note(first, 3), two = note(second, 7); if (two.by === one.by) two.by = NICK[(NICK.indexOf(one.by) + 5) % NICK.length];
  return { month: x.month, kind, text: posts[(x.month + (s.seed & 3)) % posts.length], likes: Math.round((x.buzz?.views || 0) * 0.04 + fans * (0.05 + 0.05 * r(2)) + 3 + r(5) * 9), ask: { ...one, a: goods ? first.a : { ...first.a, ...first.a2 } }, other: two };
}

export function answer(s, tone, r) { // 답글을 달고 결과를 돌려준다
  const f = feedOf(s); if (!f || !TONES[tone]) return null; const { mood, id, a, by } = f.ask, home = s.markets[s.cfg.home], fans = fansNow(s);
  const joy = d => { s.joy = cut(joyOf(s) + d, 0, 100); }, trust = d => { home.trust = cut(home.trust + d / 100, 0.02, 1); }, add = n => { home.fans = (home.fans || 0) + n; };
  (s.voice ||= {})[tone] = (s.voice[tone] || 0) + 1; s.energy -= 1.5; let text;
  if (mood === 'bad') {
    if (tone === 'warm') { pay(s, 2e4); joy(3); text = `${by} 님이 쿠폰을 받고 기다려 보겠다고 했습니다.`; }
    else if (tone === 'witty') { if (r() < 0.5) { add(12 + fans * 0.03); text = '댓글 창이 웃음바다가 됐습니다.'; } else { joy(-4); text = `${by} 님이 "농담할 때가 아닌데요"라고 답했습니다.`; } }
    else { trust(1.5); joy(1); text = '또박또박 적은 답글을 보고 다른 손님도 안심했습니다.'; }
  } else if (mood === 'good') {
    if (tone === 'warm') { joy(2); text = `${by} 님이 하트를 눌렀습니다.`; }
    else if (tone === 'witty') { add(10 + fans * 0.025); text = '답글이 재미있다며 새로 온 사람이 있습니다.'; }
    else { trust(1.5); text = '저장해 두는 사람이 많았습니다.'; }
  } else if (tone === 'warm') { joy(1.5); trust(0.5); text = '이야기가 길게 이어졌습니다.'; }
  else if (tone === 'witty') { add(8 + fans * 0.02); text = `답글에 하트가 ${int(6 + fans * 0.01)}개 달렸습니다.`; }
  else { trust(1.8); s.energy -= 1; text = '정리한 글이 여러 곳에 공유됐습니다.'; }
  return { id, tone, mood, by, ask: f.ask.text, said: a[tone], result: text };
}

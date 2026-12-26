// 월별 사건. when: 가중치(0이면 안 생김). fx(s, r): 상태를 바꾸고 결과 문장을 돌려준다. r()은 0~1 난수.
const open = s => Object.entries(s.markets).filter(([, m]) => m.open).map(([id]) => id);
const abroad = s => open(s).filter(id => id !== s.cfg.home);
const last = s => s.ledger[s.ledger.length - 1];
const won = x => Math.round(x / 10000).toLocaleString('ko-KR') + '만원';
const pay = (s, x) => { s.cash -= x; s.extra -= x; };
const all = (s, k, f) => open(s).forEach(id => { s.markets[id][k] = Math.min(1, Math.max(0, f(s.markets[id][k]))); });

export const EVENTS = [
  { id: 'discount', title: '경쟁사가 가격을 크게 내렸습니다', when: s => 3,
    text: s => '두 달짜리 할인 행사로 보입니다. 손님이 가격을 비교하기 시작했습니다.',
    choices: [
      { label: '가격을 지킨다', hint: '두 달 동안 구매율이 떨어집니다', fx: s => { s.mods.push({ k: 'conv', v: s.cfg.brand.tone === 'premium' ? 0.93 : 0.8, left: 2 }); return '가격을 지켰습니다. 두 달 동안 구매율이 낮아집니다.'; } },
      { label: '따라서 할인한다', hint: '두 달 동안 15% 싸게 팝니다', fx: s => { s.mods.push({ k: 'price', v: 0.85, left: 2 }); return '두 달 동안 15% 할인합니다.'; } },
      { label: '덤을 준다', hint: '30만원을 쓰고 구매율 하락을 줄입니다', fx: s => { pay(s, 3e5); s.mods.push({ k: 'conv', v: 0.94, left: 2 }); return '사은품으로 손님을 붙잡았습니다.'; } },
    ], def: 2 },
  { id: 'customs', title: '해외 통관이 막혔습니다', when: s => s.cfg.product.kind === 'goods' && abroad(s).length ? 3 : 0,
    text: s => '서류 문제로 해외 주문 상자가 세관에 멈춰 있습니다.',
    choices: [
      { label: '관세사에게 맡긴다', hint: '60만원, 빨리 풀립니다', fx: s => { pay(s, 6e5); return '일주일 만에 통관을 마쳤습니다.'; } },
      { label: '직접 해결한다', hint: '돈은 안 들지만 기력과 신뢰를 잃습니다', fx: s => { s.energy -= 14; abroad(s).forEach(id => s.markets[id].trust *= 0.88); return '3주가 걸렸습니다. 해외 손님의 신뢰가 떨어졌습니다.'; } },
    ], def: 0 },
  { id: 'influencer', title: '유명 리뷰어가 제품을 궁금해합니다', when: s => 3,
    text: s => `"${s.cfg.brand.name}" 제품을 보내 주면 써 보고 솔직하게 말하겠다고 합니다.`,
    choices: [
      { label: '보내 준다', hint: '완성도가 높으면 기회, 낮으면 위험입니다', fx: (s, r) => { if (s.quality / 100 > 0.25 + r() * 0.5) { s.mods.push({ k: 'visits', v: 1.45, left: 2 }); all(s, 'trust', x => x + 0.08); return '좋은 평가가 나왔습니다. 두 달 동안 방문이 늘어납니다.'; } all(s, 'trust', x => x - 0.1); return '단점이 크게 다뤄졌습니다. 신뢰가 떨어졌습니다.'; } },
      { label: '정중히 거절한다', hint: '아무 일도 없습니다', fx: () => '다음 기회를 보기로 했습니다.' },
    ], def: 0 },
  { id: 'payhold', title: '결제 회사가 정산을 멈췄습니다', when: s => last(s)?.revenue > 3e6 ? 2 : 0,
    text: s => '매출이 갑자기 늘어 확인이 필요하다고 합니다.',
    choices: [
      { label: '서류를 바로 낸다', hint: '이번 달 매출의 20%가 다음 달로 밀립니다', fx: s => { const x = last(s).revenue * 0.2; pay(s, x); s.later.push({ at: s.month + 1, cash: x, why: '밀린 정산' }); return `${won(x)}이 다음 달에 들어옵니다.`; } },
      { label: '결제 회사를 바꾼다', hint: '80만원, 구매율이 한 달 떨어집니다', fx: s => { pay(s, 8e5); s.mods.push({ k: 'conv', v: 0.85, left: 1 }); return '새 결제 회사로 옮겼습니다.'; } },
    ], def: 0 },
  { id: 'badreview', title: '별점 1점 리뷰가 퍼지고 있습니다', when: s => s.quality < 65 && last(s)?.orders > 10 ? 4 : 1,
    text: s => '같은 불만이 여러 번 올라왔습니다.',
    choices: [
      { label: '환불하고 고친다', hint: '50만원, 완성도가 조금 오릅니다', fx: s => { pay(s, 5e5); s.quality = Math.min(100, s.quality + 4); all(s, 'trust', x => x - 0.02); return '빠르게 대응해 피해를 줄였습니다.'; } },
      { label: '해명 글을 올린다', hint: '무료지만 신뢰가 떨어집니다', fx: s => { all(s, 'trust', x => x - 0.1); return '해명이 오히려 관심을 키웠습니다.'; } },
    ], def: 0 },
  { id: 'trademark', title: '비슷한 이름의 회사가 연락해 왔습니다', when: s => (s.cfg.brand.collision ? 6 : 1) * (s.flags.trademark ? 0 : 1),
    text: s => `"${s.cfg.brand.name}"이라는 이름이 자기 상표와 비슷하다고 합니다.`,
    choices: [
      { label: '변리사와 대응한다', hint: '250만원', fx: s => { pay(s, 2.5e6); s.flags.trademark = 1; return '이름을 지켰습니다.'; } },
      { label: '이름을 조금 바꾼다', hint: '70만원, AI와 손님이 알던 이름을 일부 잃습니다', fx: s => { pay(s, 7e5); s.flags.trademark = 1; all(s, 'ai', x => x * 0.6); all(s, 'trust', x => x * 0.85); return '이름을 다듬었습니다. AI 추천이 줄었습니다.'; } },
    ], def: 0 },
  { id: 'aishift', title: 'AI 서비스가 추천 방식을 바꿨습니다', when: s => 3,
    text: s => '답변에 인용하는 사이트가 바뀌면서 추천 순서가 흔들립니다.',
    choices: [
      { label: '글을 새로 고친다', hint: '기력을 쓰고 하락을 막습니다', fx: s => { s.energy -= 10; all(s, 'ai', x => x * 0.95); return '핵심 글을 고쳐 하락을 막았습니다.'; } },
      { label: '지켜본다', hint: '오를 수도, 내릴 수도 있습니다', fx: (s, r) => { const k = 0.6 + r() * 0.7; all(s, 'ai', x => x * k); return k > 1 ? '운이 좋았습니다. AI 추천이 늘었습니다.' : 'AI 추천이 줄었습니다.'; } },
    ], def: 0 },
  { id: 'bulk', title: '대량 주문 문의가 왔습니다', when: s => last(s)?.orders > 15 && s.cfg.product.kind !== 'saas' && (s.cfg.product.kind !== 'goods' || s.stock >= Math.max(20, Math.round(last(s).orders * 0.6))) ? 2 : 0,
    text: s => '한 회사가 30% 싸게 많이 사겠다고 합니다.',
    choices: [
      { label: '받는다', hint: '돈은 들어오지만 기력을 씁니다', fx: s => { const n = Math.max(20, Math.round(last(s).orders * 0.6)); if (s.cfg.product.kind === 'goods' && s.stock < n) { s.energy -= 4; return '재고가 모자라 거절해야 했습니다.'; } const p = s.cfg.product, x = n * (p.price * 0.7 - (p.kind === 'goods' ? 0 : p.cost)); if (p.kind === 'goods') s.stock -= n; pay(s, -x); s.energy -= 12; return `${n}개를 팔아 ${won(x)}이 들어왔습니다.`; } },
      { label: '거절한다', hint: '아무 일도 없습니다', fx: () => '하던 일에 집중하기로 했습니다.' },
    ], def: 0 },
  { id: 'sick', title: '몸이 신호를 보냅니다', when: s => s.energy < 45 ? 6 : 0,
    text: s => '두통이 며칠째 이어집니다. 대신 일할 사람이 없습니다.',
    choices: [
      { label: '일주일 쉰다', hint: '기력 회복, 이번 달 일이 조금 밀립니다', fx: s => { s.energy += 22; s.mods.push({ k: 'hours', v: 0.8, left: 1 }); return '쉬고 나니 머리가 맑아졌습니다.'; } },
      { label: '참고 일한다', hint: '기력이 더 떨어집니다', fx: s => { s.energy -= 15; return '일은 했지만 몸이 더 나빠졌습니다.'; } },
    ], def: 0 },
  { id: 'copycat', title: '똑같은 제품이 나타났습니다', when: s => s.month > 6 && last(s)?.orders > 25 ? 3 : 0,
    text: s => '사진까지 베낀 판매자가 더 싸게 팔고 있습니다.',
    choices: [
      { label: '신고하고 기록을 남긴다', hint: '40만원과 기력', fx: s => { pay(s, 4e5); s.energy -= 6; return '두 주 만에 내려갔습니다.'; } },
      { label: '제품으로 앞서간다', hint: '석 달 동안 구매율이 조금 낮아집니다', fx: s => { s.mods.push({ k: 'conv', v: 0.88, left: 3 }); s.quality = Math.min(100, s.quality + 3); return '다음 버전으로 차이를 벌리기로 했습니다.'; } },
    ], def: 0 },
  { id: 'cert', title: '해외 인증 서류를 요구받았습니다', when: s => abroad(s).length && !s.flags.cert ? 2 : 0,
    text: s => '현지 판매를 계속하려면 서류를 내야 합니다.',
    choices: [
      { label: '인증을 받는다', hint: '180만원, 해외 신뢰가 오릅니다', fx: s => { pay(s, 1.8e6); s.flags.cert = 1; abroad(s).forEach(id => s.markets[id].trust = Math.min(1, s.markets[id].trust + 0.1)); return '인증을 받았습니다.'; } },
      { label: '두 달 판매를 멈춘다', hint: '해외 방문이 크게 줄어듭니다', fx: s => { s.mods.push({ k: 'abroad', v: 0.15, left: 2 }); return '해외 판매를 잠시 멈췄습니다.'; } },
    ], def: 0 },
  { id: 'outage', title: '서비스가 하루 동안 멈췄습니다', when: s => ['saas', 'digital'].includes(s.cfg.product.kind) ? 3 : 0,
    text: s => '새벽에 서버가 멈췄고 아침에야 알았습니다.',
    choices: [
      { label: '보상하고 점검한다', hint: '40만원', fx: s => { pay(s, 4e5); s.quality = Math.min(100, s.quality + 2); return '이용자에게 보상하고 감시 도구를 달았습니다.'; } },
      { label: '사과만 한다', hint: '신뢰가 떨어집니다', fx: s => { all(s, 'trust', x => x - 0.09); return '몇몇 이용자가 떠났습니다.'; } },
    ], def: 0 },
];

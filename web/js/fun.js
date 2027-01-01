// 입구 화면: 유형 테스트 -> 결과와 추천 아이템 -> 가게 열기, 친구 궁합과 도전장, 운영 화면의 게임 부분
import { page } from './places.js';
import { h, raw, won, int, tag } from './ui.js';
import { QUESTIONS, INTERESTS, STYLES, STEPS, CEO, STATS, recommend, match, itemOf, kindName, TACTICS } from './quiz.js';
import { personSvg, shopSvg, iconSvg, townSvg, sceneSvg, LOOKS } from './pixel.js';
import { ANIMALS } from './animals.js';
import { TYPES, MONEY } from './guide.js';
import { coach, here } from './tour.js';
import { TONES, MARKETS, SOURCE_TYPES } from './markets.js';
import { sourceFit, topCites, citesText, link } from './genrank.js';
import { fieldLink } from './seen.js';
import { PRESETS } from './sample.js';
import { LEVELS, levelOf, ladder, badgesOf, newsOf } from './game.js';
import { ceoCard, headline, battle, TIERS, ALL } from './cards.js';
import { BUZZ, buzzOf, canBuzz, fansOf, costOf } from './buzz.js';
import { josa } from './fmt.js';
import { moodOf } from './life.js';
import { DEX, pairOf } from './quips.js';
import { order, book, due, eve, resume, back, returned } from './sheet.js';
import { again, fact } from './again.js';
import { post, arrived, gift } from './post.js';
import { ENDINGS, endsShelf } from './ending.js';

// 전략에 따라 갈리는 정도. tests/balance.test.js 가 이 숫자를 다시 돌려 확인한다
export const PROOF = { n: 24, rows: [['실행만 누르기', 1], ['광고에 몰아 쓰기', 0], ['11개월차에 정신 차리기', 12], ['홍보, 가격, 응대를 챙기기', 17]] };
const pic = s => raw(s), CODES = Object.keys(CEO);
const demo = st => st.key ? '' : st.editable
  ? h`<div class="warn row between"><span>지금은 지어낸 예시 브랜드와 겨룹니다. 젠랭크 키를 넣으면 실제 경쟁 브랜드로 바뀝니다.</span><button class="btn small" data-act="settings">키 연결</button></div>`
  : h`<p class="warn">${tag('demo')} 이 주소는 체험판입니다. 경쟁 브랜드와 숫자는 지어낸 예시입니다.</p>`;

const proofCase = () => h`<section class="case"><p class="case-h"><b>같은 가게, 같은 운, 다른 전략</b><span>${PROOF.n}판씩</span></p><h2>원금을 지키고 끝낸 판</h2><ul class="prf">${PROOF.rows.map(([t, k]) => h`<li><span>${t}</span><i aria-hidden="true">${Array.from({ length: PROOF.n }, (_, i) => h`<i class="${i < k ? 'on' : ''}"></i>`)}</i><b>${k}판</b></li>`)}</ul>
  <div class="fox">${pic(personSvg('TGW', ANIMALS.TGW.name))}<p class="bub">누르기는 쉬운데, 남기기는 어렵네.</p></div><p class="tiny sub">2,000만원으로, 1위가 AI 답변 24번 중 6번 나오는 예시 질문을 골라 게임과 같은 식으로 돌린 값입니다 ${tag('calc')}. 실제 수익을 뜻하지 않습니다.</p></section>`;
export function home(st) { // 첫 화면은 바로 쓰는 계산서다. 친구가 보낸 링크로 왔으면 그 초대가 먼저다
  const f = st.invite === 'ceo' ? st.friend : null, r = st.invite === 'vs' ? st.rival : null, g = st.game, guest = !!(f || r);
  const live = g && !g.over, saved = live ? h`<button class="pbtn" data-go="play">이어서 플레이하기<small>${g.cfg.brand.name} ${g.month}개월차</small></button>` : '';
  const test = f ? (st.me ? ['me', '궁합 보기'] : ['quiz', '나도 테스트하고 궁합 보기']) : st.me ? ['me', '내 CEO 유형 보기'] : ['quiz', '내 CEO 유형 알아보기'], title = h`나도 <em>CEO</em> 재질일까?`;
  const game = h`<section class="hero"><div class="hero-t">
  ${f ? h`<p class="bub">${josa(f.name, '이', '가')} 보낸 궁합 초대: ${f.name}의 유형은 <b>${CEO[f.code].name}</b></p>` : r ? h`<p class="bub">${josa(r.name, '이', '가')} 보낸 도전장: "${r.brand}" ${r.months}개월, 잔고 <b>${won(Math.max(0, r.cash))}</b></p>` : h`<p class="flag">시작은 쉽지만 성공은 쉽지 않은 게임</p>`}
  ${guest ? h`<h1>${title}</h1>` : h`<h2 class="h1">${title}</h2>`}<p class="lead">경쟁이 세지는 24개월을 버티고, 원금을 지키세요.</p>
  <div class="row">${r ? h`<button class="pbtn go" data-act="accept">${r.item ? '같은 아이템으로 도전하기' : '도전하기'}</button>` : ''}${guest ? '' : saved}<button class="pbtn ${f ? 'go' : ''}" ${test[0] === 'me' ? h`data-go="me"` : h`data-act="quiz"`}>${test[1]}</button><button class="pbtn" data-act="own">바로 창업하기</button>${guest ? saved : ''}${g?.over ? h`<button class="pbtn" data-go="result">지난 결과 보기<small>${g.cfg.brand.name} ${g.month}개월차</small></button>` : ''}</div>
  ${st.me ? h`<p class="tiny sub"><button class="link" data-act="quiz">테스트 다시 하기</button></p>` : ''}</div>
  ${proofCase()}</section>`;
  const tiles = h`<div class="tiles"><a class="tile owl" href="${page('market')}">${pic(personSvg('PCF', ''))}<span><b>시장 탐정</b>질문마다 AI가 부르는 이름이 어떻게 다른지 견주기</span></a><button class="tile" data-act="friend">${pic(personSvg('TCF', ''))}<span><b>친구와 CEO 대결</b>서로의 창업 기록, 누가 더 잘했을까?</span></button></div>`;
  return h`<div class="stack fun home"><div id="giftbox">${st.invite === 'mail' ? gift(st) : ''}</div>${guest ? game : h`${resume(st)}${returned(st)}${st.asked ? '' : h`${due(st)}${back(st)}`}`}<div id="arrived">${arrived(st)}</div>${st.asked && !guest ? h`${order(st, true)}${due(st)}${back(st)}${book(st)}` : h`${book(st)}${order(st, !guest)}`}${fact(st)}
  <div class="notebox" data-notes="home"></div><div id="slot"></div>
  ${st.ssr ? '' : h`<details class="more1 all1" data-keep="allm" ${st.allm ? 'open' : ''}><summary>더 보기</summary><div class="stack">${again(st)}${guest ? '' : proofCase()}<details class="more1"><summary>사장님 여덟 유형과 가게가 크는 단계</summary><div class="stack"><section class="grow"><div class="row between"><h2>노점에서 글로벌 기업까지</h2><p class="sub">24개월의 나만의 창업 여정</p></div>${pic(townSvg())}<ol class="steps">${LEVELS.map(l => h`<li>${l[0]}</li>`)}</ol></section>
  <section><h2>여덟 사장님 중 누가 나올까요?</h2><div class="cast">${CODES.map(c => h`<div class="${st.me?.code === c ? 'mine' : ''}">${pic(personSvg(c, ANIMALS[c].name))}<b>${CEO[c].name}</b></div>`)}</div><p style="margin-top:10px"><a class="ln" href="${page('types')}">여덟 유형의 강점과 조심할 점 보기</a></p></section></div></details>
  <details class="plans"><summary>가격, 원가, 진출할 나라까지 직접 정하고 시작하기</summary><div class="stack">${demo(st)}
  <div class="presets"><button class="preset" data-act="new"><b>처음부터 직접 설정</b><span class="sub">제품, 돈, 판매처, 나라를 하나씩 정합니다</span></button>${PRESETS.map(p => h`<button class="preset" data-act="preset" data-id="${p.id}"><b>${p.title}</b><span class="sub">${p.sub}</span><span class="tiny">자본금 ${won(p.cfg.founder.capital)}, 주 ${p.cfg.founder.hours}시간</span></button>`)}</div></div></details></div></details>`}
  ${post(st)}${guest ? tiles : h`<div class="play1">${eve(st)}${tiles}</div>`}${hall(st)}</div>`; // 게임과 유형 테스트는 맨 뒤다. 먼저 나오면 주문을 정하는 곳이 아니라 게임으로 읽힌다
}

export function quiz(st) {
  const q = st.quiz, i = q.i, n = QUESTIONS.length, lv = Math.min(4, Math.floor(i / STEPS * 5));
  const body = i < n ? h`<h1>${QUESTIONS[i].q}</h1><div class="ans">${QUESTIONS[i].a.map(([t], k) => h`<button data-act="answer" data-id="${k}" aria-pressed="${q.picks[i] === k}">${t}</button>`)}</div>`
    : i === n ? h`<h1>요즘 자꾸 눈이 가는 건?</h1><p class="sub">세 개까지 고르세요. 고른 취향으로 창업 아이템을 추천합니다.</p><div class="likes">${Object.entries(INTERESTS).map(([k, v]) => h`<button data-act="like" data-id="${k}" aria-pressed="${q.likes.includes(k)}">${v}</button>`)}</div><button class="pbtn go" data-act="likes" ${q.likes.length ? '' : 'disabled'}>다음</button>`
    : h`<h1>무엇을 팔아 보고 싶어요?</h1><div class="ans two2">${Object.entries(STYLES).map(([k, [t, d]]) => h`<button data-act="style" data-id="${k}"><b>${t}</b><span>${d}</span></button>`)}</div>`;
  return h`<div class="fun"><section class="qz"><div class="qtop"><button class="link" data-act="qback">${i ? '이전 질문' : '나가기'}</button><div class="qbar" role="progressbar" aria-valuemin="1" aria-valuemax="${STEPS}" aria-valuenow="${i + 1}" aria-label="질문">${Array.from({ length: STEPS }, (_, k) => h`<i class="${k < i ? 'on' : k === i ? 'now' : ''}"></i>`)}</div><span class="num">${i + 1} / ${STEPS}</span></div><div class="qbody">${body}</div><div class="qshop">${pic(shopSvg(lv, 0, LEVELS[lv][0]))}<p class="sub tiny">답할 때마다 가게가 자랍니다</p></div></section></div>`;
}

const bars = (s, t) => h`<dl class="stat">${STATS.map((n, i) => h`<div><dt>${n}</dt><dd aria-label="10점 중 ${s[i]}점">${Array.from({ length: 10 }, (_, k) => h`<i class="${k < s[i] ? 'on' : ''}"></i>`)}</dd>${t ? h`<dd aria-label="상대 10점 중 ${t[i]}점" class="b">${Array.from({ length: 10 }, (_, k) => h`<i class="${k < t[i] ? 'on' : ''}"></i>`)}</dd>` : ''}</div>`)}</dl>`;

export function matchCard(st) {
  const a = st.me, b = st.friend, m = match(a, b);
  return h`<section class="mat" id="match"><div class="pair"><div>${pic(personSvg(a.code))}<b>나</b><span>${CEO[a.code].name}</span><em>${m.role.a}</em></div><div class="score"><span>창업 궁합</span><strong>${m.score}</strong><span>점</span></div><div>${pic(personSvg(b.code))}<b>${b.name}</b><span>${CEO[b.code].name}</span><em>${m.role.b}</em></div></div>
  <h2>${m.title}</h2><div class="grid2"><ul class="why"><li>${m.good}</li><li class="bad">${m.fight}</li><li>${m.todo}</li></ul><div><p class="tiny sub"><i class="dot"></i>나 <i class="dot b"></i>${b.name}</p>${bars(a.stats, b.stats)}</div></div>
  <div class="row"><button class="pbtn" data-act="share" data-id="ceo">내 유형도 친구에게 보내기</button><button class="link" data-act="unfriend">궁합 지우기</button></div></section>`;
}

export function me(st) {
  const m = st.me, c = CEO[m.code], D = DEX[m.code], pair = pairOf(m.code), list = recommend(m, 9), at = (st.page || 0) * 3 % 9, cards = list.slice(at, at + 3);
  return h`<div class="stack fun">${st.friend ? matchCard(st) : ''}
  <section class="card1"><div class="who1">${pic(personSvg(m.code, `${c.name} ${ANIMALS[m.code].name}`))}</div><div><p class="sub">사장님 도감 No.${CODES.indexOf(m.code) + 1}</p><h1>${c.name}</h1><p class="line">${c.line}</p><p class="spk">${D.quote}</p>${bars(m.stats)}<div class="dex"><div class="ok"><b>이건 진짜 잘함</b><ul>${D.pros.map(t => h`<li>${t}</li>`)}</ul></div><div class="no"><b>이건 좀 심함</b><ul>${D.cons.map(t => h`<li>${t}</li>`)}</ul></div><div class="pr">${pic(personSvg(pair.best))}<span>동업하면 대박<b>${CEO[pair.best].name}</b></span></div><div class="pr">${pic(personSvg(pair.worst))}<span>동업하면 전쟁<b>${CEO[pair.worst].name}</b></span></div></div><p class="tiny"><b>창업할 때 조심할 것</b> ${c.care}</p>
  <div class="row"><button class="pbtn go" data-act="card" data-id="ceo" data-fresh="1">결과표 저장·공유</button><button class="pbtn" data-act="share" data-id="ceo">친구와 궁합 보기</button><button class="link" data-act="quiz">다시 하기</button></div><p class="tiny sub">재미로 보는 테스트이며 심리 검사가 아닙니다.</p></div></section>
  <section><div class="row between"><h2>내 취향에 맞는 창업 아이템</h2><button class="btn small" data-act="more">다른 아이템 보기</button></div>
  <div class="items">${cards.map(x => h`<article><div class="row">${pic(iconSvg(x.kind))}<span class="sub tiny">${kindName(x.kind, x.type)}</span></div><h3>${x.name}</h3><p>${x.line}</p><p class="tiny sub">${x.why.join(', ') || '새로운 분야에 도전해 보고 싶다면'}</p><p class="tiny num">가격 ${won(TYPES[x.kind][x.type].price[1])}, 자본금 ${won(MONEY['founder.capital'][x.kind][1])}으로 시작</p><button class="pbtn go" data-act="item" data-id="${x.id}">이걸로 가게 열기</button></article>`)}</div></section>
  <section class="ownbox"><div><h2>내가 좋아하는 제품을 직접 출시할래요</h2><p class="sub">이름만 적으면 종류와 가격을 짐작해서 채웁니다.</p></div><form id="ownform" class="row"><label class="vh" for="ownname">출시할 제품</label><input id="ownname" type="text" maxlength="40" placeholder="예: 고양이 모양 키링" autocomplete="off"><button class="pbtn go">출시하기</button></form></section></div>`;
}

function clue(d) { // 시장 탐정에서 가져온 발견과 첫 전략
  const c = d.clue; if (!c) return '';
  const src = link('ko', 'q', c.slug);
  return h`<section class="clue"><p class="tiny"><b>시장 탐정의 발견</b> ${tag('real')} <span class="sub">${c.week} 주까지 4주 측정</span> <a href="${src}" target="_blank" rel="noopener">원본</a></p><h2>노리는 질문: "${c.text}"</h2><p>${c.lost ? h`${c.name} ${c.lost[0]}위 <b>${c.lost[1]}</b>, 이 질문에는 한 번도 나오지 않았습니다. ` : ''}지금 가장 자주 불리는 이름은 ${c.top.map(([n, a, b], i) => h`${i ? ', ' : ''}<b>${n}</b> ${a}/${b}`)}입니다.</p>
  ${d.order ? '' : h`<span class="lab">어떻게 알릴까요?</span><div class="opts">${Object.entries(TACTICS).map(([k, v]) => h`<button type="button" class="opt" data-act="how" data-id="${k}" aria-pressed="${k === d.how}"><b>${v.name}</b><span>${v.note}</span></button>`)}</div>`}
  <p class="tiny sub">${c.cites.length ? `글을 쓸 곳은 AI가 이 분야에서 가장 많이 인용한 ${c.cites.map(([t, s]) => `${SOURCE_TYPES[t] || '기타'} ${Math.round(s * 100)}%`).join(', ')}로 잡습니다. ` : ''}${d.order ? '' : '전략은 첫 달 계획이 되고 달마다 바꿀 수 있습니다. '}경쟁 순위와 난이도는 분야 전체로 계산하고, 일곱째 달부터 세지는 경쟁은 이 질문의 1위가 자주 나올수록 세게 잡습니다. ${tag('calc')}</p></section>`;
}
export function friendBox(st) {
  const g = st.game, done = g?.over;
  return h`<h2>친구와 대결</h2><p>링크를 보내면 친구가 가입 없이 바로 도전합니다.</p><div class="stack" style="gap:10px;margin-top:12px">
  ${g?.ledger.length ? h`<button class="pbtn go" data-act="share" data-id="vs">${g.cfg.brand.name} 기록으로 도전장 보내기</button><p class="tiny sub">친구가 ${done ? '내 최종 기록' : `지금까지 ${g.month}개월 기록`}과 겨룹니다. 팔로워, 자산, 만족도, AI 추천 순위로 승부를 가립니다.</p>` : h`<button class="pbtn ${st.me ? 'go' : ''}" data-act="${st.me ? 'own' : 'quiz'}">${st.me ? '먼저 가게 열기' : '유형 테스트부터 하기 (1분)'}</button><p class="tiny sub">가게를 열어 한 달 이상 운영하면 내 기록으로 도전장을 보낼 수 있습니다.</p>`}
  ${st.me ? h`<button class="pbtn" data-act="share" data-id="ceo">창업 궁합 링크 보내기</button><p class="tiny sub">친구가 테스트를 하면 둘의 궁합이 나옵니다.</p>` : ''}</div><div class="row" style="margin-top:12px"><button class="link" data-act="close">닫기</button></div>`;
}
export function shopnew(st) {
  const g = st.game, d = st.draft, t = TYPES[d.kind][d.type], words = ['부담 없이', '보통', '비싸게'], custom = !itemOf(d.item), cat = st.key ? st.cats4 : null;
  return h`<div class="fun two"><form class="card1 one" id="shopform" novalidate><h1>${d.brand ? '가게를 열어 볼까요?' : '가게 이름부터 지어요'}</h1>${g && !g.over ? h`<p class="note">하던 가게 <b>${g.cfg.brand.name}</b>(${g.month}개월차)가 있습니다. 새 가게를 열면 그 기록은 지워집니다. <button type="button" class="link" data-go="play">하던 가게로 돌아가기</button></p>` : ''}${clue(d)}${(d.targets || []).map(t => h`<p class="note">시장 탐정에서 고른 <b>${MARKETS[t].name}</b>, 관심 시장으로 넣었습니다. 한국에서 먼저 팔고, 진출할 달과 비용은 게임에서 정합니다. <button type="button" class="link" data-act="noland">빼기</button></p>`)}<div class="fields one">
  <div class="f"><label for="d-brand">가게 이름</label><div class="row nw"><input id="d-brand" data-draft="brand" type="text" maxlength="20" value="${d.brand}" autocomplete="off"><button type="button" class="btn" data-act="dice">추천 이름</button></div></div>
  <div class="f"><label for="d-name">첫 제품</label><input id="d-name" data-draft="name" type="text" maxlength="40" value="${d.name}" placeholder="예: 고양이 모양 키링" autocomplete="off"></div>
  ${custom ? h`<div class="f"><label for="d-type">제품 종류</label><select id="d-type" data-draft="type">${Object.entries(TYPES).map(([k, v]) => Object.entries(v).map(([i, x]) => h`<option value="${k}.${i}" ${k === d.kind && i === d.type ? 'selected' : ''}>${x.name}</option>`))}</select><small>이름을 보고 짐작했습니다. 다르면 바꾸세요.</small></div>` : ''}
  <div><span class="lab">간판 색</span><div class="row">${LOOKS.map((c, i) => h`<button type="button" class="sw" style="background:${c}" data-act="look" data-id="${i}" aria-pressed="${i === d.look}" aria-label="간판 색 ${i + 1}"></button>`)}</div></div>
  ${d.order ? h`<p class="note">계산서에서 가져온 값: 첫 재고 <b>${int(d.order.n)}개</b>, 원가 ${won(d.order.cost)}, 판매가 ${won(d.order.price)}, 광고비 월 ${won(d.order.ads)}. <button type="button" class="link" data-act="noorder">게임 기본값으로 하기</button></p>` : h`<div><span class="lab">가격</span><div class="opts">${t.price.map((x, i) => h`<button type="button" class="opt" data-act="dprice" data-id="${i}" aria-pressed="${i === d.price}"><b>${won(x)}</b><span>${words[i]}</span></button>`)}</div></div>`}
  <div><span class="lab">가게 분위기</span><div class="opts">${Object.entries(TONES).map(([k, v]) => h`<button type="button" class="opt" data-act="dtone" data-id="${k}" aria-pressed="${k === d.tone}"><b>${v.name}</b><span>${v.note}</span></button>`)}</div></div>
  ${st.key ? h`<div><span class="lab">AI 순위를 겨룰 분야 ${tag('real')}</span>${!cat ? h`<p class="sub tiny">젠랭크에서 찾는 중입니다</p>` : cat.length ? h`<div class="chips">${cat.map(c => h`<button type="button" class="chip" data-act="dcat" data-id="${c.key}" data-name="${c.name}" aria-pressed="${d.category?.key === c.key}">${c.name}${c.brands ? ` (${c.brands}개 브랜드)` : ''}</button>`)}</div>${st.catsSaved ? h`<p class="sub tiny">오늘 새로 조사할 수 있는 횟수를 다 써서, 저장해 둔 분야의 실제 자료로 겨룹니다.</p>` : ''}` : h`<p class="sub tiny">${st.catsSaved ? '오늘 새로 조사할 수 있는 횟수를 다 썼고 저장해 둔 분야에는 맞는 것이 없어' : '맞는 분야를 찾지 못해'} 지어낸 예시 브랜드와 겨룹니다. 제품 이름을 바꾸거나 자세한 설정에서 직접 찾을 수 있습니다.</p>`}</div>` : ''}</div>
  <div class="row"><button class="pbtn go">가게 열기</button><button type="button" class="link" data-act="detail">자본금, 원가까지 자세히 정하기</button></div></form>
  <aside class="stick prev" id="prev">${preview(st)}</aside></div>`;
}
export function preview(st) { const d = st.draft, r = st.rival; return h`${pic(sceneSvg(0, d.look, d.brand || '내 가게', st.me?.code || 'TGW', 2))}<p><b>${d.brand || '내 가게'}</b> 1개월차, 노점에서 시작합니다. 한 달 매출이 100만원을 넘으면 작은 가게로 커집니다.</p>${r ? h`<p class="note tiny">${r.name}의 도전: ${r.item && r.item === d.item ? '같은 아이템으로 ' : ''}${r.fans == null ? `${r.months}개월 뒤 잔고 ${won(Math.max(0, r.cash))}을 넘으면 이깁니다.` : `팔로워 ${int(r.fans)}명, 자산 ${won(Math.max(0, r.cash))}, 만족도 ${r.joy}점${r.top ? `, AI 추천 상위 ${r.top}%` : ''}. 네 가지 중 더 많이 이기면 승리입니다.`}</p>` : ''}`; }

// 운영 화면에 붙는 부분
export function scene(st) {
  const g = st.game, L = g.ledger, v = levelOf(L, g.cfg.home), n = v.next, orders = L.at(-1)?.orders || 0;
  return h`<div class="scene">${pic(sceneSvg(v.i, g.cfg.look || 0, g.cfg.brand.name, st.me?.code || 'TGW', Math.min(6, Math.round(Math.log2(1 + orders) * 0.75)), `${g.cfg.brand.name}, ${v.name}`, moodOf(g)))}<div class="hud"><b><i>LV.${v.i + 1}</i> ${v.name}</b>${n ? h`<i class="xp"><i style="width:${Math.round(n.done * 100)}%"></i></i><span>다음은 ${n.name}<br>${n.need}</span>` : h`<span>가장 큰 단계입니다</span>`}</div></div>`;
}
function relief(st, k) { // 놓친 주문을 줄이는 단추
  const p = st.plan, b = (id, t) => h`<button class="btn small" data-act="relief" data-id="${id}">${t}</button>`;
  if (k === 'stock') return p.autoOrder ? '' : b('auto', '자동 발주 켜기');
  return h`<div class="row">${p.time.support < 60 ? b('time', '응대 시간 늘리기') : ''}${p.outsource.cs ? '' : b('cs', '응대 맡기기 (월 70만원)')}</div>`;
}
export function news(st) {
  const g = st.game, list = newsOf(g);
  const way = Object.hasOwn(TACTICS, g.cfg.clue?.how || '') ? TACTICS[g.cfg.clue.how] : null; // 계산서에서 온 가게는 고른 전략이 없다
  if (!g.month) return h`<section class="news"><h2>첫 달 준비</h2>${g.cfg.clue ? h`<p class="note">${way ? h`시장 탐정 전략 <b>${way.name}</b>: ${way.note} ` : g.cfg.ads != null ? '계산서에 적은 수량, 값, 광고비로 시작합니다. ' : ''}노리는 질문은 "${g.cfg.clue.text}"입니다.</p>` : ''}<p class="sub">한 달을 보내면 여기에 소식이 쌓입니다.</p></section>`;
  return list.length ? h`<section class="news" aria-live="polite"><h2>${g.month}개월차 소식</h2><ul>${list.map(x => h`<li>${pic(iconSvg({ level: 'popup', viral: 'reels', rank: 'cup', badge: 'badge' }[x.k] || x.icon || 'reels'))}<div><b>${x.t}</b>${x.d ? h`<span>${x.d}</span>` : ''}${x.act ? relief(st, x.act) : ''}</div></li>`)}</ul></section>` : '';
}
export function rankCard(st, id) {
  const g = st.game, s = g.signals[id], m = g.markets[id], r = m?.open ? ladder(s, m.ai) : null, name = MARKETS[id].name, src = s.source === 'genrank' ? tag('real') : tag('demo');
  if (!r) return '';
  const max = Math.max(...r.up.map(x => x.rate), ...r.down.map(x => x.rate), m.ai, 0.01), pc = x => (x * 100).toFixed(1), row = (x, mine) => h`<li class="${mine ? 'mine' : ''}"><span class="num">${x.rank}</span><b>${x.name}</b><i class="t"><i style="width:${Math.max(1, x.rate / max * 100).toFixed(1)}%"></i></i><span class="num">${pc(x.rate)}번</span></li>`;
  const gap = r.rival ? r.rival.rate - m.ai : 0, best = topCites(s).map(t => t.type), weak = best.length === 2 && !g.over && sourceFit(s, st.plan.focus) < sourceFit(s, best) - 0.05;
  return h`<section class="card rank" id="rank"><div class="row between"><h2>AI 추천 순위전: ${name}</h2><b class="big">${r.out ? '순위 밖' : `${r.rank}위`}</b></div><p class="sub tiny">AI에게 ${g.cfg.product.category?.name || '이 분야'} 추천을 100번 물었을 때 이름이 나오는 횟수입니다. 경쟁 브랜드의 횟수는 ${src}, 내 가게의 횟수와 내 가게를 끼워 넣은 순위는 ${tag('calc')}입니다.${s.source === 'genrank' ? fieldLink(MARKETS[id].index, g.cfg.product.category?.key, s.week) : ''}</p>
  <ol>${r.up.map(x => row(x))}${row({ rank: r.out ? '밖' : r.rank, name: g.cfg.brand.name, rate: m.ai }, true)}${r.down.map(x => row(x))}</ol>
  ${r.rival ? h`<p><b>다음 상대는 ${r.rival.name}</b>입니다. 100번 중 ${pc(gap)}번 더 불리면 제칩니다.</p>` : h`<p><b>1위입니다.</b></p>`}${weak ? h`<div class="note row between"><span>${name}에서 이 분야의 AI 답변은 <b>${best.map(t => SOURCE_TYPES[t]).join(', ')}</b>의 글을 가장 많이 인용합니다 ${src}. 여기에 글을 쓰면 순위가 빨리 오릅니다.<small>인용한 답변의 비율: ${citesText(s)}. 나라마다 다릅니다.</small></span><button class="btn small" data-act="aim" data-id="${best.join('.')}">글 쓸 곳 바꾸기</button></div>` : ''}<p class="tiny sub">새 브랜드가 이 분야에서 24개월 안에 오를 수 있는 곳은 ${r.best}위까지로 정했습니다. ${tag('guess')}</p></section>`;
}
export function badges(g) { return h`<div class="badges">${badgesOf(g).map(b => { const hide = b.secret && !b.month; return h`<div class="${b.month ? 'got' : ''}">${pic(iconSvg('badge'))}<div><b>${hide ? '숨겨진 업적' : b.name}</b><span>${b.month ? `${b.month}개월차에 달성: ${b.how}` : hide ? '플레이하다 보면 알게 됩니다' : b.how}</span>${hide ? '' : h`<span class="gv">보상: ${b.gives}</span>`}</div></div>`; })}</div>`; }

export function buzzPick(st, id) {
  const g = st.game, p = st.plan.buzz, tab = BUZZ.find(b => b.id === (st.buzzTab || p?.id)) || BUZZ[0], list = BUZZ.filter(b => !b.goods || g.cfg.product.kind === 'goods'), many = Object.values(g.markets).filter(m => m.open).length > 1;
  const views = o => o.live ? `팔로워 ${int(fansOf(g))}명 중 약 ${int(fansOf(g) * o.live)}명` : o.meet ? `약 ${int(o.meet)}명이 직접 봄` : `보통 조회수 ${int(o.views)}회, 터질 확률 ${Math.round(o.viral * 100)}%`;
  return h`<section class="${here(st, 'buzz')}">${coach(st, 'buzz')}<h3>이달의 홍보 <span class="sub">하나</span>${many ? h` <span class="sub">${MARKETS[id].name}에서</span>` : ''}</h3><div class="bz" role="group" aria-label="홍보 종류">${list.map(b => h`<button data-act="buzztab" data-id="${b.id}" aria-pressed="${b.id === tab.id}">${pic(iconSvg(b.id))}<b>${b.name}</b></button>`)}</div>
  <p class="sub tiny">${tab.note}. ${tab.hours}시간이 듭니다. ${tag('guess')}</p>${tab.opts.map(o => { const on = p?.id === tab.id && p.opt === o.id, ok = canBuzz(g, { ...buzzOf({ id: tab.id, opt: o.id }), at: id }); return h`<button class="pj" data-act="buzz" data-id="${tab.id}" data-opt="${o.id}" data-at="${id}" aria-pressed="${on}" ${ok || on ? '' : 'disabled'}><b>${o.name}</b>${on ? h`<span>${o.hint}</span>` : ''}<span class="get">${views(o)}</span><span>${o.cost ? `${won(costOf(g, { ...o, id: tab.id }))}${costOf(g, { ...o, id: tab.id }) < o.cost ? ' (업적 할인)' : ''}` : '0원'}${ok || on ? '' : ', 지금은 통장이 모자랍니다'}</span></button>`; })}</section>`;
}

// 결과 화면
const cv = (kind, label) => h`<canvas data-card="${kind}" width="1080" height="1350" role="img" aria-label="${label}"></canvas>`;
export function shareCards(st) { // SNS 공유용 세 장. 개인 분석과 나눠 둔다
  const g = st.game, n = headline(g), c = ceoCard(st), b = battle(st);
  return h`<section class="card fun brag"><h2>SNS에 자랑하기</h2><p class="sub">보이는 그대로 이미지가 됩니다. 휴대폰에서는 바로 보낼 수 있습니다.</p><div class="cards3">
  <div>${cv('news', `뉴스: ${n.title}`)}<button class="pbtn go" data-act="card" data-id="news">결과 짤 저장</button></div>
  <div>${cv('ceo', `캐릭터 카드: ${c.name}, ${TIERS[c.tier][0]} 등급`)}<button class="pbtn go" data-act="card" data-id="ceo">도감 카드 저장</button></div>
  <div>${b ? h`${cv('battle', `${josa(b.b.name, '과', '와')} 대결: ${b.score[0]} 대 ${b.score[1]}`)}<button class="pbtn go" data-act="card" data-id="battle">대결 결과 저장</button>` : h`<div class="nob">${pic(personSvg('TGF'))}<b>아직 겨룬 친구가 없습니다</b><p>도전장을 보내면 친구가 내 기록에 도전합니다. 친구가 보낸 링크를 열면 여기에 대결 결과가 나옵니다.</p></div><button class="pbtn" data-act="share" data-id="vs">친구에게 도전장 보내기</button>`}</div></div></section>`;
}
export function versus(st) {
  const g = st.game, r = st.rival, d = battle(st); if (!d) return '';
  const row = (t, a, b, w) => h`<tr><td>${t}</td><td>${w > 0 ? h`<b>${a}</b>` : a}</td><td>${w < 0 ? h`<b>${b}</b>` : b}</td></tr>`, rev = g.ledger.reduce((a, x) => a + x.revenue, 0), lv = levelOf(g.ledger, g.cfg.home).i;
  return h`<section class="card fun"><h2>${!g.over ? `${r.name}의 기록과 비교 (진행 중)` : d.win > 0 ? `${josa(r.name, '을', '를')} 이겼습니다` : d.win ? `${r.name}의 승리입니다` : '비겼습니다'}</h2><div class="scroll"><table><thead><tr><th></th><th>나 (${g.cfg.brand.name})</th><th>${r.name} (${r.brand})</th></tr></thead><tbody>${d.rows.map(x => row(x.name, x.a, x.b, x.w))}${row('누적 매출', won(rev), won(r.revenue), 0)}${row('가게 단계', LEVELS[lv][0], LEVELS[r.level ?? 0][0], 0)}${row('버틴 달', `${g.month}개월`, `${r.months}개월`, 0)}</tbody></table></div><p class="tiny sub" style="margin-top:8px">${d.rows.length > 1 ? '팔로워, 최종 자산, 고객 만족도, AI 추천 순위 네 가지로 겨루고, 같으면 최종 자산으로 가립니다.' : '친구의 링크가 예전 것이라 남은 돈으로만 겨룹니다.'} 최종 자산에서는 투자와 대출을 뺐습니다. AI 추천은 상품 분야마다 상대가 달라 분야 안에서의 위치로 견줍니다. 친구 기록은 링크에 적힌 값 그대로입니다. <button class="link" data-act="unrival">비교 지우기</button></p></section>`;
}
export function hall(st) { // 기록실: 모은 카드, 업적, 지난 가게
  const A = st.album; if (!A?.runs.length) return ''; const n = Object.keys(A.badges).length;
  return h`<section class="hall"><h2>내 기록실</h2><p class="sub">카드 ${Object.keys(A.cards).length} / 8장, 업적 ${n} / ${ALL}개, 엔딩 ${Object.keys(A.ends || {}).length} / ${ENDINGS.length}가지. 문을 닫아도 여기에 남습니다.</p>${endsShelf(st)}<div class="cast">${CODES.map(c => { const k = A.cards[c]; return h`<div class="${k ? 'have' : 'none'}" style="${k ? `background:${TIERS[k.tier][1]}` : ''}">${pic(personSvg(c))}<b>${k ? CEO[c].name : '???'}</b>${k ? h`<span class="tiny">${TIERS[k.tier][0]}${k.n > 1 ? `, ${k.n}번` : ''}</span>` : ''}</div>`; })}</div>
  <ul class="runs">${A.runs.slice(0, 5).map(r => h`<li><b>${r.brand}</b><span>${r.end ? `${r.end}, ` : ''}${r.dead ? `${r.months}개월 만에 폐업` : `24개월 생존, ${r.level}`}</span><span class="num">${won(r.cash)}</span></li>`)}</ul></section>`;
}
export const finale = st => { const g = st.game, v = levelOf(g.ledger, g.cfg.home); return h`<section class="card fun"><div class="fin">${pic(shopSvg(v.i, g.cfg.look || 0, g.cfg.brand.name, v.name))}<div><h2>${v.name}까지 키웠습니다</h2><details data-keep="bdg" ${st.bdg ? 'open' : ''}><summary>업적 ${badgesOf(g).filter(b => b.month).length}개와 받은 보상 보기</summary>${badges(g)}</details><div class="row"><button class="pbtn go" data-act="share" data-id="vs">친구에게 도전장 보내기</button><button class="pbtn" data-go="${st.me ? 'me' : 'home'}">${st.me ? '다른 아이템 고르기' : '유형 테스트 하기'}</button></div></div></div></section>`; };

export const shareBox = (st, kind, url) => h`<h2>${kind === 'bury' ? (st.load.was ? '친구에게 재고 돌려주기' : '친구에게 재고 떠넘기기') : kind === 'mail' ? '친구에게 편지 보내기' : kind === 'ceo' ? '친구와 창업 궁합 보기' : '친구에게 도전장 보내기'}</h2><p style="margin:6px 0 14px">${kind === 'bury' && st.load.was ? `친구가 링크를 열면 ${int(st.load.was)}개를 ${int(st.load.order.n)}개로 바꾼 결과가 나오고, 그 수량을 바로 받을 수 있습니다.` : kind === 'bury' ? `친구가 링크를 열면 같은 주문을 그 화면에서 다시 계산해 재고 ${int(st.load.left)}개를 쏟습니다.` : kind === 'mail' ? '친구가 링크를 열면 2년 뒤에서 온 이 편지를 읽습니다. 다 읽으면 자기 주문으로도 한 통 받아 볼 수 있습니다.' : kind === 'ceo' ? '친구가 링크를 열고 테스트를 하면 둘의 궁합이 나옵니다. 친구가 자기 링크를 보내 주면 나도 볼 수 있습니다.' : '친구가 링크를 열면 내 기록에 도전할 수 있습니다.'}</p><form id="shareform" data-id="${kind}"><div class="f"><label for="nick">친구에게 보일 이름 (안 적어도 됩니다)</label><input id="nick" type="text" maxlength="10" value="${st.nick || ''}" autocomplete="off" placeholder="별명 10자까지"></div><p class="sub tiny" style="margin:8px 0 14px">링크에는 별명과 ${kind === 'bury' ? '주문 내용(물건, 수량, 값, 광고비)' : kind === 'mail' ? '주문 내용(물건, 수량, 값, 광고비, 시작하는 돈), 결과 금액' : kind === 'ceo' ? '유형 점수' : '가게 이름, 결과 숫자'}만 들어가고 서버에는 저장하지 않습니다.</p>${/^(localhost|127\.|\[::1)/.test(location.hostname) ? h`<p class="warn tiny" style="margin-bottom:14px">지금 주소(${location.host})는 이 컴퓨터에서만 열립니다. 공개 주소에서 보내야 친구가 볼 수 있습니다.</p>` : ''}<div class="row"><button class="btn go">${navigator.share && matchMedia('(pointer:coarse)').matches ? '보내기' : '링크 복사'}</button><button type="button" class="btn" data-act="close">닫기</button></div></form><p id="sharemsg" class="tiny" style="overflow-wrap:anywhere;margin-top:10px" role="status"></p>`;

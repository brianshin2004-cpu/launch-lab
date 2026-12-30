// 공급처 설명 검사: jsc -m tests/check.test.js
const none = () => {}; globalThis.document = { addEventListener: none, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener = none; globalThis.innerWidth = 1200; globalThis.navigator = {}; globalThis.matchMedia = () => ({ matches: false, addEventListener: none }); globalThis.location = { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const O = await import('../web/js/order.js'), V = await import('../web/js/screens.js'), H = await import('../web/js/sheet.js'), C = await import('../web/js/check.js'), { TEXTS } = await import('./check_texts.js');
let n = 0, bad = 0; const ok = (t, x, more = '') => { n++; if (!x) { bad++; print('실패:', t, more); } };
const W = JSON.parse(read('shared/needs.json')).words, all = O.seatsOf(JSON.parse(read('web/index.html').match(/<script[^>]*id="?seats"?[^>]*>([\s\S]*?)<\/script>/)[1])), K = { yes: 'y', part: 'p', no: 'n', miss: 'm' };

{ // 조건마다 규칙이 있고, 규칙은 제 예시를 맞힌다. needs.json에 조건을 더하면 여기서 걸린다
  for (const [slug, L] of Object.entries(W)) for (const [k] of L) { const r = C.RULES[k]; ok(`규칙이 있음 ${slug} ${k}`, r); if (!r) continue;
    ok(`적힌 예 ${k}`, C.look(r, r.good).s === 'yes', r.good); if (r.vague) ok(`말뿐인 예 ${k}`, C.look(r, r.vague).s === 'part', r.vague); ok(`없는 예 ${k}`, C.look(r, '안녕하세요').s === 'miss'); }
  ok('화면에 나오는 조건은 모두 검사함', all.every(x => (x.needs || []).every(([k]) => C.RULES[k])));
}
{ // 지어낸 글에서 답과 견준다
  let hit = 0, sum = 0; for (const [slug, t, cond, base, cost, moq] of TEXTS) { ok('있는 질문 ' + slug, W[slug]); const needs = W[slug].slice(0, cond.length).map(([k, , a]) => [k, 6, a]), r = C.check(t, { needs }, { n: 100, cost: 9000 });
    r.rows.forEach((x, i) => { sum++; const good = K[x.s] === (cond + base)[i]; hit += good; ok(`${slug} ${x.k}`, good, `${K[x.s]} ${x.q?.join('') || ''}`); }); ok(slug + ' 숫자', r.cost === cost && r.moq === moq, `${r.cost} ${r.moq}`); }
  print(`글 ${TEXTS.length}개, 칸 ${sum}개 중 ${hit}개 맞음`);
}
const x = all.find(y => y.needs?.length === 3), o = O.fresh(x), st = t => ({ seats: all, order: { ...o }, sup: { [x.slug]: t } });
{ // 화면과 글
  ok('빈 글이면 결과가 없음', ['', '  \n ', undefined, null].every(t => C.check(t, x, o) === null && String(H.checked(st(t))) === ''));
  const evil = String(H.checked(st('단가 9,500원 <img src=x onerror=alert(1)>'))); ok('붙인 글은 글자로만', !evil.includes('<img') && evil.includes('&lt;img')); const slip = String(H.slip(st('</textarea><script>1</script>'))); ok('칸에 다시 넣을 때도 글자로만', !slip.includes('</textarea><script>')); ok('검사 칸은 하나', (slip.match(/id="suptext"/g) || []).length === 1);
  const c = C.check('단가 9,500원, 최소 주문 500개. 불량 교환 불가', x, o), L = C.lack(c, [], 20), t = C.askback(o, '무드등', L); ok('안 되는 것은 적힌 말을 들어 물음', /"[^"]*불량 교환 불가"라고/.test(t), t); ok('최소 수량이 많으면 더 적게 물음', /500개로 되어 있는데, 20개/.test(t)); ok('적힌 값은 다시 묻지 않음', !/한 개 값은/.test(t)); ok('번호가 이어짐', t.split('\n').slice(1, -1).every((y, i) => y.startsWith(`${i + 1}. `)));
  { const a = O.answer(o, x), n = a.best * 5, T = y => String(H.checked(st(y))), most = O.mostCost(o, a, n), g = C.haggle('무드등', n, most, a.best), f = v => v.toLocaleString('ko-KR'); ok('최소 수량이 많으면 되는 값을 계산해 보임', most < o.cost && T(`최소 주문 ${n}개`).includes(`한 개 값이 ${f(most)}원 이하여야 합니다`) && /data-act="haggle"/.test(T(`최소 주문 ${n}개`)) && T(`최소 주문 ${n}개`).includes('계산'), [most, n]); ok('이미 되는 값이면 깎자고 하지 않음', !/haggle/.test(T(`단가 ${f(Math.max(100, most - 10))}원, 최소 주문 ${n}개`))); ok('최소 수량이 적으면 말하지 않음', !/class="moq"/.test(T('최소 주문 1개'))); ok('깎아 달라는 글', g.includes(`${f(n)}개`) && g.includes(`${f(most)}원 이하`) && g.includes(`${f(a.best)}개 정도로`)); }
  ok('된다고 답을 받은 조건은 뺌', C.lack(c, [x.needs[0][0]], 0).length === C.lack(c, [], 0).length - 1); ok('깨진 표시 기록', [null, 5, 'x', {}].every(h => C.lack(c, h, 0).length === C.lack(c, [], 0).length));
  ok('값이 둘이면 넣지 않음', C.check('1개 21,000원, 1개 19,500원', x, o).cost === null); ok('할인 수량은 최소 수량이 아님', C.check('100개 이상 구매 시 할인', x, o).moq === null);
}
for (const y of all.filter(z => z.needs)) { const q = O.fresh(y), r = C.check(C.sample(y, q, 20, O.thing(y.text)), y, q), s = r.rows.map(z => z.s); ok('예시 글 ' + y.text, s.includes('yes') && s.includes('miss') && r.cost > 0 && r.moq >= 50, s.join()); }
{ // 긴 글과 이상한 글도 금방 끝난다
  for (const t of ['최소'.repeat(3000), '1,'.repeat(3000), '단가 '.repeat(2000), '카드 1'.repeat(1500), '가'.repeat(200000), '밝기\n'.repeat(3000), '보습  '.repeat(1500)]) { const a = Date.now(); C.check(t, x, o); const ms = Date.now() - a; ok('느리지 않음 ' + t.slice(0, 6), ms < 400, ms); } ok('긴 글은 앞만 읽었다고 말함', /글이 길어/.test(String(H.checked(st('가'.repeat(9000))))));
  const s = read('web/js/check.js'); ok('글을 보내거나 저장하지 않음', !/fetch|localStorage|sessionStorage|XMLHttp|sendBeacon/.test(s) && !/\bsup:\s*st\.sup/.test(read('web/js/main.js'))); ok('옛 사파리가 못 읽는 뒤보기 식이 없음', !/\(\?<[=!]/.test(s));
}
{ const used = new Set([...read('web/js/main.js').matchAll(/\bV\.([a-zA-Z]+)\b/g)].map(m => m[1])); ok('main.js가 부르는 화면이 모두 있음', [...used].every(k => k in V), [...used].filter(k => !(k in V)).join()); }
print(`check.js ${n}개 검사, 실패 ${bad}`); if (bad) throw new Error('실패');

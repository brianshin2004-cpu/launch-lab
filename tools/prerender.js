// 게임이 실제로 그리는 첫 화면을 미리 그려 HTML에 넣을 수 있게 꺼낸다. tools/prerender.py 가 부른다.
const none = () => {};
globalThis.document = { addEventListener: none, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener = none; globalThis.innerWidth = 1200; globalThis.navigator = {};
globalThis.matchMedia = () => ({ matches: false, addEventListener: none }); globalThis.location = { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const V = await import('../web/js/screens.js'), Q = await import('../web/js/quiz.js'), { ANIMALS } = await import('../web/js/animals.js'), { SOURCE_TYPES } = await import('../web/js/markets.js');
const O = await import('../web/js/order.js'), seats = O.seatsOf(JSON.parse(read(arguments[0])));
// 그리는 날을 측정한 주로 붙들어 둔다. 오늘 날짜가 HTML에 박히면 다음 날 --check 가 어긋나고, 스크립트가 없는 방문자는 지난 날짜를 본다
const at = Date.parse(seats.map(s => s.week).sort().at(-1) || '2026-01-01'); Date.now = () => at;
const st = { ssr: true, key: true, seats, sheets: [], editable: false, quota: {} }, quiz = { i: 0, picks: [], likes: [], style: null };
print(JSON.stringify({
  home: String(V.home({ ...st, screen: 'home' })), quiz: String(V.quiz({ ...st, screen: 'quiz', quiz })), top: String(V.top({ ...st, screen: 'home' })), foot: String(V.foot({ ...st, screen: 'home' })),
  questions: Q.QUESTIONS.map(q => [q.q, q.a.map(a => a[0])]), interests: Object.values(Q.INTERESTS), styles: Object.values(Q.STYLES),
  types: Object.entries(Q.CEO).map(([code, c]) => ({ code, name: c.name, line: c.line, good: c.good, care: c.care, time: c.time, img: ANIMALS[code].file, animal: ANIMALS[code].name })), sources: SOURCE_TYPES,
}));

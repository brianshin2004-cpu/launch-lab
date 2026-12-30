// 기다림, 늦음, 오류, 빈 결과 화면: node tests/run.mjs tests/states.test.js
const none = () => {}; globalThis.document = { addEventListener: none, querySelector: () => null, querySelectorAll: () => [] }; globalThis.addEventListener = none; globalThis.innerWidth = 1200; globalThis.navigator = {}; globalThis.matchMedia = () => ({ matches: false, addEventListener: none }); globalThis.location = { hostname: 'localhost', origin: 'http://localhost', pathname: '/', host: 'localhost' };
const S = await import('../web/js/states.js'), V = await import('../web/js/screens.js'), { ApiError } = await import('../web/js/api.js');
let n = 0, bad = 0; const ok = (t, x) => { n++; if (!x) { bad++; print('실패:', t); } };

const wait = String(S.loading('조명 분야를 읽습니다', 0.4)), late = String(S.late()), empty = String(S.empty());
ok('기다릴 때: 무엇을 하는지와 진행 막대', /조명 분야를 읽습니다/.test(wait) && /<progress max="1" value="0.4">/.test(wait) && /aria-live/.test(wait));
ok('늦을 때: 까닭과 기다리면 된다는 말', /응답이 늦습니다/.test(late) && /그대로 두면/.test(late) && S.LATE <= 5000);
ok('빈 결과: 지어내지 않는다고 말하고 다시 불러오기', /비어 있어/.test(empty) && /지어내서 채우지 않습니다/.test(empty) && /data-act="reload"/.test(empty) && !/\d+개/.test(empty));

for (const [code, editable, go, not] of [
  ['OFFLINE', false, 'data-act="research"', 'data-act="settings"'], // 끊김: 다시 시도
  ['UNAVAILABLE', false, 'data-act="research"', 'data-go="setup"'],
  ['QUOTA_EXCEEDED', false, 'data-go="setup"', 'data-act="research"'], // 한도: 다시 눌러도 같으니 저장해 둔 분야로
  ['BUSY', false, 'data-go="setup"', 'data-act="research"'],
  ['UNAUTHORIZED', true, 'data-act="settings"', 'data-go="setup"'], // 키 문제: 키를 고칠 수 있는 곳에서만 키 단추
  ['UNAUTHORIZED', false, 'data-act="research"', 'data-act="settings"'],
]) { const t = String(S.failed('<b>까닭</b>', code, editable)); ok(`오류 ${code} ${editable}`, t.includes(go) && !t.includes(not) && t.includes('data-act="usesample"') && t.includes('role="alert"') && t.includes('&lt;b&gt;까닭')); }

// 서버와 젠랭크가 실제로 답하지 않을 때, 화면까지 까닭이 이어진다
const Api = await import('../web/js/api.js');
globalThis.URLSearchParams ||= class { toString() { return ''; } }; // 맥의 jsc에는 없다. 없으면 요청 전에 멈춰 까닭이 모두 '서버 꺼짐'으로 보인다
for (const [reply, code, say] of [
  [() => { throw new TypeError('끊김'); }, 'SERVER', /서버에 연결하지 못했습니다\. 인터넷을 확인하고 다시 시도해 주세요/],
  [() => ({ ok: false, status: 503, json: async () => ({ code: 'UNAVAILABLE' }) }), 'UNAVAILABLE', /잠시 응답하지 않습니다/],
  [() => ({ ok: false, status: 429, json: async () => ({ code: 'QUOTA_EXCEEDED', retry_after_seconds: 7200 }) }), 'QUOTA_EXCEEDED', /약 2시간 뒤/],
]) { globalThis.fetch = async () => reply(); let e; try { await Api.categories(); } catch (x) { e = x; } ok(`받지 못한 까닭 ${code}`, e instanceof ApiError && e.code === code && say.test(e.message) && say.test(String(V.failed(e.message, e.code, false)))); }

const blank = String(V.home({ key: false, screen: 'home', seats: [] })); ok('측정값이 비어도 첫 화면이 열리고 까닭을 말한다', /측정값이 비어 있어/.test(blank) && !/id="orderform"/.test(blank) && !/undefined|NaN|null/.test(blank) && blank.split('<h1').length === 2);
print(`states.js ${n}개 검사, 실패 ${bad}`); if (bad) throw new Error('실패');

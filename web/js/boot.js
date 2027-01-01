// 화면 코드가 내려오지 못했거나 도는 도중 멈췄을 때 알리고 되살릴 단추를 준다.
// 다른 파일에 기대지 않고 모듈도 아니라서, 나머지 코드가 하나도 오지 않아도 돈다. 알림은 한 번에 하나만 띄운다
(function () {
  var doc = document, root = doc.documentElement, here = location.origin;
  function say(text) {
    if (doc.getElementById('boot')) return;
    var box = doc.createElement('div'), p = doc.createElement('p'), go = doc.createElement('button'), no = doc.createElement('button');
    box.id = 'boot'; box.setAttribute('role', 'alert'); p.textContent = text;
    go.type = no.type = 'button'; go.className = no.className = 'btn small'; go.textContent = '새로 고침'; no.textContent = '닫기';
    go.onclick = function () { location.reload(); }; no.onclick = function () { box.remove(); };
    box.append(p, go, no); doc.body.append(box);
  }
  var LOST = '화면 일부를 받지 못해 단추가 눌리지 않을 수 있습니다. 인터넷을 확인하고 새로 고쳐 주세요.', BROKE = '화면에서 문제가 생겼습니다. 새로 고치면 마지막으로 저장된 곳에서 이어집니다.';
  addEventListener('error', function (e) {
    if (e.target && e.target.tagName === 'SCRIPT') return say(LOST); // 파일을 받지 못했다
    if (e.error && String(e.filename).indexOf(here) === 0) say(root.dataset.on ? BROKE : LOST); // 브라우저에 깔린 다른 프로그램의 오류는 우리 일이 아니다
  }, true);
  addEventListener('unhandledrejection', function (e) {
    var r = e.reason; if (r instanceof Error && !(r instanceof DOMException) && String(r.stack).indexOf(here) >= 0) say(root.dataset.on ? BROKE : LOST); // 공유 창을 닫거나 소리가 막힌 것은 오류가 아니다
  });
  var SLOW = '화면을 준비하는 데 오래 걸리고 있습니다. 계속 이러면 새로 고쳐 주세요.';
  setTimeout(function () {
    if (root.dataset.on) return;
    say(SLOW);
    var t = setInterval(function () { // 준비가 끝나면 스스로 사라진다. 남아 있으면 큰 단추를 가린다
      var b = doc.getElementById('boot'); if (!root.dataset.on) return;
      clearInterval(t); if (b && b.firstChild.textContent === SLOW) b.remove();
    }, 300);
  }, 12000); // load 를 기다리지 않는다. 파일 하나가 오다 멈추면 load 도 오지 않는다
})();

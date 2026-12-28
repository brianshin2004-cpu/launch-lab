"""가짜 젠랭크를 띄워 서버를 시험한다. 실제 키도 실제 젠랭크도 쓰지 않는다."""
import json, os, socket, subprocess, sys, tempfile, threading, time, unittest, urllib.error, urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GOOD = "grk_test_only_0000000000"
HITS, MODE = [], {"status": 200}


class Fake(BaseHTTPRequestHandler):
    def log_message(self, *a): pass
    def do_GET(self):
        HITS.append((self.path, self.headers.get("Authorization")))
        st = MODE["status"] if self.headers.get("Authorization") == f"Bearer {GOOD}" else 401
        b = json.dumps({"ok": 1, "path": self.path} if st == 200 else {"error": "x", "code": "Y"}).encode()
        self.send_response(st); self.send_header("X-Quota-Remaining", "87")
        if st == 429: self.send_header("Retry-After", MODE.get("wait", "17"))
        self.send_header("Content-Length", str(len(b))); self.end_headers(); self.wfile.write(b)


def port():
    with socket.socket() as s:
        s.bind(("127.0.0.1", 0)); return s.getsockname()[1]


class T(unittest.TestCase):
    def setUp(self):
        HITS.clear(); MODE["status"] = 200
        self.fake = HTTPServer(("127.0.0.1", 0), Fake); threading.Thread(target=self.fake.serve_forever, daemon=True).start()
        self.tmp = tempfile.TemporaryDirectory(); self.procs = []
        self.p = self.start()

    def start(self, **env):
        p = port()
        e = {k: v for k, v in os.environ.items() if k != "GENRANK_API_KEY"}
        e.update(PORT=str(p), CACHE_DIR=self.tmp.name, NO_KEYCHAIN="1", GENRANK_BASE=f"http://127.0.0.1:{self.fake.server_port}", **env)
        self.procs.append(subprocess.Popen([sys.executable, str(ROOT / "server/server.py")], env=e, stdout=subprocess.DEVNULL))
        for _ in range(100):
            try: urllib.request.urlopen(f"http://127.0.0.1:{p}/api/status"); return p
            except OSError: time.sleep(0.05)
        self.fail("서버가 안 뜸")

    def tearDown(self):
        for x in self.procs: x.terminate(); x.wait()
        self.fake.shutdown(); self.fake.server_close(); self.tmp.cleanup()

    def req(self, path, body=None, origin=True, p=None):
        p = p or self.p
        h = {"Origin": f"http://127.0.0.1:{p}" if origin is True else origin} if origin else {}
        r = urllib.request.Request(f"http://127.0.0.1:{p}{path}", data=json.dumps(body).encode() if body is not None else None, headers=h)
        try:
            with urllib.request.urlopen(r) as x: return x.status, x.read().decode()
        except urllib.error.HTTPError as x: return x.code, x.read().decode()

    def test_key_flow_and_cache(self):
        c = "/api/gr/categories/a-b/matrix?language=ko&limit=50"
        self.assertEqual(self.req(c)[0], 401)
        self.assertEqual(self.req("/api/key", {"key": "abc"})[0], 400)
        self.assertEqual(self.req("/api/key", {"key": "grk_wrong_wrong_wrong"})[0], 400)
        self.assertFalse(json.loads(self.req("/api/status")[1])["key"])
        self.assertEqual(self.req("/api/key", {"key": GOOD})[0], 200)
        HITS.clear()
        self.assertEqual(self.req(c)[0], 200); self.assertEqual(self.req(c)[0], 200)
        self.assertEqual(len(HITS), 1)
        st = self.req("/api/status")[1]
        self.assertNotIn("grk_", st); self.assertEqual(json.loads(st)["quota"]["day"], "87")
        self.assertFalse(any(b"grk_" in f.read_bytes() for f in Path(self.tmp.name).iterdir()))
        self.req("/api/key", {"key": ""}); self.assertFalse(json.loads(self.req("/api/status")[1])["key"])

    def test_other_sites_cannot_set_key(self):
        self.assertEqual(self.req("/api/key", {"key": GOOD}, origin="http://evil.example")[0], 403)
        self.assertEqual(self.req("/api/key", {"key": GOOD}, origin=None)[0], 403)

    def test_public_mode(self):
        p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD)
        self.assertEqual(self.req("/api/key", {"key": GOOD}, p=p)[0], 403)
        self.assertFalse(json.loads(self.req("/api/status", p=p)[1])["editable"])
        self.assertEqual(self.req("/api/gr/runs?language=ja", p=p)[0], 200)

    def test_public_budget(self):
        p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, DAILY_LIMIT="3", VISITOR_LIMIT="2")
        def go(q, who):
            r = urllib.request.Request(f"http://127.0.0.1:{p}/api/gr/categories?language=ko&q={q}", headers={"X-Forwarded-For": f"9.9.9.9, {who}"})
            try:
                with urllib.request.urlopen(r) as x: return x.status, ""
            except urllib.error.HTTPError as x: return x.code, json.loads(x.read())["code"]
        self.assertEqual([go("aa", "1")[0], go("bb", "1")[0]], [200, 200])
        self.assertEqual(go("cc", "1"), (429, "BUSY"))
        self.assertEqual(go("aa", "1")[0], 200)
        self.assertEqual(go("cc", "2")[0], 200)
        self.assertEqual(go("dd", "3"), (429, "BUSY"))
        self.assertEqual(json.loads(self.req("/api/status", p=p)[1])["quota"], {})

    def test_visitor_address(self):
        for hops, want in (("1", "2.2.2.2"), ("2", "1.1.1.1"), ("5", "1.1.1.1")):
            p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, PROXY_HOPS=hops)
            r = urllib.request.Request(f"http://127.0.0.1:{p}/api/me", headers={"X-Forwarded-For": "1.1.1.1, 2.2.2.2"})
            self.assertEqual(json.loads(urllib.request.urlopen(r).read())["you"], want)

    def test_limits_and_stale(self):
        self.req("/api/key", {"key": GOOD}); a = "/api/gr/categories?language=ko"
        self.assertEqual(self.req(a)[0], 200)
        for f in Path(self.tmp.name).iterdir():
            d = json.loads(f.read_text()); d["at"] = 1; f.write_text(json.dumps(d))
        MODE["status"] = 429
        s, b = self.req(a); self.assertEqual(s, 200); self.assertTrue(json.loads(b)["stale"])
        s, b = self.req("/api/gr/runs?language=en"); self.assertEqual(s, 429); self.assertEqual(json.loads(b)["retry_after_seconds"], 17)
        MODE["wait"] = "Sun, 27 Dec 2026 12:00:00 GMT"  # 초 대신 날짜로 와도 답한다
        self.addCleanup(MODE.pop, "wait")
        s, b = self.req("/api/gr/runs?language=ja"); self.assertEqual(s, 429); self.assertEqual(json.loads(b)["retry_after_seconds"], 30)

    def test_broken_requests(self):  # 잘못된 요청에도 답을 하고 서버는 계속 돈다
        import socket
        def raw(text):
            with socket.create_connection(("127.0.0.1", self.p), 5) as c:
                c.sendall(text.encode()); return c.recv(200).split(b"\r\n")[0]
        for head, want in (("GET /%00 HTTP/1.1\r\n", b"404"), ("GET /" + "a" * 5000 + " HTTP/1.1\r\n", b"404"), ("POST /api/key HTTP/1.1\r\nContent-Length: abc\r\n", b"400"), ("POST /api/key HTTP/1.1\r\nContent-Length: -5\r\n", b"400")):
            self.assertIn(want, raw(head + "Host: localhost\r\nConnection: close\r\n\r\n"), head[:40])
        self.assertEqual(self.req("/api/status")[0], 200)

    def ask(self, path, p=None, **h):
        try:
            with urllib.request.urlopen(urllib.request.Request(f"http://127.0.0.1:{p or self.p}{path}", headers={k.replace("_", "-"): v for k, v in h.items()})) as x: return x.status, x.headers, x.read()
        except urllib.error.HTTPError as x: return x.code, x.headers, x.read()

    def test_same_content_is_not_sent_twice(self):
        for a in ("/", "/market", "/css/app.css", "/js/main.js", "/img/fox.png", "/robots.txt"):
            st, h, body = self.ask(a); self.assertEqual(st, 200, a); self.assertTrue(h["ETag"], a); self.assertGreater(len(body), 0)
            for tag in (h["ETag"], h["ETag"][2:], f'W/"x", {h["ETag"]}'):  # 앞에 선 프록시가 W/ 를 떼거나 여럿을 묶어 보내도 알아본다
                st, h2, body = self.ask(a, If_None_Match=tag); self.assertEqual((st, body, h2["ETag"]), (304, b"", h["ETag"]), a)
            self.assertEqual(self.ask(a, If_None_Match='W/"old"')[0], 200)
        self.assertIsNone(self.ask("/api/status")[1]["ETag"])

    def test_headers(self):
        self.assertIsNone(self.ask("/")[1]["Strict-Transport-Security"])
        p = self.start(PUBLIC="1"); h = self.ask("/", p)[1]
        self.assertTrue(h["Strict-Transport-Security"]); self.assertIsNone(h["X-Robots-Tag"])
        self.assertEqual(self.ask("/api/status", p)[1]["X-Robots-Tag"], "noindex")
        st, h, b = self.ask("/nope", p); self.assertEqual((st, h["Content-Type"]), (404, "text/html; charset=utf-8")); self.assertIn("noindex", b.decode())
        for a in ("/js/nope.js", "/api/nope"): st, h, b = self.ask(a, p); self.assertEqual((st, b), (404, b"Not found"))

    def test_offline_does_not_wait_again(self):
        """젠랭크가 끊기면 잠시 묻지 않는다. 그동안 저장본은 그대로 나가고 하루 한도도 줄지 않는다"""
        self.req("/api/key", {"key": GOOD}); a = "/api/gr/categories?language=ko"; self.assertEqual(self.req(a)[0], 200)
        for f in Path(self.tmp.name).iterdir():
            d = json.loads(f.read_text()); d["at"] = 1; f.write_text(json.dumps(d))
        class Cut(BaseHTTPRequestHandler):
            def log_message(self, *x): pass
            def do_GET(self): HITS.append(self.path); self.connection.close()
        self.fake.RequestHandlerClass = Cut; self.fake.handle_error = lambda *x: None; HITS.clear()
        for x in ("en", "ja", "en"): self.assertEqual(json.loads(self.req(f"/api/gr/runs?language={x}")[1])["code"], "OFFLINE")
        s, b = self.req(a); self.assertEqual(s, 200); self.assertTrue(json.loads(b)["stale"]); self.assertEqual(len(HITS), 1)
        self.fake.RequestHandlerClass = Fake

    def test_stop_finishes_open_answers(self):
        """새 버전을 올릴 때: 답하던 것은 마치고, 새 연결은 받지 않고, 스스로 꺼진다"""
        import http.client
        class Slow(Fake):
            def do_GET(self): time.sleep(1.5); super().do_GET()
        p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD); self.fake.RequestHandlerClass = Slow
        c = http.client.HTTPConnection("127.0.0.1", p); c.request("GET", "/api/gr/runs?language=ko"); time.sleep(0.4)
        self.procs[-1].terminate()
        self.assertEqual(c.getresponse().status, 200); self.assertEqual(self.procs[-1].wait(5), 0)
        with self.assertRaises(OSError): socket.create_connection(("127.0.0.1", p), 1)
        self.fake.RequestHandlerClass = Fake

    def test_paths(self):
        self.req("/api/key", {"key": GOOD}); HITS.clear()
        for x in ("/api/gr/questions/results?language=ko&slugs=a", "/api/gr/categories/../runs?language=ko", "/api/gr/categories?language=xx", "/api/gr/categories?language=ko&evil=1", "/api/gr/categories?language=ko&q=" + "a" * 300, "/api/gr/categories"):
            self.assertEqual(self.req(x)[0], 404, x)
        self.assertEqual(HITS, [])
        for x in ("/../server/server.py", "/%2e%2e/server/server.py", "/..%2fshared/routes.json"):
            self.assertEqual(self.req(x)[0], 404, x)


unittest.main()

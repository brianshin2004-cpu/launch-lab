"""가짜 젠랭크를 띄워 서버를 시험한다. 실제 키도 실제 젠랭크도 쓰지 않는다."""
import datetime, json, os, socket, subprocess, sys, tempfile, threading, time, unittest, urllib.error, urllib.request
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
        b = json.dumps({"ok": 1, "path": self.path} if st == 200 else {"error": "x", "code": MODE.get("code", "Y")}).encode() if "raw" not in MODE else MODE["raw"]
        self.send_response(st); self.send_header("X-Quota-Remaining", "87")
        for k, v in MODE.get("limits", {}).items(): self.send_header(k, v)
        if st == 429: self.send_header("Retry-After", MODE.get("wait", "17"))
        self.send_header("Content-Length", str(len(b) + MODE.get("cut", 0))); self.end_headers(); self.wfile.write(b)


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
        e.update({"PORT": str(p), "CACHE_DIR": self.tmp.name, "NO_KEYCHAIN": "1", "GENRANK_BASE": f"http://127.0.0.1:{self.fake.server_port}", **env})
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

    def test_two_phones_pour_and_give_back(self):
        """두 폰을 잇는 방: 쏟고, 살 것만 남기고, 돌려받는다. 젠랭크는 부르지 않는다"""
        j = lambda *a, **k: (lambda s, b: (s, json.loads(b)))(*self.req(*a, **k)); make = {"q": "home-lighting-best-mood-light", "o": [100, 9000, 27000, 0, 27000], "left": 64}
        for bad in ({}, {**make, "q": "<script>"}, {**make, "left": 101}, {**make, "left": 0}, {**make, "left": 6.4}, {**make, "left": True}, {**make, "o": [100]}, {**make, "o": [100, 9000, 27000, 0, "1"]}): self.assertEqual(j("/api/pour", bad)[0], 400, bad)
        self.assertEqual(self.req("/api/pour", [1])[0], 400); s, a = j("/api/pour", make); at = f"/api/pour/{a['id']}"; self.assertEqual((s, a["stock"], a["hold"]), (200, 64, -1))
        self.assertEqual(j(at, {"k": a["k"], "do": "pour"})[1]["code"], "NOBODY"); s, look = j(at); self.assertEqual((s, look["all"], look["i"]), (200, 64, None)); self.assertNotIn("k", look); self.assertNotIn("who", look)
        g = j(at, {"do": "join"})[1]; self.assertEqual(j(at, {"k": g["k"], "do": "pour"})[0], 409); self.assertEqual(j(at, {"k": "x", "do": "pour"})[0], 403); self.assertEqual(j(at, {"k": g["k"], "do": "back", "keep": 1})[0], 409)
        box = {}; w = threading.Thread(target=lambda: box.update(r=(j(f"{at}?k={g['k']}&v={g['v']}"), time.time()))); w.start(); time.sleep(0.4); self.assertFalse(box); t = time.time(); self.assertEqual(j(at, {"k": a["k"], "do": "pour", "side": 1})[1]["hold"], 0); w.join(3); self.assertLess(box["r"][1] - t, 0.5); self.assertEqual((box["r"][0][1]["hold"], box["r"][0][1]["i"], box["r"][0][1]["side"]), (0, 0, 1))
        for bad in (65, -1, 1.5, "2", None, True): self.assertEqual(j(at, {"k": g["k"], "do": "back", "keep": bad})[0], 409, bad)
        self.assertEqual(j(at, {"k": g["k"], "do": "why", "why": [0]})[0], 409)  # 돌려주기 전에는 까닭을 받지 않는다
        b = j(at, {"k": g["k"], "do": "back", "keep": 2, "side": -1})[1]; self.assertEqual((b["stock"], b["hold"], b["side"], b["guests"][0]["kept"]), (62, -1, -1, 2))
        for bad in ([3], ["0"], [True], "0", None, [0] * 6, [{}], ["<b>"]): self.assertEqual(j(at, {"k": g["k"], "do": "why", "why": bad})[0], 409, bad)
        self.assertEqual(j(at, {"k": a["k"], "do": "why", "why": [0]})[0], 409); self.assertEqual(j(at, {"k": g["k"], "do": "why", "why": [8, 0, 0]})[1]["guests"][0]["why"], [0, 8]); self.assertEqual(j(at, {"k": g["k"], "do": "why", "why": []})[1]["guests"][0]["why"], [])
        self.assertEqual(j(at, {"k": g["k"], "do": "back", "keep": 0})[0], 409)
        m = j(at, {"do": "join"})[1]; j(at, {"k": a["k"], "do": "pour"})  # 고르며 누른 조건
        for bad in (3, -1, "0", True, [0]): self.assertEqual(j(at, {"k": m["k"], "do": "back", "keep": 1, "must": bad})[0], 409, bad)
        self.assertEqual([(g1["must"], g1["why"]) for g1 in [j(at, {"k": m["k"], "do": "back", "keep": 0, "must": 1})[1]["guests"][1]]], [(None, [1])])  # 안 사면 까닭이 된다
        h = j(at, {"do": "join"})[1]; j(at, {"k": a["k"], "do": "pour"}); r = j(at, {"k": a["k"], "do": "recall"})[1]; self.assertEqual((r["stock"], r["hold"], len(r["guests"])), (62, -1, 2)); self.assertEqual(j(f"{at}?k={h['k']}&v=0")[1]["code"], "GONE"); self.assertEqual(j("/api/pour/nope")[0], 404); self.assertEqual(HITS, [])

    def test_rooms_have_limits(self):
        """방은 두 시간 뒤 사라지고, 한 사람이 끝없이 만들 수 없고, 한 방의 친구 수에도 끝이 있다"""
        sys.path.insert(0, str(ROOT / "server")); import pour, re; now = [1000.0]; R = pour.Rooms(lambda: now[0]); d = {"q": "a-b-c", "o": [100, 9000, 27000, 0, 27000], "left": 64}
        made = [R.make(d, "a")[1]["id"] for _ in range(pour.EACH)]; self.assertEqual(R.make(d, "a")[0], 429); self.assertEqual(R.make(d, "b")[0], 200); self.assertEqual(len(set(made)), pour.EACH)
        for _ in range(pour.GUESTS): self.assertEqual(R.act(made[0], {"do": "join"})[0], 200)
        self.assertEqual(R.act(made[0], {"do": "join"})[0], 429); now[0] += pour.AWAY + 1; self.assertEqual(R.act(made[0], {"k": R.all[made[0]]["key"], "do": "pour"})[1]["code"], "NOBODY"); now[0] += pour.LIFE; self.assertEqual(R.act(made[0], {"do": "join"})[0], 404); self.assertEqual(R.make(d, "a")[0], 200); self.assertEqual(len(R.all), 1)
        js = re.search(r"LIMIT = \{ n: (.*?) \};", (ROOT / "web/js/order.js").read_text("utf8"))[1]; self.assertEqual([tuple(int(float(x)) for x in p.split(",")) for p in re.findall(r"\[([^\]]+)\]", js)], list(pour.LIMIT))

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
            r = urllib.request.Request(f"http://127.0.0.1:{p}/api/gr/categories/{q}/matrix?language=ko", headers={"X-Forwarded-For": f"9.9.9.9, {who}"})
            try:
                with urllib.request.urlopen(r) as x: return x.status, ""
            except urllib.error.HTTPError as x: return x.code, json.loads(x.read())["code"]
        self.assertEqual([go("aa", "1")[0], go("bb", "1")[0]], [200, 200])
        self.assertEqual(go("cc", "1"), (429, "BUSY"))
        self.assertEqual(go("aa", "1")[0], 200)
        self.assertEqual(go("cc", "2")[0], 200)
        self.assertEqual(go("dd", "3"), (429, "BUSY"))
        self.assertEqual(json.loads(self.req("/api/status", p=p)[1])["quota"], {})

    def test_budget_follows_key(self):
        """젠랭크가 알려 준 한도가 크면 하루 몫을 늘리고, 작으면 적어 둔 값을 그대로 쓴다"""
        self.addCleanup(MODE.pop, "limits")
        for day, month, want in (("1000", "10000", 333), ("100", "1000", 60), ("x", "10000", 60)):
            MODE["limits"] = {"X-Quota-Limit": day, "X-Quota-Month-Limit": month}
            p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, DAILY_LIMIT="60", VISITOR_LIMIT="9999"); HITS.clear()
            self.assertIs(json.loads(self.req("/api/status", p=p)[1])["saved"], False)
            got = [self.req(f"/api/gr/categories/k{day}-{i}/matrix?language=ko", p=p)[0] for i in range(want + 1)]
            self.assertEqual((got.count(200), got[-1], len(HITS)), (want, 429, want), day)
            self.assertIs(json.loads(self.req("/api/status", p=p)[1])["saved"], True)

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

    def test_reminder_file(self):
        day = (datetime.date.today() + datetime.timedelta(days=30)).isoformat(); s, h, b = self.ask(f"/again.ics?on={day}"); self.assertEqual((s, h["Content-Type"]), (200, "text/calendar; charset=utf-8")); self.assertIn(day.replace("-", "").encode(), b)
        for q in ("", "?on=", "?on=x", "?on=2020-01-01", "?on=%0d%0aX", "?ON=" + day): self.assertEqual(self.ask("/again.ics" + q)[0], 404, q)
        self.assertEqual(json.loads(self.req("/api/status")[1])["version"], "")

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

    def test_spent_quota_shows_saved_real_data(self):
        """하루 한도가 끝나면 젠랭크에 더 묻지 않고, 보관한 실제 자료가 있는 분야는 그것으로 답한다. 없는 분야는 없다고 한다"""
        kept = json.loads((ROOT / "shared/market.json").read_text("utf8")); cat = kept["products-home-decor"]
        MODE.update(status=429, code="QUOTA_EXCEEDED", wait="3600"); self.addCleanup(MODE.pop, "code"); self.addCleanup(MODE.pop, "wait")
        p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, DAILY_LIMIT="2"); HITS.clear()
        get = lambda a: (lambda r: (r[0], json.loads(r[1])))(self.req("/api/gr" + a, p=p))  # noqa: E731
        s, b = get("/categories?language=ko"); self.assertEqual((s, b["stale"], b["saved"]), (200, True, True))
        self.assertEqual(sorted(c["key"] for c in b["data"]["categories"]), sorted(k for k in kept if ":" not in k))
        s, b = get("/categories/products-home-decor/matrix?language=ko&limit=50"); self.assertEqual((s, b["saved"], b["data"]["window"]["to_week"]), (200, True, cat["week"]))
        self.assertEqual([(r["slug"], r["rank"], r["total"]["mentions"], r["total"]["trials"]) for r in b["data"]["rows"]], [(x["slug"], x["rank"], x["mentions"], x["trials"]) for x in cat["brands"]])
        s, b = get("/categories/products-home-decor/citations?language=ko&limit=20&urls=0"); self.assertEqual([[t["type"], t["by_model"][0]["responses"], t["by_model"][0]["answers"]] for t in b["data"]["types"]], cat["types"])
        s, b = get("/categories/products-home-decor/questions?language=ko&limit=100"); self.assertEqual([(q["slug"], q["volume"]) for q in b["data"]["questions"]], [(q["slug"], q["volume"]) for q in cat["questions"]]); self.assertEqual(b["data"]["total"], cat["asked"])
        self.assertEqual(get("/categories/products-home-decor/matrix?language=ja&limit=50")[1]["data"]["window"]["to_week"], kept["ja:products-home-decor"]["week"])
        for a in ("/categories/products-pets-toys/matrix?language=en", "/categories/software-education/matrix?language=ko", "/questions/a-b/results?language=ko"):
            s, b = get(a); self.assertEqual((s, b["code"]), (429, "QUOTA_EXCEEDED"), a); self.assertTrue(0 < b["retry_after_seconds"] <= 3600)
        self.assertIs(json.loads(self.req("/api/status", p=p)[1])["saved"], True)  # 화면이 "연결됨"이라고 하지 않는다
        self.assertEqual(len(HITS), 1)  # 한 번 거절당하면 끝날 때까지 다시 묻지 않는다

    def test_upstream_error_shows_saved_until_it_answers(self):
        saved = lambda p: json.loads(self.req("/api/status", p=p)[1])["saved"]  # noqa: E731
        p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD); a = "/api/gr/categories/products-home-decor/matrix?language=ko"
        MODE["status"] = 500; self.assertTrue(json.loads(self.req(a, p=p)[1])["saved"]); self.assertIs(saved(p), True)
        MODE["status"] = 200; self.assertNotIn("saved", json.loads(self.req(a, p=p)[1])); self.assertIs(saved(p), False)

    def test_broken_answers_fall_back(self):  # 답이 중간에 끊기거나, 자료가 아닌 것이 오거나, 한도가 숫자가 아니어도 방문자에게 오류를 보내지 않는다
        for x in ("raw", "cut", "limits"): self.addCleanup(MODE.pop, x, None)
        p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, VISITOR_LIMIT="90")
        for i, m in enumerate(({"cut": 500}, {"raw": b"[1, 2]"}, {"raw": b"null"}, {"raw": b"<html>"})):
            for x in ("raw", "cut"): MODE.pop(x, None)
            MODE.update(m); q = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, CACHE_DIR=tempfile.mkdtemp(dir=self.tmp.name))
            s, b = self.req("/api/gr/categories/products-home-lighting/matrix?language=ko&limit=50", p=q); self.assertEqual((s, json.loads(b).get("saved")), (200, True), m)
            s, b = self.req("/api/gr/categories/a-b/matrix?language=ko&limit=50", p=q); self.assertEqual((s, json.loads(b)["code"]), (502, "OFFLINE"), m)
        for x in ("raw", "cut"): MODE.pop(x, None)
        MODE["limits"] = {"X-Quota-Limit": "none", "X-Quota-Month-Limit": "unlimited"}
        self.assertEqual(self.req("/api/gr/categories/a-b/matrix?language=ko&limit=50", p=p)[0], 200)
        self.assertEqual(self.req("/market/home-lighting", p=p)[0], 200); self.assertEqual(self.req("/api/status", p=p)[0], 200)

    def test_refused_key_shows_saved_real_data(self):  # 운영하는 서버의 키가 막히면 방문자는 고칠 수 없다. 보관본으로 잇고 키 이야기를 하지 않는다
        c = "/api/gr/categories/products-home-lighting/matrix?language=ko&limit=50"; other = "/api/gr/categories/a-b/matrix?language=ko&limit=50"
        for code in (401, 403):
            p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, CACHE_DIR=tempfile.mkdtemp(dir=self.tmp.name)); MODE["status"] = code
            s, b = self.req(c, p=p); self.assertEqual((s, json.loads(b).get("saved")), (200, True)); self.assertTrue(json.loads(self.req("/api/status", p=p)[1])["saved"])
            s, b = self.req(other, p=p); self.assertEqual((s, json.loads(b)["code"]), (503, "UNAVAILABLE")); MODE["status"] = 200
        self.req("/api/key", {"key": GOOD}); MODE["status"] = 401  # 내 컴퓨터에서는 키를 다시 넣을 수 있게 그대로 알린다
        self.assertEqual(self.req(other)[0], 401)

    def test_old_answer_used_for_any_server_error(self):
        c = "/api/gr/categories/a-b/matrix?language=ko&limit=50"; self.req("/api/key", {"key": GOOD}); self.assertEqual(self.req(c)[0], 200)
        for f in Path(self.tmp.name).glob("*.json"): d = json.loads(f.read_text()); d["at"] = 1; f.write_text(json.dumps(d))
        for code in (500, 502, 503, 504): MODE["status"] = code; s, b = self.req(c); self.assertEqual((s, json.loads(b).get("stale")), (200, True), code)

    def test_hidden_body_is_not_a_second_request(self):  # 본문에 숨긴 글이 다음 사람의 요청처럼 처리되면 안 된다
        inner = b"GET /robots.txt HTTP/1.1\r\nHost: x\r\n\r\n"; n = str(len(inner)).encode()
        for head in (b"GET / HTTP/1.1\r\nHost: x\r\nContent-Length: " + n, b"HEAD / HTTP/1.1\r\nHost: x\r\nContent-Length: " + n, b"GET /index.html HTTP/1.1\r\nHost: x\r\nContent-Length: " + n,
                     b"GET / HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked", b"POST /api/key HTTP/1.1\r\nHost: x\r\nTransfer-Encoding: chunked"):
            with socket.create_connection(("127.0.0.1", self.p), timeout=5) as s:
                s.sendall(head + b"\r\n\r\n" + inner); out = b""
                try:
                    while x := s.recv(65536): out += x
                except ConnectionError: pass
            self.assertEqual(out.count(b"HTTP/1.1 "), 1, head); self.assertIn(b"Connection: close", out)
        for line, want in ((b"GET http://[ HTTP/1.1\r\nHost: x", b" 400 "), (b"POST /api/key HTTP/1.1\r\nHost: x\r\nContent-Length: " + b"9" * 5000, b" 413 ")):
            with socket.create_connection(("127.0.0.1", self.p), timeout=5) as s: s.sendall(line + b"\r\n\r\n"); self.assertIn(want, s.recv(200).split(b"\r\n")[0])

    def test_runs_on_the_mac_python(self):  # README는 "Python 3만 있으면 됩니다"라고 한다. 맥에 들어 있는 3.9에서도 읽혀야 한다
        old = "/usr/bin/python3"
        if not os.path.exists(old): self.skipTest("다른 파이썬이 없음")
        for f in [*(ROOT / "server").glob("*.py"), *(ROOT / "tools").glob("*.py")]:
            r = subprocess.run([old, "-c", "import ast,sys; ast.parse(open(sys.argv[1], encoding='utf8').read())", str(f)], capture_output=True, text=True); self.assertEqual(r.returncode, 0, f"{f.name} {r.stderr[-200:]}")

    def test_visitor_limit_shows_saved_real_data(self):
        p = self.start(PUBLIC="1", GENRANK_API_KEY=GOOD, DAILY_LIMIT="0")
        s, b = self.req("/api/gr/categories/products-home-decor/matrix?language=ko", p=p); self.assertEqual(s, 200); self.assertTrue(json.loads(b)["saved"])
        s, b = self.req("/api/gr/categories/software-education/matrix?language=ko", p=p); self.assertEqual((s, json.loads(b)["code"]), (429, "BUSY")); self.assertEqual(HITS, [])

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

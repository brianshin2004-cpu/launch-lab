"""검색 로봇처럼 자바스크립트 없이 모든 공개 주소를 읽어 본다. 키도 젠랭크 연결도 쓰지 않는다."""
import time, copy, datetime, http.client, json, os, re, sys, threading, unittest
from html import unescape
from pathlib import Path
from urllib.parse import unquote
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "server"))
for k in ("GENRANK_API_KEY", "SITE_URL", "RENDER_EXTERNAL_URL"):
    os.environ.pop(k, None)
os.environ.update(NO_KEYCHAIN="1", PUBLIC="1")
import market, pages, server  # noqa: E402,E401

text = lambda h: re.sub(r"\s+", " ", unescape(re.sub(r"<[^>]+>", " ", re.sub(r"(?s)<(script|style|svg|head|template).*?</\1>", " ", h)))).strip()  # noqa: E731
one = lambda rx, h: (re.findall(rx, h) or [""])[0]  # noqa: E731


class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.s = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
        threading.Thread(target=cls.s.serve_forever, daemon=True).start()
        cls.c = http.client.HTTPConnection("127.0.0.1", cls.s.server_port)
        cls.urls = [x.text[len(pages.SITE):] for x in ET.fromstring(cls.get("/sitemap.xml")[2]).iter("{http://www.sitemaps.org/schemas/sitemap/0.9}loc")]
        cls.html = {u: cls.get(u) for u in cls.urls}

    @classmethod
    def tearDownClass(cls):
        cls.c.close(); cls.s.shutdown(); cls.s.server_close()

    @classmethod
    def get(cls, path, method="GET"):
        cls.c.request(method, path); r = cls.c.getresponse(); return r.status, r.headers, r.read().decode()

    def test_every_address_reads_without_script(self):
        self.assertGreater(len(self.urls), 80)
        self.assertEqual(len(self.urls), len(set(self.urls)))
        titles, descs = {}, {}
        for u, (st, head, h) in self.html.items():
            with self.subTest(u):
                self.assertEqual(st, 200)
                self.assertNotIn("noindex", h + str(head))
                self.assertGreater(len(text(h)), 400)
                self.assertEqual(len(re.findall("<h1", h)), 1)
                self.assertEqual(one(r'rel="canonical" href="([^"]+)"', h), pages.SITE + u)
                self.assertEqual(one(r'og:url" content="([^"]+)"', h), pages.SITE + u)
                img = one(r'og:image" content="([^"]+)"', h)
                self.assertNotIn("/og.png", h); self.assertEqual(img.endswith("/og-bury.png"), u in ("/", "/simulation"), (u, img))  # 옛 그림을 기억하는 메신저가 있어 이름을 바꿨다
                self.assertTrue(img.startswith(pages.SITE + "/")); self.assertTrue((ROOT / "web" / img[len(pages.SITE) + 1:]).is_file(), img)
                self.assertNotIn("github.io", h)
                self.assertIn("출처: ", text(h)); self.assertIn("GenRank.com", text(h))
                titles.setdefault(one("<title>([^<]+)", h), []).append(u); descs.setdefault(one(r'name="description" content="([^"]+)"', h), []).append(u)
                json.loads(one(r'(?s)ld\+json">(.*?)</script>', h))
                self.assertNotRegex(h, r"\bNone\b|\{[a-z_]+\}|nan%")
        self.assertEqual([v for v in titles.values() if len(v) > 1], [])
        self.assertEqual([v for v in descs.values() if len(v) > 1], [])

    def test_data_pages_link_source_and_week(self):
        for u, (_, _, h) in self.html.items():
            kind = u.split("/")[1]
            if u.count("/") == 2:
                with self.subTest(u):
                    self.assertIn(f"{pages.GENRANK}/{ {'market': 'c', 'brands': 'e', 'questions': 'q'}[kind] }/", h)
                    self.assertRegex(text(h), r"20\d\d년 \d+월 \d+일 주까지 측정")
        self.assertIn("20", one(r"(\d{4}년 \d+월 \d+일) 주", self.html["/"][2]))

    def test_inside_links_all_open(self):
        seen = set()
        for u, (_, _, h) in self.html.items():
            for a in re.findall(r'(?:href|src)="(?!https?:|data:|#)([^"]+)"', h):
                a = unescape(a); seen.add(a if a.startswith("/") else "/" + a)
        bad = [a for a in seen if self.get(a, "HEAD")[0] != 200]
        self.assertEqual(bad, [])

    def test_search_result_look(self):
        """검색 결과에 보이는 것: 잘리지 않는 설명, 받을 수 있는 아이콘, 사이트 이름"""
        linked = {unescape(a).split("?")[0] for u, (_, _, h) in self.html.items() for a in re.findall(r'<a [^>]*href="(/[^"#]*)', h) if unescape(a) != u}
        for u, (_, _, h) in self.html.items():
            with self.subTest(u):
                d, t = unescape(one(r'name="description" content="([^"]+)"', h)), unescape(one("<title>([^<]+)", h))
                self.assertTrue(40 <= len(d) <= 105, (len(d), d)); self.assertLessEqual(len(t), 58, t)
                self.assertIn("favicon.ico", h); self.assertIn("icon-192.png", h); self.assertIn(u, linked)  # 어디에서도 잇지 않는 페이지가 없다
                g = json.loads(one(r'(?s)ld\+json">(.*?)</script>', h))["@graph"]
                self.assertEqual("WebSite" in [x["@type"] for x in g], u == "/")
                if u.count("/") >= 2: self.assertRegex(next(x for x in g if x["@type"] == "WebPage")["dateModified"], r"^20\d\d-\d\d-\d\d$")
        w = ROOT / "web"; self.assertEqual(w.joinpath("favicon.ico").read_bytes()[:4], b"\0\0\1\0"); self.assertEqual(w.joinpath("icon-192.png").read_bytes()[1:4], b"PNG")
        self.assertEqual([pages.names(["가" * 50]), pages.names(["가", "나", "다", "라"]), pages.names(["가" * 20, "나" * 20])], ["가" * 35 + "…", "가, 나, 다", "가" * 20])

    def test_scripts_are_announced(self):
        for u, root in (("/", "main.js"), ("/market", "detective.js")):
            got = {x.lstrip("/") for x in re.findall(r'modulepreload" href="([^"]+)"', self.html[u][2])}
            self.assertEqual(got, {"js/" + x for x in pages.scripts(root)}); self.assertGreater(len(got), 4)

    def test_owner_mark_only_when_given(self):
        self.assertNotIn("site-verification", self.html["/"][2]); old = pages.OWNER
        try:
            pages.OWNER = [("google-site-verification", 'a"b'), ("naver-site-verification", "")]
            self.assertIn('<meta name="google-site-verification" content="a&quot;b">', pages.head("/", "가", "나")); self.assertNotIn("naver-site", pages.head("/", "가", "나")); self.assertNotIn("google-site", pages.head("/market", "가", "나"))
        finally: pages.OWNER = old

    def test_broken_page_falls_back(self):
        """그리다 실패하면 마지막으로 잘 나온 페이지를, 그것도 없으면 500을 보내고 서버는 계속 돈다"""
        import contextlib, io
        good, route = self.get("/types")[2], server.PAGES.route
        try:
            server.KEPT["/types"] = (0, server.KEPT["/types"][1]); server.PAGES.route = lambda p: 1 / 0
            with contextlib.redirect_stderr(io.StringIO()) as log:
                self.assertEqual(self.get("/types")[::2], (200, good)); server.KEPT.pop("/test", None)
                st, h, t = self.get("/test"); self.assertEqual(st, 500); self.assertNotIn("Error", t)
            self.assertEqual(log.getvalue().count("ZeroDivisionError"), 2)
        finally: server.PAGES.route = route
        self.assertEqual(self.get("/test")[0], 200)
        n = len(server.KEPT); [self.get(f"/brands/x{i}") for i in range(20)]; self.assertEqual(len(server.KEPT), n)  # 없는 주소로 메모리를 채울 수 없다

    def test_robots_and_sitemap(self):
        st, h, t = self.get("/robots.txt")
        self.assertEqual((st, h["Content-Type"]), (200, "text/plain; charset=utf-8"))
        self.assertIn("Allow: /", t); self.assertNotIn("Disallow", t); self.assertIn(f"Sitemap: {pages.SITE}/sitemap.xml", t)
        self.assertTrue({"/", "/test", "/types", "/market", "/simulation", "/market/home-decor", "/brands/ferm-living"} <= set(self.urls))

    def test_moves_and_lost(self):
        for a, b in (("/index.html", "/"), ("/test/", "/test"), ("/market/home-decor/", "/market/home-decor")):
            st, h, _ = self.get(a); self.assertEqual((st, h["Location"]), (301, b))
        for a in ("/market/none", "/brands/none", "/brands/%3Cscript%3E", "/questions/", "/brands", "/types/x", "/test/x", "/brands/%00"):
            st, _, t = self.get(a); self.assertEqual(st, 404, a); self.assertIn("noindex", t); self.assertNotIn("canonical", t)
        for a in ("//evil.example/", "/market//evil.example/", "/../server/server.py", "/shared/market.json"):
            st, h, _ = self.get(a); self.assertEqual(st, 404, a); self.assertIsNone(h["Location"])

    def test_names_are_escaped(self):
        s = market.Store(); s.now = copy.deepcopy(s.base); c = s.now["products-home-decor"]
        c["brands"][0]["name"] = '<img src=x onerror=1>"</script>'; c["questions"][0]["text"] = "<b>q</b>"
        p = pages.Pages(s)
        for path in ("/", "/market", "/market/home-decor", "/brands/" + c["brands"][0]["slug"], "/questions/" + c["questions"][0]["slug"]):
            h = p.route(path)[2]; self.assertNotIn("<img src=x", h); self.assertNotIn("<b>q</b>", h); self.assertEqual(h.count("<script"), h.count("</script>"))

    def test_new_week_is_read_once_and_only_with_room(self):
        week = lambda d: market.this_week(datetime.datetime(*d, tzinfo=market.KST))  # noqa: E731
        self.assertEqual([week((2026, 12, 26, 23, 59)), week((2026, 12, 27, 0, 0)), week((2027, 1, 2, 9))], ["2026-12-20", "2026-12-27", "2026-12-27"])
        key, calls = "products-home-decor", []
        s = market.Store(lambda *a: None, lambda: False); s.now[key] = {**s.base[key], "week": "2020-01-05"}; s.renew = calls.append
        s.get(key); self.assertEqual(calls, [])  # 한도가 모자라면 읽지 않는다
        s.spare = lambda: True
        for _ in range(3): self.assertEqual(s.get(key)["week"], "2020-01-05")  # 기다리지 않고 저장본으로 답한다
        for t in threading.enumerate():
            if t.name == "renew": t.join()
        self.assertEqual(calls, [key])
        s = market.Store(lambda *a: 1 / 0, lambda: True); s.renew(key); self.assertEqual(s.now[key], s.base[key])  # 실패해도 저장본이 남는다

    def test_weekly_ranking_uses_only_measured_ranks(self):
        seat = lambda n, now, was: {"id": n, "slug": f"s{n}", "name": f"이름{n}", "rank": now, "previous_rank": was, "score": 1}  # noqa: E731
        body = {"week_start": "2026-12-27", "previous_week": "2026-12-20", "rankings": [seat(1, 1, 3), seat(2, 2, 1), seat(3, 3, 3 + 9), seat(4, 4, None), seat(5, 11, 2), seat(6, 12, 40)]}
        m = market.moves(body); c = market.changes({"moves": m})
        ids = lambda xs: [x[0] for x in xs]  # noqa: E731
        self.assertEqual([ids(c["up"]), ids(c["down"]), ids(c["new"]), ids(c["out"])], [["s1"], ["s2"], ["s3", "s4"], ["s5"]])
        for bad in ({"previous_week": None}, {"previous_week": "2026-12-27"}, {"rankings": [seat(1, 1, None)]}, {"rankings": []}):
            self.assertIsNone(market.moves({**body, **bad}))  # noqa: B023
        self.assertIsNone(market.changes({})); self.assertIsNone(market.changes({"moves": None}))
        S, some = market.load(), 0
        for k, c in S.items():
            lang, name = market.split(k); u = f"/market/{market.slug_of(name)}" + {"ko": "", "en": "/us", "ja": "/jp"}[lang]; h = self.html[u][2]; box = one(r'(?s)<section class="card" id="ranking">(.*?)</section>', h); r = market.changes(c)
            self.assertTrue(box, u)
            if not r:
                self.assertIn("견줄 지난 순위가 없어" if "moves" in c else "아직 받지 못했습니다", box); self.assertNotIn("▲", box); self.assertNotIn("▼", box); continue
            some += 1; self.assertEqual(r["week"], c["week"]); self.assertLess(r["before"], r["week"]); self.assertEqual(ids(r["top"]), [b["slug"] for b in c["brands"]][:len(r["top"])]); self.assertLessEqual(len(r["top"]), market.TOP)
            t = text(box); self.assertIn(pages.day(r["before"]), t); self.assertIn("genrank.com/", box)
            self.assertEqual(t.count("▲"), len(r["up"])); self.assertEqual(t.count("▼"), len(r["down"])); self.assertEqual(t.count("새로 진입") + t.count("새 이름"), len(r["new"]))
        self.assertGreater(some, 0); self.assertIn('id="ranking"', self.html["/market"][2])
        L = [(c["name"], len(r["new"])) for k, c in S.items() if market.split(k)[0] == "ko" and (r := market.changes(c))]; most = max(n for _, n in L)
        say = text(one(r'(?s)id="ranking">.*?</h2><p>(.*?)</p>', self.html["/market"][2]))
        if most and len(L) == 8:
            for name, n in L: self.assertEqual(name in say.split("분야로 창업")[0].split("입니다.")[0], n == most, name)  # 동점이면 모두 적는다  # noqa: E701

    def test_bars_are_as_long_as_the_number_beside_them(self):
        seen = 0
        for u, r in self.html.items():
            h = r[2]
            L = re.findall(r'<i style="width:([\d.]+)%"></i></span><span class="n">(.*?)</span>', h) + [(w, n) for n, w in re.findall(r'<b>(\d+/\d+)(?: <i>[\d.]+%</i>)?</b></div><div class="meter[^"]*"><i style="width:([\d.]+)%">', h)] + [(w, n) for n, w in re.findall(r'<b class="num">\d+개 \((\d+%)\)</b><i class="meter"><i style="width:([\d.]+)%">', h)]
            self.assertEqual(len(L), len(re.findall(r'<i style="width:', h)), u)
            for w, n in L:
                n = text(n); a = re.fullmatch(r"(\d+)/(\d+)(?: ([\d.]+)%)?", n); v = int(a[1]) / int(a[2]) * 100 if a else float(re.fullmatch(r"([\d.]+)(?:번|%)", n)[1])
                if a and a[3]: self.assertAlmostEqual(float(a[3]), v, delta=0.06)
                seen += 1; self.assertAlmostEqual(float(w), v, delta=0.06 if a else 0.51, msg=f"{u} {n}")
        self.assertGreater(seen, 200)

    def test_new_week_is_read_one_category_at_a_time(self):
        inside, most, order = [0], [0], []
        s = market.Store(lambda *a: None, lambda: True)
        def renew(key):  # noqa: E306
            inside[0] += 1; most[0] = max(most[0], inside[0]); time.sleep(0.01); order.append(key); inside[0] -= 1
        s.renew = renew
        for k in market.CATEGORIES: s.now[k] = {**s.base[k], "week": "2020-01-05"}
        for _ in range(3): [s.get(k) for k in market.CATEGORIES]
        for t in threading.enumerate():
            if t.name == "renew": t.join()
        self.assertEqual(most[0], 1); self.assertEqual(order, market.CATEGORIES); self.assertFalse(s.busy)

    def test_same_week_costs_one_request(self):
        key, asked = "products-home-decor", []
        s = market.Store(lambda path, q: asked.append(path) or {"week_start": "2020-01-05", "previous_week": None, "rankings": []}, lambda: True); s.now[key] = {**s.base[key], "week": "2020-01-05"}
        s.renew(key); self.assertEqual(asked, [f"/categories/{key}/rankings"]); self.assertEqual(s.now[key]["brands"], s.base[key]["brands"]); self.assertEqual(s.now[key]["week"], "2020-01-05")

    def test_missing_last_ranks_are_filled_with_one_request(self):
        key, asked = "products-home-decor", []
        def read(path, q): asked.append(path); return {"week_start": s.base[key]["week"], "previous_week": "2020-01-05", "rankings": [{"slug": "a", "name": "가", "rank": 1, "previous_rank": 2}]}  # noqa: E704
        s = market.Store(None, lambda: True); s.now[key] = {k: v for k, v in s.base[key].items() if k != "moves"}; s.now[key]["week"] = s.base[key]["week"] = market.this_week(); s.read = read
        s.renew(key); self.assertEqual(asked, [f"/categories/{key}/rankings"]); self.assertEqual(s.now[key]["moves"]["top"], [["a", "가", 1, 2]]); self.assertEqual(s.now[key]["brands"], s.base[key]["brands"])
        s.now[key].pop("moves"); s.read = lambda *a: 1 / 0; s.renew(key); self.assertNotIn("moves", s.now[key])

    def test_finds_say_only_what_the_numbers_say(self):
        S, seen = market.load(), 0
        for k, c in S.items():
            for f in market.finds(k, c):
                seen += 1
                if f["kind"] == "gap":
                    self.check_gap(f); self.assertGreaterEqual(f["n"], market.ENOUGH); self.assertGreaterEqual(f["diff"], 15)
                elif f["kind"] == "hidden":
                    self.assertTrue(f["at"] is None or f["at"] > market.TOP); self.assertGreater(f["q"]["brands"][0][2], f["q"]["brands"][1][2])
                else:
                    self.assertTrue(0 < f["share"] < 1)
        self.assertGreater(seen, 8)

    def check_gap(self, g):
        s = g["brand"]["slug"]; self.assertIsNot(g["a"], g["b"]); self.assertEqual(g["a"]["week"], g["b"]["week"])
        for q, v in ((g["a"], g["x"]), (g["b"], g["y"])):
            self.assertEqual([x[1:3] for x in q["top"] if x[0] == s], [[v, g["n"]]])
        self.assertAlmostEqual(g["diff"], g["x"] / g["n"] * 100 - g["y"] / g["n"] * 100)

    def test_desk_compares_like_with_like(self):
        S = market.load()
        for k in market.CATEGORIES + market.ABROAD:
            g, (lang, key) = market.gap(S[k]), market.split(k); self.check_gap(g)
            h = self.html[f"/market/{market.slug_of(key)}" + ("" if lang == "ko" else "/" + pages.LANDS[lang][0])][2]; t = text(h)
            for x in (f"{g['diff']:.1f}%p", f"{g['x']}/{g['n']} {g['x'] / g['n'] * 100:.1f}%", f"{g['y']}/{g['n']} {g['y'] / g['n'] * 100:.1f}%", "판매량, 시장점유율, 구매 의도가 아닙니다", pages.day(g["a"]["week"])):
                self.assertIn(x, t, k)
            for kind, slug in (("e", g["brand"]["slug"]), ("q", g["a"]["slug"]), ("q", g["b"]["slug"])):
                self.assertIn(f'https://www.genrank.com/{pages.LANDS[lang][2]}/{kind}/{pages.quote(slug, safe="")}"', h)
            n = json.loads(unescape(one(r'data-note="([^"]+)"', h))); self.assertEqual((n["lang"], n["key"], n["week"], n["a"][2:], n["b"][2:]), (lang, key, g["a"]["week"], [g["x"], g["n"]], [g["y"], g["n"]]))
            self.assertEqual("참고만" in t, g["n"] < market.ENOUGH)
            f = json.loads(self.get(f"/facts/{lang}/{key}.json")[2]); self.assertEqual(f["brands"][n["brand"][0]][n["a"][0]], n["a"][2:]); self.assertEqual(dict(f["qs"])[n["b"][0]], n["week"])
        for u in ("/facts/ko/none.json", "/facts/xx/products-food-snacks.json", "/facts/en/products-food-snacks.json", "/market/food-snacks/us", "/market/home-decor/kr"):
            self.assertEqual(self.get(u)[0], 404, u)

    def test_desk_says_so_when_it_cannot_compare(self):
        P = pages.Pages(); k = "products-food-snacks"; c = copy.deepcopy(P.store.get(k))
        for i, q in enumerate(c["questions"]): q["week"] = f"2026-12-{10 + i}"  # 측정 주가 서로 다르면 비교하지 않는다
        self.assertIsNone(market.gap(c)); h = P.desk(k, c, "가", "나"); self.assertIn("분석 불가", h); self.assertNotIn("%p", h); self.assertNotIn("data-note", h)
        c = copy.deepcopy(P.store.get(k)); c["week"] = "2020-01-05"; self.assertIn("저장본", P.desk(k, c, "가", "나"))

    def test_finds_stay_silent_without_ground(self):
        c = copy.deepcopy(market.load()["products-food-snacks"]); kinds = lambda: [f["kind"] for f in market.finds("x", c)]  # noqa: E731
        self.assertIn("gap", kinds())
        for q in c["questions"]:
            for x in q["top"]: x[3] = 1  # 같은 회사로 보이는 다른 이름이 나왔다면 "0번"이라고 하지 않는다
        g = market.gap(c); self.assertTrue(g is None or g["y"])
        c["questions"], c["last"] = [], None; self.assertEqual(kinds(), [])
        for a, b in (("이케아", "IKEA BENGTA"), ("루이스폴센", "Louis Poulsen PH 5 펜던트 조명"), ("KONG", "콩(KONG) 클래식 시리즈"), ("일리윤", "일리윤 MD 레드이치 케어오일")): self.assertTrue(market.kin(a, b), a)
        self.assertFalse(market.kin("헤이", "양키캔들"))

    def test_every_find_has_ground_and_a_way_into_the_game(self):
        for u in ("/market", *[x for x in self.urls if x.startswith("/market/") and x.count("/") == 2]):
            cards = re.findall(r'(?s)<article class="find">.*?</article>', self.html[u][2]); self.assertGreater(len(cards) + self.html[u][2].count('class="desk"'), 1, u)
            for h in cards:
                self.assertIn(pages.GENRANK + "/", h); self.assertRegex(text(h), r"20\d\d년 \d+월 \d+일 주까지 4주 측정"); self.assertIn("계산", text(h)); self.assertRegex(h, r'href="/simulation\?cat=products-')
                ask = one(r"ask=([^\"&]+)", h)
                if ask:
                    st, head, body = self.get(f"/clue/{ask}.json"); d = json.loads(body); self.assertEqual((st, head["Content-Type"]), (200, "application/json; charset=utf-8")); self.assertIn(f"cat={d['key']}&", h); self.assertTrue(d["top"] and d["cites"])
        self.assertEqual(self.get("/clue/none.json")[0], 404); self.assertEqual(self.get("/clue/%3Cb%3E.json")[0], 404)

    def test_thin_data_still_reads(self):
        """새 주 자료에 빈 칸이 있어도 페이지가 열리고 말이 끊기지 않는다"""
        p = pages.Pages(market.Store())
        p.store.now = copy.deepcopy(p.store.now)
        key = market.CATEGORIES[0]
        c = p.store.now[key]
        c["brands"] = c["brands"][:1]
        c["brands"][0]["by"] = []
        q = c["questions"][0]
        q.update(brands=[], place=[], found=0)
        t = p.brand(c["brands"][0]["slug"])
        self.assertNotIn("측정. 입니다", t)
        self.assertNotIn("가장 자주 말한 이름은 .", p.question(q["slug"]))

    def test_names_only_abroad_go_to_that_land(self):
        S = market.load(); ko = {x["slug"] for k, c in S.items() if market.split(k)[0] == "ko" for x in c["brands"] + c["questions"]}; seen = 0
        for k, c in S.items():
            lang, key = market.split(k)
            if lang == "ko": continue  # noqa: E701
            for kind in ("brands", "questions"):
                for x in c[kind]:
                    if x["slug"] in ko: continue  # noqa: E701
                    st, h, _ = self.get(pages.url(kind, x["slug"])); seen += 1; self.assertEqual(st, 302)
                    here = self.html[h["Location"]][2]; self.assertRegex(h["Location"], r"^/market/[a-z-]+/(us|jp)$"); self.assertIn(pages.e(x.get("name") or x["text"]), here)
        self.assertGreater(seen, 10)

    def test_yesterdays_quota_does_not_block_today(self):
        real, key, quota = server.time.time, server.KEYS.key, dict(server.QUOTA); t0 = real()
        try:
            server.KEYS.key = "x"; server.QUOTA.clear()
            server.remember({"X-Quota-Remaining": "40", "X-Quota-Limit": "100", "X-Quota-Month-Remaining": "900", "X-Quota-Month-Limit": "1000"})
            self.assertFalse(server.spare())  # 오늘은 절반 넘게 썼다
            server.time.time = lambda: t0 + 86400
            self.assertTrue(server.spare())  # 한국 날짜가 바뀌면 어제 숫자로 막지 않는다
            server.remember({"X-Quota-Remaining": "30", "X-Quota-Limit": "100"}); self.assertFalse(server.spare())  # 새 날의 숫자는 다시 지킨다
        finally:
            server.time.time = real; server.KEYS.key = key; server.QUOTA.clear(); server.QUOTA.update(quota)

    def test_answer_survives_a_full_disk(self):
        import tempfile
        call, key, cache, budget = server.call, server.KEYS.key, server.CACHE, server.BUDGET
        with tempfile.NamedTemporaryFile() as f:
            try:
                server.KEYS.key, server.BUDGET, server.CACHE = "x", None, Path(f.name) / "no"  # 폴더를 만들 수 없는 곳
                server.call = lambda *a: (200, {"ok": 1})
                st, body = server.fetch("/runs", {"language": "ko"}); self.assertEqual((st, body["data"]), (200, {"ok": 1}))
            finally:
                server.call, server.KEYS.key, server.CACHE, server.BUDGET = call, key, cache, budget

    def test_empty_seats_are_counted_not_claimed(self):
        cats = [(k, c) for k in market.CATEGORIES if (c := market.load().get(k))]; x = market.empty(cats)
        every = [q for _, c in cats for q in c["questions"] if q["brands"] and q["brands"][0][3] >= market.ENOUGH]
        self.assertEqual(len(x["free"]) + len(x["held"]), len(every)); self.assertTrue(all(r["a"] * 2 < r["n"] and r["need"] == r["a"] + 1 for r in x["free"])); self.assertTrue(all(r["a"] * 2 >= r["n"] for r in x["held"]))
        self.assertEqual([r["q"]["volume"] for r in x["free"]], sorted((r["q"]["volume"] for r in x["free"]), reverse=True))
        self.assertAlmostEqual(market.tie([1, 2, 3, 4], [2, 4, 6, 8]), 1); self.assertAlmostEqual(market.tie([1, 2, 3, 4], [9, 7, 5, 1]), -1); self.assertIsNone(market.tie([1, 2], [3, 3])); self.assertEqual(market.order([5, 1, 5]), [2.5, 1, 2.5])
        self.assertIn(f"아직 주인 없는 질문 {len(x['free'])}개", self.html["/"][2])  # 첫 화면은 길만 놓고, 센 값은 제 페이지에 있다
        for u in ("/empty-seats",):
            t = self.html[u][2]; self.assertIn(f"순위 상관 {x['tie']:.2f}", t); self.assertIn("넓혀 말할 수는 없습니다", t)
            for r in x["free"][:4]:
                self.assertIn(f'답변 {r["n"]}번 중 1위 이름이 나온 것은 {r["a"]}번', t); self.assertIn(f'1위보다 1회 많으면 <b>{r["need"]}번</b>', t); self.assertNotIn("불리면 1위<", t)
        s = market.Store(); s.now = copy.deepcopy(s.base)  # 많이 찾는 질문마다 1위가 굳은 주라면 말도 뒤집혀야 한다
        for c in s.now.values():
            for q in c["questions"]:
                q["brands"][0][2] = max(1, min(q["brands"][0][3], round(q["volume"] / 226 * q["brands"][0][3])))
        t = pages.Pages(s).free(6); self.assertIn("함께 가는 편", t); self.assertNotIn("이미 늦은 건 아니었습니다", t)

    def test_category_leader_is_checked_question_by_question(self):
        cats = [(k, c) for k in market.CATEGORIES if (c := market.load().get(k))]; x = market.leaders(cats)
        self.assertEqual(len(x["rows"]), sum(len(c["questions"]) for _, c in cats))
        for r in x["rows"]:  # 저장본에서 다시 세어 본다
            c = dict(cats)[r["key"]]; lead = c["brands"][0]; self.assertEqual(r["lead"]["slug"], lead["slug"])
            self.assertEqual([r["said"], r["asked"]], next(t[1:3] for t in r["q"]["top"] if t[0] == lead["slug"]))
            self.assertEqual((r["a"], r["n"]), max((b[2], b[3]) for b in r["q"]["brands"])); self.assertFalse(r["other"] and market.kin(r["name"], lead["name"])); self.assertFalse(r["gone"] and (r["said"] or r["like"]))
        head = f'질문 {len(x["rows"])}개 중 {len(x["other"])}개에서 상대를 잘못 봅니다'
        self.assertIn('/market#leaders"', self.html["/"][2])
        for u in ("/market",):
            t = self.html[u][2]; self.assertIn(head, t); self.assertIn("넓혀 말할 수 없고", t); self.assertIn("GenRank.com", t)
        self.assertEqual(self.html["/market"][2].split('id="leaders"')[1].split("</table>")[0].count('data-act="askpick"'), len(x["rows"]))
        s = market.Store(); s.now = copy.deepcopy(s.base)  # 분야 1위가 질문에서도 1위인 주라면 이 말을 하지 않는다
        for c in s.now.values():
            for q in c["questions"]:
                q["brands"][0][:2] = [c["brands"][0]["slug"], c["brands"][0]["name"]]
        self.assertEqual(pages.Pages(s).lead(3), "")

    def test_conditions_are_counted_from_answers(self):
        slug = "home-lighting-best-mood-light"; say = lambda m, t, *names: {"model_id": m, "response_text": t, "entities": [{"name": x} for x in names]}  # noqa: E731
        L = [say("a", "밝기 조절이 됩니다 https://x.kr/터치", "이케아 파도"), say("b", "무선, 3단계 밝기 조절", "IKEA 스탠드", "루메나"), say("c", "무선이고 밝기 5단계", "요펜스"), say("d", "전구색 무선, 밝기 조절", "헤이홈"), say("e", "", "빈 답")]
        x = market.needs(slug, L, "2026-12-27"); said = dict(x["said"]); self.assertEqual((x["asked"], x["names"]), (4, [4, 3, 2])); self.assertEqual((said["밝기 조절"], said["무선 충전식"], said["따뜻한 빛"], said["터치로 켜기"]), (4, 3, 1, 0))
        self.assertNotIn("전구색 무선", json.dumps(x, ensure_ascii=False)); self.assertIsNone(market.needs("없는-질문", L, "2026-12-27")); self.assertIsNone(market.needs(slug, [], "2026-12-27")); self.assertIsNone(market.needs(slug, None, None)); self.assertIsNone(market.needs(slug, [L[0], L[0]], "2026-12-27"))
        self.assertEqual([w[:2] for w in market.wants({"slug": slug, "needs": x})], [["밝기 조절", 4], ["무선 충전식", 3]]); self.assertEqual(market.wants({"slug": slug}), []); self.assertEqual(market.wants({"slug": slug, "needs": {**x, "asked": 3}}), [])
        for k, v in market.WORDS.items():  # 이름이 겹치지 않고, 물을 말이 모두 질문이어야 글에 넣을 수 있다
            self.assertEqual(len({t for t, _, _ in v}), len(v), k); self.assertTrue(all(re.compile(rx) and ("?" in ask) for _, rx, ask in v), k)

    def test_condition_pages_say_only_what_was_counted(self):
        cats = [(k, c) for k in market.CATEGORIES if (c := market.load().get(k))]; x = market.agree(cats); rows = x["rows"]
        self.assertEqual(len(x["same_need"]), sum(max(n for _, n in r["x"]["said"]) == r["x"]["asked"] for r in rows)); self.assertEqual(len(x["same_name"]), sum(r["x"]["names"][2] == r["x"]["asked"] for r in rows))
        for u in ("/supplier-questions", "/market"):
            t = self.html[u][2]; self.assertIn(f'질문은 {len(rows)}개 중 {len(x["same_name"])}개였지만', t); self.assertIn(f'조건이 있는 질문은 {len(x["same_need"])}개였습니다', t)
            for w in ("더 팔린다는 뜻은 아니며", "넓혀 말할 수 없습니다", "GenRank.com", "낱말은 Launch Lab이", "겹치기 쉽습니다"):
                self.assertIn(w, t)
        self.assertEqual(self.html["/supplier-questions"][2].count('data-act="askpick"'), sum(bool(r["wants"]) for r in rows)); self.assertEqual(pages.Pages().route("/supplier-questions/")[0], 301)
        s = market.Store(); s.now = copy.deepcopy(s.base)  # 이름에도 모인 주라면 "갈렸다"고 말하지 않고, 센 것이 없으면 아무 말도 하지 않는다
        for c in s.now.values():
            for q in c["questions"]:
                if q.get("needs"):
                    q["needs"]["names"][2] = q["needs"]["asked"]
        self.assertNotIn("이름에는 갈리고", pages.Pages(s).common())
        for c in s.now.values():
            for q in c["questions"]:
                q.pop("needs", None)
        P = pages.Pages(s); self.assertEqual(P.common(), ""); self.assertIsNone(P.supplier()); self.assertEqual(P.route("/supplier-questions")[0], 404); self.assertNotIn('"nn"', json.dumps(market.seats(P.cats()))); self.assertEqual(P.route("/market")[0], 200)

    def test_folded_lists_never_say_zero(self):
        """측정값이 없거나 모자라면 '물건 0개' 같은 빈 목록을 그리지 않는다"""
        full = [(k, c) for k in market.CATEGORIES if (c := market.load().get(k))]
        for cats in ([], full[:1], [(k, {**c, "questions": []}) for k, c in full]):
            p = pages.Pages.__new__(pages.Pages); p.links = ""; p.cats = lambda cats=cats: cats
            t = p.spot()
            self.assertNotRegex(re.sub(r"<[^>]+>", "", t), r"(?<!\d)0개")
            self.assertEqual(t.count("<details"), t.count("</details>"))
            self.assertNotRegex(t, r"</summary>\s*</details>")
            self.assertIn("분야 1개" if len(cats) == 1 else "분야 8개" if cats else "", t)
        self.assertEqual(len(full), 8)

    def test_folds_can_always_be_closed_again(self):
        """접는 묶음의 제목 줄은 처음부터 펼쳐 두는 폭에서만 숨긴다. 그보다 좁은데 숨기면 한 번 펼친 뒤 다시 접을 수 없다"""
        web = Path(pages.__file__).resolve().parent.parent / "web"
        js = (web / "js/sheet.js").read_text("utf8") + (web / "js/post.js").read_text("utf8"); css = (web / "css/app.css").read_text("utf8")
        opens = dict(re.findall(r'data-keep="(hopen|mats)" \$\{st\.\w+ \?\? innerWidth > (\d+)', js))
        self.assertEqual(int(re.search(r"min-width:(\d+)px\)\{\.fh\[open\]>summary\{display:none", css)[1]), int(opens["hopen"]) + 1)
        self.assertEqual(int(re.search(r"min-width:(\d+)px\)\{\.fold1\[open\]:not\(\.fh\)>summary\{display:none", css)[1]), int(opens["mats"]) + 1)

    def test_front_lists_every_own_address(self):
        """첫 화면의 HTML에 분야와 질문마다 제 페이지로 가는 링크가 있고, 화면이 세는 수는 서버와 같다"""
        h = self.html["/"][2]
        idx = h.split('class="idx"')[1].split("</ul>")[0]
        cats = [(k, c) for k in market.CATEGORIES if (c := market.load().get(k))]
        self.assertEqual(len(re.findall(r'href="[^"]*/market/', idx)), len(cats))
        self.assertEqual(len(re.findall(r'href="[^"]*/questions/', idx)), sum(len(c["questions"]) for _, c in cats)); self.assertEqual(len(re.findall(r'href="[^"]*/brands/', idx)), len(cats))
        x = market.agree(cats)
        self.assertIn(f"{len(x['rows'])}개 중 {len(x['same_name'])}개", h)
        self.assertIn(f"{len(x['rows'])}개 중 {len(x['same_need'])}개", h)
        self.assertIn(f"{x['names']}가지 가운데 <b>{x['alone']}가지({x['alone'] / x['names'] * 100:.0f}%)</b>", h)

    def test_front_opens_with_the_reply_scenes(self):
        """스크립트가 돌기 전의 첫 HTML에도 세 장면이 순서대로 있고, 장면의 수량이 계산서와 같다"""
        h = self.html["/"][2]
        at = [h.index(x) for x in ("내일 첫 재고,<br>몇 개 주문할까?", "첫 발주를 앞둔 1인 판매자가", 'class="pile"', "가방 100개를 주문하면", "석 달 뒤 창고에", 'data-act="pour"', "혼자도 됩니다.", "주에 잰 것", "일요일마다 새로 잽니다.", "밤 11:40", "사장님, 내일 첫 물건 몇 개 보낼까요?", 'id="orderform"', 'data-act="waitup"', "석 달 검색", "공장에 먼저 물을 것", 'data-act="room"', "아직 보내지 마.", "가지만 확인할게요", 'id="fact"')]
        self.assertEqual(at, sorted(at))
        best = re.search(r'data-act="agree" data-id="(\d+)">\d+개로 바꿔서 답장하기', h)[1]
        self.assertIn(f">{best}개요.</h2>", h)
        self.assertIn("첫 발주를 앞둔 1인 판매자가 주문 전에 살 사람을 세는 곳입니다", h)

    def test_front_is_short_and_carries_its_first_style(self):
        """첫 HTML은 눌러야 나오는 것까지 담지 않고, 첫 화면의 바탕색과 글씨와 휴대폰 배치는 꾸밈 파일보다 먼저 들어 있다"""
        h = self.html["/"][2]; body = text(h[h.index("<main"):h.index("</main>")])
        self.assertLess(len(body), 4300); self.assertNotIn('id="slip"', h)
        css = re.search(r"(?s)<style>(.*?)</style>", h)[1]; self.assertLess(h.index("<style>"), h.index("css/app.css"))
        for x in (":root{--night:", ".cta{", "@media(max-width:700px){"): self.assertIn(x, css)
        self.assertEqual(css.count("{"), css.count("}")); self.assertLess(len(css), 6000); self.assertEqual([u for u in self.urls if u not in ("/", "/test", "/simulation") and "<style>" in self.html[u][2]], [])

    def test_first_html_has_no_build_date(self):
        """첫 HTML에 만든 날이 박히지 않는다. 박히면 다음 날 prerender --check 가 어긋나고, 스크립트가 없는 방문자는 지난 날짜를 본다"""
        t = text(json.loads((ROOT / "shared/screens.json").read_text("utf8"))["home"])
        self.assertIn("일요일마다 새로 잽니다.", t); self.assertIn("한 달 뒤", t); self.assertNotRegex(t, r"월에서 보냄|\d일 일요일")

    def test_readme_opens_with_two_phones_and_real_code(self):
        """README는 두 폰을 잇는 장면으로 시작하고, 적어 둔 코드는 정말 있는 줄이다. 게임은 뒤에 나온다"""
        r = (ROOT / "README.md").read_text("utf8"); self.assertTrue(r.split("\n\n")[1].startswith("**안 팔릴 재고 80개를 친구 폰에 쏟으면")); self.assertNotRegex(r[:r.index("## 쓴 AI 도구")][:len(r) // 2], "창업가 유형|CEO 재질")
        at = [r.index("## " + x) for x in ("찾은 사실 자세히", "실행 방법", "쓴 GenRank.com API", "물건, 분야", "빈 결과", "두 폰 사이", "첫 화면 규칙")]; self.assertEqual(at, sorted(at)); self.assertLess(at[4], 5000)  # 오류 안내가 디자인 설명보다 앞에, 늦지 않게 나온다
        for kind, f in (("js", "web/js/pour.js"), ("python", "server/pour.py")):
            src = (ROOT / f).read_text("utf8"); block = next(b for b in re.findall(rf"(?s)```{kind}\n(.*?)```", r) if f in b)
            for line in block.strip().split("\n")[1:]: self.assertIn(line, src)

    def test_readme_shows_the_real_phone_style(self):
        """README에 적은 휴대폰 CSS는 지금 쓰는 home.css에 있는 것만 적는다"""
        css = re.sub(r"\s", "", (ROOT / "web/css/home.css").read_text("utf8")); block = re.sub(r"(?s)/\*.*?\*/", "", re.search(r"(?s)```css\n(.*?)```", (ROOT / "README.md").read_text("utf8"))[1])
        for m in re.findall(r"@media[^{]+", block): self.assertIn(re.sub(r"\s", "", m), css)
        rules = re.findall(r"(?m)^  ([^{]+)\{([^}]+)\}", block); self.assertGreaterEqual(len(rules), 4)
        for sel, body in rules: self.assertTrue(any(all(d in x for d in re.sub(r"\s", "", body).split(";")) for x in re.findall(re.escape(re.sub(r"\s", "", sel)) + r"\{([^}]*)\}", css)), (sel, body))

    def test_home_style_keeps_its_own_rules(self):
        """web/css/home.css 첫머리에 적은 규칙을 스스로 지킨다: 그림자와 둥근 모서리 없음, 본문 글씨 세 크기, 픽셀 글꼴 세 크기, 색 채운 단추 하나"""
        css = (Path(pages.__file__).resolve().parent.parent / "web/css/home.css").read_text("utf8")
        self.assertEqual(set(re.findall(r"box-shadow:([^;}]+)", css)), {"none"})
        self.assertNotRegex(css, r"border-radius|gradient")
        self.assertIn("--s:13px;--m:16px;--l:20px", css); body, pix = {"var(--s)", "var(--m)", "var(--l)", "20px"}, {"24px", "36px", "48px"}
        self.assertLessEqual({x.replace("!important", "") for x in re.findall(r"font-size:([^;}]+)", css)}, body | pix)
        for rule in re.findall(r"[^{}]*\{[^{}]*font-family:var\(--pix\)[^{}]*\}", css): self.assertIn(re.search(r"font-size:([^;}]+)", rule)[1], pix, rule)
        h = self.html["/"][2]
        for part in (h[h.index('class="n1"'):h.index('id="wait"')], h[h.index('id="wait"'):h.index('id="said"')], h[h.index('id="said"'):h.index('id="fact"')]):
            self.assertEqual(part.count('class="cta'), 1)

    def asked_again(self, **over):
        """AI 둘에게 4주 물은 응답. a는 가(4번), 나(1번), 다(2번)를, b는 3주만 물어서 세지 않는다"""
        cell = lambda i, m, n, of=4: {"entity_id": i, "model_id": m, "mentions": n, "trials": of}  # noqa: E731
        return {"week_start": "2026-12-27", "entities": [{"id": i, "name": n, "slug": f"s{i}"} for i, n in ((1, "가나 무드등"), (2, "다라 스탠드"), (3, "마바 조명"), (4, "가나"))],
                "responses": [{"model_id": "a", "status": "ok", "entities": [{"id": 1, "rank": 2}, {"id": 2, "rank": 1}, {"id": 3, "rank": 3}, {"id": 1, "rank": 5}]}, {"model_id": "b", "status": "ok", "entities": [{"id": 1, "rank": 1}]}],
                "cells_4w": {"to_week": "2026-12-27", "from_week": "2026-12-06", "cells": [cell(1, "a", 4), cell(2, "a", 1), cell(3, "a", 2), cell(4, "a", 2), cell(1, "b", 1, 3)]}, **over}

    def test_repeat_is_counted_for_each_ai(self):
        x = market.again(self.asked_again()); self.assertEqual((x["seen"], x["by"], x["week"]), ([1, 1, 0, 1], {"a": [3, 1, 1]}, "2026-12-27")); self.assertEqual((x["new"], x["stay"]), ([["다라 스탠드", "s2", "a"]], [["가나 무드등", "s1", "a"]]))
        r = self.asked_again(); r["entities"][1]["name"] = "가나 스탠드"  # 이름이 비슷하면 가장 넉넉하게 센 쪽에서만 전에도 부른 것이 된다
        y = market.again(r); self.assertEqual((y["seen"][0], y["kin"][0]), (1, 0)); self.assertEqual(sum(y["seen"]), sum(y["kin"]))
        for bad in ({"week_start": "2026-12-20"}, {"cells_4w": None}, {"responses": None}, {"responses": []}, {"entities": None}, {"responses": [None]}, {"cells_4w": {"to_week": "2026-12-27", "cells": []}}):
            self.assertIsNone(market.again(self.asked_again(**bad)), bad)
        self.assertIsNone(market.again({}))

    def test_ask_again_page_says_only_what_was_counted(self):
        cats = [(k, c) for k in market.CATEGORIES if (c := market.load().get(k))]; x = market.turnover(cats); qs = [q["again"] for _, c in cats for q in c["questions"] if q.get("again")]
        self.assertEqual((x["n"], x["new"], x["stay"]), tuple(sum(f(q["seen"]) for q in qs) for f in (sum, lambda s: s[0], lambda s: s[3]))); self.assertEqual(sum(v[1] for v in x["ai"]), x["n"]); self.assertEqual(sum(v[2] for v in x["ai"]), x["new"]); self.assertLessEqual(x["kin"], x["new"])
        t = self.html["/ask-again"][2]; self.assertEqual(t.count("이 물건 계산하기"), len(x["rows"])); self.assertIn("/og-again.png", t); self.assertTrue(all(f'www.genrank.com/ko-kr/q/{r["q"]["slug"]}"' in t for r in x["rows"]))
        for w in (f"{x['n']:,}번 중 <b>{x['new']:,}번({x['new'] / x['n'] * 100:.0f}%)</b>", f"<b>{x['stay']:,}번(", f"<b>{x['kin']:,}번(", "안 팔린다는 뜻은 아닙니다", "넓혀 말할 수 없습니다", "GenRank.com", "Launch Lab이 계산했습니다"):
            self.assertIn(w, t)
        for u in ("/", "/market", "/questions/home-lighting-best-mood-light"):
            self.assertIn('/ask-again"', self.html[u][2], u)
        self.assertEqual(pages.Pages().route("/ask-again/")[0], 301); self.assertEqual(pages.Pages().route("/ask-again/x")[0], 404)
        s = market.Store(); s.now = copy.deepcopy(s.base); all_q = [q for c in s.now.values() for q in c["questions"] if q.get("again")]
        for q in all_q:  # 늘 같은 이름만 부른 주라면 제목이 뒤집혀야 한다
            n = sum(q["again"]["seen"]); q["again"].update(seen=[0, 0, 0, n], kin=[0, 0, 0, n], new=[], by={m: [v[0], 0, v[0]] for m, v in q["again"]["by"].items()})
        h = pages.Pages(s).route("/ask-again")[2]; self.assertNotIn("절반", one(r"<h1[^>]*>(.*?)</h1>", h)); self.assertIn("10개 중 0개는", h)
        for q in all_q[9:]:
            q["again"] = None
        P = pages.Pages(s); self.assertIsNone(market.turnover(P.cats())); self.assertEqual(P.route("/ask-again")[0], 404); self.assertNotIn("/ask-again", [u for u, _ in P.all()]); self.assertNotIn("/ask-again", P.route("/market")[2]); self.assertNotIn("/ask-again", P.route("/questions/" + all_q[0]["slug"])[2])
        for q in all_q:
            q.pop("again", None)
        self.assertNotIn('"re"', json.dumps(market.seats(P.cats()))); self.assertEqual({P.route(u)[0] for u in ("/", "/market", "/questions/" + all_q[0]["slug"])}, {200})

    def test_odd_answers_do_not_stop_the_weekly_read(self):
        slug = "home-lighting-best-mood-light"; one = {"model_id": "a", "status": "ok", "response_text": "밝기 조절", "entities": [{"name": "가나"}]}  # noqa: E702
        odd = [{**one, "entities": [{"slug": "x"}, {"name": None}, {"name": ""}, None, {"name": "가나"}, {"name": "다라"}]}, {**one, "model_id": "b", "status": "error"}, {**one, "model_id": None}, {**one, "model_id": "c", "response_text": ["밝기"]}, None, {**one, "model_id": "d", "entities": None}]
        x = market.needs(slug, odd, "2026-12-27"); self.assertEqual((x["asked"], x["names"], dict(x["said"])["밝기 조절"]), (2, [2, 2, 1], 2)); self.assertIsNone(market.needs(slug, {"a": 1}, "2026-12-27"))

    def test_one_silent_ai_does_not_break_links(self):
        s = market.Store(); s.now = copy.deepcopy(s.base); P = pages.Pages(s)
        def look():
            in_map = "/supplier-questions" in [u for u, _ in P.all()]; linked = '"nn"' in json.dumps(market.seats(P.cats())) or any("/supplier-questions" in P.route(u)[2] for u in ("/market", "/questions/home-lighting-best-mood-light")); return P.route("/supplier-questions")[0], in_map, linked  # noqa: E702
        for c in s.now.values():
            for q in c["questions"]:
                if q.get("needs"):
                    q["needs"]["asked"] = 5; q["needs"]["said"] = [[t, min(n, 5)] for t, n in q["needs"]["said"]]; q["needs"]["names"][2] = min(5, q["needs"]["names"][2])  # noqa: E702
        self.assertEqual(look(), (200, True, True)); self.assertNotIn("여섯 곳이 모두", P.route("/supplier-questions")[2])
        kept = 0
        for c in s.now.values():  # 센 질문이 셋뿐이어도 페이지는 열리고, 견준 말은 하지 않는다
            for q in c["questions"]:
                kept += bool(q.get("needs"))
                if kept > 3:
                    q.pop("needs", None)
        self.assertEqual(look(), (200, True, True)); self.assertNotIn("이름에는 갈리고", P.route("/supplier-questions")[2]); self.assertEqual(P.common(), "")
        for c in s.now.values():
            for q in c["questions"]:
                q.pop("needs", None)
        self.assertEqual(look(), (404, False, False))

    def test_order_sheet_reads_what_was_measured(self):
        for u in ("/", "/simulation"):
            d = json.loads(re.search(r'<script type="application/json" id="seats">(.*?)</script>', self.html[u][2], re.S)[1]); self.assertEqual(len(d), 8)
            for x in d:
                c = market.load()[x["key"]]; self.assertAlmostEqual(x["hard"], market.difficulty(c), 3); self.assertEqual(x["field"], [[b["name"], b["mentions"], b["trials"]] for b in c["brands"]]); self.assertEqual([(q["slug"], q["volume"], q["week"]) for q in x["asks"]], [(q["slug"], q["volume"], q["week"]) for q in c["questions"]])
        asks = {q["slug"] for x in d for q in x["asks"]}; self.assertLessEqual(set(re.findall(r'data-act="askpick" data-id="([^"]+)"', self.html["/"][2])), asks)

    def test_calendar_file_is_next_sunday(self):
        at = datetime.datetime(2026, 12, 28, 21, 0, tzinfo=market.KST); t = pages.Pages().ics(at); self.assertIn("DTSTART:20270103T010000Z", t); self.assertIn("DTSTAMP:20261228T120000Z", t)
        self.assertTrue(all(len(x.encode()) <= 200 for x in t.split("\r\n"))); self.assertIn("DTSTART:20270110", pages.Pages().ics(at.replace(year=2027, month=1, day=3))); self.assertEqual(pages.Pages().route("/sunday.ics")[1], "text/calendar; charset=utf-8")

    def test_reminder_carries_only_a_date(self):
        at = datetime.datetime(2026, 12, 29, 9, 0, tzinfo=market.KST); P = pages.Pages(); t = P.again("2027-01-29", at); self.assertIn("DTSTART:20270129T010000Z", t); self.assertTrue(all(len(x.encode()) <= 200 for x in t.split("\r\n")))
        self.assertTrue(P.again("2026-12-29", at)); self.assertTrue(P.again("2028-02-29", at))
        for bad in ("", "2026-12-28", "2027-02-29", "2027-1-9", "2040-01-01", "2027-01-29\r\nX:1", "2027-01-29\n", "٢٠٢٧-01-29", "99999-01-01"): self.assertIsNone(P.again(bad, at), bad)

    def test_sent_letter_opens_on_the_front_page(self):
        code, kind, t = pages.Pages().route("/letter"); self.assertEqual((code, kind), (200, "text/html; charset=utf-8")); self.assertEqual(t.count('id="spot"'), 1); self.assertEqual(t.count('id="seats"'), 1); self.assertNotIn('id="spot" hidden', t); self.assertIn("og-letter.png", t); self.assertTrue((ROOT / "web/og-letter.png").exists())
        self.assertEqual(re.findall(r'<link rel="canonical" href="([^"]+)"', t), [pages.SITE + "/"]); self.assertNotIn("/letter<", pages.Pages().sitemap()); self.assertEqual(t.count("<h1"), 1)

    def test_page_trouble_is_announced_before_the_app_loads(self):
        self.assertNotIn("addEventListener('load'", (ROOT / "web/js/boot.js").read_text("utf8")); self.assertIn("textContent === SLOW) b.remove()", (ROOT / "web/js/boot.js").read_text("utf8"))  # 준비가 끝나면 안내가 사라진다. 그리고 파일 하나가 오다 멈추면 load 가 오지 않아 안내도 못 나온다
        for u in ("/", "/letter", "/test", "/simulation"): t = pages.Pages().route(u)[2]; self.assertLess(t.index('src="js/boot.js"'), t.index('type="module" src="js/main.js"'))

    def test_last_week_is_kept_and_compared_only_when_measured(self):
        key = "products-home-lighting"; old = json.loads(json.dumps(market.load()[key])); [q.pop("was", None) for q in old["questions"]]; new = json.loads(json.dumps(old)); week = (datetime.date.fromisoformat(old["questions"][0]["week"]) + datetime.timedelta(7)).isoformat()  # 저장본에 새 주가 들어와도 그대로 돈다
        for q in new["questions"]: q["week"] = week
        gone, changed = old["questions"][0]["slug"], new["questions"][1]; old["questions"] = old["questions"][1:]; changed["brands"] = [["x-1", "새 이름", 20, 24], *changed["brands"]]
        got = {q["slug"]: q for q in market.since(new, old)["questions"]}; self.assertNotIn("was", got[gone]); self.assertEqual(got[changed["slug"]]["was"], {"week": old["questions"][0]["week"], "top": old["questions"][0]["brands"][:3]})
        again = market.since(json.loads(json.dumps({**new, "questions": [{k: v for k, v in q.items() if k != "was"} for q in new["questions"]]})), new); self.assertEqual({q["slug"]: q.get("was") for q in again["questions"]}, {s: q.get("was") for s, q in got.items()})  # 같은 주를 다시 읽어도 잃지 않는다
        x = market.seats([(key, new)])[0]; self.assertEqual([q["was"][0] for q in x["asks"] if "was" in q], [q["week"] for q in old["questions"] if q["brands"]]); self.assertFalse(any("was" in q for q in market.seats([(key, {**new, "questions": [{k: v for k, v in q.items() if k != "was"} for q in new["questions"]]})])[0]["asks"])); self.assertEqual(market.since({"questions": [dict(changed)]}, None)["questions"][0]["slug"], changed["slug"])
        c = market.load()[key]; m = market.changes(c); self.assertEqual(market.seats([(key, c)])[0]["shift"], [m["moved"], len(m["top"]), m["before"]]); self.assertNotIn("shift", market.seats([(key, {**c, "week": (datetime.date.fromisoformat(c["week"]) + datetime.timedelta(7)).isoformat()})])[0]); self.assertNotIn("shift", market.seats([(key, {**c, "moves": None})])[0])

    def test_long_menu_uses_short_names_between_phone_and_desktop(self):
        """게임을 시작해 메뉴가 늘면 701~880px에서 넘쳐 스크롤 막대가 생겼다"""
        css = (ROOT / "web/css/app.css").read_text("utf8"); self.assertIn("@media(min-width:701px) and (max-width:880px){.bar:has(.menu1) nav:has(>:nth-child(4)) .lg{display:none}", css)
        self.assertIn('class="menu1"', (ROOT / "web/js/screens.js").read_text("utf8"))

    def test_saved_names_are_not_shared_by_two_uses(self):
        """화면 상태(st)의 이름 하나를 두 곳에서 다른 뜻으로 쓰면 한쪽이 다른 쪽을 지운다"""
        js = {f.name: f.read_text("utf8") for f in (ROOT / "web/js").glob("*.js")}; main = js["main.js"]
        self.assertEqual(re.findall(r"\bst\.last = ([^;]+);", main), ["V.mark(st)"])  # 지난번에 본 물건은 첫 화면만 적는다
        self.assertNotRegex(js["reset.js"], r"\blast:")
        acts = set(re.findall(r"st\.(\w+) = !st\.\1", main))
        self.assertFalse(acts & {k for t in js.values() for k in re.findall(r'data-keep="(\w+)"', t)})  # 단추로 여닫는 칸과 접는 칸
        self.assertIn("order: st.fix ? st.mineOrder : st.order", main)  # 시연 모드가 내 계산서를 덮지 않는다

    def test_no_key_and_small_part_of_index(self):
        t = (ROOT / "shared/market.json").read_text("utf8"); self.assertNotIn("grk_", t); self.assertNotIn("response_text", t)
        d = json.loads(t); self.assertLessEqual(len(d), 10); self.assertLessEqual(max(len(c["brands"]) for c in d.values()), 10)


if __name__ == "__main__":
    unittest.main()

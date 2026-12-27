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
            L = re.findall(r'<i style="width:([\d.]+)%"></i></span><span class="n">(.*?)</span>', h) + [(w, n) for n, w in re.findall(r'<b>(\d+/\d+) <i>[\d.]+%</i></b></div><div class="meter[^"]*"><i style="width:([\d.]+)%">', h)]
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
        for u in ("/", "/market", *[x for x in self.urls if x.startswith("/market/") and x.count("/") == 2]):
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

    def test_no_key_and_small_part_of_index(self):
        t = (ROOT / "shared/market.json").read_text("utf8"); self.assertNotIn("grk_", t); self.assertNotIn("response_text", t)
        d = json.loads(t); self.assertLessEqual(len(d), 10); self.assertLessEqual(max(len(c["brands"]) for c in d.values()), 10)


if __name__ == "__main__":
    unittest.main()

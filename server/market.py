"""공개 페이지에 쓰는 젠랭크 자료. 받은 응답에서 필요한 숫자만 골라 shared/market.json 에 보관한다.

젠랭크 약관 3조에 맞춰 지수 전체를 옮기지 않는다. 게임이 겨루는 분야 여덟 개에서 상위 브랜드 10개와 질문 3개만 싣고,
나머지는 젠랭크 페이지로 보낸다. 점수와 순위는 받은 그대로 쓰고, 우리가 계산한 값은 화면에 따로 적는다.
"""
import datetime, json, re, threading, time
from pathlib import Path

FILE = Path(__file__).resolve().parent.parent / "shared/market.json"
CATEGORIES = [
    "products-home-decor", "products-home-lighting", "products-beauty-fragrance", "products-beauty-bath",
    "products-food-snacks", "products-fashion-bags", "products-office-notebooks", "products-pets-toys",
]
# 북미와 일본은 게임이 진출 시장으로 쓰는 나라다. "언어:분야" 로 적는다. 이 두 지수는 한 달에 한 번 잰다
ABROAD = ["en:products-home-decor", "ja:products-home-decor"]
TOP, ASKED = 10, 3
NEEDS = json.loads((FILE.parent / "needs.json").read_text("utf8"))
WORDS, CHECKED = NEEDS["words"], NEEDS.get("checked")  # 질문마다 [조건, 찾는 말, 공급처에 물을 말]
KST = datetime.timezone(datetime.timedelta(hours=9))


def split(key):
    lang, _, name = key.rpartition(":")
    return lang or "ko", name


def slug_of(key):
    return key.split("-", 1)[1]  # products-home-decor -> home-decor


def this_week(now=None):
    """젠랭크의 한 주는 일요일 0시(한국 시간)에 시작한다."""
    d = (now or datetime.datetime.now(KST)).astimezone(KST).date()
    return (d - datetime.timedelta(days=(d.weekday() + 1) % 7)).isoformat()


def stale(cat):
    if not cat:
        return True
    late = 35 if cat.get("lang", "ko") != "ko" else 0  # 월간 지수는 한 달이 지나야 새 값이 있다
    return (datetime.date.fromisoformat(cat["week"]) + datetime.timedelta(days=late)).isoformat() < this_week()


def load():
    try:
        return json.loads(FILE.read_text("utf8"))
    except (OSError, ValueError):
        return {}


def save(store):
    tmp = FILE.with_suffix(".tmp")
    tmp.write_text(json.dumps({k: store[k] for k in CATEGORIES + ABROAD if k in store}, ensure_ascii=False, indent=1) + "\n", "utf8")
    tmp.replace(FILE)


def total(cells):
    return sum(c["mentions"] for c in cells), sum(c["trials"] for c in cells)


def volume(q):
    return sum(int((q.get("signals") or {}).get(k) or 0) for k in ("naver_pc", "naver_mobile", "google"))


def ranks(key, read):
    lang, key = split(key)
    return read(f"/categories/{key}/rankings", {"language": lang, "limit": "50"})


def moves(r):
    """순위 응답에서 지난 측정과 견준 상위 10위. 젠랭크가 함께 주는 previous_rank 만 쓰고, 지난 순위가 없으면 만들지 않는다."""
    rows, before = [x for x in r.get("rankings", []) if x.get("rank")], r.get("previous_week")
    if not before or before >= r["week_start"] or not any(x.get("previous_rank") for x in rows):
        return None
    seat = lambda x: [x["slug"], x["name"], x["rank"], x.get("previous_rank")]  # noqa: E731
    return {"week": r["week_start"], "before": before, "top": [seat(x) for x in rows if x["rank"] <= TOP], "out": [seat(x) for x in rows if x["rank"] > TOP and (x.get("previous_rank") or 99) <= TOP]}


def collect(key, read, known=""):
    """한 분야를 읽는다. read(path, query) 는 젠랭크 응답 본문을 돌려준다. 요청은 4 + 질문 수.
    known(가진 자료의 주)보다 새 측정이 아직 없으면 요청 한 번으로 멈추고 None."""
    r = ranks(key, read)
    if known and r["week_start"] <= known:
        return None
    changed = moves(r)
    lang, key = split(key)
    m = read(f"/categories/{key}/matrix", {"language": lang, "limit": "50"})
    c = read(f"/categories/{key}/citations", {"language": lang, "limit": "20", "urls": "0"})
    qs = read(f"/categories/{key}/questions", {"language": lang, "limit": "100"})
    rows = [r for r in m["rows"] if r.get("rank") is not None]
    names = {s["model_id"]: s["name"] for s in m["surfaces"]}
    brands = [{
        "slug": r["slug"], "name": r["name"], "rank": r["rank"], "mentions": r["total"]["mentions"], "trials": r["total"]["trials"],
        "by": [[x["model_id"], x["mentions"], x["trials"]] for x in r["cells"]],
    } for r in rows[:TOP]]
    types = []
    for t in c.get("types", []):
        said, asked = sum(x["responses"] for x in t["by_model"]), sum(x["answers"] for x in t["by_model"])
        if said and asked:
            types.append([t["type"], said, asked])
    live = [q for q in qs["questions"] if q.get("status") != "retired"]
    picked = sorted(live, key=lambda q: (-volume(q), -((q.get("rank") or {}).get("score") or 0)))[:ASKED]
    questions, place = [], {r["slug"]: r["rank"] for r in rows}
    for q in picked:
        r = read(f"/questions/{q['slug']}/results", {"language": lang})
        who, cells = {e["id"]: e for e in r["entities"]}, {}
        for x in r["cells_4w"]["cells"]:
            cells.setdefault(x["entity_id"], []).append(x)
        found = [(who[i], *total(v)) for i, v in cells.items() if i in who]
        found = sorted((x for x in found if x[1]), key=lambda x: (-x[1], x[0]["name"]))
        # 답변에 한 번이라도 나온 이름은 모두 found 에 있다. 분야 상위권 이름이 여기 없으면 그 이름으로는 0번이다
        said, asked = {e["slug"]: a for e, a, _ in found}, max((b for _, _, b in found), default=0)
        questions.append({
            "slug": q["slug"], "text": q["text"], "volume": volume(q), "needs": needs(q["slug"], r.get("responses"), r.get("week_start")), "again": again(r), "week": r["cells_4w"]["to_week"], "from": r["cells_4w"]["from_week"],
            "found": len(found), "brands": [[e["slug"], e["name"], a, b] for e, a, b in found[:TOP]],
            "top": [[b["slug"], said.get(b["slug"], 0), asked, sum(e["slug"] != b["slug"] and kin(b["name"], e["name"]) for e, _, _ in found)] for b in brands], "place": [place.get(e["slug"]) for e, _, _ in found[:TOP]], "listed": len(rows),
        })
    top5 = rows[:5]
    every = sum(r["total"]["mentions"] for r in rows)
    new = {
        "name": m["category"]["name_ko"], "lang": lang, "from": m["window"]["from_week"], "week": m["window"]["to_week"], "read": int(time.time()),
        "surfaces": names, "brands": brands, "types": sorted(types, key=lambda t: -t[1] / t[2])[:6], "cite_week": c.get("week_start"),
        "moves": changed, "questions": questions, "asked": qs.get("total") or len(live),
        # 게임과 같은 난이도 식에 넣을 값 (web/js/genrank.js difficultyParts)
        "top5_rate": sum(r["total"]["mentions"] / r["total"]["trials"] for r in top5) / len(top5) if top5 else 0,
        "top5_share": sum(r["total"]["mentions"] for r in top5) / every if every else 0,
        "last": {"rank": rows[-1]["rank"], "mentions": rows[-1]["total"]["mentions"], "trials": rows[-1]["total"]["trials"]} if rows else None,
    }
    if changed and changed["week"] != new["week"]:  # 순위와 횟수의 주가 다르면 섞지 않는다. 다음에 순위만 다시 받는다
        del new["moves"]
    return new


# 같은 회사를 다른 글자로 적은 이름. "이케아는 0번"이라고 말하기 전에 "IKEA 의자"가 나왔는지 본다
SAME = [("이케아", "ikea"), ("루이스폴센", "louis poulsen"), ("조말론", "조 말론", "jo malone"), ("무인양품", "muji"), ("루이 비통", "루이비통", "louis vuitton"), ("샤넬", "chanel"), ("디올", "dior"),
        ("콩", "kong"), ("필립스", "philips"), ("딥티크", "diptyque"), ("바이레도", "byredo"), ("세타필", "cetaphil"), ("오리온", "orion"), ("헤이", "hay"), ("프라다", "prada"), ("셀린느", "celine")]


def kin(a, b):
    """두 이름이 같은 회사로 보이는가. 확실하지 않으면 같다고 본다: 발견을 놓치는 편이 틀린 말보다 낫다"""
    a, b = a.lower(), b.lower()
    first = re.split(r"[\s(\-/]+", a.strip())[0]
    if a in b or b in a or (len(first) > 1 and first in b):
        return True
    return any(any(x in a for x in g) and any(x in b for x in g) for g in SAME)


def needs(slug, answers, week):
    """AI 답변 원문에서 센 것: 이름은 몇 곳이 함께 불렀고, 조건은 몇 곳이 함께 말했나. 원문은 남기지 않는다. 낱말표에 없는 질문은 None

    names  [서로 다른 이름, AI 한 곳만 부른 이름, 가장 많이 겹친 이름을 부른 AI 수]. 같은 회사로 보이면 하나로 묶는다
    said   조건마다 그 말이 나온 답변 수. 좋다고 했는지 나쁘다고 했는지는 가리지 않는다
    """
    # 빠지거나 이상한 칸은 건너뛴다. 여기서 멈추면 그 분야의 주간 갱신이 통째로 멈춘다
    L = [r for r in (answers if isinstance(answers, list) else []) if isinstance(r, dict) and r.get("model_id") and r.get("status") in (None, "ok") and isinstance(r.get("response_text"), str) and r["response_text"].strip()]
    if slug not in WORDS or not L or not week or len({r["model_id"] for r in L}) < len(L):
        return None
    texts, who = [re.sub(r"https?://[^\s)\]]+", "", r["response_text"]) for r in L], {}
    for r in L:
        for x in r.get("entities") or []:
            name = x.get("name") if isinstance(x, dict) else None
            if isinstance(name, str) and name.strip():
                who.setdefault(name.strip(), set()).add(r["model_id"])
    groups = []
    for name, by in who.items():
        same = [g for g in groups if any(kin(name, x) or kin(x, name) for x in g[0])]
        groups = [g for g in groups if g not in same] + [([name] + [x for g in same for x in g[0]], by.union(*(g[1] for g in same)))]
    return {"week": week, "asked": len(L), "names": [len(groups), sum(len(g[1]) == 1 for g in groups), max((len(g[1]) for g in groups), default=0)],
            "said": [[t, sum(bool(re.search(rx, x)) for x in texts)] for t, rx, _ in WORDS[slug]]}


PAST = 3  # 이번 주 말고 견주는 지난 측정 수. 젠랭크는 같은 질문을 AI마다 한 주에 한 번 묻고 4주를 묶어 준다


def again(r):
    """AI가 이번 주에 부른 이름을, 그 AI가 같은 질문에 지난 3주 동안 몇 번 불렀나. 젠랭크 화면에는 합친 횟수와 이번 주 답변이 따로 있어
    이 둘을 이름마다 이어야 보인다. 4주를 다 묻지 못한 AI와 주가 어긋난 응답은 세지 않는다. 셀 것이 없으면 None

    seen  지난 3주에 [0번, 1번, 2번, 3번] 부른 이름의 수. 같은 이름도 AI마다 따로 센다
    kin   비슷해 보이는 이름을 모두 같은 것으로 쳐 가장 넉넉하게 다시 센 것 (표기가 갈려 처음으로 보인 것은 아닌지)
    by    AI마다 [이번 주에 부른 이름, 처음 부른 것, 3주 내내 부른 것]
    """
    try:
        four, live = r["cells_4w"], [x for x in r["responses"] if x.get("status") in (None, "ok")]
        if r["week_start"] != four["to_week"]:
            return None
        who, had = {e["id"]: e for e in r["entities"]}, {}
        for c in four["cells"]:
            if c["trials"] == PAST + 1 and c["mentions"] and c["entity_id"] in who:
                had.setdefault(c["model_id"], {})[c["entity_id"]] = c["mentions"]
        rows = []
        for x in live:
            mine, now = had.get(x["model_id"], {}), {}
            for e in sorted(x["entities"], key=lambda e: e.get("rank") or 99):
                now.setdefault(e["id"], len(now))
            for i, at in now.items():
                if i in mine:  # 이번 주에 한 번 나왔으므로 나머지가 지난 3주다
                    name = who[i]["name"]
                    like = sum(n for j, n in mine.items() if j == i or kin(name, who[j]["name"]) or kin(who[j]["name"], name))
                    rows.append((x["model_id"], who[i], at, mine[i] - 1, min(PAST, like - 1)))
    except (KeyError, TypeError, AttributeError):
        return None
    if not rows:
        return None
    count = lambda k: [sum(x[k] == n for x in rows) for n in range(PAST + 1)]  # noqa: E731

    def pick(n):  # 답변에서 먼저 부른 이름부터 셋. 같은 이름은 한 번만
        out = {}
        for m, e, *_ in sorted((x for x in rows if x[3] == n), key=lambda x: (x[2], x[0])):
            out.setdefault(e["id"], [e["name"], e["slug"], m])
        return list(out.values())[:PAST]

    by = {m: [len(L), sum(x[3] == 0 for x in L), sum(x[3] == PAST for x in L)] for m in {x[0]: 0 for x in rows} if (L := [x for x in rows if x[0] == m])}
    return {"week": r["week_start"], "seen": count(3), "kin": count(4), "stay": pick(PAST), "new": pick(0), "by": by}


def turnover(cats):
    """분야를 모두 합쳐: 이번 주에 부른 이름 가운데 지난 3주에 없던 것이 얼마나 되나. 질문이 열 개가 안 되면 말하지 않는다"""
    rows = [{"key": k, "cat": c["name"], "q": q, "x": q["again"], "n": sum(q["again"]["seen"]), "new": q["again"]["seen"][0], "stay": q["again"]["seen"][PAST]} for k, c in cats for q in c["questions"] if q.get("again")]
    if len(rows) < 10:
        return None
    ai, names = {}, {m: s for _, c in cats for m, s in c["surfaces"].items()}
    for r in rows:
        for m, v in r["x"]["by"].items():
            ai[m] = [a + b for a, b in zip(ai.get(m, [0, 0, 0]), v)]
    n = sum(r["n"] for r in rows)
    return {"rows": sorted(rows, key=lambda r: (-r["new"] / r["n"], -r["n"])), "n": n, "new": sum(r["new"] for r in rows), "stay": sum(r["stay"] for r in rows), "kin": sum(r["x"]["kin"][0] for r in rows), "week": max(r["x"]["week"] for r in rows),
            "ai": sorted(([names.get(m, m), *v] for m, v in ai.items()), key=lambda v: -v[2] / v[1])}


def wants(q, most=3):
    """공급처에 확인할 조건: 답변 셋 중 둘 이상이 함께 말한 것만, 많은 순서로. [조건, 나온 답변 수, 물을 말]"""
    x = q.get("needs")
    if not x or x["asked"] < 4 or not CHECKED:
        return []
    ask = {t: a for t, _, a in WORDS.get(q["slug"], [])}
    return [[t, n, ask[t]] for t, n in sorted(x["said"], key=lambda y: -y[1]) if t in ask and n * 3 >= x["asked"] * 2][:most]


def agree(cats):
    """AI들은 이름에 합의하는가, 조건에 합의하는가. 답한 AI가 넷이 안 되는 질문은 뺀다"""
    rows = [{"key": k, "cat": c["name"], "q": q, "x": q["needs"], "wants": wants(q, 9)} for k, c in cats for q in c["questions"] if q.get("needs") and q["needs"]["asked"] >= 4]
    every = [r for r in rows if max((n for _, n in r["x"]["said"]), default=0) == r["x"]["asked"]]
    return {"rows": sorted(rows, key=lambda r: -r["q"]["volume"]), "names": sum(r["x"]["names"][0] for r in rows), "alone": sum(r["x"]["names"][1] for r in rows),
            "same_name": [r for r in rows if r["x"]["names"][2] == r["x"]["asked"]], "same_need": every}


ENOUGH = 20  # 질문 하나에 답변이 이보다 적으면 차이를 발견이라고 부르지 않고 참고로만 보인다


def gap(cat):
    """같은 브랜드의 이름이 두 질문의 답변에 나온 비율 차이 가운데 가장 큰 것. 비교할 수 없으면 None

    측정 주와 답변 수가 같은 질문끼리만 견준다. 한쪽이 0번인데 같은 회사로 보이는 다른 이름이 있었다면 쓰지 않는다.
    누구나 아는 이름일수록 뜻밖이므로 분야 1~3위에서 먼저 찾고, 거기서 15%p를 넘는 것이 없을 때만 10위까지 본다.
    """
    pairs = []
    for b in cat["brands"]:
        seen = [(q, x) for q in cat["questions"] for x in q.get("top", []) if x[0] == b["slug"] and x[2]]
        for q, x in seen:
            for r, y in seen:
                if x[1] / x[2] > y[1] / y[2] and (q["week"], x[2]) == (r["week"], y[2]) and (y[1] or not y[3]):
                    pairs.append({"brand": b, "a": q, "b": r, "x": x[1], "y": y[1], "n": x[2], "diff": (x[1] - y[1]) / x[2] * 100})
    big = [p for p in pairs if p["brand"]["rank"] <= 3 and p["diff"] >= 15] or pairs
    return max(big, key=lambda p: (p["diff"], -p["brand"]["rank"]), default=None)


def finds(key, cat):
    """시장 탐정: 받은 숫자를 견주어 분야 순위표만 봐서는 모르는 사실을 고른다. 조건에 맞는 것이 없으면 만들지 않는다.

    gap    같은 브랜드인데 질문에 따라 추천 비율이 크게 다른 이름
    hidden 질문 하나에서는 가장 많이 불렸는데 분야 순위는 10위 밖인 이름
    even   상위 다섯 곳이 상위권 언급을 얼마나 차지하나
    """
    out, qs = [], [q for q in cat["questions"] if q.get("top") and q["brands"]]
    g = gap(cat)
    if g and g["n"] >= ENOUGH and g["diff"] >= 15:
        out.append({"kind": "gap", "key": key, "weight": g["diff"], **g})
    best = None
    for q in qs:
        (slug, name, a, n), at = q["brands"][0], q["place"][0]
        alone = len(q["brands"]) < 2 or a > q["brands"][1][2]
        if alone and a >= 5 and n >= ENOUGH and (at is None or at > TOP) and not any(kin(b["name"], name) or kin(name, b["name"]) for b in cat["brands"]):
            w = 60 * a / n + min(50, at or 51) / 4
            if not best or w > best["weight"]:
                best = {"kind": "hidden", "key": key, "q": q, "name": name, "slug": slug, "a": a, "n": n, "at": at, "weight": w}
    if best:
        out.append(best)
    if cat["last"] and cat["last"]["rank"] >= 30 and cat["brands"][0]["trials"] >= 4 * ENOUGH:
        out.append({"kind": "even", "key": key, "share": cat["top5_share"], "listed": cat["last"]["rank"], "weight": 5})
    return sorted(out, key=lambda x: -x["weight"])


def changes(cat):
    """이번 주 랭킹에 쓸 것: 오른 이름, 내린 이름, 10위 안에 새로 든 이름, 밖으로 나간 이름. 견줄 자료가 없으면 None"""
    m = cat.get("moves")
    if not m or not m["top"]:
        return None
    new = [x for x in m["top"] if not x[3] or x[3] > TOP]
    stay = [x for x in m["top"] if x not in new]
    up, down = [x for x in stay if x[2] < x[3]], [x for x in stay if x[2] > x[3]]
    return {**m, "new": new, "up": sorted(up, key=lambda x: x[2] - x[3]), "down": sorted(down, key=lambda x: x[3] - x[2]), "same": len(stay) - len(up) - len(down), "moved": len(up) + len(down) + len(new)}


def since(new, old):
    """질문마다 바로 앞 측정의 상위 이름을 달아 둔다(was). 새로 읽을 때 지난 값을 버리면 무엇이 바뀌었는지 말할 수 없다. 앞 측정이 없으면 만들지 않는다"""
    before = {q["slug"]: q for q in (old or {}).get("questions", [])}
    for q in new["questions"]:
        p = before.get(q["slug"])
        if p and p.get("brands") and p["week"] < q["week"]:
            q["was"] = {"week": p["week"], "top": p["brands"][:3]}
        elif p and p.get("was") and p["week"] == q["week"]:
            q["was"] = p["was"]
    return new


def difficulty(cat):
    return min(0.95, max(0.1, 0.1 + 0.6 * cat["top5_rate"] + 0.3 * cat["top5_share"]))


def seats(cats):
    """첫 주문 계산서(web/js/order.js)가 쓰는 값. 모두 받은 그대로이고 난이도만 우리 계산이다"""
    return [{
        "key": k, "name": c["name"], "week": c["week"], "hard": round(difficulty(c), 4), "types": [[t, round(a / b, 4)] for t, a, b in c["types"]],
        "field": [[b["name"], b["mentions"], b["trials"]] for b in c["brands"]],
        **({"shift": [m["moved"], len(m["top"]), m["before"]]} if (m := changes(c)) and m["week"] == c["week"] else {}),  # 지난 측정과 견주어 10위 안에서 순위가 달라진 이름 수
        "asks": [{"slug": q["slug"], "text": q["text"], "volume": q["volume"], "found": q["found"], "week": q["week"], "top": [[n, s, a, b] for s, n, a, b in q["brands"][:3]], "lead": q["top"][0][1:] if q.get("top") else None, **({"needs": w, "of": q["needs"]["asked"], "nw": q["needs"]["week"], "nn": [q["needs"]["names"][i] for i in (0, 2, 1)]} if (w := wants(q)) else {}),
                  **({"re": [sum(x["seen"]), x["seen"][0], x["seen"][PAST], x["week"], *[[[n, c["surfaces"].get(m, m)] for n, _, m in x[k][:2]] for k in ("stay", "new")], x["kin"][0]]} if (x := q.get("again")) else {}),
                  **({"was": [q["was"]["week"], *[[n, s, a, b] for s, n, a, b in q["was"]["top"][:1]]]} if q.get("was") else {})} for q in c["questions"] if q["brands"]],
    } for k, c in cats if any(q["brands"] for q in c["questions"])]


def saved(cats, path, query):
    """하루 한도가 끝났을 때 게임에 줄 보관본. 젠랭크 응답과 같은 모양에 받은 숫자만 담는다. 보관하지 않은 것은 None

    상위 10개와 질문 3개뿐이라 난이도는 전체로 계산해 둔 값을 함께 준다.
    """
    lang = query.get("language")
    if path == "/categories":
        return {"categories": [{"key": k, "name_ko": c["name"], "name_en": "", "level": 3, "saved": True} for k in CATEGORIES if (c := cats.get(k))], "total": len(CATEGORIES)} if lang == "ko" else None
    m = re.match(r"^/categories/([a-z0-9-]+)/(matrix|citations|questions)$", path)
    c = m and cats.get(m[1] if lang == "ko" else f"{lang}:{m[1]}")
    if not c or not c["brands"]:
        return None
    if m[2] == "matrix":
        return {"window": {"from_week": c["from"], "to_week": c["week"]}, "surfaces": [{"model_id": i, "name": n} for i, n in c["surfaces"].items()], "difficulty": round(difficulty(c), 4),
                "rows": [{"slug": b["slug"], "name": b["name"], "rank": b["rank"], "total": {"mentions": b["mentions"], "trials": b["trials"]}} for b in c["brands"]]}
    if m[2] == "citations":
        return {"week_start": c["cite_week"], "types": [{"type": t, "by_model": [{"responses": a, "answers": b}]} for t, a, b in c["types"]], "domains": []}
    return {"total": c["asked"], "questions": [{"slug": q["slug"], "text": q["text"], "status": "active", "volume": q["volume"]} for q in c["questions"]]}


def order(v):
    """작은 것부터 매긴 순위. 같은 값은 가운데 순위를 나눠 갖는다"""
    return [sum(x < y for x in v) + (sum(x == y for x in v) + 1) / 2 for y in v]


def tie(a, b):
    """두 값이 함께 오르내리는 정도(스피어만 순위 상관, -1부터 1). 셀 수 없으면 None"""
    a, b = order(a), order(b)
    ma, mb = sum(a) / len(a), sum(b) / len(b)
    var = sum((x - ma) ** 2 for x in a) * sum((y - mb) ** 2 for y in b)
    return sum((x - ma) * (y - mb) for x, y in zip(a, b)) / var ** 0.5 if var else None


def empty(cats):
    """주인 없는 질문: 많이 찾는데 어떤 이름도 답변의 절반에 못 나온 질문. 젠랭크의 검색량과 질문별 추천 횟수를 엮어야 보인다.

    free  그런 질문을 찾는 사람이 많은 순서로. need 는 지금 1위를 넘으려면 불려야 할 횟수
    held  답변의 절반 이상에 같은 이름이 나온 질문
    tie   많이 찾는 것과 1위가 굳은 것이 함께 가는지 (검색량이 있는 질문만)
    """
    rows = []
    for k, c in cats:
        for q in c["questions"]:
            if q["brands"] and q["brands"][0][3] >= ENOUGH:
                slug, name, a, n = q["brands"][0]
                rows.append({"key": k, "cat": c["name"], "q": q, "slug": slug, "name": name, "a": a, "n": n, "need": a + 1, "share": a / n})
    rows.sort(key=lambda r: (-r["q"]["volume"], r["share"]))
    seen = [r for r in rows if r["q"]["volume"]]
    return {"free": [r for r in rows if r["share"] < .5], "held": [r for r in rows if r["share"] >= .5], "seen": seen, "tie": tie([r["q"]["volume"] for r in seen], [r["share"] for r in seen]) if len(seen) >= 10 else None}


def leaders(cats):
    """분야 1위 이름이 그 분야의 질문 하나하나에서도 1위인가. 분야 순위표와 질문별 답변을 이어야 보인다.

    other  질문의 첫 이름이 분야 1위와 다른 회사인 질문 (같은 회사로 보이면 세지 않는다)
    gone   분야 1위 이름이, 비슷한 이름까지 쳐도, 한 번도 나오지 않은 질문
    """
    rows = []
    for k, c in cats:
        for q in c["questions"]:
            if c["brands"] and q["brands"] and q.get("top") and q["brands"][0][3] >= ENOUGH:
                lead, (slug, name, a, n), (_, said, asked, like) = c["brands"][0], q["brands"][0], q["top"][0]
                rows.append({"key": k, "cat": c["name"], "q": q, "lead": lead, "slug": slug, "name": name, "a": a, "n": n, "said": said, "asked": asked, "like": like, "at": q["place"][0], "other": slug != lead["slug"] and not kin(name, lead["name"]), "gone": not said and not like})
    rows.sort(key=lambda r: (not r["gone"], not r["other"], -r["q"]["volume"]))
    return {"rows": rows, "other": [r for r in rows if r["other"]], "gone": [r for r in rows if r["gone"]]}


class Store:
    """저장본으로 바로 답하고, 새 주 측정이 나왔을 만하면 뒤에서 다시 읽는다. 방문자를 기다리게 하지 않는다."""

    def __init__(self, read=None, spare=lambda: False):
        self.base = load()
        self.now, self.read, self.spare = dict(self.base), read, spare
        self.tried, self.lock, self.line, self.busy = {}, threading.Lock(), [], False

    def get(self, key):
        cat = self.now.get(key)
        if self.read and (stale(cat) or "moves" not in cat):
            with self.lock:
                if time.time() - self.tried.get(key, 0) > 6 * 3600 and self.spare():
                    self.tried[key] = time.time()
                    self.line.append(key)
                start = self.line and not self.busy
                self.busy = self.busy or bool(start)
            if start:
                threading.Thread(target=self.work, daemon=True, name="renew").start()
        return cat

    def work(self):
        """한 번에 한 분야씩. 함께 부르면 1분 제한에 서로 걸려 하나도 끝내지 못한다"""
        while True:
            with self.lock:
                if not self.line:
                    self.busy = False
                    return
                key = self.line.pop(0)
            self.renew(key)

    def renew(self, key):
        try:
            cat = self.now.get(key)
            if not stale(cat):  # 이번 주 자료에 지난 순위만 빠졌으면 요청 한 번으로 그것만 채운다
                m = moves(ranks(key, self.read))
                if not m or m["week"] == cat["week"]:
                    self.now[key] = {**cat, "moves": m}
                return
            new = collect(key, self.read, (cat or {}).get("week", ""))
            if new and new["brands"] and all(b["trials"] for b in new["brands"]) and new["week"] >= (self.now.get(key) or {"week": ""})["week"]:
                self.now[key] = since(new, cat)
        except Exception:  # 무엇이 잘못되든 저장본으로 계속 답한다
            pass

#!/usr/bin/env python3
"""받아 둔 답변으로 조건과 다시 부른 이름을 세어 shared/market.json 에 넣고, 낱말표(shared/needs.json)가 아무 데나 걸리는 말이 아닌지 견준다.

    python3 tools/needs.py          세어서 견준 값만 보인다
    python3 tools/needs.py --save   market.json 과 needs.json 의 checked 에 적는다

젠랭크에 새로 묻지 않는다. 이 컴퓨터의 서버 캐시에 남은 응답만 읽고, 답변 원문은 어디에도 옮기지 않는다.
"""
import json, re, sys
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "server"))
import market  # noqa: E402
import server  # noqa: E402

seen = {}
for f in Path(server.CACHE).glob("*.json"):
    try:
        d = json.loads(f.read_text("utf8"))["data"]
        slug, week = d["question"]["slug"], d["week_start"]
    except (OSError, ValueError, KeyError, TypeError):
        continue
    if slug in market.WORDS and d.get("responses") and week > seen.get(slug, {"week_start": ""})["week_start"]:
        seen[slug] = d
store, where = market.load(), {}
for k in market.CATEGORIES:
    for q in store[k]["questions"]:
        where[q["slug"]] = k
        if q["slug"] in seen:
            q["needs"] = market.needs(q["slug"], seen[q["slug"]]["responses"], seen[q["slug"]]["week_start"])
            q["again"] = market.again(seen[q["slug"]])
hit = lambda rx, slug: sum(bool(re.search(rx, re.sub(r"https?://[^\s)\]]+", "", r["response_text"] or ""))) for r in seen[slug]["responses"])  # noqa: E731
own, other = [], []
for slug in seen:
    if slug in where:
        for t, rx, _ in market.WORDS[slug]:
            far = [hit(rx, s) for s in seen if where.get(s, where[slug]) != where[slug]]
            own.append(hit(rx, slug)), other.append(sum(far) / len(far))
            if own[-1] >= 4 and other[-1] > 2:
                print("아무 데나 나오는 말:", slug, t, own[-1], round(other[-1], 2))
cats = [(k, store[k]) for k in market.CATEGORIES]
x = market.agree(cats)
checked = {"week": max(d["week_start"] for d in seen.values()), "words": len(own), "own": round(sum(own) / len(own), 1), "else": round(sum(other) / len(other), 1)}
print(checked, {k: len(v) if isinstance(v, list) else v for k, v in x.items()})
for r in x["rows"]:
    print(r["q"]["text"][:24], r["x"]["week"], r["x"]["names"], r["x"]["said"])
t = market.turnover(cats)
if t:
    print(f"이번 주에 부른 이름 {t['n']}번 중 지난 3주에 없던 것 {t['new']} ({t['new'] / t['n']:.1%}), 비슷한 이름을 묶으면 {t['kin']} ({t['kin'] / t['n']:.1%}), 3주 내내 {t['stay']} ({t['stay'] / t['n']:.1%})")
    for v in t["ai"]:
        print("  ", *v)
if "--save" in sys.argv:
    market.save(store)
    f = ROOT / "shared/needs.json"
    f.write_text(json.dumps({**json.loads(f.read_text("utf8")), "checked": checked}, ensure_ascii=False, indent=1) + "\n", "utf8")

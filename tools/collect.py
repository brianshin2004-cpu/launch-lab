#!/usr/bin/env python3
"""공개 페이지(/market, /brands, /questions)에 쓸 젠랭크 응답을 받아 shared/market.json 에 보관한다.

    python3 tools/collect.py            빠졌거나 지난주 것인 분야만 다시 읽는다
    python3 tools/collect.py --all      모두 다시 읽는다

키는 서버와 같은 곳(환경변수나 맥 키체인)에서 읽는다. 파일에는 키가 들어가지 않는다.
"""
import sys, time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parent.parent / "server"))
import market  # noqa: E402
import server  # noqa: E402


def read(path, query):
    for _ in range(6):
        status, body = server.fetch(path, query, "collect")
        if status == 200:
            time.sleep(0.2)
            return body["data"]
        if status != 429 or body.get("code") != "RATE_LIMITED":
            sys.exit(f"{path}: {status} {body.get('code')} {body.get('error')}")
        time.sleep(min(65, body.get("retry_after_seconds", 30)) + 1)
    sys.exit(f"{path}: 계속 1분 제한에 걸렸습니다")


if __name__ == "__main__":
    store = market.load()
    for key in market.CATEGORIES + market.ABROAD:
        if "--all" in sys.argv or market.stale(store.get(key)):
            store[key] = market.since(market.collect(key, read), store.get(key))
            market.save(store)
        elif "moves" not in store[key]:  # 지난 측정 순위만 빠진 분야는 그것만 읽는다
            store[key]["moves"] = market.moves(market.ranks(key, read))
            market.save(store)
            print(key, "지난 순위", (store[key]["moves"] or {}).get("before"), flush=True)
            continue
        else:
            continue
        print(key, store[key]["week"], len(store[key]["brands"]), "브랜드", len(store[key]["questions"]), "질문", flush=True)
    print("남은 한도", server.QUOTA)

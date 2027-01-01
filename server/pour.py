"""두 폰을 잇는 방. 내 폰에서 쏟은 재고가 친구 폰으로 가고, 친구가 살 것만 남기고 되돌려 붓는다.

방에는 물건 이름표(slug)와 숫자만 있다. 이름과 연락처는 받지 않고 디스크에도 쓰지 않는다. 방문자 주소는 한 사람이 만든 방을 세려고 메모리에만 두고 답에 싣지 않는다. 젠랭크도 부르지 않는다.
서버를 새로 올리면 방은 사라진다. 그때는 화면이 새로 만들라고 알린다.
"""
import re, secrets, threading, time

LIFE, WAIT, AWAY = 2 * 3600, 12, 25  # 방이 남는 시간, 소식을 기다리는 시간, 이만큼 소식이 없으면 떠난 친구로 본다(초)
ROOMS, EACH, GUESTS, WAITERS = 2000, 30, 12, 160  # 방 전체, 한 사람이 두 시간에 만드는 방, 방마다 친구, 한꺼번에 기다리는 요청
LIMIT = ((1, 5000), (0, 10 ** 7), (100, 2 * 10 ** 7), (0, 10 ** 7), (100, 2 * 10 ** 7))  # web/js/order.js LIMIT 와 같다: 수량, 사 오는 값, 파는 값, 광고비, 남의 값
WHY = (0, 1, 2, 8, 9)  # 안 산 까닭: 0~2 GenRank 답변에서 센 조건의 차례(seat.needs), 8 값이 비싸서, 9 지금은 필요 없어서
SLUG, CODE = re.compile(r"^[a-z0-9-]{3,90}$"), re.compile(r"^[A-Za-z0-9_-]{10}$")


def whole(x, lo, hi):
    return type(x) is int and lo <= x <= hi


class Rooms:
    def __init__(self, clock=time.time):
        self.clock, self.all, self.turn, self.waiting, self.closed = clock, {}, threading.Condition(), 0, False

    def sweep(self, now):
        for k in [k for k, r in self.all.items() if now - r["at"] > LIFE]:
            del self.all[k]

    def make(self, d, who):
        """내 폰이 방을 만든다. left: 석 달 뒤 안 팔릴 수(화면이 계산한 값)"""
        o = d.get("o")
        if not (isinstance(d.get("q"), str) and SLUG.match(d["q"]) and isinstance(o, list) and len(o) == len(LIMIT) and all(whole(x, *m) for x, m in zip(o, LIMIT)) and whole(d.get("left"), 1, o[0])):
            return 400, {"error": "잘못된 요청", "code": "BAD"}
        with self.turn:
            now = self.clock()
            self.sweep(now)
            if len(self.all) >= ROOMS or sum(r["who"] == who for r in self.all.values()) >= EACH:
                return 429, {"error": "방이 너무 많습니다. 잠시 뒤 다시 해 주세요.", "code": "BUSY"}
            code, key = secrets.token_urlsafe(8)[:10], secrets.token_urlsafe(12)
            self.all[code] = {"at": now, "who": who, "key": key, "q": d["q"], "o": o, "all": d["left"], "stock": d["left"], "hold": -1, "side": 0, "v": 1, "seen": now, "guests": []}
            return 200, {"id": code, "k": key, **self.view(self.all[code], now)}

    def view(self, r, now):
        """두 폰이 같이 보는 모습. hold: 지금 재고를 든 쪽(-1 은 내 폰, 0부터는 친구), side: 마지막으로 기울인 쪽"""
        return {"v": r["v"], "q": r["q"], "o": r["o"], "all": r["all"], "stock": r["stock"], "hold": r["hold"], "side": r["side"], "guests": [{"kept": g["kept"], "why": g["why"], "must": g["must"], "on": now - g["seen"] < AWAY} for g in r["guests"]]}

    def act(self, code, d):
        with self.turn:
            now, r = self.clock(), self.all.get(code) if CODE.match(code) else None
            if not r or now - r["at"] > LIFE:
                return 404, {"error": "방이 닫혔습니다. 새로 만들어 주세요.", "code": "GONE"}
            do, key, side = d.get("do"), d.get("k"), d.get("side", 1)
            if do == "join":
                if len(r["guests"]) >= GUESTS:
                    return 429, {"error": f"한 방에는 친구 {GUESTS}명까지 들어옵니다.", "code": "FULL"}
                r["guests"].append({"key": secrets.token_urlsafe(12), "kept": None, "why": [], "must": None, "seen": now})
                return self.done(r, now, {"k": r["guests"][-1]["key"], "i": len(r["guests"]) - 1})
            me = self.whose(r, key)
            if me is None or side not in (1, -1):
                return 403, {"error": "잘못된 요청", "code": "BAD"}
            if do == "pour" and me == -1 and r["hold"] == -1 and r["stock"]:
                free = [i for i, g in enumerate(r["guests"]) if g["kept"] is None]
                here = [i for i in free if now - r["guests"][i]["seen"] < AWAY]
                if not here:
                    return 409, {"error": "기다리는 친구가 없습니다.", "code": "NOBODY"}
                r.update(hold=here[0], side=side)
                return self.done(r, now)
            if do == "back" and me >= 0 and r["hold"] == me and whole(d.get("keep"), 0, r["stock"]) and (d.get("must") is None or whole(d["must"], 0, 2)):
                r["guests"][me]["kept"] = d["keep"]
                r["guests"][me].update(must=d.get("must")) if d["keep"] else r["guests"][me].update(why=[] if d.get("must") is None else [d["must"]])  # 안 사면서 고른 조건은 안 산 까닭이다
                r.update(stock=r["stock"] - d["keep"], hold=-1, side=side)
                return self.done(r, now)
            why = d.get("why")
            if do == "why" and me >= 0 and r["guests"][me]["kept"] is not None and isinstance(why, list) and len(why) <= len(WHY) and all(type(x) is int and x in WHY for x in why):  # 돌려준 친구가 안 산 까닭을 고른다
                r["guests"][me]["why"] = sorted(set(why))
                return self.done(r, now)
            if do == "recall" and me == -1 and r["hold"] >= 0:  # 친구가 답하지 않고 떠났다. 그 친구는 세지 않는다
                r["guests"].pop(r["hold"])
                r.update(hold=-1, side=-r["side"] or 1)
                return self.done(r, now)
            return 409, {"error": "지금은 할 수 없습니다.", "code": "TURN", **self.view(r, now)}

    def whose(self, r, key):
        if not isinstance(key, str):
            return None
        return -1 if secrets.compare_digest(key.encode(), r["key"].encode()) else next((i for i, g in enumerate(r["guests"]) if secrets.compare_digest(key.encode(), g["key"].encode())), None)

    def done(self, r, now, more=None):
        r["v"] += 1
        self.turn.notify_all()
        return 200, {**(more or {}), **self.view(r, now)}

    def news(self, code, key, since):
        """달라진 것이 생길 때까지 기다렸다가 답한다. 기다리는 요청이 많으면 바로 답하고, 화면이 쉬었다 다시 묻는다"""
        with self.turn:
            end = time.monotonic() + WAIT
            while True:
                now, r = self.clock(), self.all.get(code) if CODE.match(code) else None
                if r and not key and now - r["at"] <= LIFE:  # 들어오기 전에 무엇이 쏟아질지 먼저 본다
                    return 200, {"i": None, **self.view(r, now)}
                me = self.whose(r, key) if r and now - r["at"] <= LIFE else None
                if me is None:
                    return 404, {"error": "방이 닫혔습니다. 새로 만들어 주세요.", "code": "GONE"}
                (r if me < 0 else r["guests"][me])["seen"] = now
                rest = end - time.monotonic()
                if r["v"] != since or rest <= 0 or self.closed or self.waiting >= WAITERS:
                    return 200, {"i": me, **self.view(r, now)}
                self.waiting += 1
                try:
                    self.turn.wait(rest)
                finally:
                    self.waiting -= 1

    def close(self):
        """서버를 끌 때 기다리던 요청을 모두 돌려보낸다"""
        with self.turn:
            self.closed = True
            self.turn.notify_all()

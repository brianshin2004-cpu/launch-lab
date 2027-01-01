#!/usr/bin/env python3
"""Launch Lab 서버. 화면 파일을 보내고, 젠랭크 API를 대신 부르고, 받은 답을 저장한다. 표준 라이브러리만 쓴다.

이 맥:      python3 server/server.py            -> http://localhost:4747 (설정 화면에서 키 입력 가능)
공개 서버:  GENRANK_API_KEY=... PUBLIC=1 PORT=8080 python3 server/server.py  (키 입력 주소가 꺼짐)
"""
import hashlib, json, mimetypes, os, re, signal, subprocess, sys, threading, time, traceback, weakref
import http.client, urllib.error, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import market
import pages
import pour

ROOT = Path(__file__).resolve().parent.parent
WEB = ROOT / "web"
UPSTREAM = os.environ.get("GENRANK_BASE", "https://www.genrank.com/api/v2")
PUBLIC = os.environ.get("PUBLIC") == "1"
PORT = int(os.environ.get("PORT", "4747"))
CACHE = Path(os.environ.get("CACHE_DIR", Path.home() / "Library/Caches/LaunchLab" if sys.platform == "darwin" else ROOT / ".cache"))
TTL = float(os.environ.get("CACHE_HOURS", "24")) * 3600  # 젠랭크는 주 단위로 측정한다
PROXY_HOPS = max(1, int(os.environ.get("PROXY_HOPS", "1")))  # 방문자 주소가 뒤에서 몇 번째에 적히는지
ROUTES = [(re.compile(r["path"]), set(r["query"])) for r in json.loads((ROOT / "shared/routes.json").read_text("utf8"))["allow"]]
LANGS = {"ko", "en", "ja"}
SERVICE = "LaunchLab.GenRank"
VERSION = os.environ.get("RENDER_GIT_COMMIT", "")[:7]  # 공개된 버전이 어느 커밋인지. Render가 넣어 준다
KEY_RE = re.compile(r"^grk_[A-Za-z0-9_\-]{8,200}$")
mimetypes.add_type("text/javascript", ".js")
mimetypes.add_type("font/woff2", ".woff2")


class KeyStore:
    """환경변수가 있으면 그것만 쓴다. 이 맥에서는 키체인에 둔다. 키는 어떤 응답에도 담지 않는다."""

    def __init__(self):
        self.lock = threading.Lock()
        self.key = os.environ.get("GENRANK_API_KEY", "").strip()
        self.fixed = bool(self.key)
        self.keychain = sys.platform == "darwin" and not PUBLIC and os.environ.get("NO_KEYCHAIN") != "1"
        if not self.key and self.keychain:
            r = subprocess.run(["security", "find-generic-password", "-s", SERVICE, "-w"], capture_output=True, text=True)
            self.key = r.stdout.strip() if r.returncode == 0 else ""

    def set(self, key):
        with self.lock:
            self.key = key
            if not self.keychain:
                return False
            # 명령줄 인자로 넘기면 다른 프로그램이 볼 수 있어 표준 입력으로 넘긴다
            r = subprocess.run(["security", "-i"], input=f'add-generic-password -U -a genrank -s {SERVICE} -w "{key}"\n', capture_output=True, text=True)
            return r.returncode == 0 and not r.stderr.strip()

    def clear(self):
        with self.lock:
            self.key = ""
            if self.keychain:
                subprocess.run(["security", "delete-generic-password", "-s", SERVICE], capture_output=True)


def today():
    """젠랭크 하루 한도와 같은 한국 날짜"""
    return int((time.time() + 9 * 3600) // 86400)


def to_midnight():
    """한국 시간 밤 12시까지 남은 초. 이때 하루 한도가 다시 찬다"""
    return int(86400 - (time.time() + 9 * 3600) % 86400) + 1


class Budget:
    """공개 서버에서 한 사람이나 봇이 젠랭크 하루 한도를 다 쓰지 못하게 한다. 저장된 답은 세지 않는다."""

    def __init__(self, total, each):
        self.total, self.each, self.lock, self.day, self.used, self.by = total, each, threading.Lock(), None, 0, {}

    def most(self):
        """오늘 쓸 몫. 젠랭크가 알려 준 한도가 크면(공모전 키는 하루 1,000번, 한 달 10,000번) 그에 맞춰 늘린다. 적어 둔 값보다 줄이지는 않는다"""
        try:
            return max(self.total, min(int(QUOTA["dayLimit"]) * 8 // 10, int(QUOTA["monthLimit"]) // 30)) if self.total else 0
        except (KeyError, ValueError):
            return self.total

    def full(self):
        with self.lock:
            return self.day == today() and self.used >= self.most()

    def take(self, who):
        day = today()
        with self.lock:
            if day != self.day:
                self.day, self.used, self.by = day, 0, {}
            if self.used >= self.most() or who != "pages" and self.by.get(who, 0) >= self.each:
                return False
            self.used += 1
            self.by[who] = self.by.get(who, 0) + 1
            return True


KEYS = KeyStore()
BUDGET = Budget(int(os.environ.get("DAILY_LIMIT", "90")), int(os.environ.get("VISITOR_LIMIT", "30"))) if PUBLIC else None
QUOTA = {}
LOCKS, LOCKS_GUARD = weakref.WeakValueDictionary(), threading.Lock()  # 다 쓴 자물쇠는 저절로 사라져 메모리가 늘지 않는다
SPENT = {"until": 0.0}  # 젠랭크가 하루나 한 달 한도를 다 썼다고 하면 이때까지는 묻지 않는다. 거절당할 요청에 방문자 몫을 쓰지 않는다
SICK = {"until": 0.0}  # 젠랭크가 오류로 답해 보관본을 내준 뒤 10분. 새 답을 받으면 바로 끝난다
REST = {"until": 0.0}  # 젠랭크에 연결되지 않으면 이때까지는 다시 묻지 않는다. 방문자마다 25초씩 기다리지 않게 한다


def lock_for(name):
    with LOCKS_GUARD:
        lock = LOCKS.get(name)
        if lock is None:
            lock = LOCKS[name] = threading.Lock()
        return lock


def allowed(path, query):
    if query.get("language") not in LANGS:
        return False
    return all(len(v) <= 200 for v in query.values()) and any(rx.match(path) and set(query) - {"language"} <= names for rx, names in ROUTES)


def call(path, query, key=None):
    """(상태, 본문 dict). 네트워크 오류는 (0, ...)."""
    url = f"{UPSTREAM}{path}?{urllib.parse.urlencode(sorted(query.items()))}"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {key or KEYS.key}", "Accept": "application/json", "User-Agent": "LaunchLab/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            remember(r.headers)
            body = json.loads(r.read())
            if not isinstance(body, dict):  # 젠랭크의 답은 늘 {...} 모양이다. 다른 것이 오면 받지 못한 것으로 친다
                raise ValueError("자료가 아닌 답")
            return 200, body
    except urllib.error.HTTPError as e:
        remember(e.headers)
        try:
            body = dict(json.loads(e.read()))
        except (ValueError, TypeError, OSError, http.client.HTTPException):
            body = {"error": "읽을 수 없는 응답", "code": "BAD_RESPONSE"}
        if e.code in (429, 503):
            wait = e.headers.get("Retry-After") or ""  # 초가 아니라 날짜로 올 수도 있다
            body.setdefault("retry_after_seconds", int(wait) if wait.isdecimal() else 30)
        return e.code, body
    except (OSError, ValueError, http.client.HTTPException):  # 마지막 것은 답이 중간에 끊겼을 때
        return 0, {"error": "젠랭크에 연결하지 못했습니다", "code": "OFFLINE"}


def remember(h):
    if QUOTA.get("on") != today():
        QUOTA.clear()
        QUOTA["on"] = today()
    for name, header in (("day", "X-Quota-Remaining"), ("dayLimit", "X-Quota-Limit"), ("month", "X-Quota-Month-Remaining"), ("monthLimit", "X-Quota-Month-Limit"), ("minute", "X-RateLimit-Remaining")):
        if (h.get(header) or "").isdecimal():  # 숫자가 아니면 한도를 모르는 것으로 둔다
            QUOTA[name] = h.get(header)


def resting():
    """지금 젠랭크에 새로 묻지 못하는 동안인가. 그동안은 보관본으로 답하므로 화면이 "연결됨"이라고 하지 않게 한다"""
    return bool(KEYS.key) and (time.time() < max(SPENT["until"], REST["until"], SICK["until"]) or bool(BUDGET and BUDGET.full()))


def fetch(path, query, who="", ttl=TTL):
    """하루 저장. 실패하면 오래된 저장본을 쓰고 stale 로 알린다."""
    name = hashlib.sha256(json.dumps([UPSTREAM, path, sorted(query.items())]).encode()).hexdigest()
    file = CACHE / f"{name}.json"
    with lock_for(name):
        old = None
        try:
            old = json.loads(file.read_text("utf8"))
            if time.time() - old["at"] < ttl:
                return 200, {"data": old["data"], "at": old["at"], "stale": False}
        except (OSError, ValueError, KeyError):
            old = None
        if not KEYS.key:
            return (200, {"data": old["data"], "at": old["at"], "stale": True}) if old else (401, {"error": "키가 없습니다", "code": "NO_KEY"})
        if time.time() < REST["until"]:
            return (200, {"data": old["data"], "at": old["at"], "stale": True}) if old else (502, {"error": "젠랭크에 연결하지 못했습니다", "code": "OFFLINE"})
        if time.time() < SPENT["until"]:
            return (200, {"data": old["data"], "at": old["at"], "stale": True}) if old else (429, {"error": "젠랭크 사용량을 다 썼습니다", "code": "QUOTA_EXCEEDED", "retry_after_seconds": int(SPENT["until"] - time.time()) + 1})
        if BUDGET and not BUDGET.take(who):
            return (200, {"data": old["data"], "at": old["at"], "stale": True}) if old else (429, {"error": "오늘의 조사 횟수를 다 썼습니다", "code": "BUSY", "retry_after_seconds": to_midnight()})
        status, body = call(path, query)
        if body.get("code") == "QUOTA_EXCEEDED":
            wait = body.get("retry_after_seconds")
            print("젠랭크 한도 끝:", {k: v for k, v in QUOTA.items() if k != "on"}, "다시 되는 때(초):", wait, flush=True)  # 하루 몫인지 한 달 몫인지 운영자가 로그에서 본다
            SPENT["until"] = time.time() + min(wait if isinstance(wait, int) and wait > 0 else 600, to_midnight())  # 하루에 한 번은 다시 물어본다
        if status == 0:
            REST["until"] = time.time() + 20
        if status == 200:
            SICK["until"] = 0.0
            try:
                CACHE.mkdir(parents=True, exist_ok=True)
                tmp = file.with_suffix(f".{threading.get_ident()}")
                tmp.write_text(json.dumps({"at": time.time(), "data": body}, ensure_ascii=False), "utf8")
                tmp.replace(file)
            except OSError:  # 저장하지 못해도 받은 답은 돌려준다
                pass
            return 200, {"data": body, "at": time.time(), "stale": False}
        if old and (status in (0, 429) or status >= 500 or KEYS.fixed and status in (401, 403)):
            return 200, {"data": old["data"], "at": old["at"], "stale": True}
        return status or 502, {k: body[k] for k in ("error", "code", "retry_after_seconds") if k in body}


def for_game(path, query, who):
    """한도가 끝났거나 젠랭크가 답하지 않으면, 자료 페이지에 쓰는 실제 자료로 잇는다. 화면은 saved 를 보고 보관본이라고 밝힌다"""
    status, body = fetch(path, query, who)
    if status in (401, 403) and KEYS.fixed:  # 운영하는 서버의 키를 젠랭크가 거절했다. 방문자가 고칠 수 없으니 잠시 답이 없는 것과 같게 다룬다
        print("젠랭크가 서버의 키를 거절했습니다:", status, body.get("code"), flush=True)
        SICK["until"] = time.time() + 600
        status, body = 503, {"error": "젠랭크가 잠시 응답하지 않습니다", "code": "UNAVAILABLE"}
    if status >= 500 or body.get("code") in ("QUOTA_EXCEEDED", "BUSY"):
        kept = market.saved(PAGES.store.now, path, query)
        if kept:
            if status >= 500:
                SICK["until"] = time.time() + 600
            return 200, {"data": kept, "at": 0, "stale": True, "saved": True}
    return status, body


def for_pages(path, query):
    """자료 페이지를 새 주 측정으로 바꿀 때. 방문자 몫과 같은 하루 한도 안에서, 1분 제한에 여유를 두고 천천히 부른다."""
    for _ in range(4):
        if not spare():
            break
        status, body = fetch(path, query, "pages", min(TTL, 5 * 3600))  # 지난주에 저장한 답을 새 주로 착각하지 않게 짧게 둔다
        if status == 200 and not body["stale"]:
            if time.time() - body["at"] < 5:  # 방금 젠랭크에 물었다
                time.sleep(8)
            return body["data"]
        if status != 429 or body.get("code") == "BUSY" or "QUOTA" in str(body.get("code")):
            break
        time.sleep(min(65, body.get("retry_after_seconds", 30)) + 1)
    raise RuntimeError(path)


def spare():
    """남은 한도가 넉넉할 때만 뒤에서 다시 읽는다. 사람들이 게임에서 쓸 몫을 남긴다."""
    if time.time() < SPENT["until"]:
        return False
    if QUOTA.get("on") != today():  # 어제 적어 둔 숫자로 오늘을 막지 않는다. 한 번 물으면 새 숫자가 온다
        return bool(KEYS.key)
    left = lambda a, b: not QUOTA.get(b) or int(QUOTA.get(a, 0)) > int(QUOTA[b]) / 2  # noqa: E731
    return bool(KEYS.key) and left("day", "dayLimit") and left("month", "monthLimit")


PAGES = pages.Pages(market.Store(for_pages, spare))


KEPT, KEEP = {}, 60  # 그려 둔 페이지를 1분 동안 다시 쓴다. 새로 그리다 실패하면 마지막으로 잘 나온 것을 보낸다
FILES = {}  # 화면 파일: 고친 시각, 내용, 지문
ROOMS = pour.Rooms()  # 두 폰을 잇는 방. 메모리에만 있다
WORK, WORK_LOCK = {"now": 0}, threading.Lock()


def mark(body):
    """내용의 지문. 다시 온 브라우저가 같은 지문을 보내면 내용 없이 "그대로"라고만 답한다"""
    return 'W/"' + hashlib.sha256(body).hexdigest()[:20] + '"'


def page(path):
    """(상태, 종류, 본문이나 옮길 주소, 지문). 이 서버가 그리는 주소가 아니면 None"""
    old = KEPT.get(path)
    if old and time.time() - old[0] < KEEP:
        return old[1]
    try:
        found = PAGES.route(path)
    except Exception:
        if not old:
            raise
        traceback.print_exc()
        KEPT[path] = (time.time(), old[1])
        return old[1]
    if not found:
        return None
    status, kind, body = found
    if status in (301, 302):
        return status, kind, body, ""
    body = body.encode()
    out = status, kind, body, mark(body)
    if status == 200:  # 없는 주소는 담지 않는다. 아무 주소나 불러 메모리를 채울 수 없다
        KEPT[path] = (time.time(), out)
    return out


class Handler(BaseHTTPRequestHandler):
    server_version = "LaunchLab"
    protocol_version = "HTTP/1.1"
    timeout = 125  # 말없이 붙어만 있는 연결을 끊는다. 앞에 선 프록시가 먼저 끊도록 넉넉히 둔다
    begun = False

    def log_message(self, *a):
        pass

    def guard(self, work):
        """무엇이 잘못되어도 답을 하나 보내고, 끄는 중에는 하던 답을 마치게 센다"""
        self.begun = False
        size = self.headers.get_all("Content-Length") or ["0"]
        if "Transfer-Encoding" in self.headers or len(size) > 1 or self.command != "POST" and size != ["0"]:
            self.close_connection = True  # 읽지 않은 본문이 다음 요청으로 읽히지 않게, 답하고 끊는다
        with WORK_LOCK:
            WORK["now"] += 1
        try:
            work()
        except (ConnectionError, TimeoutError):  # 방문자가 먼저 떠났다
            self.close_connection = True
        except Exception:
            traceback.print_exc()
            self.close_connection = True
            if not self.begun:
                self.send(500, {"error": "서버에서 문제가 생겼습니다. 잠시 뒤 다시 해 주세요.", "code": "SERVER"}) if self.path.startswith("/api/") else self.send(500, "<!DOCTYPE html><html lang=ko><meta charset=utf-8><title>잠시 뒤 다시 열어 주세요</title><p>서버에서 문제가 생겼습니다. 잠시 뒤 다시 열어 주세요.</p><p><a href=\"/\">처음으로</a></p></html>".encode(), "text/html; charset=utf-8")
        finally:
            with WORK_LOCK:
                WORK["now"] -= 1

    def send(self, status, body, ctype="application/json; charset=utf-8", cache="no-store", tag=""):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        same = tag and status == 200 and tag[2:] in (self.headers.get("If-None-Match") or "")
        self.begun = True
        self.send_response(304 if same else status)
        if tag:
            self.send_header("ETag", tag)
        if same:
            body = b""
        else:
            self.send_header("Content-Type", ctype)
            self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
        if self.close_connection:  # 끊는다고 미리 알려야 앞에 선 프록시가 이 연결을 다시 쓰지 않는다
            self.send_header("Connection", "close")
        if ctype.startswith("application/json"):  # 게임이 읽는 자료 주소는 검색 결과에 나올 페이지가 아니다
            self.send_header("X-Robots-Tag", "noindex")
        if PUBLIC:
            self.send_header("Strict-Transport-Security", "max-age=31536000")
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Content-Security-Policy", "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data:; frame-ancestors 'self'")
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def local(self):
        """키 입력은 이 컴퓨터의 이 사이트에서만 받는다 (다른 사이트가 몰래 보내는 요청도 거절)."""
        host = self.headers.get("Host", "")
        return (not PUBLIC and self.client_address[0] in ("127.0.0.1", "::1") and host.split(":")[0] in ("localhost", "127.0.0.1")
                and self.headers.get("Origin") == f"http://{host}")

    def visitor(self):
        """프록시가 뒤에 붙인 주소만 믿는다 (앞쪽은 방문자가 꾸밀 수 있다)."""
        hops = [x.strip() for x in self.headers.get("X-Forwarded-For", "").split(",") if x.strip()] if PUBLIC else []
        return hops[-min(PROXY_HOPS, len(hops))] if hops else self.client_address[0]

    def do_HEAD(self):
        self.do_GET()

    def do_GET(self):
        self.guard(self.answer)

    def do_POST(self):
        self.guard(self.receive)

    def answer(self):
        try:
            u = urllib.parse.urlsplit(self.path)
        except ValueError:
            return self.send(400, {"error": "잘못된 요청"})
        if u.path == "/api/status":
            return self.send(200, {"key": bool(KEYS.key), "editable": not PUBLIC and not KEYS.fixed, "saved": resting(), "version": VERSION, "quota": {} if PUBLIC or QUOTA.get("on") != today() else dict(QUOTA)})
        if u.path == "/api/me" and PUBLIC:  # 서버가 나를 어떤 주소로 세는지 (배포 확인용, 본인 것만 보임)
            return self.send(200, {"you": self.visitor(), "hops": len([x for x in self.headers.get("X-Forwarded-For", "").split(",") if x.strip()])})
        if u.path.startswith("/api/gr/"):
            q = {k: v[-1] for k, v in urllib.parse.parse_qs(u.query).items()}
            path = u.path[len("/api/gr"):]
            if not allowed(path, q):
                return self.send(404, {"error": "허용하지 않는 주소", "code": "NOT_ALLOWED"})
            return self.send(*for_game(path, q, self.visitor()))
        if u.path.startswith("/api/pour/"):
            q = urllib.parse.parse_qs(u.query)
            v = (q.get("v") or ["0"])[-1]
            return self.send(*ROOMS.news(u.path[len("/api/pour/"):], (q.get("k") or [""])[-1], int(v) if v.isascii() and v.isdigit() and len(v) < 10 else 0))
        if u.path == "/again.ics":
            on = PAGES.again((urllib.parse.parse_qs(u.query).get("on") or [""])[-1])
            return self.send(200, on.encode(), "text/calendar; charset=utf-8") if on else self.send(404, b"Not found", "text/plain")
        path = urllib.parse.unquote(u.path)
        found = page(path)
        if not found:
            return self.file(path)
        status, kind, body, tag = found
        if status in (301, 302):
            return self.move(status, body)
        self.send(status, body, kind, "no-cache", tag)

    def move(self, status, to):
        self.begun = True
        self.send_response(status)
        self.send_header("Location", to)
        self.send_header("Content-Length", "0")
        if self.close_connection:
            self.send_header("Connection", "close")
        self.end_headers()

    def file(self, path):
        try:
            f = (WEB / path.lstrip("/")).resolve()
            if WEB.resolve() not in f.parents or not f.is_file():
                return self.none(path)
            at = f.stat().st_mtime_ns
        except (OSError, ValueError):  # 널 문자나 너무 긴 이름
            return self.none(path)
        kept = FILES.get(f)
        if not kept or kept[0] != at:
            body = f.read_bytes()
            kept = FILES[f] = at, body, mark(body)
        kind = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
        self.send(200, kept[1], kind + ("; charset=utf-8" if kind.startswith("text/") else ""), "max-age=604800" if kind.startswith(("image/", "font/")) else "no-cache", kept[2])

    def none(self, path):
        """없는 주소. 사람이 칠 만한 주소면 갈 곳을 적은 화면을 보낸다"""
        if path.startswith("/api/") or "." in path.rsplit("/", 1)[-1]:
            return self.send(404, b"Not found", "text/plain")
        self.send(404, PAGES.lost().encode(), "text/html; charset=utf-8")

    def receive(self):
        n = self.headers.get("Content-Length") or "0"
        size = (int(n) if len(n) < 10 else 10 ** 9) if n.isascii() and n.isdigit() else -1
        if size < 0:
            self.close_connection = True
            return self.send(400, {"error": "잘못된 요청"})
        if size > 2000:
            self.close_connection = True
            return self.send(413, {"error": "너무 큽니다"})
        raw = self.rfile.read(size)
        if self.path == "/api/pour" or self.path.startswith("/api/pour/"):
            try:
                d = json.loads(raw)
            except ValueError:
                d = None
            if not isinstance(d, dict):
                return self.send(400, {"error": "잘못된 요청", "code": "BAD"})
            return self.send(*(ROOMS.make(d, self.visitor()) if self.path == "/api/pour" else ROOMS.act(self.path[len("/api/pour/"):], d)))
        if self.path != "/api/key" or not self.local() or KEYS.fixed:
            return self.send(403, {"error": "여기서는 키를 바꿀 수 없습니다", "code": "FORBIDDEN"})
        try:
            key = str(json.loads(raw).get("key", "")).strip()
        except (ValueError, AttributeError):
            return self.send(400, {"error": "잘못된 요청"})
        if not key:
            KEYS.clear()
            return self.send(200, {"key": False})
        if not KEY_RE.match(key):
            return self.send(400, {"error": "젠랭크 키는 grk_ 로 시작합니다. 다시 확인해 주세요.", "code": "BAD_KEY"})
        status, body = call("/runs", {"language": "ko"}, key)
        if status in (401, 403):
            return self.send(400, {"error": "젠랭크가 이 키를 받아들이지 않았습니다. 새로 발급했다면 새 키를 넣어 주세요.", "code": "REFUSED"})
        if status == 0:
            return self.send(502, {"error": "젠랭크에 연결하지 못했습니다. 인터넷을 확인해 주세요.", "code": "OFFLINE"})
        saved = KEYS.set(key)
        SPENT["until"] = 0.0
        self.send(200, {"key": True, "saved": saved, "checked": status == 200})


class Server(ThreadingHTTPServer):
    request_queue_size = 512  # 기본값 5로는 여러 사람이 한꺼번에 열 때 CSS나 그림 요청이 거절된다

    def handle_error(self, request, address):
        if not isinstance(sys.exc_info()[1], (ConnectionError, TimeoutError)):  # 방문자가 창을 닫은 것은 오류가 아니다
            super().handle_error(request, address)


def main():
    server = Server(("0.0.0.0" if PUBLIC else "127.0.0.1", PORT), Handler)
    # 새 버전을 올리면 Render가 이 신호를 보내고 30초를 준다. 새 손님은 받지 않고 하던 답은 마친다
    signal.signal(signal.SIGTERM, lambda *_: threading.Thread(target=server.shutdown, daemon=True).start())
    print(f"Launch Lab: http://localhost:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    ROOMS.close()
    server.server_close()
    end = time.time() + 26
    while WORK["now"] and time.time() < end:
        time.sleep(0.05)


if __name__ == "__main__":
    main()

#!/usr/bin/env python3
"""Launch Lab 서버. 화면 파일을 보내고, 젠랭크 API를 대신 부르고, 받은 답을 저장한다. 표준 라이브러리만 쓴다.

이 맥:      python3 server/server.py            -> http://localhost:4747 (설정 화면에서 키 입력 가능)
공개 서버:  GENRANK_API_KEY=... PUBLIC=1 PORT=8080 python3 server/server.py  (키 입력 주소가 꺼짐)
"""
import hashlib, json, mimetypes, os, re, subprocess, sys, threading, time
import urllib.error, urllib.parse, urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

import market
import pages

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
KEY_RE = re.compile(r"^grk_[A-Za-z0-9_\-]{8,200}$")
mimetypes.add_type("text/javascript", ".js")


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


class Budget:
    """공개 서버에서 한 사람이나 봇이 젠랭크 하루 한도를 다 쓰지 못하게 한다. 저장된 답은 세지 않는다."""

    def __init__(self, total, each):
        self.total, self.each, self.lock, self.day, self.used, self.by = total, each, threading.Lock(), None, 0, {}

    def take(self, who):
        day = today()
        with self.lock:
            if day != self.day:
                self.day, self.used, self.by = day, 0, {}
            if self.used >= self.total or self.by.get(who, 0) >= self.each:
                return False
            self.used += 1
            self.by[who] = self.by.get(who, 0) + 1
            return True


KEYS = KeyStore()
BUDGET = Budget(int(os.environ.get("DAILY_LIMIT", "90")), int(os.environ.get("VISITOR_LIMIT", "30"))) if PUBLIC else None
QUOTA = {}
LOCKS, LOCKS_GUARD = {}, threading.Lock()


def lock_for(name):
    with LOCKS_GUARD:
        return LOCKS.setdefault(name, threading.Lock())


def allowed(path, query):
    if query.get("language") not in LANGS:
        return False
    return any(rx.match(path) and set(query) - {"language"} <= names for rx, names in ROUTES)


def call(path, query, key=None):
    """(상태, 본문 dict). 네트워크 오류는 (0, ...)."""
    url = f"{UPSTREAM}{path}?{urllib.parse.urlencode(sorted(query.items()))}"
    req = urllib.request.Request(url, headers={"Authorization": f"Bearer {key or KEYS.key}", "Accept": "application/json", "User-Agent": "LaunchLab/1.0"})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            remember(r.headers)
            return 200, json.loads(r.read())
    except urllib.error.HTTPError as e:
        remember(e.headers)
        try:
            body = dict(json.loads(e.read()))
        except (ValueError, TypeError):
            body = {"error": "읽을 수 없는 응답", "code": "BAD_RESPONSE"}
        if e.code in (429, 503):
            wait = e.headers.get("Retry-After") or ""  # 초가 아니라 날짜로 올 수도 있다
            body.setdefault("retry_after_seconds", int(wait) if wait.isdecimal() else 30)
        return e.code, body
    except (OSError, ValueError):
        return 0, {"error": "젠랭크에 연결하지 못했습니다", "code": "OFFLINE"}


def remember(h):
    if QUOTA.get("on") != today():
        QUOTA.clear()
        QUOTA["on"] = today()
    for name, header in (("day", "X-Quota-Remaining"), ("dayLimit", "X-Quota-Limit"), ("month", "X-Quota-Month-Remaining"), ("monthLimit", "X-Quota-Month-Limit"), ("minute", "X-RateLimit-Remaining")):
        if h.get(header) is not None:
            QUOTA[name] = h.get(header)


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
        if BUDGET and not BUDGET.take(who):
            return (200, {"data": old["data"], "at": old["at"], "stale": True}) if old else (429, {"error": "오늘의 조사 횟수를 다 썼습니다", "code": "BUSY"})
        status, body = call(path, query)
        if status == 200:
            try:
                CACHE.mkdir(parents=True, exist_ok=True)
                tmp = file.with_suffix(f".{threading.get_ident()}")
                tmp.write_text(json.dumps({"at": time.time(), "data": body}, ensure_ascii=False), "utf8")
                tmp.replace(file)
            except OSError:  # 저장하지 못해도 받은 답은 돌려준다
                pass
            return 200, {"data": body, "at": time.time(), "stale": False}
        if old and status in (0, 429, 500, 503):
            return 200, {"data": old["data"], "at": old["at"], "stale": True}
        return status or 502, {k: body[k] for k in ("error", "code", "retry_after_seconds") if k in body}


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
    if QUOTA.get("on") != today():  # 어제 적어 둔 숫자로 오늘을 막지 않는다. 한 번 물으면 새 숫자가 온다
        return bool(KEYS.key)
    left = lambda a, b: not QUOTA.get(b) or int(QUOTA.get(a, 0)) > int(QUOTA[b]) / 2  # noqa: E731
    return bool(KEYS.key) and left("day", "dayLimit") and left("month", "monthLimit")


PAGES = pages.Pages(market.Store(for_pages, spare))


class Handler(BaseHTTPRequestHandler):
    server_version = "LaunchLab"
    protocol_version = "HTTP/1.1"

    def log_message(self, *a):
        pass

    def send(self, status, body, ctype="application/json; charset=utf-8", cache="no-store"):
        if not isinstance(body, bytes):
            body = json.dumps(body, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", cache)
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
        u = urllib.parse.urlsplit(self.path)
        if u.path == "/api/status":
            return self.send(200, {"key": bool(KEYS.key), "editable": not PUBLIC and not KEYS.fixed, "quota": {} if PUBLIC or QUOTA.get("on") != today() else dict(QUOTA)})
        if u.path == "/api/me" and PUBLIC:  # 서버가 나를 어떤 주소로 세는지 (배포 확인용, 본인 것만 보임)
            return self.send(200, {"you": self.visitor(), "hops": len([x for x in self.headers.get("X-Forwarded-For", "").split(",") if x.strip()])})
        if u.path.startswith("/api/gr/"):
            q = {k: v[-1] for k, v in urllib.parse.parse_qs(u.query).items()}
            path = u.path[len("/api/gr"):]
            if not allowed(path, q):
                return self.send(404, {"error": "허용하지 않는 주소", "code": "NOT_ALLOWED"})
            return self.send(*fetch(path, q, self.visitor()))
        path = urllib.parse.unquote(u.path)
        found = PAGES.route(path)
        if not found:
            return self.file(path)
        status, kind, body = found
        if status in (301, 302):
            return self.move(status, body)
        self.send(status, body.encode(), kind, "no-cache")

    def move(self, status, to):
        self.send_response(status)
        self.send_header("Location", to)
        self.send_header("Content-Length", "0")
        self.end_headers()

    def file(self, path):
        try:
            f = (WEB / path.lstrip("/")).resolve()
            if f.is_dir():
                f = f / "index.html"
        except (OSError, ValueError):  # 널 문자나 너무 긴 이름
            return self.send(404, b"Not found", "text/plain")
        if WEB.resolve() not in f.parents or not f.is_file():
            return self.send(404, b"Not found", "text/plain")
        kind = mimetypes.guess_type(f.name)[0] or "application/octet-stream"
        self.send(200, f.read_bytes(), kind + ("; charset=utf-8" if kind.startswith("text/") else ""), "max-age=86400" if kind.startswith("image/") else "no-cache")

    def do_POST(self):
        n = self.headers.get("Content-Length") or "0"
        size = int(n) if n.isascii() and n.isdigit() else -1
        if size < 0:
            self.close_connection = True
            return self.send(400, {"error": "잘못된 요청"})
        if size > 2000:
            self.close_connection = True
            return self.send(413, {"error": "너무 큽니다"})
        raw = self.rfile.read(size)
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
        self.send(200, {"key": True, "saved": saved, "checked": status == 200})


class Server(ThreadingHTTPServer):
    request_queue_size = 128  # 기본값 5로는 여러 사람이 한꺼번에 열 때 CSS나 그림 요청이 거절된다


def main():
    server = Server(("0.0.0.0" if PUBLIC else "127.0.0.1", PORT), Handler)
    print(f"Launch Lab: http://localhost:{PORT}", flush=True)
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()

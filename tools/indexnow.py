#!/usr/bin/env python3
"""사이트맵에 있는 주소를 검색엔진에 바로 알린다(IndexNow: 네이버, 빙 등). 구글은 이 방식을 받지 않아 서치 콘솔에서 사이트맵을 낸다.

    python3 tools/indexnow.py           보낼 주소만 세어 본다
    python3 tools/indexnow.py --send    실제로 보낸다

새 버전이 공개 주소에 올라간 뒤, 내용이 크게 바뀌었을 때만 한 번 돌린다. 여러 번 보낸다고 더 잘 나오지 않는다.
KEY 는 비밀이 아니다. 같은 이름의 파일을 우리 사이트에 두어 우리가 보냈음을 보이는 표식이다.
"""
import json, re, sys, urllib.error, urllib.request

SITE = "https://launch-lab-x0og.onrender.com"
KEY = "ca440bda64e16c9cc6ed8a12d864fece"
WHERE = ("https://api.indexnow.org/indexnow", "https://searchadvisor.naver.com/indexnow")


def read(path):
    with urllib.request.urlopen(SITE + path, timeout=90) as r:
        return r.read().decode()


if __name__ == "__main__":
    urls = re.findall(r"<loc>([^<]+)</loc>", read("/sitemap.xml"))
    if read(f"/{KEY}.txt").strip() != KEY:
        sys.exit("표식 파일이 공개 주소에 아직 없습니다. 새 버전을 먼저 올려 주세요")
    print(len(urls), "개 주소")
    if "--send" in sys.argv:
        body = json.dumps({"host": SITE.split("//")[1], "key": KEY, "keyLocation": f"{SITE}/{KEY}.txt", "urlList": urls}).encode()
        for to in WHERE:
            try:
                with urllib.request.urlopen(urllib.request.Request(to, body, {"Content-Type": "application/json; charset=utf-8"}), timeout=30) as r:
                    print(to, r.status)
            except (urllib.error.URLError, OSError) as x:
                print(to, "보내지 못함:", getattr(x, "code", x))

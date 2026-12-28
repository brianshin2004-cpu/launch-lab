#!/usr/bin/env python3
"""첫 화면을 미리 그려 web/index.html 에 넣고, 다른 페이지가 쓸 글을 shared/screens.json 에 적는다. 맥에서는 JavaScriptCore로, 다른 컴퓨터에서는 Node로 돈다.

    python3 tools/prerender.py            다시 만든다
    python3 tools/prerender.py --check    지금 파일이 게임 화면과 같은지만 본다

화면 글이나 첫 화면을 고쳤으면 커밋하기 전에 한 번 돌린다. 서버를 켤 때는 필요 없다.
"""
import json, shutil, subprocess, sys, tempfile
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "server"))
JSC = "/System/Library/Frameworks/JavaScriptCore.framework/Versions/A/Helpers/jsc"

import market  # noqa: E402

with tempfile.NamedTemporaryFile("w", suffix=".json", encoding="utf8", delete=False) as f:  # 첫 화면의 계산서가 쓸 젠랭크 자료
    json.dump(market.seats([(k, c) for k in market.CATEGORIES if (c := market.load().get(k))]), f)
ENGINE = [JSC, "-m", "tools/prerender.js", "--"] if Path(JSC).exists() else [shutil.which("node") or "node", "tests/run.mjs", "tools/prerender.js"]
out = subprocess.run([*ENGINE, f.name], cwd=ROOT, capture_output=True, encoding="utf8")  # jsc는 한글이 든 전체 경로를 못 연다
Path(f.name).unlink()
if out.returncode or not out.stdout.startswith("{"):
    sys.exit(f"화면을 그리지 못했습니다\n{out.stdout[:500]}{out.stderr[:500]}")
data = ROOT / "shared/screens.json"
text = json.dumps(json.loads(out.stdout), ensure_ascii=False, indent=1) + "\n"
if "--check" in sys.argv:
    same = data.exists() and data.read_text("utf8") == text
else:
    data.write_text(text, "utf8")

import pages  # noqa: E402  screens.json 을 읽으므로 쓴 다음에 부른다

index = ROOT / "web/index.html"
html = pages.Pages(links=pages.SITE).shell("")
if "--check" in sys.argv:
    # 추천 브랜드 목록은 서버가 그때그때 채우므로 견주지 않는다
    same = same and pages.without_spot(index.read_text("utf8")) == pages.without_spot(html)
    print("같습니다" if same else "다릅니다. python3 tools/prerender.py 를 돌려 주세요")
    sys.exit(not same)
index.write_text(html, "utf8")
print("web/index.html", len(html.encode()), "바이트")

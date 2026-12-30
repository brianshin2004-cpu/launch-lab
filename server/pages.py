"""검색엔진과 처음 온 사람이 바로 읽는 HTML. 게임 화면(/, /test, /simulation)의 첫 HTML과 자료 페이지를 서버에서 그린다."""
import datetime, json, os, re
from html import escape as e
from pathlib import Path
from urllib.parse import quote

import market

ROOT = Path(__file__).resolve().parent.parent
SITE = (os.environ.get("SITE_URL") or os.environ.get("RENDER_EXTERNAL_URL") or "https://launch-lab-x0og.onrender.com").rstrip("/")
GENRANK = "https://www.genrank.com/ko-kr"
# 나라마다 젠랭크 지수가 따로 있다: 우리 주소, 이름, 젠랭크 주소, 게임의 시장, 재는 주기
LANDS = {"ko": ("", "한국", "ko-kr", "KR", "매주"), "en": ("us", "북미", "en-us", "US", "매달"), "ja": ("jp", "일본", "ja-jp", "JP", "매달")}
S = json.loads((ROOT / "shared/screens.json").read_text("utf8"))
# 구글과 네이버에서 사이트 주인임을 확인할 때 받는 글자. 비밀이 아니며, 있을 때만 첫 HTML에 적는다
OWNER = [(name, os.environ.get(key, "").strip()) for name, key in (("google-site-verification", "GOOGLE_SITE_VERIFICATION"), ("naver-site-verification", "NAVER_SITE_VERIFICATION"))]
# 게임 화면: 제목, 설명, 공유 그림
GAME = {
    "": ("내일 첫 재고, 몇 개 주문할까? | Launch Lab", "첫 재고를 주문하는 1인 판매자가 답장 직전에 여는 계산서. 답장을 누르면 석 달 뒤 안 팔릴 물건이 쏟아집니다. 몇 개로 줄일지, 무엇을 물을지 나옵니다. 출처: GenRank.com", "og-bury.png"),
    "test": ("창업가 유형 테스트 | 나도 CEO 재질일까?", "질문 10개, 1분이면 끝나는 창업가 유형 테스트. 밤샘 공방 장인부터 숫자 보는 전략가까지 여덟 유형 중 나는 누구인지 보고 어울리는 창업 아이템을 추천받으세요.", "og-types.png"),
    "simulation": ("24개월 창업 시뮬레이션 | Launch Lab", "제품, 가격, 원가, 나라를 정하고 24개월 동안 가게를 운영해 봅니다. 경쟁 브랜드와 난이도는 GenRank.com이 잰 실제 AI 추천 횟수로 정해집니다.", "og-bury.png"),
    "letter": ("2년 뒤에서 편지가 왔습니다 | 나도 CEO 재질일까?", "첫 주문을 앞둔 친구가 2년 뒤의 자신에게서 받은 편지입니다. 열어 보고, 내 주문으로도 한 통 받아 보세요. 편지 속 숫자는 가상이고 AI 추천 데이터 출처는 GenRank.com입니다.", "og-letter.png"),
}
NAV = [("", "창업 게임", "게임"), ("empty-seats", "주인 없는 질문", "빈자리"), ("market", "시장 탐정", "탐정"), ("test", "유형 테스트", "유형")]  # 끝은 휴대폰에서 쓰는 짧은 이름


def url(kind, slug=""):
    return f"/{kind}/{quote(slug, safe='')}" if slug else f"/{kind}"


def gr(kind, slug, text="GenRank.com에서 보기", cls="src", lang="ko"):
    """그 숫자가 나온 젠랭크 페이지. c 분야, e 브랜드, q 질문"""
    return f'<a class="{cls}" href="https://www.genrank.com/{LANDS[lang][2]}/{kind}/{quote(slug, safe="")}" target="_blank" rel="noopener">{e(text)}</a>'


def day(iso):
    y, m, d = iso.split("-")
    return f"{y}년 {int(m)}월 {int(d)}일"


def pct(a, b):
    v = a / b * 100 if b else 0
    return f"{v:.1f}" if v < 10 else f"{v:.0f}"


def level(d):
    return "매우 어려움" if d > .7 else "어려움" if d > .55 else "보통" if d > .4 else "쉬운 편"


def period(c):
    if c["from"] == c["week"]:
        return f"{day(c['week'])} 주"
    return f"{day(c['from'])} 주부터 {day(c['week'])} 주까지"


def tag(kind):
    return {"real": '<span class="tag real">젠랭크</span>', "calc": '<span class="tag calc">계산</span>'}[kind]


def bars(items):
    """(이름 HTML, 횟수, 전체, 오른쪽 글). 막대 길이는 적힌 비율 그대로다(꽉 차면 100%)"""
    return "".join(f'<div class="hb"><span>{n}</span><span class="t"><i style="width:{a / b * 100 if b else 0:.1f}%"></i></span><span class="n">{t}</span></div>' for n, a, b, t in items)


def ld(obj):
    return '<script type="application/ld+json">' + json.dumps({"@context": "https://schema.org", **obj}, ensure_ascii=False).replace("<", "\\u003c") + "</script>"


def scripts(root):
    """root 가 차례로 부르는 스크립트 전부. 미리 알려 주면 브라우저가 네 번에 나눠 묻지 않고 한꺼번에 받는다"""
    js = (ROOT / "web/js").resolve()
    seen = [root]
    for name in seen:
        for x in re.findall(r"""(?m)(?:\bfrom|^import)\s*['"](\.[^'"]+)['"]""", (js / name).read_text("utf8")):
            x = (js / name).parent.joinpath(x).resolve().relative_to(js).as_posix()
            if x not in seen:
                seen.append(x)
    return seen


def early(root, base=""):
    return "\n".join(f'<link rel="modulepreload" href="{base}js/{x}">' for x in scripts(root))


PRELOAD = {"main.js": early("main.js"), "detective.js": early("detective.js", "/")}


def names(L, room=36):
    """검색 결과의 설명은 80자쯤에서 잘린다. 이름은 자리가 되는 만큼만 적는다"""
    out = [L[0] if len(L[0]) <= room else L[0][:room - 1] + "…"]
    for x in L[1:3]:
        if len(", ".join([*out, x])) > room:
            break
        out.append(x)
    return ", ".join(out)


def head(path, title, desc, image="og-bury.png", extra="", base=""):
    title = title.removesuffix(" | Launch Lab") if len(title) > 40 else title  # 긴 제목은 뒤가 잘린다. 사이트 이름은 검색엔진이 따로 보여 준다
    here = SITE + (path if path != "/" else "/")
    return f"""<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{e(title)}</title>
<meta name="description" content="{e(desc)}">
<link rel="canonical" href="{here}">
<meta property="og:type" content="website">
<meta property="og:site_name" content="Launch Lab">
<meta property="og:locale" content="ko_KR">
<meta property="og:url" content="{here}">
<meta property="og:title" content="{e(title)}">
<meta property="og:description" content="{e(desc)}">
<meta property="og:image" content="{SITE}/{image}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{e(title)}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}/{image}">
<meta name="theme-color" content="#1d2b38">
<link rel="icon" href="{base}favicon.ico" sizes="48x48">
<link rel="icon" href="{base}icon-192.png" type="image/png" sizes="192x192">
<link rel="apple-touch-icon" href="{base}icon-192.png">
<link rel="preload" href="{base}font/galmuri11-bold.woff2" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{base}css/app.css">
{"".join(f'<meta name="{k}" content="{e(v)}">{chr(10)}' for k, v in OWNER if v) if path == "/" else ""}{extra}"""


def without_spot(html):
    return re.sub(r"(?s)<!--spot-->.*?<!--/spot-->", "", html)


class Pages:
    """links: 자료 페이지 주소 앞에 붙일 것. 서버에서는 비우고, 화면 파일만 올리는 곳에서는 서버 주소를 쓴다."""

    def __init__(self, store=None, links=""):
        self.store, self.links = store or market.Store(), links

    def cats(self):
        return [(k, c) for k in market.CATEGORIES if (c := self.store.get(k)) and c["brands"]]

    # ---- 시장 탐정
    def find(self, f, c, level="h3"):
        """발견 하나: 한 줄 결론, 근거 숫자, 원본과 측정 주, 게임으로 가는 단추"""
        n, u = c["name"], lambda kind, slug: self.links + url(kind, slug)  # noqa: E731
        if f["kind"] == "gap":
            b, q, first = f["brand"], f["b"], f["b"]["brands"][0]
            title = f'{n} {b["rank"]}위 {b["name"]}, 질문만 바꿨는데 {f["diff"]:.1f}%p 차이'
            text = self.meaning(f)
            rows = ""
            how = f'막대는 질문마다 AI 답변 {f["n"]}개 가운데 이 이름이 나온 비율입니다. {gr("e", b["slug"], "브랜드 원본")}'
        elif f["kind"] == "hidden":
            q = f["q"]
            title = f'"{q["text"]}"의 1위는 분야 {f["at"]}위 {f["name"]}' if f["at"] else f'"{q["text"]}"의 1위는 분야 {q["listed"]}위 안에도 없는 {f["name"]}'
            text = f'{e(n)} 순위표 위쪽만 보면 놓치는 이름입니다. 이 질문에서는 {f["n"]}번 중 {f["a"]}번으로 가장 자주 불렸습니다. 분야 1위가 아니어도 질문 하나의 1위는 될 수 있다는 뜻입니다.'
            at = dict(zip([x[0] for x in q["brands"]], q["place"]))
            rows = [(f'{e(x[1])} <span class="sub tiny">분야 {f"{at[x[0]]}위" if at[x[0]] else "순위 밖"}</span> {gr("e", x[0], "원본")}', x[2], x[3], f"{x[2]}/{x[3]} <b>{x[2] / x[3] * 100:.1f}%</b>") for x in q["brands"][:4]]
            how = f'막대는 이 질문의 AI 답변 가운데 이름이 나온 비율입니다. {gr("q", q["slug"], "질문 원본")}'
        else:
            q = None
            share = f["share"] * 100
            title = f'{n}, 상위 5곳을 다 합쳐도 {share:.0f}%'
            text = f'순위표에 오른 {f["listed"]}개 이름이 불린 횟수를 모두 더해 보니 상위 5곳의 몫은 {share:.0f}%였습니다. 나머지 {100 - share:.0f}%는 6위부터 {f["listed"]}위까지 나눠 가졌습니다. {"큰 이름 몇 곳이 독차지한 시장이 아닙니다." if share < 40 else "상위 몇 곳에 추천이 몰린 시장입니다."}'
            rows = [(f"1위부터 5위 {gr('c', f['key'], '원본')}", share, 100, f"{share:.0f}%"), (f"6위부터 {f['listed']}위", 100 - share, 100, f"{100 - share:.0f}%")]
            how = "막대는 순위표 이름들이 불린 횟수의 합에서 차지하는 몫입니다."
        label = {"gap": "질문별 추천 차이", "hidden": "숨은 강자", "even": "추천 쏠림"}[f["kind"]]
        week = day((q or c)["week"])
        go = f'/simulation?cat={quote(f["key"])}' + (f'&amp;ask={quote(q["slug"], safe="")}' if q else "")
        return f"""<article class="find"><p class="tiny"><b class="no">{label}</b> <span class="sub">{week} 주까지 4주 측정</span></p><{level}>{e(title)}</{level}><p>{text}</p>
<div class="proof">{bars(rows) if rows else self.duel(f)}<p class="tiny sub">{how} 횟수 {tag('real')} 비교와 해석 {tag('calc')}</p></div><a class="pbtn go" href="{self.links}{go}">{'이 질문을 노리고 창업하기' if q else '이 분야로 창업하기'}</a>{self.keep(f, c) if f["kind"] == "gap" else ""}</article>"""

    def meaning(self, f):
        q, b, first = f["b"], f["brand"], f["b"]["brands"][0]
        rest = "" if first[0] == b["slug"] else f' 이 질문에서 가장 자주 불린 이름은 <b>{e(first[1])}</b>({first[2]}/{first[3]})입니다.'
        return f'"{e(f["a"]["text"])}"라고 물으면 {f["n"]}번 중 {f["x"]}번 나오는 이름이, "{e(q["text"])}"에는 {f["y"]}번 나왔습니다.{rest} 같은 분야라도 질문을 좁히면 겨룰 상대가 바뀝니다.'

    def duel(self, f, lang="ko"):
        """같은 브랜드, 두 질문. 막대는 0%부터 100%까지 그대로"""
        row = lambda q, x, cls: f'<div class="ask1"><span>{self.asklink(q, lang)}</span><b>{x}/{f["n"]} <i>{x / f["n"] * 100:.1f}%</i></b></div><div class="meter {cls}"><i style="width:{x / f["n"] * 100:.1f}%"></i></div>'  # noqa: E731
        return f"""{row(f['a'], f['x'], '')}{row(f['b'], f['y'], 'low')}<div class="diff"><span>두 질문의 추천 비율 차이 {tag('calc')}</span><strong>{f['diff']:.1f}%p</strong></div>"""

    def asklink(self, q, lang):
        text = e(q["text"]) if lang != "ko" else f'<a href="{self.links}{url("questions", q["slug"])}">{e(q["text"])}</a>'
        return f'{text} {gr("q", q["slug"], "질문 원본", lang=lang)}'

    def keep(self, f, c):
        """창업 노트에 담을 내용. 단추가 이 값을 브라우저에 저장한다"""
        lang, key = c.get("lang", "ko"), market.split(f["key"])[1]
        note = {"lang": lang, "key": key, "cat": c["name"], "week": f["a"]["week"], "brand": [f["brand"]["slug"], f["brand"]["name"]], "a": [f["a"]["slug"], f["a"]["text"], f["x"], f["n"]], "b": [f["b"]["slug"], f["b"]["text"], f["y"], f["n"]]}
        return f'<button type="button" class="pbtn" data-note="{e(json.dumps(note, ensure_ascii=False))}">나의 창업 노트에 저장</button>'

    # ---- 시장 탐정 책상: 시장과 분야를 고르고, 두 질문을 견주고, 게임이나 노트로 간다
    def desk(self, key, c, title, lead):
        lang, name = c.get("lang", "ko"), market.split(key)[1]
        land, f = LANDS[lang], market.gap(c)
        there = lambda l, k: url("market", market.slug_of(k)) + (f"/{LANDS[l][0]}" if l != "ko" else "")  # noqa: E731
        has = lambda l, k: self.store.get(k if l == "ko" else f"{l}:{k}")  # noqa: E731
        lands = "".join(f'<option value="{there(l, name if has(l, name) else "products-home-decor")}"{" selected" if l == lang else ""}>{x[1]}</option>' for l, x in LANDS.items() if has(l, "products-home-decor"))
        kinds = "".join(f'<option value="{there(lang, k)}"{" selected" if k == name else ""}>{e(x["name"])}</option>' for k in market.CATEGORIES if (x := has(lang, k)))
        old = market.stale(c)
        state = f'<b class="dotted {"old" if old else ""}">{"저장본" if old else "최신 측정"}</b> {period(c)}. ' + ("새 측정이 나왔을 수 있어 서버가 뒤에서 확인합니다. 그동안 저장해 둔 값을 보여 드립니다." if old else f"{land[1]} 지수는 {land[4]} 새로 나옵니다.")
        pick = f"""<section class="panel pick" aria-label="시장과 분야 고르기"><div class="f"><label for="land">시장</label><select id="land" data-jump autocomplete="off">{lands}</select></div><div class="f"><label for="kind">분야</label><select id="kind" data-jump autocomplete="off">{kinds}</select></div><p class="tiny" id="state" role="status">{state}</p></section>"""
        thin = f and f["n"] < market.ENOUGH
        if f:
            low = f["b"]
            go = f'/simulation?cat={quote(name)}' + (f'&amp;ask={quote(low["slug"], safe="")}' if lang == "ko" else f"&amp;to={land[3]}")
            say = f'<p class="warn">질문마다 답변이 {f["n"]}개뿐입니다. 한두 번의 답으로 비율이 크게 바뀌므로 발견으로 단정하지 않고 참고로만 보여 드립니다.</p>' if thin else f"<p>{self.meaning(f)}</p>"
            find = f"""<section class="panel big1"><p class="tiny"><b class="no">{'표본이 적어 참고만' if thin else '질문별 추천 차이'}</b></p><h2>{e(f['brand']['name'])}, 질문에 따라 추천 비율이 {f['diff']:.1f}%p 다릅니다</h2><p class="sub">{land[1]}, {e(c['name'])} {f['brand']['rank']}위. 질문마다 AI 답변 {f['n']}개, {period(f['a'])} 측정 {tag('real')}</p>
{self.duel(f, lang)}{say}<p class="tiny sub">AI 답변에 이름이 나온 비율입니다. 판매량, 시장점유율, 구매 의도가 아닙니다. 같은 측정 주, 같은 답변 수인 질문끼리만 비교합니다.</p>
<p class="tiny from">출처: GenRank.com {gr('e', f['brand']['slug'], '브랜드 원본', lang=lang)} {gr('q', f['a']['slug'], '질문 1 원본', lang=lang)} {gr('q', f['b']['slug'], '질문 2 원본', lang=lang)} {gr('c', name, '분야 원본', lang=lang)}</p></section>"""
            act = f"""<section class="panel act1"><h2>이제 어떤 전략을 실험할까요?</h2><p>{'추천이 비어 있는 질문을 노려, 글로 알릴지 광고로 알릴지 정해 봅니다.' if lang == 'ko' else f'같은 분야로 한국에서 가게를 열고, 관심 시장 칸에 {land[1]} 표시를 해 둡니다. 언제 진출할지는 게임에서 정합니다.'}</p><a class="pbtn go" href="{go}">이 시장에서 창업 실험하기</a>{self.keep({**f, 'key': key}, c)}<p class="tiny" id="noted" role="status"></p></section>"""
        else:
            find = f"""<section class="panel big1"><p class="tiny"><b class="no">분석 불가</b></p><h2>견줄 수 있는 질문이 아직 없습니다</h2><p>같은 브랜드가 같은 주에, 같은 수의 답변으로 측정된 질문이 두 개 있어야 비율을 비교할 수 있습니다. 이 분야는 그 조건을 채우지 못해 아무 차이도 만들어 내지 않았습니다.</p><p class="tiny from">출처: GenRank.com {gr('c', name, '분야 원본', lang=lang)}</p></section>"""
            act = f"""<section class="panel act1"><h2>다른 분야를 골라 보세요</h2><p>분석이 없어도 이 분야로 창업해 볼 수는 있습니다.</p><a class="pbtn go" href="/simulation?cat={quote(name)}">이 분야로 창업해 보기</a></section>"""
        return f"""<div class="who2"><img src="/img/owl.png" width="372" height="320" alt="부엉이 탐정"><div><h1>{title}</h1><p class="lead">{lead}</p></div></div>
{pick}<div class="desk">{find}<aside>{act}<section class="panel" id="notes"><h2>나의 창업 노트</h2><p class="sub tiny">저장한 분석은 이 브라우저에만 남습니다. 새 측정이 나오면 그때와 비교할 수 있습니다.</p><noscript>노트를 쓰려면 자바스크립트를 켜 주세요.</noscript></section></aside></div>"""

    # ---- 이번 주 랭킹: 지난 측정과 견준 상위 10위
    def moved(self, x, here):
        """순위 옆 표시. here: 10위 안에 있는 이름인가"""
        _, _, now, was = x
        if not was:
            return '<b class="mv new">새 이름</b> <span class="sub tiny">지난 측정 순위 없음</span>'
        if here and was > market.TOP:
            return f'<b class="mv new">새로 진입</b> <span class="sub tiny">지난 {was}위</span>'
        if now == was:
            return '<span class="mv">그대로</span>'
        return f'<b class="mv {"up" if now < was else "down"}">{"▲" if now < was else "▼"} {abs(now - was)}</b> <span class="sub tiny">지난 {was}위</span>'

    def ranking(self, key, c):
        """분야 하나의 순위 변화"""
        lang, name = c.get("lang", "ko"), market.split(key)[1]
        m, head = market.changes(c), f'이번 {"주" if lang == "ko" else "달"} 랭킹'
        if not m:
            why = "젠랭크가 준 이번 측정 자료에 견줄 지난 순위가 없어 오르내림을 적지 않습니다." if "moves" in c else "지난 측정과 견줄 순위를 아직 받지 못했습니다. 받기 전에는 오르내림을 적지 않습니다."
            return f'<section class="card" id="ranking"><h2>{head}</h2><p class="sub">{why} {gr("c", name, "젠랭크 순위표", lang=lang)}</p></section>'
        known = {b["slug"] for b in c["brands"]} if lang == "ko" else set()
        link = lambda x: f'<a href="{url("brands", x[0])}">{e(x[1])}</a>' if x[0] in known else f"{e(x[1])} {gr('e', x[0], '원본', lang=lang)}"  # noqa: E731
        rows = "".join(f'<li><b class="num">{x[2]}</b><span>{link(x)}</span><span class="mvs">{self.moved(x, True)}</span></li>' for x in m["top"])
        out = "".join(f'<li>{e(x[1])} <span class="sub tiny">지난 {x[3]}위, 지금 {x[2]}위</span> {gr("e", x[0], "원본", lang=lang)}</li>' for x in m["out"])
        gone = len(m["new"]) - len(m["out"])
        return f"""<section class="card" id="ranking"><h2>{head} {tag('real')}</h2><p class="sub tiny">{day(m['week'])} 측정 순위를 {day(m['before'])} 측정 순위와 견주었습니다. 순위는 젠랭크가 매긴 그대로이고, 몇 칸 움직였는지만 셌습니다 {tag('calc')}. {gr('c', name, '전체 순위', lang=lang)}</p>
<ol class="rk">{rows}</ol>{f'<h3>10위 밖으로 내려간 이름</h3><ul>{out}</ul>' if out else ''}{f'<p class="sub tiny">10위 밖으로 내려간 이름 가운데 {gone}개는 지금 50위 안에 없어 적지 않았습니다.</p>' if out and gone > 0 else ''}</section>"""

    def rankings(self):
        """여덟 분야 가운데 어디가 가장 많이 움직였나"""
        L = [(k, c, m) for k, c in self.cats() if (m := market.changes(c))]
        if not L:
            return ""
        L.sort(key=lambda x: (-len(x[2]["new"]), -x[2]["moved"]))
        names = lambda xs, f: "<span>" + ", ".join(f(x) for x in xs[:2]) + (f" 외 {len(xs) - 2}곳" if len(xs) > 2 else "") + "</span>" if xs else '<span class="sub">없음</span>'  # noqa: E731
        rows = "".join(f"""<tr><td><a href="{url('market', market.slug_of(k))}#ranking">{e(c['name'])}</a></td><td data-th="오른 이름">{names(m['up'], lambda x: f'{e(x[1])} <b class="mv up">▲ {x[3] - x[2]}</b>')}</td><td data-th="새로 든 이름">{names(m['new'], lambda x: f'{e(x[1])} <b class="mv new">{x[2]}위</b>')}</td><td data-th="내려간 이름">{names(m['down'] + m['out'], lambda x: f'{e(x[1])} <b class="mv down">▼ {x[2] - x[3]}</b>')}</td><td class="tiny" data-th="견준 두 주"><span><span class="day">{e(m['before'])}</span> <br><span class="day">{e(m['week'])}</span></span></td><td data-th="젠랭크">{gr('c', k, '원본')}</td></tr>""" for k, c, m in L)
        k, c, m = L[0]
        some = len(L) < len(self.cats())
        tied = [x for x in L if len(x[2]["new"]) == len(m["new"])]
        most = ", ".join(f"<b>{e(x[1]['name'])}</b>" for x in tied) + (f"({len(m['new'])}곳)" if len(tied) == 1 else f" {len(tied)}개 분야(각 {len(m['new'])}곳)")
        say = f'10위 안에 새 이름이 가장 많이 들어온 분야는 {most}입니다. 순위가 굳은 분야보다 새 가게가 끼어들 여지를 시험해 보기 좋습니다.' if m["new"] and not some else f'<b>{e(c["name"])}</b>에서는 상위 10자리 가운데 {m["moved"]}자리가 바뀌었습니다.'
        return f"""<section class="card" id="ranking"><h2>이번 주 랭킹 {tag('real')}</h2><p>{say} <a href="{self.links}/simulation?cat={quote(k)}">{e(c['name'])} 분야로 창업해 보기</a></p><div class="scroll"><table><thead><tr><th>분야</th><th>오른 이름</th><th>10위 안에 새로 든 이름</th><th>내려간 이름</th><th class="day">견준 두 주</th><th class="day">젠랭크</th></tr></thead><tbody>{rows}</tbody></table></div><p class="sub tiny" style="margin-top:10px">젠랭크가 매긴 순위를 지난 측정 순위와 견준 것입니다. 움직인 칸 수는 게임이 셌습니다 {tag('calc')}. 상위 10위에서 일어난 일만 봅니다.{' 지난 순위를 받은 분야만 실었습니다.' if some else ''}</p></section>"""

    def abroad(self, key, lang):
        """북미와 일본: 한국 주소가 없는 브랜드와 질문이라 모두 젠랭크 원본으로 잇는다"""
        c, land = self.store.get(f"{lang}:{key}"), LANDS[lang]
        if not c or not c["brands"]:
            return None
        n = c["name"]
        brands = bars([(f'{b["rank"]}. {e(b["name"])} {gr("e", b["slug"], "원본", lang=lang)}', b["mentions"], b["trials"], f'{b["mentions"]}/{b["trials"]}') for b in c["brands"]])
        asks = "".join(f'<li><span>{e(q["text"])} {gr("q", q["slug"], "원본", lang=lang)}</span><span class="sub tiny">가장 자주 나온 이름: {", ".join(f"{e(x[1])} {x[2]}/{x[3]}" for x in q["brands"][:3])}</span></li>' for q in c["questions"])
        body = f"""{self.desk(f'{lang}:{key}', c, f'시장 탐정: {land[1]}의 {e(n)}', f'{land[1]} 손님이 자기 말로 물었을 때 AI가 부른 이름입니다. 질문은 원문 그대로 옮겼습니다.')}
<div class="grid2"><section class="card"><h2>AI가 추천하는 브랜드 {tag('real')}</h2><p class="sub tiny" style="margin:4px 0 10px">AI 답변 가운데 이름이 나온 횟수, {period(c)}. 순서는 젠랭크 순위입니다. {gr('c', key, '전체 순위', lang=lang)}</p>{brands}</section>
<section class="card"><h2>손님이 AI에게 묻는 말 {tag('real')}</h2><ol class="q">{asks}</ol></section></div>
{self.ranking(f'{lang}:{key}', c)}
<p class="sub">한국의 같은 분야: <a href="{url('market', market.slug_of(key))}">{e(n)}</a></p>"""
        return self.doc(f"{url('market', market.slug_of(key))}/{land[0]}", f"{land[1]} {n} 시장: AI 추천 브랜드와 질문 비교 | Launch Lab", f"{land[1]}에서 {n} 추천을 물으면 AI가 자주 부르는 브랜드: {names([b['name'] for b in c['brands']])}. {day(c['week'])} 주 측정, 출처: GenRank.com", body, read=c["read"], trail=[("market", "시장 탐정"), (url("market", market.slug_of(key))[1:], n)], here="market")

    def facts(self, lang, key):
        """노트가 저장한 값과 지금 값을 견줄 때 읽는다"""
        c = self.store.get(key if lang == "ko" else f"{lang}:{key}") if lang in LANDS and key in market.CATEGORIES else None
        return c and {"week": c["week"], "old": market.stale(c), "qs": [[q["slug"], q["week"]] for q in c["questions"]], "brands": {b["slug"]: {q["slug"]: x[1:3] for q in c["questions"] for x in q["top"] if x[0] == b["slug"]} for b in c["brands"]}}

    def best(self, n):
        """분야를 통틀어 가장 의외인 발견. 같은 분야와 같은 종류가 이어지지 않게 고른다"""
        L = sorted(((f, c) for k, c in self.cats() for f in market.finds(k, c) if f["kind"] != "even"), key=lambda x: -x[0]["weight"])
        out = []
        for kind in ("gap", "hidden"):
            out += [next(((f, c) for f, c in L if f["kind"] == kind and f["key"] not in [x["key"] for x, _ in out]), None)]
            out = [x for x in out if x]
        rest = [x for x in L if x[0]["key"] not in [f["key"] for f, _ in out]]
        for x in rest:
            if x[0]["key"] not in [f["key"] for f, _ in out]:
                out.append(x)
        return out[:n]

    def clue(self, slug):
        """게임이 가게를 열 때 읽는 발견 하나"""
        for k, c in self.cats():
            for q in c["questions"]:
                if q["slug"] == slug and q["brands"]:
                    lost = next((b for b in c["brands"][:3] for x in q.get("top", []) if x[0] == b["slug"] and x[2] >= market.ENOUGH and not x[1] and not x[3]), None)
                    return {"slug": slug, "text": q["text"], "key": k, "name": c["name"], "week": q["week"], "top": [x[1:] for x in q["brands"][:3]], "lost": lost and [lost["rank"], lost["name"]], "cites": [[t, round(a / b, 3)] for t, a, b in c["types"][:2]]}
        return None

    # ---- 분야 1위와 질문 1위
    def lead(self, most, page=False):
        """분야 순위만 보고 물건을 고르면 틀리는 까닭. 첫 화면에는 세 줄, 시장 탐정에는 모두"""
        x = market.leaders(self.cats())
        rows, other, gone = x["rows"], x["other"], x["gone"]
        if len(rows) < 10 or len(other) * 2 < len(rows):  # 자료가 적거나 그렇지 않으면 말하지 않는다
            return ""
        seen, pick = set(), []
        for r in gone + other:  # 분야가 겹치지 않게
            if r["key"] not in seen:
                seen.add(r["key"])
                pick.append(r)
        pick = rows if page else sorted(pick, key=lambda r: -r["q"]["volume"])[:most]
        like = lambda r: ' <small>이름이 비슷한 다른 상품은 나옴</small>' if not r["said"] and r["like"] else ""  # noqa: E731
        body = "".join(f"""<tr><td data-th="질문"><span><a href="{self.links}{url('questions', r['q']['slug'])}">{e(r['q']['text'])}</a>{f" <small>월 검색 {r['q']['volume']:,}</small>" if r['q']['volume'] else ''}</span></td><td data-th="분야 1위"><span>{e(r['lead']['name'])} <b class="num">{r['said']}/{r['asked']}</b>{like(r)}</span></td><td data-th="이 질문의 1위"><span>{e(r['name'])} <b class="num">{r['a']}/{r['n']}</b> {gr('q', r['q']['slug'], '원본')}</span></td><td><a class="btn small" href="{self.links}/?ask={quote(r['q']['slug'], safe='')}" data-act="askpick" data-id="{e(r['q']['slug'])}">이 질문으로 주문 계산</a></td></tr>""" for r in pick)
        more = "" if page else f'<p><a href="{self.links}/market#leaders">질문 {len(rows)}개 모두 보기</a></p>'
        week = max(r["q"]["week"] for r in rows)
        return f"""<section class="{'card ' if page else ''}leads" id="leaders"><h2>분야 1위를 경쟁자로 보면, 질문 {len(rows)}개 중 {len(other)}개에서 상대를 잘못 봅니다</h2><p class="lead1">분야에서 AI가 가장 많이 추천하는 이름과, 손님의 질문 하나에서 가장 많이 나온 이름을 견주었습니다. {len(other)}개 질문에서 서로 다른 회사였고, {len(gone)}개 질문에서는 분야 1위가 한 번도 나오지 않았습니다. 겨룰 상대는 분야가 아니라 질문마다 정해집니다.</p>
<div class="scroll"><table><thead><tr><th>손님의 질문</th><th>분야 1위가 나온 횟수</th><th>이 질문에서 가장 많이 나온 이름</th><th>해 보기</th></tr></thead><tbody>{body}</tbody></table></div><p class="tiny sub">횟수는 {day(week)} 주까지 4주 동안의 AI 답변 가운데 이름이 나온 답변 수입니다 {tag('real')}. 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a>. 두 순위를 잇고 센 것은 Launch Lab입니다 {tag('calc')}. 이름이 비슷하면 같은 회사로 보아 다르다고 세지 않았습니다. 한 분야에 종류가 다른 물건이 섞여 있어 생기는 차이도 들어 있습니다. 분야마다 많이 찾는 질문 3개만 보았으므로 다른 질문까지 넓혀 말할 수 없고, 판매량이 아닙니다.</p>{more}</section>"""

    # ---- 주인 없는 질문
    def free(self, most, page=False):
        """많이 찾는데 AI 답이 갈린 질문. 첫 화면에는 몇 개만, 제 페이지에는 모두"""
        x = market.empty(self.cats())
        if not x["free"] or not x["seen"]:
            return ""
        top, held, rho = x["seen"][:3], max(x["held"], key=lambda r: r["share"], default=None), x["tie"]
        loose = all(r["share"] < .5 for r in top)
        title = "많이 찾는 물건이라고 이미 늦은 건 아니었습니다" if loose and (rho is None or rho < .3) else "많이 찾는데 아직 주인 없는 질문"
        lo, hi = min(r["share"] for r in top), max(r["share"] for r in top)
        say = f"가장 많이 찾는 질문 {len(top)}개에서 1위 이름은 AI 답변 " + (f"{top[0]['n']}번 중 {min(r['a'] for r in top)}번에서 {max(r['a'] for r in top)}번" if len({r["n"] for r in top}) == 1 else f"100번 중 {lo * 100:.0f}번에서 {hi * 100:.0f}번") + ("만 나옵니다." if loose else " 나옵니다.")
        if held:
            q = held["q"]
            often = f"한 달에 {q['volume']:,}번 찾는 " if q['volume'] else ''
            say += f" 반대로 {often}\"{e(q['text'])}\"에서는 {e(held['name'])} 하나가 {held['a']}번을 차지합니다."
        if rho is not None:
            word = "거의 관계가 없었습니다" if abs(rho) < .3 else "함께 가는 편이었습니다" if rho > 0 else "거꾸로 가는 편이었습니다"
            say += f" 검색량이 잡힌 질문 {len(x['seen'])}개를 모두 견주니, 많이 찾는 것과 1위가 굳은 것은 {word}(순위 상관 {rho:.2f})."
        rows = "".join(f"""<li><a class="qn" href="{self.links}{url('questions', r['q']['slug'])}">{e(r['q']['text'])}</a><span class="vol"><b class="num">{f"{r['q']['volume']:,}" if r['q']['volume'] else '-'}</b> 월 검색</span><span class="seat" role="img" aria-label="답변 {r['n']}번 중 1위 이름이 나온 것은 {r['a']}번">{''.join('<i class="on"></i>' if i < r['a'] else '<i></i>' for i in range(r['n']))}</span><span class="who1st">지금 1위 {e(r['name'])} {gr('e', r['slug'], '원본')}</span><span class="need">1위보다 1회 많으면 <b>{r['need']}번</b></span><a class="btn small" href="{self.links}/?ask={quote(r['q']['slug'], safe='')}" data-act="askpick" data-id="{e(r['q']['slug'])}">몇 개 주문할지 계산</a></li>""" for r in x["free"][:most])
        h = "h1" if page else "h2"
        note = f'네모 한 칸은 AI 답변 한 번이고, 칠한 칸은 지금 1위 이름이 나온 답변입니다. 검색 수는 네이버와 구글의 월 검색을 더한 값입니다. {day(top[0]["q"]["week"])} 주까지 4주 측정, 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a>. 순서와 "1회 많은 횟수"는 Launch Lab이 셌습니다. 그만큼 불리면 1위가 된다는 뜻은 아닙니다. 질문 수가 적어 다른 물건까지 넓혀 말할 수는 없습니다.'
        more = "" if page else f'<p><a href="{self.links}/empty-seats">주인 없는 질문 {len(x["free"])}개 모두 보기</a></p>'
        return f"""<section class="free"><{h}>{title}</{h}><p class="lead1">{say}</p><ol class="seats">{rows}</ol><p class="tiny sub">{note} {tag('real')} {tag('calc')}</p>{more}</section>"""

    def empties(self):
        L, x = self.cats(), market.empty(self.cats())
        if not x["free"]:
            return None
        held = "".join(f'<li><a href="{url("questions", r["q"]["slug"])}">{e(r["q"]["text"])}</a> {e(r["name"])} <b class="num">{r["a"]}/{r["n"]}</b></li>' for r in sorted(x["held"], key=lambda r: -r["share"]))
        body = f"""{self.free(99, True)}
<section class="card"><h2>이미 답이 굳은 질문</h2><p class="sub">답변의 절반 이상에 같은 이름이 나왔습니다. 새 가게라면 이 말로 겨루기보다 위의 질문을 노리는 편이 낫습니다.</p><ul>{held}</ul></section>
<section class="gocard"><div><h2>고른 물건, 내일 몇 개 주문할까요?</h2><p>사 오는 값과 파는 값을 넣으면 석 달 안에 다 나갈 수량을 계산합니다.</p></div><a class="pbtn go" href="/">첫 주문 계산하기</a></section>"""
        return self.doc("/empty-seats", "주인 없는 질문: 많이 찾는데 AI 답이 갈리는 물건 | Launch Lab", f"\"{x['free'][0]['q']['text']}\" 등 많이 찾지만 AI가 아직 한 이름으로 답하지 않는 질문 {len(x['free'])}개. 지금 1위가 몇 번 불렸는지 셌습니다. 출처: GenRank.com", body, read=max(c["read"] for _, c in L), here="empty-seats")

    # ---- 공급처에 물어볼 조건
    def common(self, page=False):
        """AI들은 이름에는 갈리고 조건에는 모인다. 답변 원문을 세어야 보인다. 시장 탐정에는 세 줄, 제 페이지에는 모두"""
        x = market.agree(self.cats())
        rows = [r for r in x["rows"] if r["wants"]]
        if not rows or (len(rows) < 10 and not page):
            return ""
        n, name, need = len(x["rows"]), len(x["same_name"]), len(x["same_need"])
        split = n >= 10 and need >= 2 * max(1, name)  # 그렇지 않은 주에는 이 말을 하지 않는다
        title = "AI들은 이름에는 갈리고, 조건에는 모였습니다" if split else "AI들이 함께 말한 조건"
        chk, h = market.CHECKED, "h1" if page else "h2"
        body = "".join(f"""<tr><td data-th="질문"><span><a href="{self.links}{url('questions', r['q']['slug'])}">{e(r['q']['text'])}</a>{f" <small>월 검색 {r['q']['volume']:,}</small>" if r['q']['volume'] else ''}</span></td><td data-th="가장 많이 겹친 이름"><span>{r['x']['asked']}곳 중 <b class="num">{r['x']['names'][2]}곳</b> <small>이름 {r['x']['names'][0]}가지</small></span></td><td data-th="함께 말한 조건"><span>{', '.join(f'{e(t)} <b class="num">{a}/{r["x"]["asked"]}</b>' for t, a, _ in r['wants'][:99 if page else 3])} {gr('q', r['q']['slug'], '원본')}</span></td><td><a class="btn small" href="{self.links}/?ask={quote(r['q']['slug'], safe='')}#needs" data-act="askpick" data-id="{e(r['q']['slug'])}">물어볼 글 만들기</a></td></tr>""" for r in (rows if page else rows[:3]))
        more = "" if page else f'<p><a href="{self.links}/supplier-questions">물건 {len(rows)}개의 조건표 모두 보기</a></p>'
        week, by = max(r["x"]["week"] for r in rows), sorted({r["x"]["asked"] for r in x["rows"]})
        where = f"{by[0]}곳" if len(by) == 1 else f"{by[0]}~{by[-1]}곳"
        say = f"답한 곳이 모두 부른 이름이 하나라도 있는 질문은 {n}개 중 {name}개였지만, 모두 말한 조건이 있는 질문은 {need}개였습니다. 나온 이름 {x['names']:,}가지 가운데 {x['alone'] / max(1, x['names']) * 100:.0f}%는 한 곳만 불렀습니다. " if split else ""
        return f"""<section class="{'' if page else 'card '}leads" id="common"><{h}>{title}</{h}><p class="lead1">같은 질문을 AI 서비스 {where}에 하고 답변 원문을 세었습니다. {say}유명한 이름은 하루 만에 될 수 없지만, 조건은 주문하기 전에 공급처에 물어 맞출 수 있습니다.</p>
<div class="scroll"><table><thead><tr><th>손님의 질문</th><th>가장 많이 겹친 이름</th><th>함께 말한 조건</th><th>해 보기</th></tr></thead><tbody>{body}</tbody></table></div><p class="tiny sub">AI마다 답변 하나씩, 질문마다 가장 최근 한 주의 답변입니다(가장 새것은 {day(week)} 주) {tag('real')}. 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a>. 원문에서 센 것은 Launch Lab입니다 {tag('calc')}. 같은 회사로 보이는 이름은 하나로 묶었고, 조건은 셋 중 둘 이상이 말한 것만 실었습니다. 조건은 이름보다 넓은 말이라 겹치기 쉽습니다. 그래서 같은 낱말을 다른 분야 답변에도 대 보았더니, 제 질문에서는 여섯 곳 중 평균 {chk['own']}곳, 다른 분야에서는 {chk['else']}곳에 나왔습니다({day(chk['week'])} 주). 낱말은 Launch Lab이 답변을 읽고 골랐습니다(<a href="https://github.com/brianshin2004-cpu/launch-lab/blob/main/shared/needs.json" target="_blank" rel="noopener">낱말표</a>). 좋다는 말인지 아쉽다는 말인지는 가리지 않았습니다. 조건을 갖추면 추천되거나 더 팔린다는 뜻은 아니며, 질문 수가 적어 다른 물건까지 넓혀 말할 수 없습니다.</p>{more}</section>"""

    def supplier(self):
        L, body = self.cats(), self.common(True)
        if not body:
            return None
        rows = [r for r in market.agree(L)["rows"] if r["wants"]]
        asks = "".join(f"<details><summary>{e(r['q']['text'])}</summary><ol>{''.join(f'<li>{e(a)}</li>' for _, _, a in r['wants'])}</ol></details>" for r in rows)
        body += f"""
<section class="card"><h2>물건마다 공급처에 이렇게 물어보세요</h2><p class="sub">위 표의 조건을 질문으로 바꾼 것입니다. 최소 수량, 납기, 불량 교환을 함께 묻는 글은 첫 주문 계산서에서 복사할 수 있습니다.</p>{asks}</section>
<section class="gocard"><div><h2>조건을 확인했다면, 몇 개 주문할까요?</h2><p>사 오는 값과 파는 값을 넣으면 석 달 안에 다 나갈 수량을 계산합니다.</p></div><a class="pbtn go" href="/">첫 주문 계산하기</a></section>"""
        return self.doc("/supplier-questions", "공급처에 물어볼 조건표: AI가 함께 말한 것 | Launch Lab", f"\"{rows[0]['q']['text']}\" 등 질문 {len(rows)}개에서 서로 다른 AI가 함께 말한 조건을 세어, 첫 발주 전에 공급처에 물을 말로 바꿨습니다. 출처: GenRank.com", body, read=max(c["read"] for _, c in L), here="market", trail=[("market", "시장 탐정")])

    # ---- AI에게 다시 물으면
    def turned(self):
        """AI가 이번 주에 부른 이름이 지난 3주에도 있었나. 합친 횟수와 이번 주 답변을 이름마다 이어야 보인다"""
        x = market.turnover(self.cats())
        if not x or not x["n"]:
            return None
        pct, part = lambda a, n: f"{a / n * 100:.0f}%", x["new"] / x["n"]  # noqa: E731
        big = "절반쯤은" if .45 <= part <= .55 else f"10개 중 {part * 10:.0f}개는"
        def line(r):  # noqa: E306
            keep = ", ".join(e(n) for n, _, _ in r["x"]["stay"]) or "없음"
            return f"""<tr><td data-th="질문"><span><a href="{url('questions', r['q']['slug'])}">{e(r['q']['text'])}</a></span></td><td data-th="이번 주"><span class="num">{r['n']}</span></td><td data-th="새 이름"><span class="rate"><b class="num">{r['new']}개 ({pct(r['new'], r['n'])})</b><i class="meter"><i style="width:{r['new'] / r['n'] * 100:.1f}%"></i></i></span></td><td data-th="4주 내내"><span><b class="num">{r['stay']}개</b> <small>{keep}</small></span></td><td data-th="GenRank">{gr('q', r['q']['slug'], '원본')}</td><td><a class="btn small" href="/?ask={quote(r['q']['slug'], safe='')}">이 물건 계산하기</a></td></tr>"""
        first, last = x["ai"][0], x["ai"][-1]
        most, least = x["rows"][0], x["rows"][-1]
        ai = "".join(f"<li><b>{e(n)}</b>: 이번 주에 부른 이름 {a}개 중 지난 3주에 없던 이름 <b class=\"num\">{b}개 ({pct(b, a)})</b>, 4주 내내 {c}개</li>" for n, a, b, c in x["ai"])
        body = f"""<h1>AI가 이번 주에 부른 이름, {big} 지난 3주에 안 부르던 이름입니다</h1>
<p class="lead1">같은 AI에게 같은 질문을 4주 동안 한 주에 한 번씩 물은 기록을 이름마다 이었습니다. 질문 {len(x['rows'])}개에서 이번 주에 부른 이름 {x['n']:,}번 중 <b>{x['new']:,}번({pct(x['new'], x['n'])})</b>은 그 AI가 지난 3주 동안 한 번도 부르지 않은 이름이고, 4주 내내 부른 이름은 <b>{x['stay']:,}번({pct(x['stay'], x['n'])})</b>뿐입니다.</p>
<div class="grid2"><section class="card"><h2>첫 주문을 앞두고 있다면</h2><ul class="why"><li>오늘 AI가 부른 이름을 따라 주문하면, 물건이 도착할 때는 부르지 않는 이름일 수 있습니다.</li><li>한 번 보고 정하지 말고 다음 측정에도 남는지 보세요. 새 측정은 일요일에 나옵니다. <a href="/sunday.ics">달력에 넣기</a></li><li>이름은 바뀌어도 AI들이 함께 말한 조건은 공급처에 물어 맞출 수 있습니다. <a href="/supplier-questions">조건표 보기</a></li></ul></section>
<section class="card"><h2>물건에 따라, AI에 따라 다릅니다</h2><ul class="why"><li>새 이름이 가장 많은 질문: "{e(most['q']['text'])}" {most['n']}개 중 {most['new']}개</li><li>새 이름이 가장 적은 질문: "{e(least['q']['text'])}" {least['n']}개 중 {least['new']}개</li><li>지난 3주에 없던 이름의 비율은 {e(first[0])} {pct(first[2], first[1])}, {e(last[0])} {pct(last[2], last[1])}로 벌어졌습니다.</li></ul></section></div>
<section class="card"><h2>어떻게 셌나요 {tag('calc')}</h2><ul class="why"><li>젠랭크 질문 페이지에는 4주를 합친 횟수와 이번 주 답변이 따로 있습니다. 둘을 AI와 이름마다 이으면 "이번 주에 나온 이름이 앞선 3주에 몇 번 있었나"가 나옵니다. 이 값은 젠랭크 화면에 없고 Launch Lab이 계산했습니다.</li><li>이름 하나를 AI마다 따로 셉니다. 4주를 다 묻지 못한 AI는 뺐습니다. 질문마다 가장 최근 4주이고, 가장 새것은 {day(x['week'])} 주까지입니다.</li><li>표기가 달라 처음 보는 이름으로 잡혔을 수 있습니다. 비슷해 보이는 이름을 모두 같은 것으로 쳐서 가장 넉넉하게 다시 세어도 <b>{x['kin']:,}번({pct(x['kin'], x['n'])})</b>이 지난 3주에 없던 이름입니다.</li><li>AI가 부르지 않는다고 안 팔린다는 뜻은 아닙니다. 질문 {len(x['rows'])}개만 본 것이라 다른 물건까지 넓혀 말할 수 없습니다.</li><li>계산: <a href="https://github.com/brianshin2004-cpu/launch-lab/blob/main/server/market.py" target="_blank" rel="noopener">server/market.py의 again</a>. 자료: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a> API <code>/questions/질문/results</code>의 <code>responses</code>와 <code>cells_4w</code> {tag('real')}</li></ul><details><summary>AI마다 보기</summary><ul>{ai}</ul></details></section>
<section class="leads turned"><h2>질문 {len(x['rows'])}개 모두 보기</h2><div class="scroll"><table><thead><tr><th>손님의 질문</th><th>이번 주에 부른 이름</th><th>지난 3주에 없던 이름</th><th>4주 내내 부른 이름</th><th>GenRank 답변</th><th>해 보기</th></tr></thead><tbody>{''.join(line(r) for r in x['rows'])}</tbody></table></div></section>
<section class="gocard"><div><h2>내 물건은 몇 개까지 주문할까요?</h2><p>사 오는 값과 파는 값을 넣으면 석 달 안에 다 나갈 수량을 계산합니다.</p></div><a class="pbtn go" href="/">첫 주문 계산하기</a></section>"""
        return self.doc("/ask-again", f"AI에게 다시 물으면 같은 걸 추천할까? 질문 {len(x['rows'])}개 4주 기록 | Launch Lab", f"AI가 이번 주에 부른 이름 {x['n']:,}번 중 {x['new']:,}번({pct(x['new'], x['n'])})은 그 AI가 지난 3주에 부르지 않은 이름이었습니다. 첫 주문 전에 물건별로 확인하세요. 출처: GenRank.com", body, "og-again.png", read=max(c["read"] for _, c in self.cats()), here="market", trail=[("market", "시장 탐정")])

    def event(self, d, name, title, text, now):
        """그날 오전 10시(한국 시간)에 알려 주는 달력 파일"""
        at = f"{d:%Y%m%d}"
        return "\r\n".join(["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Launch Lab//order sheet//KO", "BEGIN:VEVENT", f"UID:{name}-{at}@launch-lab", f"DTSTAMP:{now.astimezone(datetime.timezone.utc):%Y%m%dT%H%M%SZ}", f"DTSTART:{at}T010000Z", f"DTEND:{at}T011500Z",
                            f"SUMMARY:{title}", f"DESCRIPTION:{text}", f"URL:{SITE}/", "BEGIN:VALARM", "ACTION:DISPLAY", "TRIGGER:PT0M", f"DESCRIPTION:{title}", "END:VALARM", "END:VEVENT", "END:VCALENDAR", ""])

    def ics(self, now=None):
        """새 측정이 나오는 다음 일요일"""
        now = now or datetime.datetime.now(market.KST)
        return self.event(datetime.date.fromisoformat(market.this_week(now)) + datetime.timedelta(days=7), "order", "첫 주문 계산서 다시 보기", "이번 주 AI 추천 측정이 새로 나옵니다. 팔린 수를 적고 다시 주문할 때인지 봅니다.", now)

    def again(self, on, now=None):
        """재고를 다시 세어 볼 날. 주소에는 날짜만 있고 무엇을 얼마나 주문했는지는 담지 않는다. 쓸 수 없는 날짜면 None"""
        now = now or datetime.datetime.now(market.KST)
        try:
            d = datetime.date.fromisoformat(on) if re.fullmatch(r"[0-9]{4}-[0-9]{2}-[0-9]{2}", on) else None
        except ValueError:
            d = None
        return self.event(d, "again", "재고 세고 다시 주문할지 정하기", "첫 주문 계산서에 지금까지 팔린 수를 적으면 남은 재고가 떨어질 날과 다시 주문할 수량이 나옵니다.", now) if d and 0 <= (d - now.date()).days <= 1100 else None

    # ---- 게임 화면
    def spot(self):
        """첫 화면 아래: 지금 AI가 추천하는 브랜드. 게임에서 겨루는 상대이기도 하다"""
        if not self.cats():
            return ""
        cards = "".join(f"""<li><h3><a href="{self.links}{url('market', market.slug_of(k))}">{e(c['name'])}</a></h3><ol>{''.join(f'<li><a href="{self.links}{url("brands", b["slug"])}">{e(b["name"])}</a> <span class="sub num">{b["mentions"]}/{b["trials"]}</span></li>' for b in c['brands'][:3])}</ol>
<p class="tiny sub">난이도 {market.difficulty(c) * 100:.0f}점, {level(market.difficulty(c))}. {day(c['week'])} 주 {gr('c', k, '젠랭크 원본')}</p></li>""" for k, c in self.cats())
        lead, idx = self.lead(3), "".join(f'<li><a href="{self.links}{url("market", market.slug_of(k))}"><b>{e(c["name"])}</b></a> ' + ", ".join(f'<a href="{self.links}{url("questions", q["slug"])}">{e(q["text"])}</a>' for q in c["questions"]) + "</li>" for k, c in self.cats())
        head = re.search(r"<h2>(.*?)</h2>", lead)
        lead = f'<details class="more1"><summary>{head[1]}</summary>{lead.replace(head[0], "", 1)}</details>' if head else ""
        total = sum(len(c["questions"]) for _, c in self.cats())
        own = f"""<details class="more1"><summary>물건 {total}개와 분야 {len(self.cats())}개를 따로 보기</summary><p class="sub">물건과 분야마다 제 주소가 있습니다. 이름, 함께 말한 조건, 다시 물었을 때의 결과를 한 페이지에 모았습니다.</p><ul class="idx">{idx}</ul></details>""" if total else ""
        free = self.free(4)
        free = f'<details class="more1"><summary>많이 찾는데 아직 주인 없는 질문</summary>{free}</details>' if free else ""
        return f"""{own}{lead}{free}<details class="more1"><summary>지금 AI가 추천하는 브랜드 (분야 {len(self.cats())}개)</summary><h2>지금 AI가 추천하는 브랜드가 내 경쟁자입니다</h2><p class="sub">숫자는 최근 4주 동안 AI 답변 가운데 그 이름이 나온 횟수이고, 순서는 AI마다 비중을 둔 젠랭크 순위입니다. 분야를 누르면 새 가게가 들어갈 틈이 있는지 볼 수 있습니다. 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a></p><ul class="spot">{cards}</ul></details>"""

    def shell(self, name):
        title, desc, image = GAME[name]
        site = {"@type": "WebSite", "@id": f"{SITE}/#website", "name": "Launch Lab", "alternateName": ["나도 CEO 재질일까?", "LAUNCH LAB"], "url": f"{SITE}/", "inLanguage": "ko"}
        about = {"@type": "WebApplication", "name": "나도 CEO 재질일까? - Launch Lab", "url": f"{SITE}/", "applicationCategory": "BusinessApplication", "operatingSystem": "Web", "inLanguage": "ko", "description": GAME[""][1],
                 "image": f"{SITE}/og-bury.png", "isBasedOn": "https://www.genrank.com", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "KRW"}}
        data = json.dumps(market.seats(self.cats()), ensure_ascii=False, separators=(",", ":")).replace("<", "\\u003c")
        home = name in ("", "letter")  # 친구가 보낸 편지는 첫 화면 위에 놓인다. 편지 내용은 주소의 # 뒤에 있어 서버는 모른다
        spot = f'<section id="spot"{"" if home else " hidden"}><!--spot-->{self.spot()}<script type="application/json" id="seats">{data}</script><!--/spot--></section>'
        front = S["home"].replace('<div id="slot"></div>', f'<div id="slot">{spot}</div>')
        body = {"": front, "letter": front, "test": S["quiz"] + self.asked(), "simulation": self.about()}[name]
        return f"""<!DOCTYPE html>
<html lang="ko">
<head>
{head(f'/{name}', title, desc, image, '<link rel="stylesheet" href="css/home.css">' + chr(10) + PRELOAD["main.js"] + chr(10) + ld({"@graph": [about] if name else [site, about]}))}
</head>
<body>
<header id="top">{S['top']}</header>
<main id="app" tabindex="-1">{body}</main>
{'' if home else spot}
<footer id="foot">{S['foot']}</footer>
<dialog id="dlg"></dialog>
<div id="toast" role="status" aria-live="polite"></div>
<noscript>자바스크립트를 켜야 시뮬레이션을 돌릴 수 있습니다.</noscript>
<script src="js/boot.js"></script>
<script type="module" src="js/main.js"></script>
</body>
</html>
""".replace(f'<link rel="canonical" href="{SITE}/letter">', f'<link rel="canonical" href="{SITE}/">')  # 편지 주소는 첫 화면과 같은 내용이라 검색에는 첫 화면만 남긴다

    def asked(self):
        q = "".join(f"<li><b>{e(t)}</b><br>{' / '.join(e(a) for a in pair)}</li>" for t, pair in S["questions"])
        return f"""<section class="card" style="max-width:760px;margin:18px auto 0"><h2>무엇을 묻나요?</h2><ol class="ask">{q}<li><b>요즘 자꾸 눈이 가는 건?</b><br>{', '.join(map(e, S['interests']))}</li><li><b>무엇을 팔아 보고 싶어요?</b><br>{', '.join(e(s[0]) for s in S['styles'])}</li></ol><p>답을 모으면 <a href="{url('types')}">여덟 창업가 유형</a> 가운데 하나가 나옵니다. 재미로 보는 테스트이며 심리 검사가 아닙니다.</p></section>"""

    def about(self):
        return f"""<div class="doc"><h1>24개월 창업 시뮬레이션</h1><p class="lead">가게를 열기 전에 두 해를 먼저 살아 봅니다. 노점에서 시작해 글로벌 본사까지, 매달의 시간과 돈을 직접 정합니다.</p>
<div class="grid2"><section class="card"><h2>이렇게 진행됩니다</h2><ol><li>팔고 싶은 것과 가게 이름, 가격을 정합니다.</li><li>달마다 일할 시간, 광고비, 이달의 홍보를 고릅니다.</li><li>별점 1점 리뷰, 재고 부족, 라이벌의 할인 같은 사건이 생기면 직접 결정합니다.</li><li>24개월을 버티거나 통장이 바닥나면 성적표와 "그때 다르게 골랐다면"을 봅니다.</li></ol></section>
<section class="card"><h2>실제 데이터와 계산을 나눕니다</h2><p>경쟁 브랜드와 AI 추천 횟수, 인용 비율은 <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a>이 잰 값입니다. 매출, 현금, 내 가게의 순위는 게임이 계산합니다. 실제 수익을 예측하지 않습니다.</p><p style="margin-top:8px"><a href="{url('market')}">분야별 시장부터 보기</a></p></section></div></div>"""

    # ---- 자료 페이지
    def doc(self, path, title, desc, body, image="og-market.png", trail=(), here="", read=None):
        crumbs = [("", "Launch Lab"), *trail]
        nav = "".join(f'<a href="{url(p)}"{" aria-current=page" if p and p == here else ""}><span class="lg">{t}</span><span class="sm">{s}</span></a>' for p, t, s in NAV)
        road = " / ".join([f'<a href="/{p}">{e(t)}</a>' for p, t in crumbs])
        info = {"@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "name": t, "item": f"{SITE}/{p}"} for i, (p, t) in enumerate([*crumbs, (path[1:], title.split(" | ")[0])])]}
        page = {"@type": "WebPage", "url": SITE + path, "name": title.split(" | ")[0], "description": desc, "inLanguage": "ko", "isPartOf": {"@id": f"{SITE}/#website"}}
        if read:
            page.update(dateModified=datetime.datetime.fromtimestamp(read, market.KST).date().isoformat(), isBasedOn="https://www.genrank.com")
        return f"""<!DOCTYPE html>
<html lang="ko">
<head>
{head(path, title, desc, image, PRELOAD["detective.js"] + chr(10) + ld({"@graph": [page, info]}), '/')}
</head>
<body>
<header id="top"><div class="bar slim"><a class="logo" href="/">Launch Lab</a><nav aria-label="페이지">{nav}</nav></div></header>
<main class="doc"><p class="tiny sub road">{road}</p>
{body}
</main>
<footer id="foot"><p>데이터 출처: <a href="https://www.genrank.com" target="_blank" rel="noopener">GenRank.com</a>. 순위는 GenRank.com이 AI 서비스마다 비중을 두어 매긴 값이라 횟수 순서와 다를 수 있습니다. {tag('calc')}이 붙은 값과 설명은 Launch Lab이 쓴 것이며 GenRank.com의 견해가 아닙니다. AI가 이름을 말한 횟수일 뿐 품질 평가나 추천이 아닙니다.</p></footer>
<div id="toast" role="status" aria-live="polite"></div>
<script type="module" src="/js/detective.js"></script>
</body>
</html>
"""

    def go(self, key, name, ask=""):
        if ask:
            return f"""<section class="gocard"><div><h2>이 질문의 답이 될 수 있을까요?</h2><p>이 질문을 노리는 가게를 열고, 글로 알릴지 광고로 알릴지 정해 24개월을 돌려 봅니다.</p></div><a class="pbtn go" href="/simulation?cat={quote(key)}&amp;ask={quote(ask, safe='')}">이 질문을 노리고 창업하기</a><a class="pbtn" href="/?ask={quote(ask, safe='')}">이 물건, 첫 주문부터 계산</a></section>"""
        return f"""<section class="gocard"><div><h2>{e(name)} 가게를 열면 어떻게 될까요?</h2><p>이 브랜드들을 상대로 24개월을 돌려 봅니다. 가입 없이 바로 시작합니다.</p></div><a class="pbtn go" href="/simulation?cat={quote(key)}">이 분야로 창업해 보기</a></section>"""

    def types(self):
        cards = "".join(f"""<article id="{t['img']}"><img src="/img/{t['img']}.png" width="372" height="320" alt="{e(t['animal'])} 캐릭터" loading="lazy"><h2>{e(t['name'])}</h2><p class="sub">{e(t['line'])}</p><p><b>잘하는 것</b> {e(t['good'])}</p><p><b>조심할 것</b> {e(t['care'])}</p></article>""" for t in S["types"])
        body = f"""<h1>창업가 도감: 여덟 사장님</h1><p class="lead">만들기와 알리기, 지르기와 재보기, 한 우물과 판 키우기. 세 가지 성향이 만나 여덟 유형이 됩니다. 게임에서는 유형에 따라 첫 달 시간과 광고비가 달라집니다.</p>
<p class="row"><a class="pbtn go" href="/test">내 유형 찾기 (1분)</a></p><div class="book">{cards}</div><p class="sub">재미로 보는 테스트이며 심리 검사가 아닙니다.</p>"""
        return self.doc("/types", "창업가 유형 8가지 도감 | 나도 CEO 재질일까?", f"{', '.join(t['name'] for t in S['types'][:4])} 등 창업가 여덟 유형의 강점과 조심할 점. 질문 10개로 내 유형을 찾아보세요.", body, "og-types.png", here="types")

    def markets(self):
        L = sorted(self.cats(), key=lambda x: market.difficulty(x[1]))
        if not L:
            return None
        (_, lo), (_, hi) = L[0], L[-1]
        rows = "".join(f"""<tr><td><a href="{url('market', market.slug_of(k))}">{e(c['name'])}</a></td><td>{market.difficulty(c) * 100:.0f}점</td><td><a href="{url('brands', c['brands'][0]['slug'])}">{e(c['brands'][0]['name'])}</a></td><td>{pct(c['brands'][0]['mentions'], c['brands'][0]['trials'])}번</td><td>{e(c['week'])}</td><td>{gr('c', k, '원본')}</td></tr>""" for k, c in L)
        best = max((c for _, c in L), key=lambda c: c["brands"][0]["mentions"] / c["brands"][0]["trials"])
        b = best["brands"][0]
        top = self.best(len(L))
        star = next((f["key"] for f, _ in top if f["kind"] == "gap"), L[0][0])
        finds = "".join(self.find(f, x) for f, x in top if f["key"] != star)
        body = f"""{self.desk(star, self.store.get(star), '시장 탐정', 'AI 추천 데이터 속 숨은 차이를 찾아, 나만의 창업 전략을 실험해 보세요.')}
{self.common()}
{'<p><a href="/ask-again">AI에게 다시 물으면 같은 걸 추천할까? 4주 기록 보기</a></p>' if market.turnover(self.cats()) else ''}
{self.lead(99, True)}
{self.rankings()}
<section class="stack"><h2>다른 분야에서 찾은 것</h2><div class="finds">{finds}</div></section>
<section class="card"><h2>먼저 알 것 {tag('calc')}</h2><ul class="why"><li>여덟 분야에서 가장 자주 불린 1위는 {e(best['name'])}의 <b>{e(b['name'])}</b>입니다. 그래도 AI 답변 {b['trials']}번 가운데 {b['mentions']}번({pct(b['mentions'], b['trials'])}%)에만 나옵니다.</li><li>새 가게에 덜 붐비는 곳은 <b>{e(lo['name'])}</b>({market.difficulty(lo) * 100:.0f}점), 가장 붐비는 곳은 <b>{e(hi['name'])}</b>({market.difficulty(hi) * 100:.0f}점)입니다.</li></ul></section>
<section class="card"><h2>분야별 비교</h2><div class="scroll"><table><thead><tr><th>분야</th><th>난이도 {tag('calc')}</th><th>1위 브랜드 {tag('real')}</th><th>답변 100번 중</th><th>측정 주</th><th>젠랭크</th></tr></thead><tbody>{rows}</tbody></table></div><p class="sub tiny" style="margin-top:10px">난이도는 상위 5곳이 얼마나 자주, 얼마나 몰아서 불리는지로 게임이 계산한 점수입니다. 100점에 가까울수록 어렵습니다.</p></section>"""
        return self.doc("/market", "시장 탐정: AI 추천 순위의 틈 찾기 | Launch Lab", f"{names([c['name'] for _, c in L])} 등 여덟 분야에서 AI가 추천하는 브랜드와 새 가게가 들어갈 틈을 비교합니다. 출처: GenRank.com", body, read=max(c["read"] for _, c in L), here="market")

    def market(self, key):
        c, slug = self.store.get(key), market.slug_of(key)
        if not c or not c["brands"]:
            return None
        n, top, d = c["name"], c["brands"][0], market.difficulty(c)
        lead = {}  # AI 서비스마다 가장 자주 부른 브랜드 (상위 10개 안에서, 혼자 1등일 때만)
        for i, m in c["surfaces"].items():
            seen = sorted(((x[1], b) for b in c["brands"] for x in b["by"] if x[0] == i), key=lambda x: -x[0])
            if seen and seen[0][0] and (len(seen) == 1 or seen[0][0] > seen[1][0]):
                lead.setdefault(seen[0][1]["name"], []).append(m)
        facts = [f"1위 <b>{e(top['name'])}</b>도 AI 답변 {top['trials']}번 가운데 {top['mentions']}번({pct(top['mentions'], top['trials'])}%)에만 나왔습니다. {'아직 주인이 정해지지 않은 시장입니다.' if top['mentions'] / top['trials'] < .3 else '강한 1위가 있는 시장입니다.'}"]
        if len(lead) > 1:
            facts.append("AI마다 먼저 부르는 이름이 다릅니다. " + ", ".join(f"{e(', '.join(v))}: <b>{e(k)}</b>" for k, v in lead.items()) + ".")
        if c["last"]:
            facts.append(f"젠랭크 표의 {c['last']['rank']}번째 이름은 {c['last']['trials']}번 중 {c['last']['mentions']}번 나왔습니다. 새 가게의 첫 목표는 이 정도입니다.")
        if c["types"]:
            facts.append(f"AI가 답할 때 가장 많이 읽은 곳은 <b>{e(S['sources'].get(c['types'][0][0], '기타'))}</b>({pct(*c['types'][0][1:])}%)입니다. 글은 여기에 먼저 쓰는 편이 유리합니다.")
        brands = bars([(f'<a href="{url("brands", b["slug"])}">{b["rank"]}. {e(b["name"])}</a>', b["mentions"], b["trials"], f'{pct(b["mentions"], b["trials"])}번') for b in c["brands"]])
        cites = bars([(e(S["sources"].get(t, "기타")), a, b, f"{pct(a, b)}%") for t, a, b in c["types"]])
        ask = lambda q: f'<span class="sub tiny">월 검색 {q["volume"]:,}</span>' if q["volume"] else ""  # noqa: E731
        qs = "".join(f'<li><a href="{url("questions", q["slug"])}">{e(q["text"])}</a> {ask(q)}</li>' for q in c["questions"])
        finds = "".join(self.find(f, c) for f in market.finds(key, c) if f["kind"] != "gap")
        others = ", ".join(f'<a href="{url("market", market.slug_of(k))}">{e(x["name"])}</a>' for k, x in self.cats() if k != key)
        far = ", ".join(f'<a href="{url("market", slug)}/{LANDS[lang][0]}">{LANDS[lang][1]} {e(x["name"])}</a>' for lang, k in map(market.split, market.ABROAD) if k == key and (x := self.store.get(f"{lang}:{k}")) and x["brands"])
        body = f"""{self.desk(key, c, f'{e(n)} 시장: AI는 누구를 추천할까요?', f"AI 서비스 {len(c['surfaces'])}곳에 물었을 때 나온 브랜드와, 새 가게가 들어갈 자리를 봅니다.")}
<section class="card"><h2>여기서 가게를 연다면 {tag('calc')}</h2><p class="big">난이도 {d * 100:.0f}점 <span>{level(d)}</span></p><ul class="why">{''.join(f'<li>{f}</li>' for f in facts)}</ul></section>
{self.ranking(key, c)}
<section class="stack"><h2>이 분야에서 더 찾은 것</h2><div class="finds">{finds}</div></section>
{self.go(key, n)}
<div class="grid2"><section class="card"><h2>AI가 추천하는 브랜드 {tag('real')}</h2><p class="sub tiny" style="margin:4px 0 10px">AI 답변 100번 중 이름이 나온 횟수, {day(c['week'])} 주까지. 순서는 AI마다 비중을 둔 젠랭크 순위라 횟수와 다를 수 있습니다. 상위 {len(c['brands'])}개만 옮겼습니다. {gr('c', key, '전체 순위')}</p>{brands}</section>
<section class="card"><h2>AI가 참고하는 곳 {tag('real')}</h2><p class="sub tiny" style="margin:4px 0 10px">이 분야를 물은 AI 답변 가운데 그 종류의 사이트를 인용한 비율, {day(c['cite_week'] or c['week'])} 주. {gr('c', key, '원본')}</p>{cites}</section></div>
<section class="card"><h2>손님이 AI에게 묻는 말</h2><ol class="q">{qs}</ol></section>
<p class="sub">다른 분야: {others}</p>{f'<p class="sub">같은 분야의 다른 나라: {far}</p>' if far else ''}"""
        return self.doc(url("market", slug), f"{n} 시장: AI 추천 브랜드 순위와 창업 난이도 | Launch Lab", f"AI가 추천하는 {n} 브랜드: {names([b['name'] for b in c['brands']], 26)}. 창업 난이도 {d * 100:.0f}점({level(d)}). {day(c['week'])} 주 측정, 출처: GenRank.com", body, read=c["read"], trail=[("market", "시장 탐정")], here="market")

    def brand(self, slug):
        hits = [(k, c, b) for k, c in self.cats() for b in c["brands"] if b["slug"] == slug]
        if not hits:
            return None
        name, parts = hits[0][2]["name"], []
        for k, c, b in hits:
            by = sorted(b["by"], key=lambda x: -(x[1] / x[2] if x[2] else 0))
            none = [c["surfaces"].get(i, i) for i, a, _ in by if not a]
            i = c["brands"].index(b)
            near = [f'바로 위는 <a href="{url("brands", c["brands"][i - 1]["slug"])}">{e(c["brands"][i - 1]["name"])}</a>' if i else "", f'바로 아래는 <a href="{url("brands", c["brands"][i + 1]["slug"])}">{e(c["brands"][i + 1]["name"])}</a>' if i + 1 < len(c["brands"]) else ""]
            asked = [(q, x) for q in c["questions"] for x in q["brands"] if x[0] == slug]
            facts = [f"가장 자주 부른 AI는 <b>{e(c['surfaces'].get(by[0][0], by[0][0]))}</b>입니다. {by[0][2]}번 중 {by[0][1]}번 이름을 말했습니다."] if by else []
            if none:
                facts.append(f"{e(', '.join(none))}에서는 한 번도 나오지 않았습니다. 어떤 AI에게 묻느냐에 따라 보이지 않는 브랜드입니다.")
            facts.append(f"게임에서 내 가게가 이만큼 불리려면 AI 답변 100번 중 {pct(b['mentions'], b['trials'])}번 나와야 합니다. 처음 여는 가게는 0번에서 시작합니다.")
            parts.append(f"""<section class="card"><h2><a href="{url('market', market.slug_of(k))}">{e(c['name'])}</a> 분야 {b['rank']}위 {tag('real')}</h2><p class="big">AI 답변 {b['trials']}번 중 {b['mentions']}번 <span>{pct(b['mentions'], b['trials'])}%</span></p><p class="sub tiny">{period(c)} 측정. {', '.join(x for x in near if x) + '입니다. ' if any(near) else ''}{gr('e', slug)}</p></section>
<div class="grid2"><section class="card"><h2>어떤 AI가 불렀나 {tag('real')}</h2><p class="sub tiny" style="margin:4px 0 10px">서비스마다 이름이 나온 횟수, {day(c['week'])} 주까지. {gr('e', slug, '원본')}</p>{bars([(e(c['surfaces'].get(i, i)), a, t, f'{a}/{t}') for i, a, t in by])}</section>
<section class="card"><h2>경쟁자로 만난다면 {tag('calc')}</h2><ul class="why">{''.join(f'<li>{f}</li>' for f in facts)}</ul></section></div>
{f'<section class="card"><h2>이 이름이 나온 질문 {tag("real")}</h2><ol class="q">' + ''.join(f'<li><a href="{url("questions", q["slug"])}">{e(q["text"])}</a> <span class="sub tiny">{x[3]}번 중 {x[2]}번, {day(q["week"])} 주까지. {gr("q", q["slug"], "원본")}</span></li>' for q, x in asked) + '</ol></section>' if asked else ''}
{self.go(k, c['name'])}""")
        k, c, b = hits[0]
        body = f"""<h1>{e(name)}: AI는 얼마나 자주 추천할까요?</h1><p class="lead">AI에게 {e(c['name'])} 추천을 물었을 때 이 이름이 나온 횟수입니다. 게임에서는 이 브랜드와 추천 순위를 겨룹니다.</p>{''.join(parts)}"""
        return self.doc(url("brands", slug), f"{name} AI 추천 순위: {c['name']} {b['rank']}위 | Launch Lab", f"{names([name], 30)}, {c['name']} AI 추천 {b['rank']}위. AI 답변 {b['trials']}번 중 {b['mentions']}번 나왔습니다. {day(c['week'])} 주 측정, 출처: GenRank.com", body, read=c["read"], trail=[("market", "시장 탐정"), (url("market", market.slug_of(k))[1:], c["name"])], here="market")

    def question(self, slug):
        for k, c in self.cats():
            for q in c["questions"]:
                if q["slug"] == slug:
                    break
            else:
                continue
            break
        else:
            return None
        known, L = {b["slug"] for b in c["brands"]}, q["brands"]
        facts = []
        if L:
            sure = L[0][2] / L[0][3] >= .5
            facts.append(f"가장 자주 나온 이름은 <b>{e(L[0][1])}</b>, 답변 {L[0][3]}번 중 {L[0][2]}번입니다. {'이 질문에는 이미 정해진 답이 있습니다. 같은 말로 겨루기보다 다른 질문을 노리는 편이 낫습니다.' if sure else '절반도 안 되니 아직 정해진 답이 없는 질문입니다.'}")
            facts.append(f"답변에 나온 서로 다른 이름은 모두 <b>{q['found']}개</b>입니다.")
            new = [x[1] for x in L if x[0] not in known]
            if new:
                facts.append(f"{e(c['name'])} 분야 상위 {len(c['brands'])}위에는 없지만 이 질문에서는 자주 불린 이름: {e(', '.join(new[:4]))}. 질문을 좁히면 순위가 달라집니다.")
        rows = bars([((f'<a href="{url("brands", s)}">{e(n)}</a>' if s in known else f'{e(n)}') + " " + gr("e", s, "원본"), a, t, f"{a}/{t}") for s, n, a, t in L])
        need, w = "", market.wants(q, 9)
        if w:
            x = q["needs"]
            need = f"""<section class="card"><h2>AI들이 함께 말한 조건 {tag('calc')}</h2><p class="sub">{day(x['week'])} 주 답변 {x['asked']}개에 나온 이름은 {x['names'][0]}가지였고, 셋 중 둘 이상이 함께 말한 조건은 아래와 같습니다. 주문하기 전에 공급처에 물어보세요.</p><ul class="why">{''.join(f'<li><b>{e(t)}</b> <span class="num">{a}/{x["asked"]}</span> {e(ask)}</li>' for t, a, ask in w)}</ul><p class="tiny sub"><a href="/supplier-questions">세는 방법과 다른 물건의 조건표</a></p></section>"""
        same, z = "", q.get("again")
        if z:
            m, names3 = sum(z["seen"]), lambda L: ", ".join(e(n) for n, _, _ in L)
            same = f"""<section class="card"><h2>다시 물으면 같은 이름을 부를까요? {tag('calc')}</h2><p>{day(z['week'])} 주에 AI가 부른 이름 {m}개 중 <b>{z['seen'][0]}개</b>는 그 AI가 지난 3주 동안 부르지 않은 이름이고, <b>{z['seen'][market.PAST]}개</b>는 4주 내내 부른 이름입니다.{f" 내내 부른 이름: {names3(z['stay'])}." if z['stay'] else ''}</p>{'<p class="tiny sub"><a href="/ask-again">세는 방법과 다른 물건</a></p>' if market.turnover(self.cats()) else ''}</section>"""
        others = "".join(f'<li><a href="{url("questions", x["slug"])}">{e(x["text"])}</a></li>' for x in c["questions"] if x is not q)
        body = f"""<h1>"{e(q['text'])}"</h1><p class="lead">손님이 AI에게 이렇게 물으면 어떤 이름이 나올까요? {period(q)} 측정{f", 월 검색 {q['volume']:,}번" if q['volume'] else ''}. {gr('q', slug)}</p>
<div class="grid2"><section class="card"><h2>AI가 말한 이름 {tag('real')}</h2><p class="sub tiny" style="margin:4px 0 10px">답변 가운데 이름이 나온 횟수, 많은 순서로 {len(L)}개</p>{rows}</section>
<section class="card"><h2>새 가게가 볼 점 {tag('calc')}</h2><ul class="why">{''.join(f'<li>{f}</li>' for f in facts)}</ul></section></div>
{need}{same}
{self.go(k, c['name'], slug)}
<section class="card"><h2><a href="{url('market', market.slug_of(k))}">{e(c['name'])}</a>의 다른 질문</h2><ul>{others}</ul></section>"""
        return self.doc(url("questions", slug), f"{q['text']} AI 답변 분석 | Launch Lab", f"\"{q['text']}\" AI 답변에 {'가장 자주 나온 이름: ' + names([x[1] for x in L], max(14, 42 - len(q['text']))) if L else '나온 이름이 아직 없습니다'}. {day(q['week'])} 주 측정, 출처: GenRank.com", body, read=c["read"], trail=[("market", "시장 탐정"), (url("market", market.slug_of(k))[1:], c["name"])], here="market")

    # ---- 주소
    def all(self):
        """사이트맵에 싣는 주소: (주소, 자료를 읽은 날)"""
        when = lambda c: datetime.datetime.fromtimestamp(c["read"], market.KST).date().isoformat()  # noqa: E731
        L, out, seen = self.cats(), [("/", None), ("/test", None), ("/types", None), ("/simulation", None)], set()
        has = {"/market": L, "/empty-seats": market.empty(L)["free"], "/supplier-questions": self.common(True), "/ask-again": market.turnover(L)}  # 이번 주에 할 말이 없는 페이지는 싣지 않는다
        out += [(p, max((when(c) for _, c in L), default=None)) for p, x in has.items() if x]
        out += [(url("market", market.slug_of(k)), when(c)) for k, c in L]
        for x in market.ABROAD:
            lang, k = market.split(x)
            if self.store.get(x):
                out.append((f"{url('market', market.slug_of(k))}/{LANDS[lang][0]}", when(self.store.get(x))))
        for _, c in L:
            for b in c["brands"]:
                if b["slug"] not in seen:
                    seen.add(b["slug"])
                    out.append((url("brands", b["slug"]), when(c)))
        return out + [(url("questions", q["slug"]), when(c)) for _, c in L for q in c["questions"]]

    def sitemap(self):
        rows = "".join(f"<url><loc>{e(SITE + p)}</loc>{f'<lastmod>{d}</lastmod>' if d else ''}</url>\n" for p, d in self.all())
        return f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{rows}</urlset>\n'

    def robots(self):
        return f"# 모든 검색엔진과 AI 서비스가 읽어도 됩니다.\nUser-agent: *\nAllow: /\n\nSitemap: {SITE}/sitemap.xml\n"

    def lost(self):
        links = "".join(f'<li><a href="{url("market", market.slug_of(k))}">{e(c["name"])}</a></li>' for k, c in self.cats())
        html = self.doc("/market", "없는 페이지입니다 | Launch Lab", "찾는 페이지가 없습니다.", f'<h1>여기에는 가게가 없습니다</h1><p class="lead">주소가 바뀌었거나, 이번 주 상위 10위에서 빠진 브랜드일 수 있습니다.</p><section class="card"><h2>이런 시장은 어떠세요?</h2><ul>{links}</ul></section>')
        return re.sub(r'<link rel="canonical"[^>]*>', '<meta name="robots" content="noindex">', html)

    def route(self, path):
        """(상태, 종류, 본문이나 옮길 주소). 이 파일이 맡지 않는 주소는 None"""
        html = "text/html; charset=utf-8"
        if path == "/robots.txt":
            return 200, "text/plain; charset=utf-8", self.robots()
        if path == "/sunday.ics":
            return 200, "text/calendar; charset=utf-8", self.ics()
        if path == "/sitemap.xml":
            return 200, "application/xml; charset=utf-8", self.sitemap()
        if path.startswith("/facts/") and path.endswith(".json"):
            lang, _, key = path[7:-5].partition("/")
            c = self.facts(lang, key)
            return (200 if c else 404), "application/json; charset=utf-8", json.dumps(c or {"error": "없는 분야입니다"}, ensure_ascii=False)
        if path.startswith("/clue/") and path.endswith(".json"):
            c = self.clue(path[6:-5])
            return (200 if c else 404), "application/json; charset=utf-8", json.dumps(c or {"error": "없는 질문입니다"}, ensure_ascii=False)
        if path == "/index.html":
            return 301, "", "/"
        name = path[1:]
        if name in GAME:
            return 200, html, self.shell(name)
        kind, _, slug = name.partition("/")
        if kind not in ("test", "simulation", "types", "market", "brands", "questions", "empty-seats", "supplier-questions", "ask-again"):
            return None
        if name in ("test/", "simulation/", "types/", "market/", "empty-seats/", "supplier-questions/", "ask-again/"):
            return 301, "", f"/{kind}"
        if slug.endswith("/"):
            slug = slug[:-1]
            if self.body(kind, slug):
                return 301, "", f"/{kind}/{quote(slug)}"
        body = self.body(kind, slug)
        if not body and kind in ("brands", "questions"):  # 지난주에는 있었던 이름이면 그 분야로 보낸다
            for k, c in self.store.base.items():
                if any(x["slug"] == slug for x in c[kind]):
                    lang, key = market.split(k)
                    return 302, "", url("market", market.slug_of(key)) + ("" if lang == "ko" else "/" + LANDS[lang][0])
        return (200, html, body) if body else (404, html, self.lost())

    def body(self, kind, slug):
        if kind == "types" and not slug:
            return self.types()
        if kind == "empty-seats" and not slug:
            return self.empties()
        if kind == "supplier-questions" and not slug:
            return self.supplier()
        if kind == "ask-again" and not slug:
            return self.turned()
        if kind == "market":
            if not slug:
                return self.markets()
            slug, _, land = slug.partition("/")
            key = next((k for k in market.CATEGORIES if market.slug_of(k) == slug), None)
            lang = next((x for x, v in LANDS.items() if v[0] == land), None)
            return key and lang and (self.market(key) if lang == "ko" else self.abroad(key, lang))
        if slug and kind == "brands":
            return self.brand(slug)
        if slug and kind == "questions":
            return self.question(slug)
        return None

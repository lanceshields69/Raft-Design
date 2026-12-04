#!/usr/bin/env python3
"""Builds the Japanese site (/ja/...) from the English pages plus content/ja/*.json.

  python3 scripts/build-ja.py            write the pages
  python3 scripts/build-ja.py --missing  list English strings that have no Japanese yet (no write)
  python3 scripts/build-ja.py --en       also (re)insert the language switch into the English pages

content/ja/*.json are flat maps: English string (entities decoded, <br> kept) -> Japanese.
Layout, CSS and JS stay the English ones; only text, links and <head> change.
"""
import html, json, os, re, sys, glob

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SITE = "https://raftdesign.studio"
os.chdir(ROOT)

PAGES = ["index.html", "studio/index.html", "offerings/index.html", "projects/index.html",
         "contact/index.html", "news/index.html"] + sorted(glob.glob("projects/*/index.html"))
# English articles that have a Japanese translation in journal/data/*.json
ARTICLES = [os.path.basename(os.path.dirname(f)) for f in sorted(glob.glob("journal/data/*.json"))
            if "ja" in json.load(open(f))]
ARTICLES = [os.path.splitext(os.path.basename(f))[0] for f in sorted(glob.glob("journal/data/*.json")) if "ja" in json.load(open(f))]

def en_url(path):  # "projects/walmart/index.html" -> "/projects/walmart/"
    d = os.path.dirname(path)
    return "/" + (d + "/" if d else "")

JA_URLS = {en_url(p) for p in PAGES} | {"/journal/"} | {f"/journal/{a}/" for a in ARTICLES}
# pages that already have a (old-design) Japanese version and stay linked
for extra in ["/labs/", "/tools/", "/design-foundation/", "/design-system/", "/deck/"]:
    if os.path.exists("ja" + extra + "index.html"):
        JA_URLS.add(extra)

# ---------- translations ----------
STR = {}
for f in sorted(glob.glob("content/ja/[!_]*.json")):
    STR.update(json.load(open(f)))
# article titles/excerpts come straight from journal/data (already translated)
ALL_SLUGS = [os.path.splitext(os.path.basename(f))[0] for f in sorted(glob.glob("journal/data/*.json"))]
for _s in ARTICLES:
    _d = json.load(open(f"journal/data/{_s}.json"))
    STR[_d["en"]["title"]] = _d["ja"]["title"]
    STR[_d["en"]["excerpt"]] = _d["ja"]["excerpt"]
KEEP = set(json.load(open("content/ja/_keep.json"))) if os.path.exists("content/ja/_keep.json") else set()
missing = {}

def has_ja(t): return re.search(r"[぀-ヿ㐀-鿿]", t) is not None
def needs(t):
    t = t.strip()
    return bool(re.search(r"[A-Za-z]{2,}", t)) and not has_ja(t) and t not in KEEP \
        and not re.fullmatch(r"[\w.+-]+@[\w.-]+|https?://\S+|[\d\s().+/–-]+|©.*", t)

def tr(text, page):
    """translate one decoded string; returns decoded Japanese (or the original)"""
    key = text.strip()
    if key in STR:
        lead = text[:len(text) - len(text.lstrip())]; trail = text[len(text.rstrip()):]
        return lead + STR[key] + trail
    m = re.fullmatch(r"View (.+?)(?:: (.+))?", key)
    if m and (m.group(1) in KEEP or m.group(1) in STR) and (not m.group(2) or m.group(2) in STR):
        a = STR.get(m.group(1), m.group(1))
        return a + "を見る" + ("：" + STR[m.group(2)] if m.group(2) else "")
    if needs(text): missing.setdefault(key, page)
    return text

def esc(t):  # keep <br>
    return "<br>".join(html.escape(p, quote=False) for p in t.split("<br>"))

# ---------- header: language switch ----------
def switch_html(lang, href):
    en = ('<span class="lang-switch__btn is-active" lang="en" aria-current="true"><span><i>A</i></span></span>' if lang == "en"
          else f'<a class="lang-switch__btn" lang="en" hreflang="en" href="{href}" aria-label="English"><span><i>A</i></span></a>')
    ja = ('<span class="lang-switch__btn is-active" lang="ja" aria-current="true"><span><i>あ</i></span></span>' if lang == "ja"
          else f'<a class="lang-switch__btn" lang="ja" hreflang="ja" href="{href}" aria-label="日本語"><span><i>あ</i></span></a>')
    return f'<div class="lang-switch" role="group" aria-label="{"言語" if lang == "ja" else "Language"}">{en}{ja}</div>'

def add_switch(src, lang, href):
    """insert the switch next to the Let's talk link (desktop) and under the mobile menu links; safe to re-run"""
    src = re.sub(r'<div class="header__end">(<a class="nav-link nav-cta"[^>]*>[^<]*</a>)<div class="lang-switch".*?</div></div>', r'\1', src, flags=re.S)
    src = re.sub(r'\s*<div class="lang-switch".*?</div>', '', src, flags=re.S)
    m = re.search(r'<a class="nav-link nav-cta"[^>]*>[^<]*</a>', src)
    if not m: return src
    cta = m.group(0)
    src = src.replace(cta, f'<div class="header__end">{cta}{switch_html(lang, href)}</div>', 1)
    mm = re.search(r'(<nav class="nav-mobile"[^>]*>.*?)(</nav>)', src, flags=re.S)
    if mm:
        src = src[:mm.end(1)] + "\n    " + switch_html(lang, href) + "\n  " + src[mm.end(1):]
    return src

def add_hreflang_en(src, en_abs, ja_abs):
    src = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*', "", src)
    alt = (f'<link rel="alternate" hreflang="en" href="{en_abs}">\n  <link rel="alternate" hreflang="ja" href="{ja_abs}">\n'
           f'  <link rel="alternate" hreflang="x-default" href="{en_abs}">\n  ')
    return re.sub(r'(<link rel="canonical"[^>]*>\n  )', lambda m: m.group(1) + alt, src, count=1)

def patch_english():
    pages = PAGES + ["journal/index.html"] + [f"journal/{a}/index.html" for a in ALL_SLUGS]
    for p in pages:
        url = en_url(p)
        has_ja = url in JA_URLS
        ja_url = "/ja" + url if has_ja else "/ja/journal/"
        src = open(p).read()
        new = add_switch(src, "en", ja_url)
        if has_ja: new = add_hreflang_en(new, SITE + url, SITE + "/ja" + url)
        if new != src: open(p, "w").write(new)
        print("en", p, "->", ja_url)

# ---------- link/asset rewriting ----------
def resolve(en_page_url, ref):
    if re.match(r"(https?:|mailto:|tel:|#|data:|//)", ref) or not ref: return None
    base = en_page_url
    q = ""
    if "#" in ref: ref, h = ref.split("#", 1); q = "#" + h
    if "?" in ref: ref, qs = ref.split("?", 1); q = "?" + qs + q
    parts = [p for p in (base + ref).split("/")] if not ref.startswith("/") else ref.split("/")
    out = []
    for p in parts:
        if p == "..": 
            if out: out.pop()
        elif p not in (".",): out.append(p)
    path = "/".join(out)
    if not path.startswith("/"): path = "/" + path
    return path, q

def fix_ref(en_page_url, ref, lang_href=True):
    r = resolve(en_page_url, ref)
    if r is None: return ref
    path, q = r
    if path.endswith("index.html"): path = path[:-10]
    if ref == "./" or ref == "": path = en_page_url
    if path in JA_URLS: return "/ja" + path + q
    if path == "/": return "/ja/" + q
    return path + q

def rewrite_refs(src, en_page_url):
    def f(m):
        return f'{m.group(1)}="{fix_ref(en_page_url, m.group(2))}"'
    src = re.sub(r'\b(href|src)="([^"]*)"', lambda m: (m.group(0) if m.group(2).startswith("http") else f(m)), src)
    # the logo link on the home page is "#top"; keep. nothing else
    return src

# ---------- text pass ----------
HOLD = re.compile(r"<(script|style|svg)\b[\s\S]*?</\1>|<!--[\s\S]*?-->", re.I)

def text_pass(src, page):
    holds = []
    def stash(m): holds.append(m.group(0)); return f"\x00{len(holds)-1}\x00"
    src = HOLD.sub(stash, src)
    body_i = src.find("<body")
    def tnode(m):
        t0 = m.group(1)
        pm = re.match(r"^((?:\x00\d+\x00)*)(.*?)((?:\x00\d+\x00)*)$", t0, re.S)
        pre, t, post = pm.groups()
        if not re.sub(r"\x00\d+\x00", "", t).strip() or not t.strip(): return m.group(0)
        d = html.unescape(t)
        j = ja_date(d) if ja_date(d) != d else tr(d, page)
        return ">" + pre + (esc(j) if j != d else t) + post + "<"
    head, body = src[:body_i], src[body_i:]
    body = re.sub(r">([^<>]*(?:<br\s*/?>[^<>]*)*)<", lambda m: tnode(m), body)
    # normalise <br/> keys: handled by html.unescape on text that still has <br> markup
    def attr(m):
        d = html.unescape(m.group(2))
        j = tr(d, page)
        return f'{m.group(1)}"{html.escape(j) if j != d else m.group(2)}"'
    body = re.sub(r'(\b(?:alt|aria-label|title|placeholder)=)"([^"]*)"', attr, body)
    src = head + body
    def un(m): return holds[int(m.group(1))]
    src = re.sub(r"\x00(\d+)\x00", un, src)
    return src

def script_pass(src, page):
    def fix(m):
        code = m.group(2)
        def lit(mm):
            q, s = mm.group(1), mm.group(2)
            d = s.replace("\\'", "'")
            if d in STR: return q + STR[d].replace("'", "\\'") + q
            if needs(d) and len(d) > 3 and " " in d and not d.startswith(("[", ".", "#")) and "{" not in d:
                missing.setdefault(d, page + " (js)")
            return mm.group(0)
        return m.group(1) + re.sub(r"(['\"])((?:\\.|(?!\1).){2,200}?)\1", lit, code) + m.group(3)
    return re.sub(r"(<script(?![^>]*(?:src=|ld\+json))[^>]*>)([\s\S]*?)(</script>)", fix, src)

# ---------- head ----------
META = {"description", "og:title", "og:description", "twitter:title", "twitter:description"}
def head_pass(src, en_page_url, ja_page_url, page):
    # title
    src = re.sub(r"<title>(.*?)</title>", lambda m: "<title>" + esc(tr(html.unescape(m.group(1)), page)) + "</title>", src, flags=re.S)
    def meta(m):
        tag = m.group(0)
        k = re.search(r'(?:name|property)="([^"]+)"', tag)
        if not k or k.group(1) not in META: return tag
        c = re.search(r'content="([^"]*)"', tag)
        d = html.unescape(c.group(1)); j = tr(d, page)
        return tag.replace(c.group(0), 'content="%s"' % html.escape(j))
    src = re.sub(r"<meta [^>]+>", meta, src)
    # urls / alternates
    en_abs, ja_abs = SITE + en_page_url, SITE + ja_page_url
    src = re.sub(r'<link rel="alternate" hreflang="[^"]*" href="[^"]*">\s*', "", src)
    src = re.sub(r'(<link rel="canonical" href=")[^"]*(">)', lambda m: m.group(1) + ja_abs + m.group(2), src)
    alt = (f'  <link rel="alternate" hreflang="en" href="{en_abs}">\n  <link rel="alternate" hreflang="ja" href="{ja_abs}">\n'
           f'  <link rel="alternate" hreflang="x-default" href="{en_abs}">\n')
    src = re.sub(r'(<link rel="canonical"[^>]*>\n)', lambda m: m.group(1) + alt, src, count=1)
    src = src.replace('og:locale" content="en_US"', 'og:locale" content="ja_JP"')
    src = re.sub(r'(og:url" content=")[^"]*(")', lambda m: m.group(1) + ja_abs + m.group(2), src)
    src = src.replace('<html lang="en">', '<html lang="ja">')
    # JSON-LD
    def ld(m):
        try: data = json.loads(m.group(2))
        except Exception: return m.group(0)
        def walk(o, key=None):
            if isinstance(o, dict): return {k: walk(v, k) for k, v in o.items()}
            if isinstance(o, list): return [walk(v, key) for v in o]
            if isinstance(o, str):
                if key == "inLanguage": return "ja"
                if key == "url" and o == en_abs: return ja_abs
                if key in ("description", "about", "name", "text", "headline", "jobTitle", "keywords") and o in STR: return STR[o]
                if key in ("description", "about", "text", "headline") and needs(o): missing.setdefault(o, page + " (ld+json)")
            return o
        return m.group(1) + json.dumps(walk(data), ensure_ascii=False, indent=2) + m.group(3)
    src = re.sub(r'(<script type="application/ld\+json">)([\s\S]*?)(</script>)', ld, src)
    # fonts + Japanese stylesheet
    # Kozuka Gothic (Adobe Fonts kit) on desktop only; phones use system Japanese fonts. Noto Serif JP stays for serif text.
    fonts = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Noto+Serif+JP:wght@400;500&display=swap" media="(min-width: 50rem)">\n  '
    fonts += TYPEKIT
    src = src.replace('<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument', fonts + '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Instrument', 1)
    src = src.replace("</head>", '  <link rel="stylesheet" href="/css/ja.css?v=1">\n</head>', 1)
    return src

TYPEKIT = """<link rel="preconnect" href="https://use.typekit.net" crossorigin media="(min-width: 50rem)">
  <script>
    if (window.matchMedia('(min-width: 50rem)').matches) {
      (function(d) {
        var config = {
          kitId: 'tqh2fwb',
          scriptTimeout: 3000,
          async: true
        },
        h=d.documentElement,t=setTimeout(function(){h.className=h.className.replace(/\\bwf-loading\\b/g,"")+" wf-inactive";},config.scriptTimeout),tk=d.createElement("script"),f=false,s=d.getElementsByTagName("script")[0],a;h.className+=" wf-loading";tk.src='https://use.typekit.net/'+config.kitId+'.js';tk.async=true;tk.onload=tk.onreadystatechange=function(){a=this.readyState;if(f||a&&a!="complete"&&a!="loaded")return;f=true;clearTimeout(t);try{Typekit.load(config)}catch(e){}};s.parentNode.insertBefore(tk,s)
      })(document);
    }
  </script>
  """

# ---------- build one page ----------
def drop_untranslated(src):
    gone = [x for x in ALL_SLUGS if x not in ARTICLES]
    for slug in gone:
        src = re.sub(r'\s*<li>(?:(?!</li>).)*?/journal/' + re.escape(slug) + r'/(?:(?!</li>).)*?</li>', '', src, flags=re.S) if "/journal/" + slug in src else src
        src = re.sub(r'\s*<li>(?:(?!</li>).)*?href="' + re.escape(slug) + r'/"(?:(?!</li>).)*?</li>', '', src, flags=re.S)
        src = re.sub(r'\s*<article class="press-slide">(?:(?!</article>).)*?journal/' + re.escape(slug) + r'/(?:(?!</article>).)*?</article>', '', src, flags=re.S)
    src = re.sub(r'(<p class="news__count">All <sup>)\d+(</sup>)', lambda m: m.group(1) + str(len(ARTICLES)) + m.group(2), src)
    return src

def build(en_path, ja_path, transform=None):
    src = drop_untranslated(open(en_path).read())
    page = en_path
    url = en_url(en_path)
    if transform: src = transform(src)
    ja_url = "/ja" + url
    src = head_pass(src, url, ja_url, page)
    src = text_pass(src, page)
    src = script_pass(src, page)
    src = rewrite_refs(src, url)
    src = add_switch(src, "ja", url)
    src = src.replace('<form class="ct-form"', '<form class="ct-form"')
    src = src.replace('name="_language" value="en"', 'name="_language" value="ja"')
    if not os.path.isdir(os.path.dirname(ja_path)): os.makedirs(os.path.dirname(ja_path))
    open(ja_path, "w").write(src)

# ---------- articles ----------
MONTHS = {m: i + 1 for i, m in enumerate("January February March April May June July August September October November December".split())}
def ja_date(s):
    m = re.fullmatch(r"([A-Za-z]+) (\d{1,2}), (\d{4})(.*)", s.strip())
    if m and m.group(1) in MONTHS: return f"{m.group(3)}年{MONTHS[m.group(1)]}月{int(m.group(2))}日" + m.group(4)
    m = re.fullmatch(r"([A-Za-z]+) (\d{4})", s.strip())
    if m and m.group(1) in MONTHS: return f"{m.group(2)}年{MONTHS[m.group(1)]}月"
    return s

def article_transform(slug):
    d = json.load(open(f"journal/data/{slug}.json")); ja = d["ja"]
    def t(src):
        src = re.sub(r"<title>.*?</title>", f"<title>{html.escape(ja['title'])} | Raft Design</title>", src, flags=re.S)
        for k in ("description",):
            src = re.sub(r'(<meta (?:name|property)="(?:description|og:description|twitter:description)" content=")[^"]*"', lambda m: m.group(1) + html.escape(ja["excerpt"]) + '"', src)
        src = re.sub(r'(<meta (?:property|name)="(?:og:title|twitter:title)" content=")[^"]*"', lambda m: m.group(1) + html.escape(ja["title"]) + '"', src)
        src = re.sub(r'(<h1>)(.*?)(</h1>)', lambda m: m.group(1) + html.escape(ja["title"]) + m.group(3), src, count=1, flags=re.S)
        src = re.sub(r'(<p class="j-sub">)(.*?)(</p>)', lambda m: m.group(1) + html.escape(ja["subhead"]) + m.group(3), src, count=1, flags=re.S)
        src = re.sub(r'(<p class="j-date">)(.*?)(</p>)', lambda m: m.group(1) + ja_date(html.unescape(m.group(2))) + m.group(3), src, count=1, flags=re.S)
        src = re.sub(r'(<img class="j-hero"[^>]*alt=")[^"]*"', lambda m: m.group(1) + html.escape(ja["heroImageAlt"]) + '"', src, count=1)
        order = sorted(ARTICLES, key=lambda x: json.load(open(f"journal/data/{x}.json"))["date"], reverse=True)
        nxt = order[(order.index(slug) + 1) % len(order)]
        src = re.sub(r'(<a class="j-next__link" href=")\.\./[^/]+/(">)[^<]*', lambda m: m.group(1) + "../" + nxt + "/" + m.group(2) + html.escape(json.load(open(f"journal/data/{nxt}.json"))["ja"]["title"]) + " ", src, count=1)
        body = []
        for s in ja["sections"]:
            if s.get("heading"): body.append(f"<h2>{html.escape(s['heading'])}</h2>")
            for p in s["paragraphs"]: body.append(f"<p>{p}</p>")
        i = src.index('<div class="j-body">') + len('<div class="j-body">')
        j = src.index('<nav class="j-next"')
        # keep closing </div> of j-body
        src = src[:i] + "\n" + "\n".join(body) + "\n    </div>\n    " + src[j:]
        return src
    return t

def run_articles():
    for slug in ARTICLES:
        build(f"journal/{slug}/index.html", f"ja/journal/{slug}/index.html", article_transform(slug))

def main():
    if "--en" in sys.argv: patch_english(); return
    only_missing = "--missing" in sys.argv
    outs = []
    only = sys.argv[sys.argv.index("--only") + 1] if "--only" in sys.argv else None
    for p in PAGES + ["journal/index.html"]:
        if only and only not in p: continue
        build(p, "ja/" + p)
    if not only: run_articles()
    if only_missing:
        for k, v in missing.items(): print(f"{v}\t{k}")
        print(len(missing), "missing", file=sys.stderr)

if __name__ == "__main__":
    main()

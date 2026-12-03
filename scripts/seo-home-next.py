#!/usr/bin/env python3
"""Rebuild the SEO block (title, description, canonical, Open Graph, Twitter, JSON-LD)
in every home-next page from the current live site's metadata.

Mapping: home-next/ <- /, studio <- about, offerings <- services, projects <- work,
projects/<slug> <- work/<slug>, contact, journal and journal/<slug> map to themselves.
Idempotent: the block sits between <!--seo:start--> and <!--seo:end-->.
Staging pages stay noindex; delete the robots line when home-next replaces the root.
Run from the repo root: python3 scripts/seo-home-next.py
"""
import glob, html, json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
H = R + "/home-next"
SITE = "https://raftdesign.studio"
# Site-level pages share one social image; project and journal detail pages keep their own hero.
SOCIAL = SITE + "/images/social.jpg"
SOCIAL_PAGES = {"", "studio", "offerings", "projects", "contact", "journal"}

def old_for(rel):  # rel like "studio", "projects/legalon", "" -> old-site file
    top = {"": "index.html", "studio": "about/index.html", "offerings": "services/index.html", "projects": "work/index.html"}
    if rel in top: return R + "/" + top[rel]
    if rel.startswith("projects/"): return R + "/work/" + rel.split("/", 1)[1] + "/index.html"
    return R + "/" + rel + "/index.html"

def meta(head, pat):
    m = re.search(pat, head); return html.unescape(m.group(1)) if m else None

def fix_ld(txt):
    txt = txt.replace(SITE + "/work/", SITE + "/projects/").replace(SITE + "/work\"", SITE + "/projects/\"")
    txt = re.sub(r'("name":\s*)"Work"', r'\1"Projects"', txt)
    return txt

stats = []
for f in sorted(glob.glob(H + "/**/index.html", recursive=True)):
    rel = os.path.relpath(os.path.dirname(f), H); rel = "" if rel == "." else rel
    if "studio-slideshow" in rel: continue
    src = old_for(rel)
    if not os.path.exists(src): print("NO SOURCE", rel); continue
    oh = open(src).read(); oh = oh[:oh.find("</head>")]
    title = meta(oh, r"<title>([^<]*)</title>")
    desc = meta(oh, r'<meta name="description" content="([^"]*)"')
    og = {k: meta(oh, r'<meta property="og:%s" content="([^"]*)"' % k) for k in ("title", "image", "type")}
    art = {k: meta(oh, r'<meta property="article:%s" content="([^"]*)"' % k) for k in ("published_time", "author")}
    if rel in SOCIAL_PAGES: og["image"] = SOCIAL
    url = SITE + "/" + (rel + "/" if rel else "")
    lds = [fix_ld(m.group(1).strip()) for m in re.finditer(r'<script type="application/ld\+json"[^>]*>(.*?)</script>', oh, re.S)]
    keep = []
    for t in lds:
        d = json.loads(t)
        if d.get("@type") == "FAQPage": continue          # the new home has no visible FAQ
        if '/ja/' in t: print("WARN /ja/ in LD", rel)
        keep.append(json.dumps(d, ensure_ascii=False, indent=2))
    E = lambda s: html.escape(s, quote=True)
    out = ["<!--seo:start-->", f"<title>{E(title)}</title>", f'<meta name="description" content="{E(desc)}">',
           f'<link rel="canonical" href="{url}">']
    # hreflang only where the Japanese twin lives at the same path; renamed pages get it once translated
    if rel not in ("studio", "offerings") and not rel.startswith("projects") and os.path.exists(R + "/ja/" + rel + "/index.html" if rel else R + "/ja/index.html"):
        ja = SITE + "/ja/" + (rel + "/" if rel else "")
        out += [f'<link rel="alternate" hreflang="en" href="{url}">', f'<link rel="alternate" hreflang="ja" href="{ja}">', f'<link rel="alternate" hreflang="x-default" href="{url}">']
    if rel == "": out.append('<link rel="alternate" type="text/markdown" href="/ai.md">')
    out += [f'<meta property="og:site_name" content="Raft Design">', f'<meta property="og:title" content="{E(og["title"] or title)}">',
            f'<meta property="og:description" content="{E(desc)}">', f'<meta property="og:image" content="{og["image"]}">',
            f'<meta property="og:type" content="{og["type"] or "website"}">', '<meta property="og:locale" content="en_US">',
            f'<meta property="og:url" content="{url}">']
    if art["published_time"]: out.append(f'<meta property="article:published_time" content="{art["published_time"]}">')
    if art["author"]: out.append(f'<meta property="article:author" content="{E(art["author"])}">')
    out += ['<meta name="twitter:card" content="summary_large_image">', f'<meta name="twitter:title" content="{E(og["title"] or title)}">',
            f'<meta name="twitter:description" content="{E(desc)}">', f'<meta name="twitter:image" content="{og["image"]}">']
    out += [f'<script type="application/ld+json">\n{j}\n</script>' for j in keep]
    out.append("<!--seo:end-->")
    block = "\n  ".join(out)
    s = open(f).read(); i = s.find("</head>"); head, rest = s[:i], s[i:]
    head = re.sub(r"<!--seo:start-->.*?<!--seo:end-->\s*", "", head, flags=re.S)
    head = re.sub(r"\s*<title>[^<]*</title>", "", head)
    head = re.sub(r'\s*<meta name="description" content="[^"]*">', "", head)
    head = re.sub(r'\s*<meta (?:property|name)="(?:og|twitter|article):[^"]*" content="[^"]*">', "", head)
    head = re.sub(r'\s*<link rel="canonical"[^>]*>', "", head)
    head = re.sub(r'\s*<script type="application/ld\+json".*?</script>', "", head, flags=re.S)
    m = re.search(r'<meta name="viewport"[^>]*>', head)
    head = head[:m.end()] + "\n  " + block + head[m.end():]
    open(f, "w").write(head + rest)
    stats.append((rel or "/", len(desc), len(keep)))
for r, n, k in stats: print(f"{r:55} desc {n:3}  ld {k}")

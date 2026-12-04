#!/usr/bin/env python3
"""Build /news/index.html (a simple card grid of the journal articles) from journal/index.html.
Re-run after adding or removing an article. Run from the repo root."""
import html, json, os, re
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
j = open(R + "/journal/index.html").read()
cards = re.findall(r'<li><a class="j-card" href="([^"]+)/"><img src="\.\./images/([^"]+)"[^>]*>.*?<span class="j-card__title">([^<]*)</span>', j)
SITE = "https://raftdesign.studio"
TITLE, DESC = "News | Raft Design", "Essays and launch announcements from the studio."
def tag(slug):  # card pill: "category" from journal/data/<slug>.json, default "Article"
    try: return json.load(open(f"{R}/journal/data/{slug}.json")).get("category", "Article")
    except FileNotFoundError: return "Article"
li = "".join(f'''    <li data-cat="{tag(s).lower()}"><a class="news-card" href="../journal/{s}/"><span class="news-card__media"><img src="../images/{img}" alt="" loading="lazy"><span class="news-card__tag">{tag(s)}</span></span><span class="news-card__title">{t}</span></a></li>\n''' for s, img, t in cards)
head, rest = j.split("<!--seo:start-->")[0], j.split("<!--seo:end-->")[1]
org = re.search(r'<script type="application/ld\+json">\s*(\{[^<]*"@type": "Organization"[^<]*\})\s*</script>', j, re.S).group(1)
ld = [json.loads(org), {"@context": "https://schema.org", "@type": "CollectionPage", "name": "News", "url": SITE + "/news/", "inLanguage": "en",
      "mainEntity": {"@type": "ItemList", "itemListElement": [{"@type": "ListItem", "position": i + 1, "url": f"{SITE}/journal/{s}/", "name": html.unescape(t)} for i, (s, _, t) in enumerate(cards)]}},
      {"@context": "https://schema.org", "@type": "BreadcrumbList", "itemListElement": [{"@type": "ListItem", "position": 1, "name": "Home", "item": SITE + "/"}, {"@type": "ListItem", "position": 2, "name": "News", "item": SITE + "/news/"}]}]
E = lambda s: html.escape(s, quote=True)
seo = "<!--seo:start-->\n  " + "\n  ".join([f"<title>{E(TITLE)}</title>", f'<meta name="description" content="{E(DESC)}">', f'<link rel="canonical" href="{SITE}/news/">',
      '<meta property="og:site_name" content="Raft Design">', f'<meta property="og:title" content="{E(TITLE)}">', f'<meta property="og:description" content="{E(DESC)}">',
      f'<meta property="og:image" content="{SITE}/images/social.jpg">', '<meta property="og:type" content="website">', '<meta property="og:locale" content="en_US">', f'<meta property="og:url" content="{SITE}/news/">',
      '<meta name="twitter:card" content="summary_large_image">', f'<meta name="twitter:title" content="{E(TITLE)}">', f'<meta name="twitter:description" content="{E(DESC)}">', f'<meta name="twitter:image" content="{SITE}/images/social.jpg">'] +
      [f'<script type="application/ld+json">\n{json.dumps(d, ensure_ascii=False, indent=2)}\n</script>' for d in ld]) + "\n  <!--seo:end-->"
rest = rest.replace('journal.css?v=4', 'journal.css?v=4">\n  <link rel="stylesheet" href="../css/news.css?v=3', 1)
rest = rest.replace('page-work page-journal', 'page-work page-journal page-news', 1)
main = f'''<main class="news" data-bg="#f4f4f4" data-fg="#171916">
  <div class="news__head">
    <h1>News</h1>
    <div class="news__filters" role="group" aria-label="Filter" data-news-filters>
      <button class="news__filter is-active" type="button" data-filter="all" aria-pressed="true">All <sup>{len(cards)}</sup></button>
      <button class="news__filter" type="button" data-filter="article" aria-pressed="false">Articles <sup>{sum(tag(s) == "Article" for s, _, _ in cards)}</sup></button>
      <button class="news__filter" type="button" data-filter="press" aria-pressed="false">Press <sup>{sum(tag(s) == "Press" for s, _, _ in cards)}</sup></button>
    </div>
  </div>
  <ul class="news__grid">
{li}  </ul>
</main>'''
rest = rest.replace('<script src="../js/home.js" defer></script>', '<script src="../js/home.js" defer></script>\n<script src="../js/news-filter.js" defer></script>', 1)
rest = re.sub(r'<main class="journal-index".*?</main>', lambda m: main, rest, flags=re.S)
os.makedirs(R + "/news", exist_ok=True)
open(R + "/news/index.html", "w").write(head + seo + rest)
print(len(cards), "cards")

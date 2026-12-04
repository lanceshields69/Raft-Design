import re,html,json,os
ROOT="/Users/lanceshields/Documents/Coding/Raft Design"
def en_alts(slug):
    s=open(f"{ROOT}/projects/{slug}/index.html").read()
    a=[html.unescape(x) for x in re.findall(r'<img[^>]*\balt="([^"]*)"',s)]
    return [x for x in a if x and x!="Raft Design"]
def save(name,d):
    p=f"{ROOT}/content/ja/{name}.json"
    old=json.load(open(p)) if os.path.exists(p) else {}
    old.update(d); json.dump(old,open(p,"w"),ensure_ascii=False,indent=1)
def pair(text):
    d={}
    for line in text.strip().split("\n"):
        if not line.strip(): continue
        m=re.match(r"^(.*?)=([^=]*[぀-鿿「A-Za-z0-9].*)$",line); assert m,line
        d[m.group(1)]=m.group(2)
    return d
def alts(slug,m):
    e=en_alts(slug); return {e[i]:v for i,v in m.items()}

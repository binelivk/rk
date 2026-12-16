#!/usr/bin/env python3
"""Sestavi strani: _build/pages/<ime>.html -> <ime>/index.html (čisti URL-ji) (doda glavo, navigacijo in nogo).
Prva vrstica datoteke s stranjo: naslov|opis za iskalnike."""
import pathlib, re, hashlib
root = pathlib.Path(__file__).resolve().parent.parent
NAV = [("index", "Domov"), ("uvod", "1 · Uvod in OSI"), ("fizicna", "2 · Fizična plast"),
       ("povezavna", "3 · Povezavna plast"), ("omrezna", "4 · Omrežna plast"), ("ponovitev", "Ponovitev")]
PAGES = "|".join(n for n, _ in NAV)


def url(name, pre):
    """Čist URL brez .html: index -> ./ ali ../, ostale -> <ime>/"""
    return (pre or "./") if name == "index" else pre + name + "/"

HEAD = """<!DOCTYPE html>
<html lang="sl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{title}</title>
<meta name="claude:search" content="{desc}">
<meta name="description" content="{desc}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Source+Serif+4:opsz,wght@8..60,600&family=JetBrains+Mono&display=swap" rel="stylesheet">
<link rel="stylesheet" href="{pre}style.css?v={v}">
<script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}).observe(document,{{childList:true,subtree:true}})</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="{home}" aria-label="Domov">RK</a><nav class="nav" aria-label="Poglavja">{nav}</nav><a class="joinbtn" href="https://www.sds.si/pridruzi-se/">Pridruži se</a></div></header>
"""
FOOT = """<footer><div class="wrap">Interaktivni zapiski za predmet Računalniške komunikacije. Narejeno iz zapiskov predavanj; pri izpitu velja to, kar je povedano na predavanjih in vajah.</div></footer>
<script src="{pre}data.js?v={v}"></script>
<script src="{pre}app.js?v={v}"></script>
</body>
</html>
"""
# različica sredstev, da brskalnik ne uporabi stare kopije iz predpomnilnika
V = hashlib.md5(b"".join((root / a).read_bytes() for a in ("style.css", "data.js", "app.js"))).hexdigest()[:8]

for f in sorted((root / "_build" / "pages").glob("*.html")):
    name = f.stem
    pre = "" if name == "index" else "../"
    first, body = f.read_text(encoding="utf-8").split("\n", 1)
    title, desc = first.split("|", 1)
    body = re.sub(r'href="(%s)\.html' % PAGES, lambda m: 'href="' + url(m.group(1), pre), body)
    nav = "".join(f'<a href="{url(n, pre)}"{" aria-current=\"page\"" if n == name else ""}>{t}</a>' for n, t in NAV)
    out = root / ("index.html" if name == "index" else f"{name}/index.html")
    out.parent.mkdir(exist_ok=True)
    out.write_text(HEAD.format(title=title, desc=desc, nav=nav, pre=pre, home=url("index", pre), v=V) + body + FOOT.format(pre=pre, v=V), encoding="utf-8")
    print("zgrajeno", out.relative_to(root))

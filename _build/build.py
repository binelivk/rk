#!/usr/bin/env python3
"""Sestavi strani: _build/pages/<ime>.html -> <ime>.html (doda glavo, navigacijo in nogo).
Prva vrstica datoteke s stranjo: naslov|opis za iskalnike."""
import pathlib
root = pathlib.Path(__file__).resolve().parent.parent
NAV = [("index.html", "Domov"), ("uvod.html", "1 · Uvod in OSI"), ("fizicna.html", "2 · Fizična plast"),
       ("povezavna.html", "3 · Povezavna plast"), ("omrezna.html", "4 · Omrežna plast"), ("ponovitev.html", "Ponovitev")]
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
<link rel="stylesheet" href="style.css">
<script>new MutationObserver(()=>{{for(const c of document.querySelectorAll('.stack td:not([data-l])')){{let i=0,p=c;while(p=p.previousElementSibling)i+=p.colSpan;c.dataset.l=c.closest('table').rows[0].cells[i]?.textContent||''}}}}).observe(document,{{childList:true,subtree:true}})</script>
</head>
<body>
<header class="top"><div class="wrap"><a class="logo" href="index.html" aria-label="Domov">RK</a><nav class="nav" aria-label="Poglavja">{nav}</nav></div></header>
"""
FOOT = """<footer><div class="wrap">Interaktivni zapiski za predmet Računalniške komunikacije. Narejeno iz zapiskov predavanj; pri izpitu velja to, kar je povedano na predavanjih in vajah.</div></footer>
<script src="data.js"></script>
<script src="app.js"></script>
</body>
</html>
"""
for f in sorted((root / "_build" / "pages").glob("*.html")):
    first, body = f.read_text(encoding="utf-8").split("\n", 1)
    title, desc = first.split("|", 1)
    nav = "".join(f'<a href="{h}"{" aria-current=\"page\"" if h == f.name else ""}>{t}</a>' for h, t in NAV)
    (root / f.name).write_text(HEAD.format(title=title, desc=desc, nav=nav) + body + FOOT, encoding="utf-8")
    print("zgrajeno", f.name)

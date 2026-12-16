# Računalniške komunikacije · interaktivni zapiski

Interaktivna spletna stran za ponavljanje snovi predmeta Računalniške komunikacije: poglavja o modelu ISO/OSI, fizični, povezavni in omrežni plasti, kvizi, kartice, kalkulatorji (CRC, Hamming, podomrežja, fragmentacija, Nyquist, Carson) in generator računskih nalog.

Stran deluje kot čist statični HTML (GitHub Pages, brez gradnje).

## Urejanje

Vsebina strani je v `_build/pages/*.html` (brez glave in navigacije). Po spremembi zaženi:

```
python3 _build/build.py
```

Skripta ustvari `index.html` (domača stran, `/rk/`) ter mape `uvod/`, `fizicna/`, `povezavna/`, `omrezna/` in `ponovitev/` z `index.html`, zato so naslovi čisti, npr. `/rk/uvod/`.
Vprašanja za kvize, kartice in zanimivosti so v `data.js`, interaktivni deli v `app.js`, slog v `style.css`.

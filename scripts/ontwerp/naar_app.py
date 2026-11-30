#!/usr/bin/env python3
"""Zet de ontwerppagina's om naar inhoud voor de app (lib/website/paginas.js).

Gebruik (vanuit de repository):
    ONTWERP_HOME=/pad/naar/index.html python3 scripts/ontwerp/naar_app.py

Wat er gebeurt:
  - de homepagina (alles tussen navigatie en voettekst) en de pagina's uit
    build_formulepaginas.py en build_sub.py worden opgehaald;
  - links naar ontwerpbestanden worden interne adressen (/formules/<slug>,
    /teambuilding, /boeken, de juiste /contact-pagina);
  - ingebedde afbeeldingen (data:) worden bestanden in public/ontwerp/;
  - elk fotovak (class "shot") krijgt data-foto="<plaats>" en een label, zodat
    de app er in de bewerkmodus een foto op kan laten slepen.
Navigatie en voettekst komen in de app uit components/website (Nav, Voet).
"""
import base64
import hashlib
import json
import os
import pathlib
import re
import sys

HIER = pathlib.Path(__file__).resolve().parent
REPO = HIER.parent.parent
sys.path.insert(0, str(HIER))

import basis  # noqa: E402
import build_formulepaginas as bf  # noqa: E402
import build_sub as bs  # noqa: E402
import build_extra as be  # noqa: E402
import unicodedata  # noqa: E402
from formules_data import FORMULES  # noqa: E402

PUBLIEK = REPO / "public" / "ontwerp"
EXT = {"image/gif": "gif", "image/webp": "webp", "image/png": "png",
       "image/jpeg": "jpg", "image/svg+xml": "svg"}

# Waar "contactformulier" naartoe gaat, per formule (Robin, nov 2026: aparte
# formulieren voor teambuilding en groepen, om campagnes te kunnen volgen).
CONTACT_PER_FORMULE = {
    "teambuilding-formule": "/contact/teambuilding",
    "action-painting": "/contact/groepen",
    "fluid-art": "/contact/groepen",
    "blacklight-edition": "/contact/groepen",
    "groepen-vrijgezellen": "/contact/groepen",
}

TITEL_NAAR_SLUG = {
    "Action Painting": "action-painting",
    "Action Painting — Teambuilding": "teambuilding-formule",
    "Art Attack Room — Groepen / vrijgezellen": "groepen-vrijgezellen",
    "Fluid Art": "fluid-art",
    "Abstracte schilderworkshop op locatie": "op-locatie",
    "Keramiek of houtbrand workshops": "keramiek-houtbrand",
    "Special Rooms": "spin-art",
    "Art Attack Room BLACKLIGHT edition": "blacklight-edition",
}

FORMULE_FOTOS = ["sfeer", "detail", "ruimte", "actie", "resultaat"]


def data_naar_bestand(html):
    def vervang(m):
        mime, b64 = m.group(1), m.group(2)
        ruw = base64.b64decode(b64)
        naam = "%s.%s" % (hashlib.sha1(ruw).hexdigest()[:10], EXT.get(mime, "bin"))
        PUBLIEK.mkdir(parents=True, exist_ok=True)
        doel = PUBLIEK / naam
        if not doel.exists():
            doel.write_bytes(ruw)
        return "/ontwerp/" + naam
    return re.sub(r"data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)", vervang, html)


def links(html, contact="/contact"):
    html = html.replace("https://art-attack-room.vercel.app/widget/cadeaubon", "/widget/cadeaubon")
    html = html.replace("https://art-attack-room.vercel.app/widget", "/boeken")
    html = re.sub(r'href="formule-([a-z0-9-]+)\.html"', r'href="/formules/\1"', html)
    html = html.replace('href="teambuilding.html"', 'href="/teambuilding"')
    html = html.replace('href="formules.html"', 'href="/formules"')
    html = html.replace('href="index.html#contact"', 'href="%s"' % contact)
    html = re.sub(r'href="index\.html#([a-z]+)"', r'href="/#\1"', html)
    html = html.replace('href="index.html"', 'href="/"')
    return html


def fotovakken(html, plaatsen):
    """Geeft elk fotovak een plaats. `plaatsen(i, rest)` kiest de naam voor het
    i-de vak; `rest` is de html vanaf dat vak (om bv. de titel te lezen)."""
    uit, i, pos = [], 0, 0
    patroon = re.compile(r'<div class="([^"]*\bshot\b[^"]*)"([^>]*)>(.*?)</div>', re.S)
    for m in patroon.finditer(html):
        binnen = m.group(3)
        sl = re.search(r'<span class="sl">(.*?)</span>', binnen, re.S)
        sh = re.search(r'<span class="sh">(.*?)</span>', binnen, re.S)
        label = " — ".join(re.sub(r"\s+", " ", x.group(1)).strip() for x in (sl, sh) if x)
        plaats = plaatsen(i, html[m.end():])
        uit.append(html[pos:m.start()])
        uit.append('<div class="%s"%s data-foto="%s" data-label="%s">%s</div>'
                   % (m.group(1), m.group(2), plaats, label.replace('"', "&quot;"), binnen))
        pos = m.end()
        i += 1
    uit.append(html[pos:])
    return "".join(uit), i


def koppen(html, lijsten_als_h2=False):
    """Koppen in de juiste volgorde voor Google en schermlezers (nov 2026):
    de kleine kopjes van de infokaartjes worden h3 in plaats van h4, en op
    pagina's waar de lijstjes direct onder de h1 staan worden hun titels h2.
    Het uitzicht blijft gelijk (zie lib/website/aanvulling.js)."""
    html = re.sub(r"<h4>(.*?)</h4>", r'<h3 class="ic-kop">\1</h3>', html, flags=re.S)
    if lijsten_als_h2:
        html = re.sub(r'<div class="lst"><h3>(.*?)</h3>', r'<div class="lst"><h2 class="lst-kop">\1</h2>',
                      html, flags=re.S)
    return html


def kaart_slug(rest):
    t = re.search(r"<h3>(.*?)</h3>", rest, re.S).group(1).strip()
    return TITEL_NAAR_SLUG[t]


def home():
    h = pathlib.Path(basis.HOME).read_text(encoding="utf-8")
    body = h[h.find("</nav>") + 6:h.find("<footer>")]
    vast = {0: "home.hero", 9: "home.teambuilding", 10: "home.goededoel.dierenasiel",
            11: "home.goededoel.warriors", 12: "home.overons"}

    def plaats(i, rest):
        if i in vast:
            return vast[i]
        return "formule.%s.kaart" % kaart_slug(rest)

    body = links(data_naar_bestand(body))
    # De formulekaarten wijzen in het ontwerp naar de boekingswidget; nu elke
    # formule een eigen pagina heeft, gaan ze daarheen (zoals op /formules).
    def kaartlink(m):
        slug = TITEL_NAAR_SLUG[re.search(r"<h3>(.*?)</h3>", m.group(0), re.S).group(1).strip()]
        return re.sub(r'(<a class="st"[^>]*href=")[^"]*"', r'\g<1>/formules/%s"' % slug, m.group(0))
    body = re.sub(r'<article class="f[ "].*?</article>', kaartlink, body, flags=re.S)
    body = body.replace('href="#contact">Vraag een offerte', 'href="/contact/teambuilding">Vraag een offerte')
    body = koppen(body)
    # De contactgegevens onderaan hebben geen zichtbare sectiekop.
    body = body.replace('<section id="contact" class="nastrook"><div class="wrap">',
                        '<section id="contact" class="nastrook"><div class="wrap">'
                        '<h2 class="sr-only">Contact</h2>', 1)
    body, n = fotovakken(body, plaats)
    assert n == 13, "verwacht 13 fotovakken op de homepagina, gevonden: %d" % n
    return {
        "titel": "Art Attack Room — creatieve schilderworkshops in Erpe-Mere, bij Gent",
        "beschrijving": "Laat je volledig gaan met verf: action painting, fluid art en blacklight "
                        "in een privéruimte in Erpe-Mere, op 15 minuten van Gent. Voor duo's, "
                        "groepen, vrijgezellen en teambuilding.",
        "html": body.strip(),
        "css": "",
    }


def formules_overzicht():
    html, n = fotovakken(links(bs.FORM), lambda i, rest: "formule.%s.kaart" % kaart_slug(rest))
    # Op /formules staan de kaarten direct onder de h1: hun titels worden h2.
    html = re.sub(r"(<article class=\"f[^>]*>.*?)<h3>(.*?)</h3>", r'\1<h2 class="f-kop">\2</h2>', html, flags=re.S)
    assert n == 8
    return {"titel": "Formules — Art Attack Room",
            "beschrijving": "Alle workshops van Art Attack Room op een rij: action painting, "
                            "fluid art, blacklight, groepen, teambuilding en op locatie.",
            "html": html.strip(), "css": bs.EXTRA}


def teambuilding():
    html, n = fotovakken(links(bs.TEAM, "/contact/teambuilding"), lambda i, rest: "teambuilding.%d" % i)
    return {"titel": "Creatieve teambuilding — Art Attack Room",
            "beschrijving": "Teambuilding met verf in Erpe-Mere of op jullie locatie: "
                            "privéruimte, alle materiaal en begeleiding inbegrepen.",
            "html": html.strip(), "css": bs.EXTRA_T}


def formule(f):
    contact = CONTACT_PER_FORMULE.get(f["slug"], "/contact")
    html, n = fotovakken(koppen(links(bf.bouw(f), contact), lijsten_als_h2=True),
                         lambda i, rest: "formule.%s.%s" % (f["slug"], FORMULE_FOTOS[i]))
    assert n == len(FORMULE_FOTOS)
    tekst = re.sub(r"<[^>]+>", "", f["intro"][0]).replace("&amp;", "&")
    if len(tekst) > 155:
        tekst = tekst[:152].rsplit(" ", 1)[0] + "…"
    return {"titel": "%s — Art Attack Room" % f["titel"], "naam": f["titel"],
            "kleur": f["kleur"], "beschrijving": tekst, "html": html.strip()}


def slugify(t):
    t = unicodedata.normalize("NFKD", t).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", t.lower()).strip("-")[:40]


def extra(pad, p):
    """Overige pagina's (team, foto's, rage room, ...): elk fotovak krijgt een
    plaats op basis van zijn omschrijving, bv. team.isabelle."""
    html = koppen(links(p["html"]), lijsten_als_h2=(pad == "vacatures"))
    namen = []
    for sh in re.findall(r'<div class="[^"]*\bshot\b[^"]*"[^>]*>.*?<span class="sh">(.*?)</span>', html, re.S):
        naam = "%s.%s" % (pad.replace("-", "_"), slugify(sh.replace("&amp;", "en")))
        assert naam not in namen, "dubbele fotoplaats " + naam
        namen.append(naam)
    html, n = fotovakken(html, lambda i, rest: namen[i])
    assert n == len(namen)
    return dict(p, html=html.strip())


def main():
    paginas = {
        "home": home(),
        "formules": formules_overzicht(),
        "teambuilding": teambuilding(),
        "formuleCss": bf.EXTRA,
        "formule": {f["slug"]: formule(f) for f in FORMULES},
        "extraCss": be.EXTRA,
        "extra": {pad: extra(pad, p) for pad, p in be.paginas().items()},
    }
    doel = REPO / "lib" / "website" / "paginas.js"
    doel.write_text(
        "// GEGENEREERD door scripts/ontwerp/naar_app.py — niet met de hand aanpassen.\n"
        "// Inhoud van de websitepagina's uit het ontwerp (teksten en prijzen staan\n"
        "// voorlopig vast; foto's worden per fotovak in de bewerkmodus gezet).\n"
        "export const PAGINAS = %s;\n" % json.dumps(paginas, ensure_ascii=False, indent=1),
        encoding="utf-8")
    plaatsen = sorted(set(re.findall(r'data-foto="([^"]+)"', doel.read_text(encoding="utf-8"))))
    print("geschreven:", doel.relative_to(REPO), "—", len(plaatsen), "fotoplaatsen")


if __name__ == "__main__":
    main()

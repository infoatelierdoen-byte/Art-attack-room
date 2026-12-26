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
import build_faq as bq  # noqa: E402
import build_steden as bst  # noqa: E402
import formulekeuze
import reviews  # noqa: E402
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
    "blacklight-teambuilding": "/contact/teambuilding",
    "blacklight-groepen": "/contact/groepen",
    "fluid-art-teambuilding": "/contact/teambuilding",
    "fluid-art-groepen": "/contact/groepen",
    "keramiek-teambuilding": "/contact/teambuilding",
    "keramiek-groepen": "/contact/groepen",
    "houtbranden-teambuilding": "/contact/teambuilding",
    "houtbranden-groepen": "/contact/groepen",
    "splashpainting": "/contact/groepen",
}

TITEL_NAAR_SLUG = {
    "Action Painting": "action-painting",
    "Action Painting — Teambuilding": "teambuilding-formule",
    "Art Attack Room — Groepen / vrijgezellen": "groepen-vrijgezellen",
    "Fluid Art": "fluid-art",
    "Abstracte schilderworkshop op locatie": "op-locatie",
    "Keramiek of houtbrand workshops": "keramiek",
    "Special Rooms": "spin-art",
    "Art Attack Room BLACKLIGHT edition": "blacklight-edition",
}

FORMULE_FOTOS = ["sfeer", "detail", "ruimte", "actie", "resultaat"]

# Paginatitels voor Google: zoekwoord vooraan, hoogstens 60 tekens.
FORMULE_TITELS = {
    "action-painting": "Action painting in een privéruimte | Art Attack Room",
    "blacklight-edition": "Blacklight schilderen met fluoverf | Art Attack Room",
    "groepen-vrijgezellen": "Vrijgezellen en groepen: verf gooien | Art Attack Room",
    "op-locatie": "Schilderworkshop op locatie | Art Attack Room",
    "keramiek": "Keramiek workshop handopbouw | Art Attack Room",
    "keramiek-teambuilding": "Keramiek teambuilding: maak je eigen tas | Art Attack Room",
    "keramiek-groepen": "Keramiek voor groepen en vrijgezellen | Art Attack Room",
    "houtbranden": "Houtbrand workshop (pyrografie) | Art Attack Room",
    "houtbranden-teambuilding": "Houtbranden als teambuilding | Art Attack Room",
    "houtbranden-groepen": "Houtbranden voor groepen en vrijgezellen | Art Attack Room",
    "spin-art": "Spin art (begin 2027) | Art Attack Room",
    "teambuilding-formule": "Teambuilding met action painting | Art Attack Room",
    "blacklight-teambuilding": "Blacklight teambuilding met fluoverf | Art Attack Room",
    "blacklight-groepen": "Blacklight voor groepen en vrijgezellen | Art Attack Room",
    "fluid-art": "Fluid art initiatie en cursus bij Gent | Art Attack Room",
    "fluid-art-teambuilding": "Fluid art teambuilding bij Gent | Art Attack Room",
    "fluid-art-groepen": "Fluid art voor groepen en vrijgezellen | Art Attack Room",
}

SITE = "https://www.artattackroom.be"

# Gestructureerde gegevens over het bedrijf (schema.org), op de homepagina.
BEDRIJF = {
    "@context": "https://schema.org",
    "@type": "LocalBusiness",
    "@id": SITE + "/#bedrijf",
    "name": "Art Attack Room",
    "description": "Splatter studio in Erpe-Mere bij Gent: action painting, blacklight en fluid art "
                   "in een privéruimte, voor duo's, groepen, vrijgezellen en teambuilding.",
    "url": SITE + "/",
    "telephone": "+32 469 40 97 61",
    "vatID": "BE1036174883",
    "email": "artattackroom@gmail.com",
    "image": SITE + "/ontwerp/logo.png",
    "logo": SITE + "/ontwerp/logo.png",
    "priceRange": "€€",
    "address": {
        "@type": "PostalAddress",
        "streetAddress": "Oudenaardsesteenweg 701",
        "postalCode": "9420",
        "addressLocality": "Erpe-Mere",
        "addressCountry": "BE",
    },
    "areaServed": ["Gent", "Aalst", "Brussel", "Oost-Vlaanderen", "West-Vlaanderen"],
    # Geen vaste openingsuren, enkel op reservatie; dit zijn de momenten waarop
    # er meestal workshops zijn (Robin, 30 nov 2026).
    "openingHoursSpecification": [
        {"@type": "OpeningHoursSpecification", "dayOfWeek": "Wednesday", "opens": "14:00", "closes": "20:30"},
        {"@type": "OpeningHoursSpecification", "dayOfWeek": "Thursday", "opens": "13:30", "closes": "20:00"},
        {"@type": "OpeningHoursSpecification", "dayOfWeek": "Friday", "opens": "14:00", "closes": "18:00"},
        {"@type": "OpeningHoursSpecification", "dayOfWeek": ["Saturday", "Sunday"], "opens": "11:00", "closes": "18:00"},
    ],
    "sameAs": [
        "https://www.instagram.com/artattackroom/",
        "https://www.facebook.com/profile.php?id=61568256254347",
        "https://www.linkedin.com/company/105666137/",
        "https://www.tiktok.com/@atelierdoenartattackroom",
    ],
}


def kruimelpad(*stappen):
    """stappen: (naam, pad) van de homepagina naar de pagina zelf."""
    return {
        "@context": "https://schema.org",
        "@type": "BreadcrumbList",
        "itemListElement": [
            {"@type": "ListItem", "position": i + 1, "name": naam, "item": SITE + pad}
            for i, (naam, pad) in enumerate([("Home", "/")] + list(stappen))
        ],
    }


def faq_gegevens(vragen):
    return {
        "@context": "https://schema.org",
        "@type": "FAQPage",
        "mainEntity": [
            {"@type": "Question", "name": v, "acceptedAnswer": {"@type": "Answer", "text": a}}
            for v, a in vragen
        ],
    }


FORMULE_NAAM = {f["slug"]: re.sub(r"<[^>]+>", "", f["titel"]).replace("&amp;", "&") for f in FORMULES}
DETAIL = {"sfeer": "sfeerbeeld", "detail": "handen, verf en materiaal", "ruimte": "de ruimte",
          "actie": "mensen in actie", "resultaat": "het resultaat"}


def alt_voor(plaats, label, kort):
    """Standaardbeschrijving (alt-tekst) van een fotovak, voor Google en
    schermlezers. In de bewerkmodus per foto aan te passen."""
    d = plaats.split(".")
    if plaats == "home.hero":
        return "Action painting bij Art Attack Room: verf spatten op een groot doek"
    if plaats == "home.teambuilding":
        return "Teambuilding met verf bij Art Attack Room"
    if plaats == "home.overons":
        return "Annelies en Robin, oprichters van Art Attack Room"
    if plaats == "home.goededoel.dierenasiel":
        return "Steun van Art Attack Room aan het Dierenasiel van Gent"
    if plaats == "home.goededoel.warriors":
        return "Steun van Art Attack Room aan Warriors Against Cancer"
    if d[0] == "formule" and len(d) == 3:
        naam = FORMULE_NAAM.get(d[1], "Workshop")
        return "%s bij Art Attack Room" % naam if d[2] == "kaart" else "%s — %s" % (naam, DETAIL.get(d[2], d[2]))
    if d[0] == "team":
        if "annelies" in d[1]:
            return "Annelies en Robin, oprichters van Art Attack Room"
        if "team" in d[1]:
            return "Het team van Art Attack Room"
        return "%s, lesgever bij Art Attack Room" % d[1].replace("-", " ").title().replace("Chimene", "Chimène")
    if d[0].startswith("rage_room_"):
        stad = kort.replace("Rage room ", "")
        nr = re.search(r"(\d+)$", d[1])
        return "Rage room met verf voor %s: action painting bij Art Attack Room%s" % (stad, " (%s)" % nr.group(1) if nr else "")
    hint = label.split(" — ")[-1].strip()
    return "%s — %s" % (hint, kort) if hint else kort


def met_alt(html, kort):
    def zet(m):
        return '%s data-alt="%s"' % (m.group(0), alt_voor(m.group(1), m.group(2).replace("&quot;", '"'), kort).replace('"', "&quot;"))
    return re.sub(r'data-foto="([^"]+)" data-label="([^"]*)"', zet, html)


def controleer_lengtes(paginas):
    """Waarschuwt bij te lange titels (> 60) en omschrijvingen (> 155 tekens)."""
    fout = []
    for pad, p in paginas:
        if len(p["titel"]) > 60:
            fout.append("titel %d tekens: %s — %s" % (len(p["titel"]), pad, p["titel"]))
        if len(p.get("beschrijving", "")) > 155:
            fout.append("omschrijving %d tekens: %s" % (len(p["beschrijving"]), pad))
    for f in fout:
        print("LET OP:", f)
    return not fout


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
    html = html.replace("https://art-attack-room.vercel.app/widget/cadeaubon", "/cadeaubon")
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


def galerijen(html):
    """Fotoreeksen waarvan Robin zelf het aantal, de volgorde en het formaat kiest
    (dec 2026): de blokken "Zo ziet het eruit" op de formulepagina's
    (class "fotos") en de galerijen op de rage-room-, foto- en collectiepagina
    (class "galerij"). De container krijgt data-galerij (de naam van de reeks)
    en data-vakken (de oude vaste vakken, in volgorde: hun foto's vormen de
    startinhoud tot de reeks voor het eerst bewerkt wordt)."""
    uit, pos = [], 0
    for m in re.finditer(r'<div class="(fotos|galerij(?: [^"]*)?)">', html):
        if m.start() < pos:
            continue
        diepte, i = 1, m.end()
        for t in re.finditer(r'<(/?)div\b[^>]*>', html[m.end():]):
            diepte += -1 if t.group(1) else 1
            if diepte == 0:
                i = m.end() + t.end()
                break
        blok = html[m.start():i]
        vakken = re.findall(r'data-foto="([^"]+)"', blok)
        if not vakken:
            continue
        sleutel = os.path.commonprefix(vakken)
        sleutel = sleutel.rsplit(".", 1)[0] if "." in sleutel else sleutel
        sleutel = sleutel.rstrip(".-")
        if vakken[0].startswith("collectie.werk"):
            sleutel = "collectie.werk"
        if vakken == ["home.teambuilding"]:
            sleutel = "home.teambuilding-dia"
        uit.append(html[pos:m.start()])
        uit.append('<div class="%s" data-galerij="%s" data-vakken="%s">' % (m.group(1), sleutel, ",".join(vakken)))
        uit.append(html[m.end():i])
        pos = i
    uit.append(html[pos:])
    # Ontwerpzin die niet meer klopt zodra er foto's staan.
    return "".join(uit).replace("<p>Foto's van deze workshop — nog toe te voegen.</p>", "")


def segmenten(html):
    """Homepagina (advies bureau, dec 2026): de segmenten wisselen af van
    achtergrond, zwart en donkergrijs. Elk tweede segment krijgt de klasse
    seg-grijs (het teambuildingblok telt mee maar houdt zijn eigen achtergrond)."""
    teller = [0]

    def zet(m):
        tag = m.group(0)
        i = teller[0]
        teller[0] += 1
        # Omgedraaid (Robin, 6 dec 2026): eerste segment donkergrijs, formules zwart, enzovoort.
        # Sinds 10 dec 2026: formules donkergrijs (het zwarte startscherm loopt erin over),
        # "Waar staan we voor?" zwart, enzovoort.
        if i % 2 == 1 or 'class="team"' in tag:
            return tag
        if 'class="' in tag:
            return tag.replace('class="', 'class="seg-grijs ', 1)
        return tag.replace("<section", '<section class="seg-grijs"', 1)

    return re.sub(r"<section\b[^>]*>", zet, html)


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
    # Openingsuren (Robin, 30 nov 2026): geen vaste uren, enkel op reservatie;
    # dit zijn de momenten waarop er meestal workshops zijn.
    body = body.replace(
        '<span class="todo">In te vullen — of enkel tijdens geboekte sessies?</span>',
        'Enkel op reservatie. Meestal open:<br>wo 14:00–20:30 · do 13:30–20:00<br>'
        'vr 14:00–18:00 · za en zo 11:00–18:00')
    body = koppen(body)
    # De contactgegevens onderaan hebben geen zichtbare sectiekop.
    body = body.replace('<section id="contact" class="nastrook"><div class="wrap">',
                        '<section id="contact" class="nastrook"><div class="wrap">'
                        '<h2 class="sr-only">Contact</h2>', 1)
    # "Alles op een rijtje" wordt een FAQ onderaan de pagina (Robin, 9 dec 2026).
    a = body.index('<section class="seg-grijs" id="praktisch">') if '<section class="seg-grijs" id="praktisch">' in body \
        else body.index('<section id="praktisch"')
    body = body[:a] + body[body.index("</section>", a) + len("</section>"):]
    c = body.index('<section id="contact"')
    c = body.rfind('<div class="bstrook', 0, c) if body.rfind('<div class="bstrook', 0, c) > body.rfind("</section>", 0, c) else c
    body = body[:c] + bq.home_blok() + body[c:]
    body, n = fotovakken(body, plaats)
    assert n == 13, "verwacht 13 fotovakken op de homepagina, gevonden: %d" % n
    return {
        "titel": "Art Attack Room | Action painting & splatter studio bij Gent",
        "beschrijving": "Gooi, spat en druppel verf in een privéruimte bij Gent: action painting, "
                        "blacklight en fluid art voor duo's, groepen, vrijgezellen en teambuilding.",
        "html": body.strip(),
        # Opmaak van de vragenlijst (dezelfde als op /faq en de rage-roompagina's).
        "css": "\n".join(r.strip() + "}" for r in be.EXTRA.split("}")
                          if r.strip().startswith((".vragen", ".e-tekst")) and "{" in r),
    }


def formules_overzicht():
    html, n = fotovakken(links(bs.FORM), lambda i, rest: "formule.%s.kaart" % kaart_slug(rest))
    # Op /formules staan de kaarten direct onder de h1: hun titels worden h2.
    html = re.sub(r"(<article class=\"f[^>]*>.*?)<h3>(.*?)</h3>", r'\1<h2 class="f-kop">\2</h2>', html, flags=re.S)
    assert n == 8
    return {"titel": "Workshops en prijzen | Art Attack Room bij Gent", "kort": "Formules",
            "beschrijving": "Action painting vanaf €53 p.p., blacklight, fluid art, teambuilding, "
                            "vrijgezellen en workshops op locatie. Alle formules en prijzen op een rij.",
            "_oud": "Alle workshops van Art Attack Room op een rij: action painting, "
                            "fluid art, blacklight, groepen, teambuilding en op locatie.",
            "html": html.strip(), "css": bs.EXTRA}


def teambuilding():
    html, n = fotovakken(links(bs.TEAM, "/contact/teambuilding"), lambda i, rest: "teambuilding.%d" % i)
    return {"titel": "Creatieve teambuilding met verf bij Gent | Art Attack Room", "kort": "Teambuilding",
            "beschrijving": "Teambuilding met verf in Erpe-Mere of op jullie locatie: "
                            "privéruimte, alle materiaal en begeleiding inbegrepen.",
            "html": html.strip(), "css": bs.EXTRA_T}


def formule(f):
    contact = CONTACT_PER_FORMULE.get(f["slug"], "/contact")
    # Varianten (teambuilding, groepen, splash painting) tonen de foto's van hun
    # hoofdformule, bovenaan en onderaan (Robin, 24 dec 2026).
    bron = f.get("fotos_van", f["slug"])
    html, n = fotovakken(koppen(links(bf.bouw(f), contact), lijsten_als_h2=True),
                         lambda i, rest: "formule.%s.%s" % (bron, FORMULE_FOTOS[i]))
    assert n == len(FORMULE_FOTOS)
    # Geen gekleurde bovenregels ("Formule", "Prijs", "Beeld" ...) op de formulepagina's (Robin, 23 dec 2026).
    html = re.sub(r'\s*<span class="eyebrow[^"]*"[^>]*>.*?</span>', "", html, flags=re.S)
    html = html.replace('<h2 style="margin-top:10px">', "<h2>")
    # Titels met een heel lang woord (bv. SCHILDERWORKSHOP) krijgen een kleinere
    # letter, zodat het woord in zijn helft past en niet over de foto loopt.
    langste = max(len(w) for w in re.sub(r"<[^>]+>|&[a-z]+;", " ", f["titel"]).split())
    if langste > 12:
        vw = 41.7 / (0.75 * langste)
        px = 616 / (0.75 * langste)
        html = html.replace("<h1>", '<h1 style="font-size:clamp(24px,min(4.4vw,%.2fvw),%dpx)">' % (vw, px), 1)
    # Rechts van de titel een diavoorstelling (Robin, 23 dec 2026). Zolang Robin
    # er zelf geen foto's in zet, toont ze de foto's van "Zo ziet het eruit".
    html = html.replace('<div class="kop-dia-plek"></div>',
                        '<div class="kop-dia" data-galerij="formule.%s.kop-dia" data-vakken=""></div>' % bron, 1)
    tekst = re.sub(r"<[^>]+>", "", f["intro"][0]).replace("&amp;", "&")
    if len(tekst) > 155:
        tekst = tekst[:152].rsplit(" ", 1)[0] + "…"
    return {"titel": FORMULE_TITELS.get(f["slug"], f.get("google_titel")), "naam": f["titel"], "kort": f["titel"],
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
    # Een vak met class "hero-kopie" toont dezelfde foto of hetzelfde filmpje als
    # bovenaan de homepagina (rage-roompagina's, Robin 3 dec 2026).
    html = re.sub(r'(<div class="[^"]*\bhero-kopie\b[^"]*") data-foto="[^"]+"', r'\1 data-foto="home.hero"', html)
    return dict(p, html=html.strip())


def contactlinks(html):
    """Elk woord "contactformulier" in de lopende tekst wordt een link naar
    /contact (Robin, 3 dec 2026). Tekst die al in een link of knop staat, en
    attributen, blijven ongemoeid."""
    uit, in_a = [], 0
    for stuk in re.split(r"(<[^>]+>)", html):
        if stuk.startswith("<"):
            if re.match(r"<a[\s>]", stuk, re.I):
                in_a += 1
            elif re.match(r"</a>", stuk, re.I):
                in_a = max(0, in_a - 1)
            uit.append(stuk)
        elif in_a:
            uit.append(stuk)
        else:
            uit.append(re.sub(r"\b([Cc]ontactformulier)\b", r'<a href="/contact">\1</a>', stuk))
    return "".join(uit)


def main():
    paginas = {
        "home": home(),
        "formules": formules_overzicht(),
        "teambuilding": teambuilding(),
        "formuleCss": bf.EXTRA,
        "formule": {f["slug"]: formule(f) for f in FORMULES},
        "extraCss": be.EXTRA,
        "extra": {pad: extra(pad, p) for pad, p in {**be.paginas(), **bq.paginas(), **bst.paginas()}.items()},
    }

    # /splashpainting in dezelfde opmaak als de formulepagina's (Robin, 24 dec 2026).
    # Het adres blijft (oud Wix-adres); titel en omschrijving voor Google ook.
    from formules_data import SPLASH
    sp = paginas["extra"]["splashpainting"]
    sp["html"] = formule(SPLASH)["html"] + (
        '<section class="f-faq-sectie" style="padding-top:0"><div class="wrap">'
        '<p class="f-faq"><a href="/faq-action-painting">FAQ</a></p></div></section>')
    sp["css"] = bf.EXTRA
    # Adres, gestructureerde gegevens en de controle op lengtes.
    paginas["home"].update(pad="/", jsonld=[BEDRIJF, faq_gegevens(be.faq_tekst_(bq.home_vragen()))])
    # Segment "Waar staan we voor?" na de formules, voorstel B: foto tot tegen de
    # linkerrand, tekst rechts (Robin, 9 en 10 dec 2026).
    waarvoor = ('<section class="waarvoor" id="waar-staan-we-voor"><div class="wv-in">'
                '<div class="shot wv-foto" data-foto="home.waarvoor" data-label="Waar staan we voor · liggend of staand '
                '— Sfeerbeeld: bezoekers aan het schilderen" data-alt="Bezoekers aan het schilderen bij Art Attack Room" data-verplaats="home.waarvoor.foto">'
                '<span class="sl">Foto</span><span class="sh">Sfeerbeeld: bezoekers aan het schilderen</span></div>'
                '<div class="wv-tekst">'
                '<h2 data-tekst="home.waarvoor.titel" data-soort="regel">Waar staan we voor?</h2>'
                '<div class="wv-alineas" data-tekst="home.waarvoor.tekst" data-soort="alinea">'
                "<p>We zijn op een missie om creativiteit te verspreiden waar we maar kunnen, en we starten in Art Attack "
                "Room. Wij geloven dat iedereen een creatieve uitlaatklep nodig heeft.</p>"
                "<p>Dit is een plek waar vrienden, families en collega's elkaar op een andere manier leren kennen. Elk "
                "bezoek is een nieuwe manier om niet alleen je eigen creatieve kant te ontdekken, maar ook om je te laten "
                "inspireren door de mensen met wie je komt. Geen goed of fout, gewoon de vrijheid en de moed om iets te "
                "proberen.</p>"
                "<p>Je gaat niet alleen naar huis met iets wat je zelf gemaakt hebt, maar ook met een nieuwe ervaring. "
                "En wie weet, het begin van een artistiek avontuur.</p></div>"
                '</div></div></section>\n\n')
    h = paginas["home"]["html"]
    # Omgewisseld (Robin, 15 dec 2026): de cadeaubon komt na de formules en
    # "Waar staan we voor?" neemt de oude plaats van de cadeaubon in. De
    # achtergronden blijven op hun plek, want die volgen de volgorde.
    b0 = h.index('<section id="cadeaubon"')
    b1 = h.index("</section>", b0) + len("</section>")
    cadeau = h[b0:b1]
    # Bedrag kiezen in het segment zelf met de regenbooglijn als schuifregelaar
    # (Robin, 16 dec 2026). De bedragen lopen eerst per €5, daarna grover, zodat
    # de gewone bedragen (€25 tot €100) genoeg ruimte op de lijn krijgen.
    bedragen = list(range(25, 150, 5)) + list(range(150, 300, 10)) + list(range(300, 501, 25))
    start = bedragen.index(60)
    schuif = ('<div class="bon-schuif" data-bedragen="%s">'
              '<div class="bs-bedrag" aria-hidden="true"><span class="bs-euro">€</span><output class="bs-getal">60</output></div>'
              '<div class="bs-lijn rechts"><span class="bs-gloed"></span><span class="bs-licht"></span>'
              '<img class="bs-flamingo" src="/ontwerp/b562000eb5.png" alt="" aria-hidden="true" draggable="false">'
              '<input type="range" min="0" max="%d" step="1" value="%d" aria-label="Bedrag van de cadeaubon" aria-valuetext="€60"></div>'
              '<div class="bs-schaal" aria-hidden="true"><output>€25</output><output>€500</output></div>'
              '<a class="btn boeknu bs-knop" href="/cadeaubon?bedrag=60">'
              '<output class="bs-knoptekst">Bestel een bon van €60</output></a></div>') % (
                  ",".join(map(str, bedragen)), len(bedragen) - 1, start)
    cadeau, n = re.subn(r'<a class="bladknop"[^>]*>.*?</a>', lambda m: schuif, cadeau, count=1, flags=re.S)
    assert n == 1
    # "Waar staan we voor?" verhuist naar de pagina Over ons (Robin, 23 dec 2026).
    h = h[:b0] + h[b1:]
    e = h.rfind("</section>", 0, h.index('<section id="ervaringen"')) + len("</section>")
    h = h[:e] + "\n\n" + cadeau + "\n\n" + h[e:]
    # Het segment met de foto van Annelies en Robin mag weg van de homepagina (Robin, 23 dec 2026).
    h, n = re.subn(r'<section><div class="wrap"><div class="over">.*?</section>\s*', "", h, count=1, flags=re.S)
    assert n == 1, "segment over ons niet gevonden"
    # Het blok met de drie infovakken (bellen, adres, openingsuren) en de zin onder
    # de goede doelen mogen weg (Robin, 23 dec 2026); die gegevens staan in de voettekst.
    h, n = re.subn(r'(?:<div class="bstrook[^"]*"></div>\s*)?<section id="contact"[^>]*>.*?</section>\s*', "", h, count=1, flags=re.S)
    assert n == 1, "contactblok niet gevonden"
    h, n = re.subn(r'\s*<p class="gd-foot">.*?</p>', "", h, count=1, flags=re.S)
    assert n == 1, "zin goede doelen niet gevonden"
    paginas["home"]["html"] = h
    # Op de pagina Over ons (/team): "Waar staan we voor?" na "Hoe het begon",
    # met dezelfde foto- en tekstsleutels, zodat Robins eigen teksten en foto blijven.
    t = paginas["extra"]["team"]["html"]
    a = t.index("Hoe het begon")
    e = t.index("</section>", a) + len("</section>")
    t = t[:e] + "\n\n" + waarvoor.replace('<section class="waarvoor"', '<section class="waarvoor seg-grijs"').rstrip() + t[e:]
    # Anker voor het menu-item Team.
    t, n = re.subn(r'<section([^>]*)>((?:(?!</section>).)*?Onze lesgevers)', r'<section id="lesgevers"\1>\2', t, count=1, flags=re.S)
    assert n == 1
    paginas["extra"]["team"]["html"] = t

    paginas["home"]["html"] = segmenten(paginas["home"]["html"])
    # Formule-overzicht: vijf hoofdformules die op de homepagina openklappen (5 dec 2026).
    h = paginas["home"]["html"]
    a = h.index('id="formules"')
    b = h.index('<div class="grid mid">', a)
    e = h.index("</div></section>", b)
    h = h[:b] + formulekeuze.html() + "\n" + h[e:]
    # Onder "Formules" geen extra zin meer (Robin, 15 dec 2026).
    h = h.replace("\n    <p>Elke formule krijgt een eigen foto. Hieronder zie je waar die komt en welk formaat ze moet hebben.</p>",
                  "", 1)
    # Startscherm rustiger (Robin, 6 dec 2026): bovenregel en "Geschikt voor" weg
    # (die waren even terug op 14 dec, en weer weg op 15 dec).
    h = h.replace('<span class="eyebrow" style="color:var(--flamingo)">Erpe-Mere · op 15 minuten van Gent</span>\n      <h1 style="margin-top:14px">',
                  '<h1>', 1)
    h = re.sub(r'\s*<div class="wie">.*?</div>\s*</div>', "", h, count=1, flags=re.S)
    # Naast de knop Reserveer: onze Google-score op één regel, zonder kader
    # (Robin, 15 dec 2026; score en aantal van Robin: 5,0 en 865 reviews).
    # Met GOOGLE_PLACES_KEY in Vercel komen de cijfers elke dag vers van Google
    # (data-google, zie lib/googleScore.js); de tekst eromheen blijft aanpasbaar.
    # De link springt naar het blok 'Wat bezoekers zeggen' op dezelfde pagina (Robin, 15 dec 2026).
    reviewvak = ('<a class="hero-reviews" href="#ervaringen">'
                 '<svg class="hr-g" viewBox="0 0 48 48" aria-hidden="true">'
                 '<path fill="#EA4335" d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"/>'
                 '<path fill="#4285F4" d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"/>'
                 '<path fill="#FBBC05" d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"/>'
                 '<path fill="#34A853" d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"/>'
                 '</svg><span class="hr-boven"><span class="hr-score" data-google="score">5,0 op 5</span>'
                 '<span class="hr-sterren" aria-hidden="true">★★★★★</span></span>'
                 '<span class="hr-aantal" data-google="aantal">op basis van 865 Google reviews</span></a>')
    a = h.index('<div class="hero-row">')
    e = h.index("</div>", a)
    h = h[:e] + "  " + reviewvak + "\n      " + h[e:]
    # Geen kleine bovenregels ("02 — Het aanbod" enz.) boven de segmenten (Robin, 9 dec 2026).
    h = re.sub(r'\s*<span class="eyebrow[^"]*"[^>]*>(?:<i class="drip"></i>)?(?:<span class="sno">[^<]*</span>)?[^<]*</span>',
               "", h)
    h = h.replace('<h2 style="margin-top:10px">', "<h2>")
    # Teambuilding: een diavoorstelling in plaats van één foto (Robin, 22 dec 2026).
    # Robin voegt de foto's toe in de bewerkmodus; de huidige foto is de eerste.
    h, n = re.subn(r'(<div class="shot r169" style="border-radius:4px" data-foto="home\.teambuilding".*?</span></div>)',
                   r'<div class="galerij dia">\1</div>', h, count=1, flags=re.S)
    assert n == 1
    # Echte Google-reviews, door Robin gekozen (23 dec 2026).
    a = h.index('<section id="ervaringen"')
    e = h.index("</section>", a)
    blok = h[a:e]
    blok = re.sub(r'\s*<p>Hier komen jullie echte Google-reviews in\. Ik vul die niet zelf in\.</p>', "", blok, count=1)
    blok, n = re.subn(r'<div class="revs">.*?</div>\s*</div>\s*</div>',
                      lambda m: '<div class="revs">' + reviews.home_kaarten() + '</div>\n  ' + reviews.alle_knop() + '\n',
                      blok, count=1, flags=re.S)
    assert n == 1, "reviewvakken niet gevonden"
    h = h[:a] + blok + h[e:]
    # Verfspat langs de rand van de cadeaubon (Robin, 23 dec 2026). Onder de titels
    # blijft de gloeiende kleurlijn (de spat als lijn sloeg niet aan).
    a = h.index('<section id="cadeaubon" class="bon">')
    e = h.index("</section>", a)
    h = (h[:a] + '<section id="cadeaubon" class="bon vs-sectie">' + h[a + len('<section id="cadeaubon" class="bon">'):e]
         + '<img class="vs vs-rand vs-links" src="/ontwerp/verfspat/spat-flamingo.webp" alt="" aria-hidden="true" '
         'loading="lazy" decoding="async">'
         # Rechts een kleinere turkooise spat (Robin, 23 dec 2026).
         + '<img class="vs vs-rand vs-rechts vs-klein" src="/ontwerp/verfspat/spat-turkoois.webp" alt="" aria-hidden="true" '
         'loading="lazy" decoding="async">' + h[e:])
    # Knop "Vraag een offerte" in dezelfde stijl als Reserveer (Robin, 23 dec 2026).
    h, n = re.subn(r'<a class="btn koraal" href="/contact/teambuilding"', '<a class="btn boeknu" href="/contact/teambuilding"', h, count=1)
    assert n == 1
    paginas["home"]["html"] = h
    paginas["formules"].update(pad="/formules", jsonld=[kruimelpad(("Formules", "/formules"))])
    # Bovenaan de pagina Formules enkel de titel (Robin, 23 dec 2026).
    f = paginas["formules"]["html"]
    f, n1 = re.subn(r'<span class="eyebrow lbl"[^>]*>Het volledige aanbod</span>\s*', "", f, count=1)
    f, n2 = re.subn(r'\s*<p>Acht manieren om bij ons creatief bezig te zijn.*?</p>', "", f, count=1, flags=re.S)
    f = f.replace('<h1 style="margin-top:10px">Alle formules</h1>', "<h1>Alle formules</h1>", 1)
    assert n1 == 1 and n2 == 1, (n1, n2)
    paginas["formules"]["html"] = f
    paginas["teambuilding"].update(pad="/teambuilding", jsonld=[kruimelpad(("Teambuilding", "/teambuilding"))])
    for slug, p in paginas["formule"].items():
        # Elke formule krijgt een eigen FAQ-pagina (advies bureau, dec 2026).
        # Onderaan geen knop meer, enkel het woord FAQ als link (Robin, 23 dec 2026).
        faq = {"keramiek": "keramiek-houtbrand", "keramiek-teambuilding": "keramiek-houtbrand",
               "keramiek-groepen": "keramiek-houtbrand", "houtbranden": "keramiek-houtbrand",
               "houtbranden-teambuilding": "keramiek-houtbrand",
               "houtbranden-groepen": "keramiek-houtbrand"}.get(slug, slug)
        doel = "/faq-%s" % faq if faq in bq.FAQ else "/faq"
        p["html"] += ('<section class="f-faq-sectie" style="padding-top:0"><div class="wrap">'
                      '<p class="f-faq"><a href="%s">FAQ</a></p></div></section>' % doel)
        p.update(pad="/formules/" + slug,
                 jsonld=[kruimelpad(("Formules", "/formules"), (p["kort"], "/formules/" + slug))])
    for slug, p in paginas["extra"].items():
        p["pad"] = "/" + slug
        p["jsonld"] = [kruimelpad((p.get("kort", p["titel"]), "/" + slug))]
        if p.get("faq"):
            p["jsonld"].append(faq_gegevens(p.pop("faq")))
    paginas["formules"].pop("_oud", None)
    alle = [("/", paginas["home"]), ("/formules", paginas["formules"]), ("/teambuilding", paginas["teambuilding"])]
    alle += [(p["pad"], p) for p in paginas["formule"].values()] + [(p["pad"], p) for p in paginas["extra"].values()]
    controleer_lengtes(alle)
    for pad, p in alle:
        p["html"] = galerijen(met_alt(p["html"], p.get("kort") or "Art Attack Room"))
        # Cadeaubonknop in dezelfde stijl als "Book now" (advies bureau, dec 2026).
        p["html"] = re.sub(r'<a class="bladknop" href="([^"]+)">\s*<span class="bk-bg"></span><span class="bk-tx">([^<]+)</span></a>',
                           r'<a class="btn boeknu" href="\1">\2</a>', p["html"])
        # Juist btw-nummer (Robin, 2 dec 2026).
        p["html"] = re.sub(r"BE ?0672[ .]?920[ .]?474", "BE 1036.174.883", p["html"])
        # Formulekaarten: "Op aanvraag" als linktekst wordt "Meer info" (Robin, dec 2026).
        p["html"] = re.sub(r'(<a class="st"[^>]*>)Op aanvraag(</a>)', r"\1Meer info\2", p["html"])
        p["html"] = contactlinks(p["html"])
        # "Book now" heet voortaan "Reserveer", overal in dezelfde knopstijl (Robin, 9 dec 2026).
        p["html"] = re.sub(r'<a class="btn( koraal)?" href="([^"]+)">Book now →</a>',
                           lambda m: '<a class="btn%s boeknu" href="%s">Reserveer →</a>' % (m.group(1) or "", m.group(2)),
                           p["html"])
        p["html"] = p["html"].replace("Book now →", "Reserveer →")
        # Geen pijltje meer achter "Reserveer" (Robin, 15 dec 2026).
        p["html"] = p["html"].replace("Reserveer →", "Reserveer")
        # Geen enkel pijltje meer achter knop- en linkteksten (Robin, 21 dec 2026):
        # het oogt te veel als een sjabloon.
        p["html"] = re.sub(r"[ \u00a0]*→", "", p["html"])
    # Alle teksten aanpasbaar in de bewerkmodus (Robin, 13 dec 2026): elk tekst-
    # element krijgt een vaste sleutel. Het voorvoegsel bepaalt welke pagina na
    # een aanpassing vernieuwd wordt (lib/website/herbouw.js, padVoor).
    import tekstplaatsen
    voorvoegsels = {"/": "home", "/formules": "formules", "/teambuilding": "teambuilding"}
    voorvoegsels.update({p["pad"]: "formule." + slug for slug, p in paginas["formule"].items()})
    voorvoegsels.update({p["pad"]: slug for slug, p in paginas["extra"].items()})
    aantal = 0
    for pad, p in alle:
        p["html"], n = tekstplaatsen.markeer(p["html"], voorvoegsels[pad])
        aantal += n
    # De pagina Formules krijgt dezelfde formulekeuze als de homepagina (Robin,
    # 23 dec 2026): dezelfde kaarten, foto's en uitklapmenu's, met dezelfde
    # tekstsleutels, zodat een aanpassing op de ene pagina ook op de andere staat.
    def blok_div(html, begin):
        diepte, i = 0, begin
        for t in re.finditer(r"<(/?)div\b[^>]*>", html[begin:]):
            diepte += -1 if t.group(1) else 1
            if diepte == 0:
                return begin + t.end()
        raise ValueError("geen einde gevonden")
    h = paginas["home"]["html"]
    a = h.index('<div class="fk')
    keuze = h[a:blok_div(h, a)]
    f = paginas["formules"]["html"]
    a = f.index('<div class="grid mid">')
    f = f[:a] + keuze + f[blok_div(f, a):]
    paginas["formules"]["html"] = f
    # Geen kleine gekleurde bovenregels (eyebrows) meer boven de titels, op de
    # hele site (Robin, 26 dec 2026).
    def zonder_bovenregels(h):
        h = re.sub(r'<span class="eyebrow[^"]*"[^>]*>[^<]*</span>\s*', "", h)
        h = h.replace('href="/formules/keramiek-houtbrand"', 'href="/formules/keramiek"')
        return h.replace('<h2 style="margin-top:10px">', "<h2>")
    def alle(o):
        if isinstance(o, dict):
            for k, v in o.items():
                if k == "html" and isinstance(v, str):
                    o[k] = zonder_bovenregels(v)
                else:
                    alle(v)
    alle(paginas)
    doel = REPO / "lib" / "website" / "paginas.js"
    doel.write_text(
        "// GEGENEREERD door scripts/ontwerp/naar_app.py — niet met de hand aanpassen.\n"
        "// Inhoud van de websitepagina's uit het ontwerp (teksten en prijzen staan\n"
        "// voorlopig vast; foto's worden per fotovak in de bewerkmodus gezet).\n"
        "export const PAGINAS = %s;\n" % json.dumps(paginas, ensure_ascii=False, indent=1),
        encoding="utf-8")
    plaatsen = sorted(set(re.findall(r'data-foto="([^"]+)"', doel.read_text(encoding="utf-8"))))
    print("geschreven:", doel.relative_to(REPO), "—", len(plaatsen), "fotoplaatsen,", aantal, "tekstplaatsen")


if __name__ == "__main__":
    main()

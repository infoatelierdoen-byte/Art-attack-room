# -*- coding: utf-8 -*-
"""Stadspagina's per formule (advies bureau, dec 2026): voor elke stad of regio
waarvoor al een rage-roompagina bestaat, ook een pagina Action Painting, Fluid
Art en BLACKLIGHT edition. Zoals de rage-roompagina's staan ze niet in het menu
of de footer, wel in sitemap.xml, zodat Google ze vindt op "<formule> <stad>".

Alle feiten komen van de formulepagina's; de stadsgegevens (route, buurt) uit
build_extra.STEDEN. Om geen kopieën van elkaar te zijn, krijgt elke pagina een
eigen inleiding per stad en per formule, de route vanuit die stad en links naar
de andere steden. CONCEPT — door Robin na te lezen.
"""
import re
from build_extra import (kop, sectie, lst, para, shot, STEDEN, WIDGET, ADRES,
                         art_attack_vragen, faq_html, faq_tekst_)

# Per stad: korte naam voor in de URL, en een zin over waar ze vandaan komen.
PLAATS = {
 "rage-room-gent": ("gent", "op 15 minuten van Gent", "vanuit Gent"),
 "rage-room-aalst": ("aalst", "vlak naast Aalst", "vanuit Aalst"),
 "rage-room-brussel": ("brussel", "op een korte rit van Brussel, langs de E40", "vanuit Brussel"),
 "rage-room-oost-vlaanderen": ("oost-vlaanderen", "in het hart van Oost-Vlaanderen, tussen Gent en Aalst",
                               "vanuit heel Oost-Vlaanderen"),
 "rage-room-west-vlaanderen": ("west-vlaanderen", "vlot bereikbaar vanuit West-Vlaanderen via de E40", "vanuit West-Vlaanderen"),
 "rage-room-kortrijk": ("kortrijk", "vlot bereikbaar vanuit Kortrijk via de E17 en de E40", "vanuit Kortrijk"),
 "rage-room-brugge": ("brugge", "vlot bereikbaar vanuit Brugge via de E40", "vanuit Brugge"),
}

# Extra zin per stad die écht over die stad gaat (alleen feiten van de site).
EIGEN = {
 "rage-room-brussel": "De workshop is standaard in het Nederlands, maar kan op aanvraag in het Engels: "
                      "handig voor internationale teams en vriendengroepen uit Brussel.",
 "rage-room-oost-vlaanderen": "Welkom vanuit heel de provincie: van Gent, Aalst en Dendermonde tot Ninove, "
                              "Zottegem en Oudenaarde.",
 "rage-room-west-vlaanderen": "Kom met een groep uit Brugge, Kortrijk, Roeselare of Oostende en combineer het "
                              "bijvoorbeeld met een dag in Gent.",
 "rage-room-brugge": "Onze Fluid Art-lesgever Philippe heeft trouwens zijn eigen atelier in Brugge.",
}

FORMULES = {
 "action-painting": {
  "naam": "Action Painting", "kleur": "koraal", "formule": "/formules/action-painting",
  "faq": "/faq-action-painting", "boek": WIDGET,
  "kern": "Verf gooien in een privéruimte, vanaf €52 p.p.",
  "titel": "Action painting {bij}",
  "lead": "Verf gooien, spatten en laten druppelen in een privéruimte, {waar}. Geen ervaring nodig.",
  "intro": [
   "Action painting is schilderen met je hele lijf: je gooit, spat en druppelt verf op het doek. "
   "Bij Art Attack Room krijg je een overall aan, leggen wij de technieken uit en is de privéruimte "
   "daarna helemaal voor jullie.",
   "Ons atelier ligt in Erpe-Mere, {waar}. Ideaal voor een date, een vriendenuitje, een verjaardag "
   "of een vrijgezellen {vanuit}.",
  ],
  "feiten": [("Duur", "90 minuten"), ("Personen", "2 tot 5 online, groepen op aanvraag"),
             ("Prijs", "vanaf €52 p.p."), ("Waar", "Erpe-Mere")],
  "prijzen": [("2 personen", "€60 p.p."), ("3 personen", "€58 p.p."), ("4 personen", "€55 p.p."),
              ("5 personen", "€53 p.p."), ("Vanaf 6 personen", "€52 p.p.")],
  "inbegrepen": ["Privéruimte voor jullie alleen", "Een scala aan verfkleuren", "Beschermende kledij",
                 "Tips en begeleiding", "90 minuten creatief plezier",
                 "Een doos om jullie schilderij mee te nemen"],
  "vragen": [
   ("Wat kost action painting?", "€60 per persoon met twee, €58 met drie, €55 met vier en €53 met vijf. "
    "Vanaf zes personen betaal je €52 per persoon."),
   ("Hoe groot is het canvas?", "Met 2 tot 5 personen krijgt iedereen een canvas van 40x50 cm, of maken "
    "jullie per twee een werk op 50x60 cm. Grotere formaten zijn mogelijk op aanvraag."),
  ],
 },
 "fluid-art": {
  "naam": "Fluid Art", "kleur": "turkoois", "formule": "/formules/fluid-art",
  "faq": "/faq-fluid-art", "boek": "/formules/fluid-art",
  "kern": "Schilderen met vloeibare verf, op dinsdagavond, €60 p.p.",
  "titel": "Fluid art workshop {bij}",
  "lead": "Werken met vloeibare verf en de verf het werk laten doen, {waar}. Op vaste dinsdagavonden.",
  "intro": [
   "Bij fluid art giet je vloeibare verf op het doek en speel je met kleuren, beweging en flow. "
   "Er ontstaan patronen die je met een penseel nooit zou maken, en elk werk is uniek.",
   "De workshop gaat door in ons atelier in Erpe-Mere, {waar}, op vaste dinsdagavonden om 19 uur. "
   "Met een eigen groep vanaf 10 personen {vanuit} kan het ook op aanvraag.",
  ],
  "feiten": [("Duur", "90 minuten"), ("Wanneer", "dinsdagavond 19u"), ("Prijs", "€60 p.p."),
             ("Waar", "Erpe-Mere")],
  "prijzen": [("Per persoon", "€60"), ("Eigen groep vanaf 10 personen", "Op aanvraag")],
  "inbegrepen": ["Een canvas van 30x30 cm", "Een breed scala aan verfkleuren", "Een beschermend schort",
                 "Uitleg en begeleiding", "Een doos om je schilderij mee te nemen"],
  "vragen": [
   ("Wanneer gaat de workshop door?", "Op vaste dinsdagavonden om 19 uur. De volgende data staan op de "
    "pagina Fluid Art."),
   ("Kan het met een eigen groep?", "Ja, op aanvraag vanaf 10 personen: voor teambuildings, vrijgezellen, "
    "verjaardagen of een privé-event."),
  ],
 },
 "blacklight": {
  "naam": "BLACKLIGHT painting", "kleur": "violet", "formule": "/formules/blacklight-edition",
  "faq": "/faq-blacklight-edition", "boek": "/formules/blacklight-edition",
  "kern": "Schilderen met fluoverf onder blacklights, als duo €120.",
  "titel": "Blacklight painting {bij}",
  "lead": "Schilderen met fluoverf onder blacklights, {waar}. Je kunstwerk licht op zodra het licht uitgaat.",
  "intro": [
   "In de BLACKLIGHT edition schilder je met fluoverf onder blacklights. De kleuren lichten op, lijnen "
   "komen tot leven en je werk krijgt een magisch effect. Ook in daglicht is het mooi.",
   "Perfect als date of met een klein groepje {vanuit}: ons atelier ligt in Erpe-Mere, {waar}. "
   "Een drankje is inbegrepen.",
  ],
  "feiten": [("Duur", "90 minuten"), ("Personen", "2 tot 5"), ("Prijs", "duo €120"), ("Waar", "Erpe-Mere")],
  "prijzen": [("Duo, elk een canvas 40x50 cm", "€120"), ("Date, samen één canvas 50x60 cm", "€120"),
              ("3 tot 5 personen", "€53 tot €58 p.p.")],
  "inbegrepen": ["Een canvas van 40x50 cm", "Een drankje", "Fluoverf", "Beschermende kledij en schoenbeschermers",
                 "Tips en persoonlijke begeleiding", "Een doos om je schilderij mee te nemen"],
  "vragen": [
   ("Wanneer kan ik komen?", "Op vaste momenten en op aanvraag. De volgende data staan op de pagina "
    "BLACKLIGHT edition."),
   ("Is het werk ook mooi zonder blacklight?", "Ja, je kunstwerk is ook in daglicht mooi."),
  ],
 },
}

ALGEMEEN = [
 ("Moet ik kunnen schilderen?", "Nee, er is geen ervaring nodig. Wij leggen alles uit en begeleiden jullie."),
 ("Wat trek ik best aan?", "Je krijgt beschermende kledij, maar draag comfortabele kleding die vuil mag worden."),
]


def kort_af(t, n=155):
    return t if len(t) <= n else t[:t.rfind(" ", 0, n - 1)].rstrip(",.") + "…"


# Hoe we de plaats noemen in de titel: eerlijk over de afstand.
OMSCHRIJF = {"Oost-Vlaanderen": "in Oost-Vlaanderen", "West-Vlaanderen": "voor West-Vlaanderen",
             "Brussel": "voor Brussel en omstreken", "Kortrijk": "voor Kortrijk en omstreken",
             "Brugge": "voor Brugge en omstreken"}

# Blok voor wie verder woont: op locatie (abstracte schilderworkshop) of naar Erpe-Mere.
OP_LOCATIE = ("Woon je verder weg? Met een groep van 8 tot 60 personen komen we ook naar je toe met onze "
              '<a href="/formules/op-locatie">schilderworkshop op locatie</a>, in heel Vlaanderen en daarbuiten. '
              "Of je bezoekt ons atelier in Erpe-Mere: je parkeert er gratis in de straat.")


def op_locatie_blok():
    return sectie('<div class="e-tekst">' + para(OP_LOCATIE) + '</div>'
                  '<div class="pkop-knoppen" style="justify-content:center">'
                  '<a class="btn knop-zacht" href="/formules/op-locatie">Workshop op locatie →</a>'
                  '<a class="btn knop-zacht" href="https://www.google.com/maps/search/?api=1&amp;query='
                  'Art+Attack+Room+Oudenaardsesteenweg+701+9420+Erpe-Mere" target="_blank" rel="noopener">'
                  'Route naar Erpe-Mere →</a></div>',
                  "Bij jou of bij ons", "creme", "Op locatie of in Erpe-Mere")


def bij(stad):
    return OMSCHRIJF.get(stad, "vlakbij " + stad)


# FAQ Fluid Art-pagina's (Robin, 5 dec 2026).
FLUID_VRAGEN = [
 ("Wat kost de fluid art workshop?",
  "€60 per persoon, alles inbegrepen. Er is ook een drankje naar keuze inbegrepen."),
 ("Wanneer gaat de workshop door?",
  'Op vaste dinsdagavonden om 19 uur. De volgende data vind je op de pagina '
  '<a href="/formules/fluid-art">Fluid Art</a>.'),
 ("Wat moet ik al kunnen om dit te kunnen doen?",
  "Helemaal niets! Een van de leukste dingen aan fluid art is dat je zonder voorkennis of techniek "
  "toch een prachtig resultaat kunt bekomen."),
 ("Wat moet ik aandoen?",
  "Je krijgt een schort, maar we raden toch kledij aan die al eens een spatje mag vangen."),
 ("Hoe nemen we ons werk mee naar huis?",
  "Je canvas neem je mee in een doos, of je laat het nog even bij ons drogen."),
 ("Kan fluid art enkel op dinsdag?",
  "Nee, voor teambuildings of groepen vanaf 10 personen kunnen we dit ook op een ander tijdstip "
  'plannen. Vraag het aan via het <a href="/contact/groepen">groepsformulier</a>.'),
 ("Kan deze workshop ook op verplaatsing worden georganiseerd?",
  "Dat kan zeker! Ook vanaf 10 personen maken we dit mogelijk over heel Vlaanderen!"),
 ("Kunnen we daar parkeren?",
  "Er is gratis parking langs de kant van de baan."),
]


def duo_pagina(titel, tekst, vragen, knoppen=None, fotos=None):
    """Zelfde opbouw als de rage-roompagina's (Robin, 4 dec 2026): titel en tekst
    met rechts het filmpje van de homepagina, strook, reviews, kleurlijn, FAQ."""
    import reviews
    html = (f'<header class="pkop pkop-duo"><div class="pkop-bg"></div><div class="pkop-in">'
            f'<div class="pkop-tekst"><h1>{titel}</h1>'
            + "".join(f'<p class="hlead">{t}</p>' for t in tekst) +
            '<div class="pkop-knoppen">' + "".join(
                '<a class="btn boeknu" href="%s">%s</a>' % k
                for k in (knoppen or [(WIDGET, "Reserveer →"), ("/contact/groepen", "Met meer dan 7 →")]))
            + '</div></div>'
            + (
                # Blacklight-regiopagina's: rechts een diavoorstelling met de
                # Blacklight-foto's (Robin, 24 dec 2026).
                '<div class="pkop-dia kop-dia" data-galerij="%s.kop-dia" data-vakken=""></div>' % fotos
                if fotos else
                '<div class="hero-art hero-kopie shot r32"><span class="sl">Hero</span>'
                '<span class="sh">Zelfde filmpje als de homepagina</span></div>')
            + '</div></header><div class="bstrook"></div>')
    html += reviews.blok()
    html += sectie('<div class="e-tekst vragen">' + faq_html(vragen) + '</div>',
                   None, "geel", "Veelgestelde vragen")
    if fotos:
        # Onderaan alle foto's achter elkaar, zoals op de formulepagina.
        html += ('<section class="f-beeld"><div class="wrap"><div class="shead mid"><div>'
                 '<h2>Zo ziet het eruit</h2></div></div>'
                 '<div class="beeld-galerij" data-galerij="%s" data-vakken=""></div></div></section>' % fotos)
    return html


def pagina(fslug, f, sslug, s):
    kort, waar, vanuit = PLAATS[sslug]
    stad = s["naam"]
    vul = lambda t: t.format(stad=stad, bij=bij(stad), waar=waar, vanuit=vanuit)
    intro = [vul(t) for t in f["intro"]] + ([EIGEN[sslug]] if sslug in EIGEN else [])
    vragen = f["vragen"] + ALGEMEEN + [("Hoe geraak ik er %s?" % vanuit, s["route"])]
    if fslug == "fluid-art":
        vragen = FLUID_VRAGEN
    if fslug in ("action-painting", "blacklight"):
        # Zelfde FAQ als de rage-roompagina's (Robin, 5 dec 2026).
        vragen = art_attack_vragen()
    feiten = "".join("<div><dt>%s</dt><dd>%s</dd></div>" % x for x in f["feiten"])
    andere = "".join('<a href="/%s-%s">%s %s</a>' % (fslug, PLAATS[k][0], f["naam"], v["naam"])
                     for k, v in STEDEN.items() if k != sslug)
    titel = vul(f["titel"])
    tweede = s.get("tekst2") or ("Ons atelier ligt in Erpe-Mere, %s. Ideaal voor een date die eens iets "
                                  "anders is, een vriendenuitje, een vrijgezellenfeest of een teambuilding "
                                  "met collega's uit %s en omstreken." % (waar, stad))
    if fslug in ("fluid-art", "blacklight"):
        # Zelfde opbouw als de rage-roompagina's (Robin, 5 dec 2026).
        if fslug == "fluid-art":
            titel = "Fluid art workshop %s" % s["vraag"]
            eerste = ("Bij fluid art giet je vloeibare verf op het doek en laat je de kleuren hun eigen weg "
                      "zoeken. Zonder voorkennis of techniek krijg je toch een prachtig resultaat, en elk werk "
                      "is uniek. De workshop gaat door op vaste dinsdagavonden om 19 uur, met een drankje naar "
                      "keuze inbegrepen.")
            knoppen = [("/formules/fluid-art", "Reserveer →"), ("/contact/groepen", "Met een groep vanaf 10 →")]
            zoek = "Fluid art workshop %s" % stad
        else:
            titel = "Blacklight painting %s" % s["vraag"]
            eerste = ("Bij blacklight painting schilder je met fluoverf onder blacklights. De kleuren lichten op, "
                      "lijnen komen tot leven en je kunstwerk krijgt een magisch effect. Ook in daglicht is het "
                      "mooi. Perfect als date of met een klein groepje, met een drankje inbegrepen.")
            knoppen = [("/formules/blacklight-edition", "Reserveer →"), ("/contact/groepen", "Met meer dan 7 →")]
            zoek = "Blacklight painting %s" % stad
        return {"titel": "%s | Art Attack Room" % zoek,
                "beschrijving": kort_af("%s: Art Attack Room in Erpe-Mere. %s Geen ervaring nodig."
                                        % (titel, f["kern"])),
                "kort": zoek,
                "faq": faq_tekst_(vragen),
                "html": duo_pagina(titel, [eerste, tweede], vragen, knoppen,
                                   fotos="formule.blacklight-edition" if fslug == "blacklight" else None)}
    if fslug == "action-painting":
        titel = "Action painting&nbsp;/ splatter painting %s" % s["vraag"]
        tekst = [
         "Bij action painting schilder je met je hele lijf: je gooit, spat en druppelt verf op het doek, "
         "net zoals bij splatter painting. Je krijgt een overall aan, wij leggen de technieken uit en daarna "
         "is de privéruimte helemaal voor jullie. Geen ervaring nodig, en je neemt je kunstwerk mee naar huis.",
         s.get("tekst2") or ("Ons atelier ligt in Erpe-Mere, %s. Ideaal voor een date die eens iets anders "
                              "is, een vriendenuitje, een vrijgezellenfeest of een teambuilding met collega's "
                              "uit %s en omstreken." % (waar, stad)),
        ]
        return {"titel": "Action & splatter painting %s | Art Attack Room" % stad,
                "beschrijving": kort_af("Action painting en splatter painting %s: verf gooien in een "
                                        "privéruimte in Erpe-Mere, vanaf €52 p.p. Geen ervaring nodig."
                                        % s["vraag"]),
                "kort": "Action painting %s" % stad,
                "faq": faq_tekst_(vragen),
                "html": duo_pagina(titel, tekst, vragen)}
    html = kop("%s · %s" % (f["naam"], stad), f["kleur"], titel, vul(f["lead"]),
               f'<a class="btn" href="{f["boek"]}">Reserveer →</a>'
               f'<a class="btn knop-zacht" href="{f["formule"]}">Meer over {f["naam"]} →</a>')
    html += sectie('<div class="duo"><div class="e-tekst" style="margin:0">' + para(*intro) +
                   f'</div>{shot("Portret · 4:5 · min. 1200×1500", f["naam"] + " in actie")}</div>'
                   f'<dl class="feitrij">{feiten}</dl>',
                   f["naam"], f["kleur"], "Wat je bij ons doet", na_strook=True)
    html += sectie('<div class="lists drie">' + lst("Wat is inbegrepen?", f["inbegrepen"]) +
                   lst("Praktisch", [ADRES, "Gratis parkeren in de straat",
                                     "Standaard in het Nederlands, Engels op aanvraag", s["route"]]) +
                   lst("Prijs", ["%s: %s" % p for p in f["prijzen"]]) + '</div>')
    html += op_locatie_blok()
    html += sectie('<div class="e-tekst vragen">' + faq_html(vragen) +
                   f'</div><div class="pkop-knoppen" style="justify-content:center"><a class="btn knop-zacht" '
                   f'href="{f["faq"]}">Alle vragen over {f["naam"]} →</a></div>',
                   "Vragen", "geel", "Veelgestelde vragen")
    html += sectie(f'<div class="andere-steden">{andere}</div>'
                   f'<div class="pkop-knoppen" style="justify-content:center"><a class="btn" '
                   f'href="{f["boek"]}">Reserveer →</a></div>',
                   "Ook dichtbij", "turkoois", "%s in de buurt" % f["naam"])
    # Kort voor Google: "Fluid art workshop Brugge en omstreken | Art Attack Room".
    zoektitel = re.sub(r" (vlakbij|bij|voor|in) ", " ", titel, count=1)
    return {"titel": "%s | Art Attack Room" % zoektitel,
            "beschrijving": kort_af("%s: Art Attack Room in Erpe-Mere. %s Geen ervaring nodig."
                                    % (titel, f["kern"])),
            "kort": titel,
            "faq": faq_tekst_(vragen),
            "html": html}


def paginas():
    uit = {}
    for fslug, f in FORMULES.items():
        for sslug, s in STEDEN.items():
            uit["%s-%s" % (fslug, PLAATS[sslug][0])] = pagina(fslug, f, sslug, s)
    return uit

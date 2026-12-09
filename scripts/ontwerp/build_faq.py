# -*- coding: utf-8 -*-
"""Veelgestelde vragen (advies bureau, dec 2026): één algemene pagina (/faq) en
één per formule (/faq-<formule>).

Alle antwoorden komen uit wat al op de site staat (formulepagina's, homepagina,
cadeaubonpagina en algemene voorwaarden). Niets verzonnen: waar de site zelf
onduidelijk is (bv. vanaf hoeveel personen een groep via het formulier moet),
verwijst het antwoord naar het contactformulier. CONCEPT — door Robin na te lezen.

Geeft PAGINAS terug: {pad: {titel, beschrijving, kort, faq, html}}.
"""
from build_extra import kop, sectie

BOEKEN = "/boeken"
CONTACT = "/contact"
GROEPEN = "/contact/groepen"
TEAM = "/contact/teambuilding"
VOORWAARDEN = '<a href="/algemene-voorwaarden">algemene voorwaarden</a>'

# Antwoorden die bij meerdere formules terugkomen.
GEEN_ERVARING = ("Moet ik kunnen schilderen?",
                 "Nee, er is geen ervaring nodig. Wij leggen de technieken uit en begeleiden jullie. "
                 "Het draait om loslaten en plezier maken, niet om perfect schilderen.")
KLEDING = ("Wat trek ik best aan?",
           "Je krijgt beschermende kledij en schoenbeschermers, maar draag toch comfortabele kleding die "
           "vuil mag worden. In de ruimte is er airco.")
TAAL = ("In welke taal is de workshop?",
        "Standaard in het Nederlands. Op aanvraag geven we de workshop in het Engels.")
ANNULEREN = ("Kan ik annuleren of verzetten?",
             "Annuleren kan kosteloos tot 72 uur voor aanvang van de activiteit. Van 72 tot 24 uur op voorhand "
             "kan je de boeking omzetten naar een cadeaubon. Minder dan 24 uur voor de activiteit is er geen "
             "restitutie mogelijk.")
MEENEMEN = ("Mag ik mijn schilderij meenemen?",
            "Ja, je neemt je kunstwerk mee naar huis in een doos. Koos je voor een groot canvas? Dan kan je "
            "het later ophalen (leg een deken in de koffer), of we leveren het aan huis tegen een meerprijs.")
BAR = ("Kunnen we iets drinken?", "Ja, we hebben een bar.")
CADEAU = ("Kan ik deze workshop cadeau geven?",
          'Ja, met een <a href="/cadeaubon">cadeaubon</a>. Je kiest zelf het bedrag, de bon is 1 jaar geldig '
          "en bruikbaar voor al onze workshops.")
GOED_DOEL = ("Gaat er iets naar een goed doel?",
             "Ja, van elke workshop gaat een deel naar het Dierenasiel van Gent en Warriors Against Cancer. "
             "Je hoeft daar niets extra voor te doen.")

FAQ = {
 "action-painting": {
  "naam": "Action Painting", "kleur": "koraal",
  "vragen": [
   ("Wat is action painting?",
    "Een expressieve schilderstijl waarbij je de verf letterlijk op het doek gooit, spat en laat druppelen. "
    "Bij Art Attack Room krijg je een overall aan, leer je verschillende technieken en daarna is de "
    "privéruimte helemaal voor jullie."),
   ("Met hoeveel personen kan ik boeken?",
    f'Online boek je een private Art Attack Room voor 2 tot 5 personen. Met een grotere groep vraag je een '
    f'voorstel aan via het <a href="{GROEPEN}">groepsformulier</a>.'),
   ("Wat kost het?",
    "€60 per persoon met twee, €58 met drie, €55 met vier en €53 met vijf. Vanaf zes personen "
    "betaal je €52 per persoon."),
   ("Hoe lang duurt een sessie?", "90 minuten, uitleg inbegrepen."),
   GEEN_ERVARING,
   ("Hoe groot is het canvas?",
    "Met 2 tot 5 personen krijgt iedereen een canvas van 40x50 cm, of maken jullie per twee een werk op "
    "50x60 cm. Grotere formaten (60x80, 60x120, 100x100, 100x160 en meer) zijn mogelijk op aanvraag, en "
    "ter plaatse ruilen of een extra canvas kopen kan ook."),
   ("Wat is inbegrepen?",
    "Een privéruimte, een scala aan verfkleuren, beschermende kledij, tips en begeleiding, 90 minuten "
    "creatief plezier en een doos om jullie schilderij mee naar huis te nemen."),
   KLEDING, MEENEMEN, TAAL, ANNULEREN, BAR, CADEAU,
  ],
 },
 "fluid-art": {
  "naam": "Fluid Art", "kleur": "turkoois",
  "vragen": [
   ("Wat is fluid art?",
    "Een techniek waarbij je met vloeibare verf werkt en de verf het werk laat doen: je speelt met kleuren, "
    "beweging en flow, en er ontstaan patronen die je met een penseel nooit zou maken."),
   ("Wanneer gaat de workshop door?",
    'Op vaste dinsdagavonden om 19 uur. De volgende data staan op de pagina '
    '<a href="/formules/fluid-art">Fluid Art</a>.'),
   ("Wat kost het?", "€60 per persoon."),
   ("Kan het ook met een eigen groep?",
    f'Ja, op aanvraag vanaf 10 personen: voor teambuildings, vrijgezellen, verjaardagen of een privé-event. '
    f'Vraag het aan via het <a href="{GROEPEN}">groepsformulier</a>.'),
   ("Hoe lang duurt het?", "90 minuten, uitleg inbegrepen."),
   GEEN_ERVARING,
   ("Wat is inbegrepen?",
    "Een canvas van 30x30 cm, een breed scala aan verfkleuren, een beschermend schort, uitleg en "
    "begeleiding, en een doos om je schilderij mee naar huis te nemen."),
   ("Wat trek ik best aan?", "Je krijgt een schort, maar doe niet je mooiste kleren aan."),
   TAAL, BAR, CADEAU,
  ],
 },
 "blacklight-edition": {
  "naam": "BLACKLIGHT edition", "kleur": "violet",
  "vragen": [
   ("Wat is de BLACKLIGHT edition?",
    "Schilderen met fluoverf onder blacklights. De kleuren lichten op, lijnen komen tot leven en je "
    "kunstwerk krijgt een magisch effect zodra het licht uitgaat. Het werk is ook mooi in daglicht."),
   ("Wanneer kan ik komen?",
    'Op vaste momenten en op aanvraag. De volgende data staan op de pagina '
    '<a href="/formules/blacklight-edition">BLACKLIGHT edition</a>.'),
   ("Wat kost het?",
    "Als duo €120 voor twee, met elk een canvas van 40x50 cm, of als date samen één canvas van 50x60 cm. "
    "Met 3 tot 5 personen tussen €53 en €58 per persoon."),
   ("Hoe lang duurt het?", "90 minuten."),
   GEEN_ERVARING,
   ("Wat is inbegrepen?",
    "Een canvas van 40x50 cm, een drankje, fluoverf, beschermende kledij en schoenbeschermers, tips en "
    "persoonlijke begeleiding, en een doos om je schilderij mee naar huis te nemen."),
   KLEDING, MEENEMEN, BAR, CADEAU,
  ],
 },
 "groepen-vrijgezellen": {
  "naam": "Groepen en vrijgezellen", "kleur": "flamingo",
  "vragen": [
   ("Voor welke gelegenheden?",
    "Een vrijgezellenfeest, verjaardag, gezinsuitstapje of gewoon een uitje met vrienden."),
   ("Hoe vraag ik het aan?",
    f'Via het <a href="{GROEPEN}">groepsformulier</a>. Vermeld het aantal personen en je voorkeursdatum, '
    f"dan maken we een voorstel op maat."),
   ("Maken we samen één werk of elk een eigen?",
    "Allebei kan: ieder een eigen creatie, of samen één groot kunstwerk."),
   ("Hoe lang duurt het?", "90 minuten creatief plezier."),
   GEEN_ERVARING,
   ("Wat is inbegrepen?",
    "Een canvas van 40x50 cm per persoon (groter kan op aanvraag), diverse verfkleuren en technieken, "
    "beschermende kleding, tips en begeleiding."),
   ("Kan het ook als fluid art?", "Ja, ook een fluid art workshop kan op aanvraag."),
   KLEDING, MEENEMEN, TAAL, BAR, GOED_DOEL,
  ],
 },
 "teambuilding-formule": {
  "naam": "Teambuilding", "kleur": "blauw",
  "vragen": [
   ("Waarom action painting als teambuilding?",
    "Het draait niet om talent, maar om samenwerken, ontspannen en plezier. Jullie werken individueel of "
    "als groep aan een kunstwerk, weg van de dagelijkse werkdruk."),
   ("Hoe vraag ik een offerte aan?",
    f'Via het <a href="{TEAM}">offerteformulier voor teambuilding</a>. Vermeld het aantal personen en je '
    f"voorkeursdatum."),
   ("Hoe lang duurt het?", "90 minuten."),
   ("Zijn er extra opties?",
    "Ja: een vergaderzaal, en full day experiences met een mix van workshops. Vanaf 20 personen kan je "
    "verschillende workshops combineren, zoals keramiek, fluid art, houtbranden en action painting."),
   ("Komen jullie ook naar ons toe?",
    'Ja, wij komen ook op locatie. Zie <a href="/formules/op-locatie">schilderworkshop op locatie</a>.'),
   ("Wat gebeurt er met de kunstwerken?",
    "Iedereen neemt zijn kunstwerk mee in een doos. Een groot canvas kan later opgehaald worden, of we "
    "leveren het op kantoor tegen een meerprijs."),
   GEEN_ERVARING, KLEDING, TAAL, BAR, GOED_DOEL,
  ],
 },
 "op-locatie": {
  "naam": "Schilderworkshop op locatie", "kleur": "creme",
  "vragen": [
   ("Waar kan de workshop doorgaan?",
    "Bij je thuis, op je event, op de werkvloer of op een andere locatie, in heel Vlaanderen en ook "
    "daarbuiten."),
   ("Met hoeveel personen?", "Minimum 8 en maximum 60 personen."),
   ("Hoe lang duurt het?", "Ongeveer 2 uur."),
   ("Wat brengen jullie mee?",
    "Alles voor een zorgeloze workshop: glazen, drank, muziek, schorten, vloerbescherming en uiteraard "
    "alle schildermateriaal. Jullie brengen enkel jezelf mee."),
   ("Wat maken we?",
    "Een abstract schilderij. Iedereen krijgt een blanco doek van 30x40 cm en leert verschillende "
    "abstracte technieken, met begeleiding van een ervaren abstracte schilder."),
   GEEN_ERVARING,
   ("Hoe vraag ik het aan?",
    f'Via het <a href="{CONTACT}">contactformulier</a>, per mail of telefonisch.'),
  ],
 },
 "keramiek-houtbrand": {
  "naam": "Keramiek en houtbrand", "kleur": "klei",
  "vragen": [
   ("Wie geeft deze workshops?",
    'Atelier Doen, ons atelier voor keramiek en houtbranden. Alle info staat op '
    '<a href="https://www.atelierdoen.be" target="_blank" rel="noopener">atelierdoen.be</a>.'),
   ("Hoe kan ik boeken?",
    f'Op aanvraag, via het <a href="{CONTACT}">contactformulier</a> of via de website van Atelier Doen.'),
   ("Kan ik het combineren met action painting?",
    "Ja, voor groepen vanaf 20 personen kan je een mix van workshops doen: keramiek, fluid art, "
    "houtbranden en action painting."),
  ],
 },
 "spin-art": {
  "naam": "Special Rooms (Spin Art)", "kleur": "geel",
  "vragen": [
   ("Wat zijn de Special Rooms?",
    "Exclusieve ruimtes waarin je je schilderij kan laten draaien of verf door de ruimte kan laten vliegen. "
    "De eerste is Spin Art."),
   ("Vanaf wanneer kan ik boeken?",
    "Begin 2027. Hou onze nieuwsbrief en sociale media in de gaten."),
   ("Hoe lang duurt het?", "90 minuten."),
   ("Wat zal er inbegrepen zijn?",
    "Een canvas van 40x50 cm per persoon (groter op aanvraag), een ruime keuze aan verfkleuren, "
    "beschermende kleding en begeleiding."),
  ],
 },
}

ALGEMEEN = [
 ("Waar is Art Attack Room?",
  'Oudenaardsesteenweg 701, 9420 Erpe-Mere, op 15 minuten van Gent. Je parkeert gratis in de straat. '
  '<a href="https://www.google.com/maps/search/?api=1&amp;query=Art+Attack+Room+Oudenaardsesteenweg+701+9420+Erpe-Mere" '
  'target="_blank" rel="noopener">Open in Google Maps</a>.'),
 ("Wanneer zijn jullie open?",
  "Enkel op reservatie. Meestal zijn we open op woensdag van 14:00 tot 20:30, donderdag van 13:30 tot 20:00, "
  "vrijdag van 14:00 tot 18:00 en zaterdag en zondag van 11:00 tot 18:00."),
 ("Welke workshops bieden jullie aan?",
  'Action Painting in een privéruimte, de BLACKLIGHT edition, Fluid Art, teambuilding, groepen en '
  'vrijgezellen, workshops op locatie en keramiek of houtbrand met Atelier Doen. Alles staat op '
  '<a href="/formules">Formules</a>.'),
 ("Met hoeveel personen kunnen we komen?", "Van 2 tot 50 personen."),
 ("Hoe lang duurt een workshop?", "90 minuten quality time, uitleg inbegrepen."),
 ("Vanaf welke leeftijd?", "Er is geen minimumleeftijd, maar we raden 5 jaar aan."),
 GEEN_ERVARING, KLEDING,
 ("Hoe boek ik?",
  f'Een private Art Attack Room boek je <a href="{BOEKEN}">online</a> en betaal je meteen. Voor groepen, '
  f'teambuilding of een workshop op locatie vraag je een voorstel aan via het '
  f'<a href="{CONTACT}">contactformulier</a>.'),
 ANNULEREN, TAAL, BAR, CADEAU, GOED_DOEL,
]


def vragenlijst(vragen):
    return "".join('<details><summary>%s</summary><p>%s</p></details>' % v for v in vragen)


def schoon(a):
    import re
    return re.sub(r"<[^>]+>", "", a).replace("&amp;", "&")


def formule_faq(slug, f):
    html = kop("Veelgestelde vragen", f["kleur"], "FAQ " + f["naam"],
               "Antwoorden op de vragen die we het vaakst krijgen over %s." % f["naam"],
               f'<a class="btn" href="/formules/{slug}">Naar {f["naam"]} →</a>'
               f'<a class="btn knop-zacht" href="/faq">Algemene vragen →</a>')
    html += sectie(f'<div class="e-tekst vragen">{vragenlijst(f["vragen"])}</div>', na_strook=True)
    html += sectie('<div class="pkop-knoppen" style="justify-content:center">'
                   f'<a class="btn" href="{BOEKEN}">Book now →</a>'
                   f'<a class="btn knop-zacht" href="{CONTACT}">Stel je vraag →</a></div>',
                   "Nog een vraag?", f["kleur"], "Niet gevonden wat je zocht?")
    return {"titel": "FAQ %s | Art Attack Room" % f["naam"],
            "beschrijving": ("Veelgestelde vragen over %s bij Art Attack Room in Erpe-Mere: prijs, duur, "
                             "groepen, wat je aantrekt en meer." % f["naam"])[:155],
            "kort": "FAQ %s" % f["naam"],
            "faq": [(v, schoon(a)) for v, a in f["vragen"]],
            "html": html}


def algemeen():
    per_formule = "".join('<a href="/faq-%s">%s</a>' % (slug, f["naam"]) for slug, f in FAQ.items())
    html = kop("Veelgestelde vragen", "geel", "FAQ",
               "Alles wat je wil weten voor je komt schilderen bij Art Attack Room.",
               f'<a class="btn" href="{BOEKEN}">Book now →</a>'
               f'<a class="btn knop-zacht" href="{CONTACT}">Stel je vraag →</a>')
    html += sectie(f'<div class="e-tekst vragen">{vragenlijst(ALGEMEEN)}</div>', na_strook=True)
    html += sectie(f'<div class="andere-steden">{per_formule}</div>',
                   "Per formule", "turkoois", "Vragen over een bepaalde formule")
    return {"titel": "Veelgestelde vragen | Art Attack Room bij Gent",
            "beschrijving": "Alles over Art Attack Room in Erpe-Mere: boeken, prijzen, duur, leeftijd, wat je "
                            "aantrekt, annuleren, cadeaubonnen en meer.",
            "kort": "FAQ",
            "faq": [(v, schoon(a)) for v, a in ALGEMEEN],
            "html": html}


def paginas():
    uit = {"faq": algemeen()}
    for slug, f in FAQ.items():
        uit["faq-" + slug] = formule_faq(slug, f)
    return uit


# Veelgestelde vragen onderaan de homepagina, in de plaats van "Alles op een
# rijtje" (Robin, 9 dec 2026). Zelfde gegevens als dat blok, met Robins eigen
# antwoorden waar hij die gaf (rage-roompagina's, 4 dec 2026).
def home_vragen():
    from build_extra import art_attack_vragen
    robin = dict(art_attack_vragen())
    return [
     ("Waar is Art Attack Room?",
      'Oudenaardsesteenweg 701, 9420 Erpe-Mere, op 15 minuten van Gent. '
      '<a href="https://www.google.com/maps/search/?api=1&amp;query=Art+Attack+Room+Oudenaardsesteenweg+701+9420+Erpe-Mere" '
      'target="_blank" rel="noopener">Open in Google Maps</a>.'),
     ("Kunnen we daar parkeren?", robin["Kunnen we daar parkeren?"]),
     ("Wanneer zijn jullie open?",
      "Enkel op reservatie. Meestal zijn we open op woensdag van 14:00 tot 20:30, donderdag van 13:30 tot "
      "20:00, vrijdag van 14:00 tot 18:00 en zaterdag en zondag van 11:00 tot 18:00."),
     ("Met hoeveel personen kunnen we komen?",
      f'Van 2 tot 50 personen. Een private Art Attack Room boek je <a href="{BOEKEN}">online</a>. Met een '
      f"grotere groep, voor een teambuilding of een workshop op locatie vraag je een voorstel aan via het "
      f"contactformulier."),
     ("Hoeveel kost een private Art Attack Room?", robin["Hoeveel kost een private Art Attack Room?"]),
     ("Hoe lang duurt een workshop?", "90 minuten quality time, uitleg inbegrepen."),
     ("Wat is inbegrepen?",
      "Een privéruimte voor jullie alleen, 22 kleuren en een brede waaier aan leuke tools om mee te "
      "experimenteren, beschermende kledij en schoenbeschermers, uitleg en begeleiding, en een doos om je "
      "schilderij mee naar huis te nemen. De opkuis is voor ons!"),
     ("Moet ik kunnen schilderen?", robin["Moet ik kunnen schilderen?"]),
     ("Wat moet ik aandoen?", robin["Wat moet ik aandoen?"]),
     ("Vanaf welke leeftijd?", "Er is geen minimumleeftijd, maar we raden 5 jaar aan."),
     BAR,
     ("Kan ik annuleren?", robin["Kan ik annuleren?"]),
     ("Kan ik een workshop cadeau geven?", CADEAU[1]),
    ]


def home_blok():
    from build_extra import faq_html
    return ('<section id="veelgestelde-vragen"><div class="wrap"><div class="shead mid"><div>'
            '<h2>Veelgestelde vragen</h2></div></div>'
            '<div class="rule"><i></i><i></i><i></i><i></i><i></i><i></i></div>'
            f'<div class="e-tekst vragen">{faq_html(home_vragen())}</div>'
            '<div style="display:flex;justify-content:center;margin-top:40px">'
            '<a class="btn boeknu" href="/faq">Alle vragen →</a></div>'
            '</div></section>\n')

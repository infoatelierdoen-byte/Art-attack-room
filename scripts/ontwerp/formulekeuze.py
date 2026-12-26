# -*- coding: utf-8 -*-
"""Formule-overzicht op de homepagina (Robin, 5 dec 2026): vijf hoofdformules.
Klik je er een aan, dan klappen op dezelfde plek de varianten open, elk met
"Meer info" en "Reserveer" (zelf boeken) of "Vraag aan" (groepen, teambuilding)."""

BOEK = "/boeken"
TEAM = "/contact/teambuilding"
GROEP = "/contact/groepen"
CONTACT = "/contact"

FORMULES = [
 ("art-attack", "Art Attack", "koraal", "formule.action-painting.kaart",
  "Action painting in je eigen privéruimte", [
   ("Art Attack", "2 tot 7 personen. Gooi, spat en druppel in je eigen ruimte. Vanaf €52 p.p.",
    "/formules/action-painting", ("Reserveer", BOEK)),
   ("Art Attack teambuilding", "Ontsnap even aan de werkdruk en ontspan samen met je collega's.",
    "/formules/teambuilding-formule", ("Vraag aan", TEAM)),
   ("Art Attack groepen en vrijgezellen", "Vrijgezellen, verjaardagen of een uitje met een grotere groep.",
    "/formules/groepen-vrijgezellen", ("Vraag aan", GROEP)),
 ]),
 ("blacklight", "Blacklight", "violet", "formule.blacklight-edition.kaart",
  "Schilderen met fluoverf onder blacklights", [
   ("Blacklight", "Als duo of met een klein groepje, drankje inbegrepen.",
    "/formules/blacklight-edition", ("Reserveer", BOEK)),
   ("Blacklight teambuilding", "Een lichtgevend kunstwerk met je collega's.",
    "/formules/blacklight-teambuilding", ("Vraag aan", TEAM)),
   ("Blacklight groepen en vrijgezellen", "Met een grotere groep onder de blacklights.",
    "/formules/blacklight-groepen", ("Vraag aan", GROEP)),
 ]),
 ("fluid-art", "Fluid Art", "turkoois", "formule.fluid-art.kaart",
  "Niet gooien, maar hier gieten we de verf.", [
   ("Fluid Art", "Op vaste dinsdagavonden om 19 uur, €60 p.p., drankje inbegrepen.",
    "/formules/fluid-art", ("Reserveer", BOEK)),
   ("Fluid Art teambuilding", "Vanaf 10 personen, ook op een ander tijdstip.",
    "/formules/fluid-art-teambuilding", ("Vraag aan", TEAM)),
   ("Fluid Art groepen en vrijgezellen", "Vanaf 10 personen, op een moment dat jullie past.",
    "/formules/fluid-art-groepen", ("Vraag aan", GROEP)),
 ]),
 ("op-verplaatsing", "Ontdek nog meer workshops", "blauw", "formule.op-locatie.kaart",
  "Ontdek het volledige aanbod", [
   ("Abstracte schilderworkshop", "Bij je thuis, op je event of op het werk. Van 8 tot 60 personen.",
    "/formules/op-locatie", ("Vraag aan", CONTACT)),
   ("Keramiek", "Boetseer je eigen tas met klei. Van 10 tot 30 personen.",
    "/formules/keramiek", ("Vraag aan", CONTACT)),
   ("Houtbranden", "Brand je eigen tekening in hout. Van 10 tot 20 personen.",
    "/formules/houtbranden", ("Vraag aan", CONTACT)),
 ]),
 ("spin-art", "Spin Art", "geel", "formule.spin-art.kaart",
  "Binnenkort: begin 2027", [
   ("Spin Art", "Laat je schilderij draaien in onze eerste Special Room. Vanaf begin 2027.",
    "/formules/spin-art", None),
 ]),
]


def html():
    hoofd, panelen = [], []
    for i, (sleutel, naam, kleur, foto, sub, varianten) in enumerate(FORMULES):
        open_ = False  # niets standaard open (Robin, 21 dec 2026)
        hoofd.append(
            f'<div role="button" tabindex="0" class="fk-hoofd{" actief" if open_ else ""}" data-fk="{sleutel}" '
            f'aria-expanded="{"true" if open_ else "false"}" aria-controls="fk-{sleutel}" style="--kl:var(--{kleur})">'
            f'<div class="shot r32" data-foto="{foto}" data-alt="{naam} bij Art Attack Room">'
            f'<span class="sl">Foto</span><span class="sh">{naam}</span></div>'
            f'<span class="fk-naam">{naam}</span><span class="fk-sub">{sub}</span>'
            f'</div>')  # geen pijltje meer (Robin, 21 dec 2026)
        kaarten = []
        for titel, tekst, info, actie in varianten:
            knoppen = f'<a class="fk-knop fk-zacht" href="{info}">Meer info</a>'
            if actie:
                knoppen += f'<a class="fk-knop" href="{actie[1]}">{actie[0]}</a>'
            kaarten.append(f'<div class="fk-variant"><h3>{titel}</h3><p>{tekst}</p>'
                           f'<div class="fk-knoppen">{knoppen}</div></div>')
        panelen.append(
            f'<div class="fk-paneel" id="fk-{sleutel}" data-fk="{sleutel}" style="--kl:var(--{kleur})"'
            f'{"" if open_ else " hidden"}><div class="fk-varianten n{len(varianten)}">{"".join(kaarten)}</div></div>')
    return f'<div class="fk niets-open"><div class="fk-rij">{"".join(hoofd)}</div>{"".join(panelen)}</div>'

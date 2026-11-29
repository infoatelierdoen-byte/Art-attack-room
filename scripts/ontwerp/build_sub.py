#!/usr/bin/env python3
"""Bouwt /formules (het overzicht) en /teambuilding op dezelfde schil.

De opmaak komt uit basis.py, die ze uit de gebouwde homepagina haalt.
Hier staat enkel wat eigen is aan deze twee pagina's.

Kopie van claude/bouw/build_sub.py uit het project (26 nov 2026),
ongewijzigd op het uitvoerpad na (eerste argument, standaard de huidige map).
"""
import pathlib
import sys
import basis
from formules_data import FORMULES as FDATA

WIDGET = "https://art-attack-room.vercel.app/widget"

# ── de acht kaarten op het overzicht: titel, kleur, tekst, fotobijschrift
KAARTEN = [
 ("Action Painting", "koraal", "Boek een PRIVATE Art attack room (voor 2 tem 5 personen)",
  "Doek met verse verfspatten, iemand midden in de actie"),
 ("Action Painting — Teambuilding", "blauw",
  "Ontsnap even aan de dagelijkse werkdruk en ontspan samen met je collega's!",
  "Groep collega's in overall, samen aan één doek"),
 ("Art Attack Room — Groepen / vrijgezellen", "flamingo",
  "Vrijgezellenfeest, verjaardagsfeestje, gezinsuitstapje of een ontspannen moment met "
  "vrienden (vanaf 6 personen)", "Lachende groep, confetti van verf"),
 ("Fluid Art", "turkoois",
  "Leer de geheimen van vloeibare verf en maak verbluffende patronen. Tweewekelijks op "
  "dinsdagavond.", "Close-up van vloeiende verf met celstructuur"),
 ("Abstracte schilderworkshop op locatie", "creme",
  "Bij jullie thuis, op de werkvloer of op een andere locatie in Vlaanderen.",
  "Opstelling op locatie — tafel, doeken, materiaal"),
 ("Keramiek of houtbrand workshops", "klei", "Op aanvraag!",
  "Handen aan de draaischijf of een brandijzer op hout"),
 ("Special Rooms", "geel", "Spin art (Begin 2027, hou onze nieuwsbrief in de gaten)",
  "Nog te maken zodra de ruimte klaar is"),
 ("Art Attack Room BLACKLIGHT edition", "violet", "Op vaste momenten en op aanvraag",
  "Fluoverf onder blacklight in het donker"),
]

# de volgorde hierboven volgt die van formules_data, zodat kaart i naar pagina i linkt
VOLGORDE = ["action-painting", "teambuilding-formule", "groepen-vrijgezellen", "fluid-art",
            "op-locatie", "keramiek-houtbrand", "spin-art", "blacklight-edition"]

EXTRA = """
#overzicht h1{font-size:clamp(30px,4.2vw,56px);max-width:none}
/* de hele kaart is aanklikbaar, niet alleen "Lees meer" */
#overzicht .f{position:relative;transition:background .18s ease}
#overzicht .f .st:after{content:"";position:absolute;inset:0;z-index:3}
#overzicht .f:hover{background:rgba(255,255,255,.035)}
#overzicht .f:hover .st{color:#fff!important}
#overzicht .f:focus-within{outline:2px solid var(--kleur);outline-offset:-2px}
"""

kaarten = ""
for i, (t, c, p, shot) in enumerate(KAARTEN):
    soon = " soon" if "Begin 2027" in p else ""
    kaarten += f"""
    <article class="f{soon}" style="--kleur:var(--{c})">
      <div class="shot r169"><span class="sl">Foto · 16:9 · min. 1600×900</span>
        <span class="sh">{shot}</span></div>
      <div class="bd">
        <div class="bar" style="background:var(--{c})"></div>
        <h3>{t}</h3>
        <p>{p}</p>
        <a class="st" style="color:var(--{c})" href="formule-{VOLGORDE[i]}.html">Lees meer</a>
      </div>
    </article>"""

FORM = '<div class="bstrook"></div>' + f"""
<section id="overzicht" class="nastrook"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--turkoois)">Het volledige aanbod</span>
      <h1 style="margin-top:10px">Alle formules</h1></div>
    <p>Acht manieren om bij ons creatief bezig te zijn, elk in een privéruimte met alleen je
    eigen gezelschap. Klik op een kaart voor de volledige uitleg.</p>
  </div>
  <div class="rule"><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <div class="grid mid">{kaarten}</div>
</div></section>

<div class="bstrook sp"></div>
<section id="vragen" class="nastrook"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--geel)">Nog een vraag?</span>
      <h2 style="margin-top:10px">We helpen je graag kiezen</h2></div>
    <p>Twijfel je tussen twee formules of wil je iets dat hier niet tussen staat?
    Stuur ons een bericht, we denken mee.</p>
  </div>
  <div style="display:flex;gap:14px;justify-content:center;flex-wrap:wrap;margin-top:8px">
    <a class="btn" href="{WIDGET}">Book now →</a>
    <a class="btn" href="index.html#contact" style="background:transparent;color:#fff;
      box-shadow:inset 0 0 0 1px var(--line)">Contacteer ons →</a>
  </div>
</div></section>
"""

# ───────────────────────────────── /teambuilding
EXTRA_T = """
.kaarten3{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line);
  border:1px solid var(--line)}
.kaarten3 .k{background:var(--ink2);padding:24px 24px 26px}
.kaarten3 .k h3{font-size:19px;margin-bottom:8px}
.kaarten3 .k p{color:var(--muted);font-size:15px;line-height:1.6}
.kaarten3 .k .bar{width:34px;height:3px;margin-bottom:14px}
@media(max-width:900px){.kaarten3{grid-template-columns:1fr 1fr}}
@media(max-width:620px){.kaarten3{grid-template-columns:1fr}}
.stappen{display:grid;gap:1px;background:var(--line);border:1px solid var(--line)}
.stap{display:grid;grid-template-columns:76px 1fr;gap:20px;background:var(--ink2);padding:22px 26px}
.stap .no{font-family:var(--disp);font-size:36px;line-height:1;color:var(--kl)}
.stap h3{font-size:19px;margin-bottom:6px}
.stap p{color:var(--muted);font-size:15px;line-height:1.6;max-width:62ch}
@media(max-width:620px){.stap{grid-template-columns:1fr;gap:6px}}
.tb-twee{display:grid;grid-template-columns:1fr 1fr;gap:26px;align-items:start}
@media(max-width:860px){.tb-twee{grid-template-columns:1fr}}
.fb-rij{display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-top:24px}
.pkop{position:relative;overflow:hidden;border-bottom:1px solid var(--line)}
.pkop .pkop-bg{position:absolute;inset:0;background:
  radial-gradient(46% 62% at 78% 20%, rgba(255,106,24,.30), transparent 66%),
  radial-gradient(38% 52% at 20% 34%, rgba(214,24,92,.24), transparent 68%),
  var(--ink);
  -webkit-mask:linear-gradient(0deg,transparent 4%,#000 64%);
  mask:linear-gradient(0deg,transparent 4%,#000 64%)}
.pkop-in{position:relative;z-index:2;max-width:1240px;margin:0 auto;padding:54px 28px 46px}
.pkop h1{font-size:clamp(36px,5.2vw,72px);max-width:16ch;margin-top:12px}
.pkop .hlead{margin-top:18px}
"""

TB_KAARTEN = [
 ("Iedereen kan mee", "koraal",
  "Geen ervaring nodig, geen talent nodig. Wie denkt dat hij niet kan schilderen, "
  "maakt hier meestal het leukste werk."),
 ("Privéruimte", "turkoois",
  "Jullie zitten alleen met je eigen groep in de ruimte. Geen onbekenden erbij."),
 ("Alles inbegrepen", "geel",
  "Verf, doek, materiaal, beschermende kledij en begeleiding. Jullie brengen niets mee."),
 ("Er is ook een bar", "flamingo",
  "Een pint of een glas erbij hoort gewoon bij de namiddag."),
 ("Jullie nemen het werk mee", "violet",
  "Elk doek gaat mee naar huis of naar kantoor, in een doos."),
 ("Op jullie locatie kan ook", "blauw",
  "Liever op de werkvloer of op een seminariedag? Wij komen naar heel Vlaanderen."),
]

TB_STAPPEN = [
 ("Ontvangst en overall aan", "koraal",
  "Iedereen krijgt beschermende kledij. Wie wil, drinkt eerst iets aan de bar."),
 ("Korte uitleg over abstracte kunst", "flamingo",
  "De gouden regels doorheen de geschiedenis, en de technieken die jullie straks gebruiken. "
  "Kort genoeg om niet op een les te lijken."),
 ("Gooien, spatten, druipen", "turkoois",
  "Het grootste deel van de tijd. Wij begeleiden, geven tips en laten verder los."),
 ("Samen kijken naar wat er staat", "geel",
  "De doeken naast elkaar, een groepsfoto, en alles mee naar huis in een doos."),
]

kaarten_t = "".join(
  f'<div class="k"><div class="bar" style="background:var(--{c})"></div>'
  f'<h3>{t}</h3><p>{p}</p></div>' for t, c, p in TB_KAARTEN)
stappen_t = "".join(
  f'<div class="stap" style="--kl:var(--{c})"><div class="no">{i+1}</div>'
  f'<div><h3>{t}</h3><p>{p}</p></div></div>'
  for i, (t, c, p) in enumerate(TB_STAPPEN))

TEAM = f"""
<header class="pkop"><div class="pkop-bg"></div><div class="pkop-in">
  <span class="eyebrow" style="color:var(--blauw)">Voor bedrijven en teams</span>
  <h1>Ontsnap even aan de dagelijkse werkdruk</h1>
  <p class="hlead">Ontspan samen met je collega's. Geen presentaties, geen rollenspel — gewoon
  verf, een doek en een groep die na negentig minuten iets heeft dat ze samen gemaakt hebben.</p>
</div></header>
<div class="bstrook"></div>

<section id="waarom" class="nastrook"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--blauw)">Waarom het werkt</span>
      <h2 style="margin-top:10px">Zes redenen voor een team</h2></div>
  </div>
  <div class="rule"><i></i><i></i><i></i><i></i><i></i><i></i></div>
  <div class="kaarten3">{kaarten_t}</div>
</div></section>

<section style="padding-top:0"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--turkoois)">Het verloop</span>
      <h2 style="margin-top:10px">Hoe een sessie verloopt</h2></div>
    <p>Een workshop duurt 90 minuten, uitleg inbegrepen.</p>
  </div>
  <div class="stappen">{stappen_t}</div>
  <p class="gd-foot"><span class="todo">Voor grote groepen: duurt dat langer?
  Hoeveel mensen kunnen er tegelijk?</span></p>
</div></section>

<div class="bstrook sp"></div>
<section id="waar" class="nastrook"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--geel)">Bij ons of bij jullie</span>
      <h2 style="margin-top:10px">Twee manieren</h2></div>
  </div>
  <div class="lists">
    <div class="lst">
      <h3>In het atelier in Erpe-Mere</h3>
      <ul>
        <li style="--kl:var(--flamingo)">Oudenaardsesteenweg 701, op 15 minuten van Gent.</li>
        <li style="--kl:var(--turkoois)">Gratis parkeren in de straat.</li>
        <li style="--kl:var(--geel)">Privéruimte, alleen voor jullie groep.</li>
      </ul>
    </div>
    <div class="lst">
      <h3>Op jullie locatie</h3>
      <ul>
        <li style="--kl:var(--blauw)">Bij jullie thuis, op de werkvloer of op een seminariedag.</li>
        <li style="--kl:var(--violet)">Heel Vlaanderen — wij brengen alles mee.</li>
        <li style="--kl:var(--koraal)">Een deel van elke workshop gaat naar het Dierenasiel van
          Gent en Warriors Against Cancer.</li>
      </ul>
    </div>
  </div>
</div></section>

<section id="aanvraag" style="padding-top:0"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--koraal)">Een datum vastleggen</span>
      <h2 style="margin-top:10px">Vraag een offerte</h2></div>
    <p>Teambuilding loopt niet via het boekingssysteem — daarvoor stemmen we eerst de groep,
    de datum en de locatie af.</p>
  </div>
  <div class="tb-twee">
    <div class="lst">
      <h3>Wat we van je nodig hebben</h3>
      <ul>
        <li style="--kl:var(--blauw)">Met hoeveel jullie zijn</li>
        <li style="--kl:var(--turkoois)">Welke datum of welke week jullie in gedachten hebben</li>
        <li style="--kl:var(--geel)">Bij ons in Erpe-Mere of op jullie locatie</li>
        <li style="--kl:var(--flamingo)">Of er een factuur op de bedrijfsnaam moet komen</li>
      </ul>
      <div class="fb-rij">
        <a class="btn" href="index.html#contact">Aanvraag versturen →</a>
        <a class="btn" href="tel:+32469409761" style="background:transparent;color:#fff;
          box-shadow:inset 0 0 0 1px var(--line)">+32 469 40 97 61</a>
      </div>
    </div>
    <div class="lst">
      <h3>Prijs</h3>
      <p style="color:var(--muted);font-size:15px;line-height:1.6">
        <span class="todo">In te vullen — prijs per persoon, minimum aantal deelnemers,
        en of er een verplaatsingskost is buiten een bepaalde straal</span></p>
      <p style="color:var(--muted);font-size:15px;line-height:1.6;margin-top:12px">
        Dit is het eerste wat een bedrijf wil weten. Een prijsvork volstaat
        ("vanaf € … per persoon"); zonder cijfer haakt een deel af vóór ze mailen.</p>
    </div>
  </div>
</div></section>
"""

if __name__ == "__main__":
    uit = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    uit.mkdir(parents=True, exist_ok=True)
    (uit / "formules.html").write_text(
        basis.pagina("Formules — Art Attack Room", FORM, EXTRA, huidig="formules"),
        encoding="utf-8")
    print("geschreven: formules.html")
    (uit / "teambuilding.html").write_text(
        basis.pagina("Creatieve teambuilding — Art Attack Room", TEAM, EXTRA_T,
                     huidig="teambuilding"),
        encoding="utf-8")
    print("geschreven: teambuilding.html")

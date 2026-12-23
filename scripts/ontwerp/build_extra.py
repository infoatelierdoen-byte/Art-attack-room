# -*- coding: utf-8 -*-
"""De overige pagina's van artattackroom.be in de stijl van het ontwerp.

Teksten van team, splash painting, andere workshops, vacatures, privacybeleid en
algemene voorwaarden zijn overgenomen van de huidige Wix-site (30 nov 2026),
zonder emoji als opsommingsteken. De rage-roompagina's krijgen elk een eigen
tekst (de Wix-versies waren kopieën van de homepagina): de feiten (prijs, duur,
adres, inbegrepen, annuleren) komen van de formulepagina en de voorwaarden.

Geeft PAGINAS terug: {pad: {titel, beschrijving, html}} en EXTRA (css).
Fotovakken zijn <div class="shot ..."> en krijgen in naar_app.py een plaats.
"""
import re

WIDGET = "https://art-attack-room.vercel.app/widget"
ADRES = "Oudenaardsesteenweg 701, 9420 Erpe-Mere"

EXTRA = """
.lst ul{align-content:start;gap:11px}
.lists.drie{grid-template-columns:repeat(3,1fr)}
@media(max-width:1000px){.lists.drie{grid-template-columns:1fr 1fr}}
@media(max-width:700px){.lists.drie{grid-template-columns:1fr}}
.pkop{position:relative;overflow:hidden;border-bottom:1px solid var(--line)}
.pkop .pkop-bg{position:absolute;inset:0;background:
  radial-gradient(46% 62% at 78% 20%, rgba(255,106,24,.30), transparent 66%),
  radial-gradient(38% 52% at 20% 34%, rgba(214,24,92,.24), transparent 68%),
  var(--ink);
  -webkit-mask:linear-gradient(0deg,transparent 4%,#000 64%);
  mask:linear-gradient(0deg,transparent 4%,#000 64%)}
.pkop-in{position:relative;z-index:2;max-width:1240px;margin:0 auto;padding:54px 28px 46px}
.pkop h1{font-size:clamp(36px,5.2vw,72px);max-width:18ch;margin-top:12px}
.pkop .hlead{margin-top:18px;max-width:58ch}
.pkop-knoppen{display:flex;gap:14px;flex-wrap:wrap;margin-top:26px}
.knop-zacht{background:transparent!important;color:#fff!important;box-shadow:inset 0 0 0 1px var(--line)}
.e-tekst{max-width:66ch;margin:0 auto}
.e-tekst p,.e-tekst li{color:#DDD9D1;font-size:16.5px;line-height:1.7}
.e-tekst p{margin-top:16px}
.e-tekst h2{font-size:clamp(24px,3vw,34px);margin-top:44px}
.e-tekst h3{font-size:19px;margin-top:30px;color:#fff}
.e-tekst ul{margin:12px 0 0;padding-left:20px}
.e-tekst li{margin-top:6px}
.e-tekst a{color:#fff;border-bottom:1px solid var(--koraal);text-decoration:none}
.e-tekst .klein{color:var(--muted);font-size:14.5px}
.kaarten3{display:grid;grid-template-columns:repeat(3,1fr);gap:1px;background:var(--line);
  border:1px solid var(--line)}
.kaarten3 .k{background:var(--ink2);padding:24px 24px 26px}
.kaarten3 .k h3{font-size:19px;margin-bottom:8px}
.kaarten3 .k p{color:var(--muted);font-size:15px;line-height:1.6}
.kaarten3 .k .bar{width:34px;height:3px;margin-bottom:14px}
.kaarten3 .k .shot{aspect-ratio:4/3;margin:-24px -24px 18px}
@media(max-width:900px){.kaarten3{grid-template-columns:1fr 1fr}}
@media(max-width:620px){.kaarten3{grid-template-columns:1fr}}
.galerij{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
.galerij .shot{aspect-ratio:4/3}
.galerij .shot.groot{grid-column:span 2;grid-row:span 2;aspect-ratio:auto}
.galerij.vierkant .shot{aspect-ratio:1/1}
@media(max-width:760px){.galerij{grid-template-columns:1fr 1fr}
  .galerij .shot.groot{grid-column:span 2;grid-row:auto;aspect-ratio:16/10}}
.duo{display:grid;grid-template-columns:1fr 1fr;gap:40px;align-items:center}
.duo .shot{aspect-ratio:4/5}
@media(max-width:860px){.duo{grid-template-columns:1fr;gap:24px}.duo .shot{aspect-ratio:4/3}}
.lesgevers{display:grid;grid-template-columns:repeat(2,1fr);gap:1px;background:var(--line);
  border:1px solid var(--line)}
.lesgever{display:grid;grid-template-columns:170px 1fr;gap:22px;background:var(--ink2);padding:22px}
.lesgever .shot{aspect-ratio:3/4}
.lesgever h3{font-size:22px;margin-bottom:8px}
.lesgever p{color:#DDD9D1;font-size:15px;line-height:1.65;margin-top:8px}
.lesgever a{color:#fff;border-bottom:1px solid var(--turkoois);text-decoration:none}
@media(max-width:980px){.lesgevers{grid-template-columns:1fr}}
@media(max-width:520px){.lesgever{grid-template-columns:1fr}.lesgever .shot{aspect-ratio:4/3}}
.werken{display:grid;grid-template-columns:repeat(4,1fr);gap:3px}
.werk .shot{aspect-ratio:3/4}
.werk .maat{display:block;padding:12px 2px;color:var(--muted);font-size:14px;letter-spacing:.06em}
@media(max-width:900px){.werken{grid-template-columns:1fr 1fr}}
.prijzen{border:1px solid var(--line);margin-top:18px}
.prijzen .pr{display:flex;justify-content:space-between;gap:20px;padding:13px 20px;
  border-bottom:1px solid var(--line);font-size:15.5px;color:#DDD9D1}
.prijzen .pr:last-child{border-bottom:none}
.prijzen .pr b{color:#fff;font-weight:600;white-space:nowrap}
.vragen details{border-bottom:1px solid var(--line);padding:16px 0}
.vragen details:first-child{border-top:1px solid var(--line)}
.vragen summary{cursor:pointer;color:#fff;font-size:17px;font-weight:600;list-style:none;
  display:flex;justify-content:space-between;gap:16px}
.vragen summary::-webkit-details-marker{display:none}
.vragen summary:after{content:"+";color:var(--koraal);font-size:22px;line-height:1}
.vragen details[open] summary:after{content:"–"}
.vragen details p{color:#DDD9D1;font-size:15.5px;line-height:1.65;margin-top:10px}
.feitrij{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--line);
  border:1px solid var(--line);margin-top:30px}
.feitrij>div{background:var(--ink2);padding:18px 20px}
.feitrij dt{font-size:11px;letter-spacing:.17em;text-transform:uppercase;color:var(--muted);font-weight:700}
.feitrij dd{margin:6px 0 0;color:#fff;font-size:16px}
@media(max-width:860px){.feitrij{grid-template-columns:1fr 1fr}}
.andere-steden{display:flex;flex-wrap:wrap;gap:10px;justify-content:center;margin-top:8px}
.andere-steden a{padding:10px 16px;border:1px solid var(--line);color:#fff;text-decoration:none;font-size:14px}
.andere-steden a:hover{border-color:var(--koraal)}
"""


def esc(t):
    return t.replace("&", "&amp;").replace("<", "&lt;").replace(">", "&gt;")


def kop(eyebrow, kleur, titel, lead, knoppen=""):
    return f"""<header class="pkop"><div class="pkop-bg"></div><div class="pkop-in">
  {f'<span class="eyebrow" style="color:var(--{kleur})">{eyebrow}</span>' if eyebrow else ''}
  <h1>{titel}</h1>
  <p class="hlead">{lead}</p>
  {('<div class="pkop-knoppen">' + knoppen + '</div>') if knoppen else ''}
</div></header>
<div class="bstrook"></div>"""


def sectie(inhoud, eyebrow=None, kleur="turkoois", titel=None, sub=None, na_strook=False, extra=""):
    kopje = ""
    if titel:
        kopje = f"""<div class="shead mid"><div>
      {f'<span class="eyebrow lbl" style="color:var(--{kleur})">{eyebrow}</span>' if eyebrow else ''}
      <h2{' style="margin-top:10px"' if eyebrow else ''}>{titel}</h2></div>{('<p>' + sub + '</p>') if sub else ''}</div>"""
    stijl = ' class="nastrook"' if na_strook else ' style="padding-top:0"'
    return f'<section{stijl}{extra}><div class="wrap">{kopje}{inhoud}</div></section>'


def shot(label, uitleg, cls=""):
    return (f'<div class="shot{(" " + cls) if cls else ""}"><span class="sl">{label}</span>'
            f'<span class="sh">{uitleg}</span></div>')


def lst(titel, punten, kleuren=("koraal", "flamingo", "geel", "turkoois", "blauw", "violet")):
    items = "".join('<li style="--kl:var(--%s)">%s</li>' % (kleuren[i % len(kleuren)], p)
                    for i, p in enumerate(punten))
    return f'<div class="lst"><h3>{titel}</h3><ul>{items}</ul></div>'


def para(*teksten):
    return "".join("<p>%s</p>" % t for t in teksten)


# ───────────────────────────────────────────────────────────── /team
LESGEVERS = [
 ("Isabelle", [
  "Belle is onze enthousiaste lesgeefster en meteen ook een echte familietelg van Art Attack "
  "Room. Als zus van Annelies en dochter van kunstenaar Filip Cardoen, kreeg ze de liefde voor "
  "kunst letterlijk met de paplepel mee.",
  "Met haar speelse energie, creatieve flair en oog voor kleur weet Belle elke workshop om te "
  "toveren tot een feestje vol expressie. Ze moedigt iedereen aan om los te laten, te "
  "experimenteren en vooral… plezier te maken met verf!"]),
 ("Chimène", [
  "Chimène is onze schoonzus, maar vooral een creatieve wervelwind met een aanstekelijke vibe. "
  "Ze barst van de ideeën, denkt altijd een stapje verder en doet alles met een grote glimlach.",
  "Met haar gedrevenheid en warme energie zorgt ze ervoor dat iedereen zich meteen op zijn gemak "
  "voelt. Chimène begeleidt jullie met veel plezier doorheen de sessie, moedigt aan, lacht mee "
  "en haalt het beste uit elke creatie.",
  "Eén ding is zeker: met Chimène aan jullie zijde wordt het niet alleen creatief, maar ook "
  "gewoon heel plezant. Verwacht veel enthousiasme, een hoop plezier en vooral… een brede lach "
  "op jullie gezicht. Veel plezier met haar!"]),
 ("Philippe", [
  "Met maar liefst 10 jaar ervaring in Fluid Art weet Philippe als geen ander hoe je verf tot "
  "leven brengt. Hij heeft bakken ervaring, een enorme passie voor zijn vak én haalt keer op "
  "keer zotte resultaten uit zijn creaties.",
  "Bij onze Fluid Art-workshops leer je dus van een echte specialist! En geloof ons: met "
  "Philippe als lesgever zijn verrassende creaties en spectaculaire resultaten verzekerd.",
  'Philippe heeft daarnaast ook zijn eigen atelier in Brugge. Benieuwd naar zijn werk? Neem dan '
  'zeker een kijkje op <a href="https://www.fluidart.be" rel="noopener">www.fluidart.be</a>.']),
 ("Jolien", [
  "Jolien heeft een heerlijke vibe met een hart van goud. Als leerkracht in het buitengewoon "
  "onderwijs weet ze als geen ander hoe ze mensen moet motiveren. Haar joviale en warme "
  "persoonlijkheid zorgen ervoor dat iedereen zich direct bij haar thuis voelt.",
  "Creativiteit zit bij haar in de genen. Ze komt uit een creatieve familie en organiseert met "
  "veel plezier workshops voor hen. Ook thuis experimenteert ze vaak met verf en nieuwe "
  "technieken. Ze helpt je graag om jouw eigen creatieve weg te ontdekken!"]),
 ("Sanne", [
  "Sanne heeft een zot tekentalent, denkt altijd creatief mee en kan werkelijk wonderen "
  "verrichten met haar fijne vingers. Haar oog voor detail en creatieve ideeën maken haar de "
  "perfecte aanvulling op ons team!",
  'Benieuwd naar haar prachtige werk? Neem dan zeker een kijkje op '
  '<a href="https://www.instagram.com/insannetyart/" rel="noopener">@insannetyart</a>.']),
 ("Margot", [
  "Margot is onze creatieve duizendpoot met een echte kunstenaarsvibe. Als gediplomeerd "
  "kunstenaar geeft ze dagelijks les in beeldende en architecturale kunsten. Creativiteit is "
  "voor haar geen vak, maar de rode draad door haar leven.",
  "Ze is sociaal, positief en super hip. Margot steekt altijd de handen uit de mouwen en wordt "
  "enorm enthousiast van samen creëren. Ze is lief, warm en zorgt altijd voor een ontspannen "
  "sfeer, of ze nu kinderen of volwassenen begeleidt."]),
 ("Marie", [
  "Marie is onze vrolijke spring-in-'t-veld die altijd vol passie in het leven staat. Ze heeft "
  "meer dan tien jaar in de tekenacademie gezeten en heeft een brede smaak: van de stoere "
  "street-art van Banksy tot het abstracte expressionisme van Nynke Camps.",
  "Haar creativiteit deelt ze al jaren met veel enthousiasme in de jeugdbeweging. Marie heeft "
  "een heerlijk aanstekelijke vibe waar je direct vrolijk van wordt. Laat je door haar meenemen "
  "in een wereld van kleur en experiment!"]),
 ("Yelina", [
  "Maak kennis met Yelina, onze superlieve en creatieve madam! Als zelfstandig studente "
  "combineert ze haar studies met haar passie voor creativiteit en deelt ze met veel "
  "enthousiasme haar artistieke talent als lesgever bij Art Attack Room.",
  "Met haar warme persoonlijkheid, creatieve ideeën en enthousiasme zorgt ze ervoor dat "
  "iedereen zich op zijn gemak voelt en volop kan experimenteren met verf, kleuren en "
  "technieken.",
  "We zijn superblij dat Yelina deel uitmaakt van ons team en kijken ernaar uit om samen nog "
  "heel wat kleurrijke momenten te creëren!"]),
]


def team():
    lesgevers = "".join(
        f'<div class="lesgever">{shot("Portret · 3:4 · min. 900×1200", naam)}'
        f'<div><h3>{naam}</h3>{para(*tekst)}</div></div>' for naam, tekst in LESGEVERS)
    verhaal = para(
        "Hoi! Wij zijn Annelies en Robin, een koppel dat altijd op zoek is naar nieuwe uitdagingen "
        "en avonturen. Art Attack Room is onze gezamenlijke droom waar we onze passie voor "
        "creativiteit en actie samenbrengen en delen met jullie.",
        "In mei 2024 kwamen we tot dit nieuw concept, iets dat nog niet bestond in België. Door "
        "zelf abstracte schilderworkshops te geven met Atelier Doen en door het zelf ook uit te "
        "oefenen in ons eigen atelier kwamen we tot dit idee.",
        "Annelies is letterlijk opgegroeid tussen de verfpotten en penselen, haar vader is "
        "kunstschilder en ondanks dat hij nu met pensioen is, vind je hem nog elke dag met een "
        "penseel in zijn hand. Robin is letterlijk altijd met zijn handen bezig om dingen te "
        "maken. In zijn broekzak vind je altijd een schroevendraaier, potlood en meter. Wij zijn "
        "allebei echte DOENERS en vinden het geweldig om anderen aan te moedigen hetzelfde te doen!",
        "Met Art Attack Room hopen we jullie een unieke, onvergetelijke ervaring te geven waarin "
        "je vrij bent om te experimenteren, jezelf uit te leven en je eigen creativiteit te "
        "ontdekken. Of je nu alleen komt, met vrienden of als date, wij zorgen voor een "
        "inspirerende plek waar alles mogelijk is.",
        "We hopen je snel te zien bij Art Attack Room en kijken ernaar uit om samen iets moois "
        "te creëren!")
    html = kop("Over ons", "turkoois", "Een echt familiebedrijf",
               "Wij zijn Annelies en Robin, een koppel uit Schoonaarde. Samen met familie en "
               "een team lesgevers maken we van elke sessie een feest vol verf.")
    html += sectie(f'<div class="duo">{shot("Portret · 4:5 · min. 1200×1500", "Annelies & Robin samen")}'
                   f'<div class="e-tekst" style="margin:0">{verhaal}</div></div>',
                   "Ons verhaal", "koraal", "Hoe het begon", na_strook=True)
    html += sectie(f'<div class="lesgevers">{lesgevers}</div>',
                   "Team", "flamingo", "Onze lesgevers",
                   "Wie jullie begeleidt tijdens de workshop.")
    html += '<div class="bstrook sp"></div>'
    html += sectie(
        f'<div class="duo"><div class="e-tekst" style="margin:0">' + para(
            "Art Attack Room is intussen uitgegroeid tot een echt familiebedrijf. Wat ooit begon "
            "als een idee, wordt vandaag gedragen door een hechte groep mensen die op elkaar "
            "kunnen rekenen. Zussen, broers, schoonzussen, ouders… iedereen draagt op zijn eigen "
            "manier bij.",
            "Die samenwerking maakt ons niet alleen sterker, maar brengt ons ook dichter bij "
            "elkaar.",
            "Leuk weetje: bij elke persoon die langskomt in Art Attack Room &amp; Atelier Doen "
            "doneren wij een deeltje aan het Dierenasiel van Gent en Warriors Against Cancer.")
        + f'</div>{shot("Groepsfoto · 4:5 · min. 1200×1500", "Het hele team samen")}</div>',
        "Samen", "geel", "De familie achter Art Attack Room", na_strook=True)
    return {"titel": "Over ons | Art Attack Room", "kort": "Over ons",
            "beschrijving": "Maak kennis met Annelies, Robin en de lesgevers van Art Attack Room, "
                            "het familiebedrijf achter de splatter studio in Erpe-Mere bij Gent.",
            "html": html}


# ───────────────────────────────────────────────────────────── /fotos
def fotos():
    vakken = shot("Groot · 1:1 · min. 1600×1600", "De beste sfeerfoto", "groot")
    vakken += "".join(shot("4:3 · min. 1600×1200", "Sfeerbeeld %d" % i) for i in range(2, 16))
    html = kop("Foto's", "flamingo", "Sfeerbeelden",
               "Een kijkje in de Art Attack Room: verf in de lucht, overalls vol kleur en de "
               "doeken die mensen mee naar huis nemen.",
               f'<a class="btn" href="{WIDGET}">Book now →</a>')
    html += sectie(f'<div class="galerij">{vakken}</div>', na_strook=True)
    html += sectie('<div class="e-tekst" style="text-align:center"><p>Op zoek naar de '
                   'vergaderzaal voor een teambuilding met een vergadering erbij? '
                   '<a href="/teambuilding">Lees meer over teambuilding</a>.</p></div>')
    return {"titel": "Foto's | Art Attack Room", "kort": "Foto's",
            "beschrijving": "Sfeerbeelden van Art Attack Room: action painting, fluid art en "
                            "teambuildings in onze splatter studio in Erpe-Mere bij Gent.",
            "html": html}


# ───────────────────────────────────────────────────────────── /collectie
def collectie():
    werken = "".join(
        f'<div class="werk">{shot("Staand · 3:4 · min. 1200×1600", "Kunstwerk %d (%s)" % (i, maat))}'
        f'<span class="maat">{maat}</span></div>'
        for i, maat in enumerate(["150 × 200 cm", "100 × 100 cm", "150 × 200 cm", "150 × 200 cm"], 1))
    portfolio = "".join(shot("1:1 · min. 1200×1200", "Werk %d" % i) for i in range(1, 13))
    html = kop("Collectie", "violet", "Onze werken op groot formaat",
               "Abstracte kunstwerken uit ons eigen atelier. Interesse in een werk? Levering aan "
               "huis is mogelijk.",
               '<a class="btn" href="/contact">Vraag naar een werk →</a>')
    html += sectie(f'<div class="werken">{werken}</div>', "Te koop", "violet",
                   "Ontdek onze collectie", na_strook=True)
    html += sectie(f'<div class="galerij vierkant">{portfolio}</div>', "Portfolio", "turkoois",
                   "Eerder werk")
    return {"titel": "Collectie abstracte kunst | Art Attack Room", "kort": "Collectie",
            "beschrijving": "Onze collectie abstracte kunstwerken op groot formaat, gemaakt in ons "
                            "atelier in Erpe-Mere. Levering aan huis mogelijk.",
            "html": html}


# ───────────────────────────────────────────────────────────── /andereworkshops
ANDERE = [
 ("Curves &amp; Clay", "Borstentas / tietentas", "flamingo"),
 ("Keramiek handopbouw", "Klei workshop", "klei"),
 ("Pyrography", "Houtbrand workshop", "geel"),
 ("Abstracte schilderworkshop", "Op locatie", "koraal"),
 ("Playful Pottery", "Piemeltas", "violet"),
]


def andere():
    kaarten = "".join(
        f'<div class="k">{shot("4:3 · min. 1200×900", t)}<div class="bar" style="background:var(--{c})"></div>'
        f'<h3>{t}</h3><p>{s}</p></div>' for t, s, c in ANDERE)
    html = kop("Workshops by Atelier Doen", "violet", "Andere workshops",
               "Teambuilding, vrijgezellen of verjaardagsfeestjes: bij Atelier Doen vind je ook "
               "keramiek-, houtbrand- en schilderworkshops, op verplaatsing in België en de "
               "buurlanden.",
               '<a class="btn" href="https://www.atelierdoen.be" rel="noopener">Naar Atelier Doen →</a>'
               '<a class="btn knop-zacht" href="/contact/groepen">Contactformulier →</a>')
    html += sectie(f'<div class="kaarten3">{kaarten}</div>', "Atelier Doen", "klei",
                   "Het aanbod", "Twee verschillende workshops combineren kan vanaf 20 personen.",
                   na_strook=True)
    return {"titel": "Keramiek, houtbrand en meer | Atelier Doen", "kort": "Andere workshops",
            "beschrijving": "Keramiek, houtbranden, borsten- en piemeltassen en abstracte "
                            "schilderworkshops op locatie van Atelier Doen. Mix van twee workshops "
                            "vanaf 20 personen.",
            "html": html}


# ───────────────────────────────────────────────────────────── /splashpainting
def splash():
    tekst = para(
        "Splash Painting, ook wel Splash Art of Action Painting genoemd, is een speelse en "
        "expressieve vorm van schilderkunst waarbij beweging, spontaniteit en experiment centraal "
        "staan. In plaats van met een fijn penseel binnen de lijntjes te kleuren, ga je actief aan "
        "de slag met verf. Je spat, gooit, druppelt en spettert kleuren op het doek en laat je "
        "verrassen door het resultaat.",
        "Tijdens deze creatieve activiteit experimenteer je met kleuren, verfspatten en beweging om "
        "je eigen unieke, abstracte kunstwerk te creëren. Geen schilderervaring nodig, alleen zin "
        "om je uit te leven!",
        "Splash Painting is de ideale activiteit voor een originele date night, een gezinsuitstap, "
        "een vrijgezellenfeest of een creatieve teambuilding. Kom samen met je partner, vrienden, "
        "familie of collega's en ontdek hoe leuk schilderen kan zijn zonder regels of "
        "prestatiedruk.",
        "Even je hoofd leegmaken, stress loslaten en helemaal opgaan in het moment? Action Painting "
        "is een creatieve uitlaatklep die je helpt ontspannen en plezier maken. Sommige mensen "
        "ervaren het als een vorm van painting therapy, waarbij creativiteit en expressie centraal "
        "staan.",
        "Bij Art Attack Room draait het niet om perfect schilderen, maar om DOEN, beleven en "
        "loslaten. Gooi met verf, experimenteer en ga naar huis met een kleurrijk kunstwerk én een "
        "onvergetelijke ervaring.")
    lijsten = '<div class="lists drie">' + lst("Wat kun je verwachten?", [
        "Ontdek de leukste schildertechnieken",
        "Maak een kleurrijk boeltje zonder je zorgen te maken over de opkuis",
        "Laat je fantasie de vrije loop en creëer zonder regels!",
        "Een introductie over Abstracte Kunst (de gouden regels doorheen de geschiedenis).",
        "Painting Therapy"]) + lst("Wat is inbegrepen?", [
        "Canvas van 40x50 cm per persoon (grotere canvassen mogelijk op aanvraag, zo kunnen jullie "
        "samen één groot kunstwerk maken)",
        "Een ruime keuze aan verfkleuren", "Beschermende kleding",
        "Tips &amp; tricks abstracte kunst, persoonlijke begeleiding en feedback",
        "90 minuten creatieve fun",
        "Een donatie aan het Dierenasiel van Gent en Warriors Against Cancer",
        "De workshop is standaard in het Nederlands (ENGELS op aanvraag)"]) + lst("Praktisch", [
        "Draag comfortabele kleding die vuil mag worden (SHIT HAPPENS!!)",
        "We hebben een AIRCO",
        "Na de sessie neemt iedereen zijn of haar kunstwerk mee in een doos naar huis",
        "Ps. We hebben ook een bar! ;)"]) + '</div>'
    html = kop("Splash Painting · Splash Art", "koraal", "Splash Painting bij Art Attack Room",
               "Spatten, gooien en druppelen tot er een kunstwerk staat. Geen ervaring nodig, "
               "alleen zin om je uit te leven.",
               f'<a class="btn" href="{WIDGET}">Reserveer →</a>'
               '<a class="btn knop-zacht" href="/formules">Ontdek de formules →</a>')
    html += sectie(f'<div class="duo"><div class="e-tekst" style="margin:0">{tekst}</div>'
                   f'{shot("Portret · 4:5 · min. 1200×1500", "Verf die op het doek vliegt")}</div>',
                   "Wat is het?", "koraal", "Wat is Splash Painting, Splash Art of Action Painting?",
                   na_strook=True)
    html += sectie(lijsten)
    html += sectie('<div class="e-tekst">' + para(
        "Grote groepen of specifieke wensen? Neem contact met ons op voor een op maat gemaakte "
        "ervaring! Vanaf 20 personen kan je ook een mix doen van workshops (keramiek, fluid art, "
        "houtbranden, art attack room, …).",
        "Wij komen ook op locatie voor abstracte schilderworkshops! Extra opties: vergaderzaal en "
        "full day experiences (mix van verschillende workshops).") +
        f'</div><div class="pkop-knoppen" style="justify-content:center"><a class="btn" href="{WIDGET}">'
        'Reserveer →</a><a class="btn knop-zacht" href="/contact/groepen">Grotere groepen →</a></div>')
    return {"titel": "Splash painting & splash art bij Gent | Art Attack Room", "kort": "Splash painting",
            "beschrijving": "Splash painting bij Gent: spatten, gooien en druppelen met verf in een "
                            "privéruimte. Voor dates, vrienden, vrijgezellen en teambuilding.",
            "html": html}


# ───────────────────────────────────────────────────────────── /vacatures
def vacatures():
    html = kop("Vacatures", "geel", "Flexijob: creatieve workshopbegeleider",
               "Wij zoeken creatieve flexi's met enthousiasme en goesting!")
    html += sectie('<div class="e-tekst">' + para(
        "Ben jij niet bang om de handen uit de mouwen te steken en hou je van een leuke, creatieve "
        "sfeer? Dan zoeken wij jou!") + '</div><div class="lists drie" style="margin-top:30px">' +
        lst("Wanneer?", ["Vooral op woensdag, donderdag, vrijdag, zaterdag en/of zondag",
                         "Flexibel in te plannen"]) +
        lst("Wie ben jij?", ["Je steekt graag de handen uit de mouwen",
                             "Je bent sociaal en vindt het niet erg om voor een groep te staan "
                             "(zowel in het Nederlands als Engels)",
                             "Je houdt van een dynamische omgeving",
                             "Je bent creatief (schilderervaring is mooi meegenomen)"]) +
        lst("Wat krijg je?", ["Werken in een creatieve en unieke setting",
                              "Leuke collega's en fijne sfeer",
                              "Afwisselende job (geen saaie dagen hier)"]) +
        '</div><div class="pkop-knoppen" style="justify-content:center">'
        '<a class="btn" href="/contact">Stuur ons een bericht →</a></div>', na_strook=True)
    return {"titel": "Vacatures | Art Attack Room", "kort": "Vacatures",
            "beschrijving": "Vacature flexijob: creatieve workshopbegeleider bij Art Attack Room "
                            "en Atelier Doen in Erpe-Mere.",
            "html": html}


# ───────────────────────────────────────────────────────────── juridisch
def voorwaarden():
    t = """<h2>Toepasselijkheid</h2>
<p>Deze algemene voorwaarden zijn van toepassing op alle workshops en overeenkomsten tussen Art attack room en deelnemer.</p>
<p>Door inschrijving verklaart deelnemer akkoord te gaan met deze voorwaarden.</p>
<p>Afwijkingen zijn alleen geldig indien schriftelijk overeengekomen.</p>
<h2>Inschrijving en betaling</h2>
<p>Inschrijving vindt plaats via www.artattackroom.be of via het email adres terug te vinden op de website.</p>
<p>Een inschrijving is definitief na bevestiging door Art attack room en/of na ontvangst van betaling.</p>
<p>Betaling dient te geschieden 30 dagen voorafgaand aan de workshop of als de factuur na workshop wordt aangeleverd, binnen de 30 dagen.</p>
<p>Bij uitblijven van betaling kan de inschrijving worden geannuleerd.</p>
<h2>Annuleringsbeleid</h2>
<h3>Teambuildings en groepen groter dan 5 personen*</h3>
<ul><li>Annulering meer dan 14 dagen op voorhand: kosteloos</li>
<li>Annulering minder dan 14 dagen maar meer dan 7 dagen: 70% terugbetaald** of cadeaubon ter waarde van 80% van het bedrag.</li>
<li>Annulering minder dan 7 dagen op voorhand: 40% terugbetaald** of cadeaubon ter waarde van 60% van het bedrag.</li></ul>
<p>Wijzigen aantal deelnemers:</p>
<ul><li>Meer dan 7 dagen op voorhand: kosteloos</li><li>Minder dan 7 dagen op voorhand: geen restitutie</li></ul>
<h3>Online boekingen*</h3>
<p>Er kan kosteloos tot 72u voor aanvang van de boeking geannuleerd worden.</p>
<p>Indien er wordt geannuleerd binnen de 72u tot de dag voorafgaand aan de reservatie kan dit worden ingewisseld voor een cadeaubon.</p>
<p>Bij een annulering de dag zelf of bij het niet komen opdagen is geen restitutie mogelijk.</p>
<p>Wijzigen aantal deelnemers: bij het wijzigen van het aantal deelnemers door ongeacht welke reden, minder dan 72u voor aanvang van de reservatie, wordt er een cadeaubon uitgeschreven ter waarde van het boekingsbedrag voor die persoon(en). Dit kan ter plaatse ook ingewisseld worden voor extra aankopen.</p>
<p class="klein">*Alle wijzigingen of annuleringen moeten schriftelijk bevestigd worden via het emailadres <a href="mailto:artattackroom@gmail.com">artattackroom@gmail.com</a>, anders worden deze bij geschil als niet ontvangen beschouwd.<br>**Terugbetaling is enkel van toepassing bij bedrijven waarbij een factuur werd uitgezonden.</p>
<h2>Verplaatsing</h2>
<p>Bij een omboeking minder dan 14 dagen voor aanvang van de workshop voor een groep meer dan 10 personen wordt een omboekingskost van €100 aangerekend.</p>
<h2>Annulering of wijziging door het atelier</h2>
<p>Het atelier behoudt zich het recht voor een workshop te annuleren bij onvoldoende aanmeldingen of overmacht.</p>
<p>In dat geval wordt het reeds betaalde bedrag volledig terugbetaald of wordt een alternatieve datum aangeboden.</p>
<p>Het atelier is niet aansprakelijk voor eventuele bijkomende kosten van deelnemer.</p>
<h2>Deelname en aansprakelijkheid</h2>
<p>Deelname aan workshops is op eigen risico.</p>
<p>Art attack room is niet aansprakelijk voor schade aan of verlies van persoonlijke eigendommen.</p>
<p>Het atelier is niet aansprakelijk voor letsel of schade, tenzij sprake is van opzet of grove nalatigheid.</p>
<p>Deelnemer dient aanwijzingen van de docent op te volgen.</p>
<p>De deelnemer wordt voldoende gewaarschuwd op de mogelijke gevaren als ook eventuele schade aan kleren of bezittingen. Schade (zoals verfspatten) aan dergelijke is dan ook op verantwoordelijkheid van de deelnemer.</p>
<h2>Materialen en eigendom</h2>
<p>Tenzij anders vermeld zijn materialen inbegrepen bij de workshop.</p>
<p>Het gemaakte kunstwerk mag door deelnemer worden meegenomen, tenzij anders afgesproken.</p>
<p>Het atelier blijft eigenaar van verstrekte lesmaterialen, concepten en voorbeelden.</p>
<h2>Gezondheid en veiligheid</h2>
<p>Deelnemer dient eventuele allergieën of medische bijzonderheden vooraf te melden.</p>
<p>Het atelier is niet aansprakelijk voor reacties op gebruikte materialen (zoals verf, oplosmiddelen e.d.).</p>
<h2>Foto- en beeldmateriaal</h2>
<p>Tijdens workshops kunnen foto's of video's worden gemaakt voor promotionele doeleinden (website, social media).</p>
<p>Indien deelnemer bezwaar heeft tegen publicatie, dient dit vooraf schriftelijk kenbaar te worden gemaakt.</p>
<h2>Privacy</h2>
<p>Persoonsgegevens worden uitsluitend gebruikt voor administratieve doeleinden en communicatie rondom workshops.</p>
<p>Het atelier handelt conform de geldende privacywetgeving (AVG). Zie ook ons <a href="/privacybeleid">privacybeleid</a>.</p>
<h2>Toepasselijk recht</h2>
<p>Op alle overeenkomsten is het Belgisch recht van toepassing.</p>
<p>Geschillen worden voorgelegd aan de bevoegde rechter in het arrondissement waar Art attack room is gevestigd.</p>
<h2>Overmacht</h2>
<p>Art attack room is niet aansprakelijk voor het niet nakomen van verplichtingen als gevolg van overmacht, zoals natuurrampen, storingen, pandemieën of andere onvoorziene omstandigheden.</p>"""
    html = kop("Juridisch", "blauw", "Algemene voorwaarden",
               "Algemene voorwaarden en annuleringsbeleid van Art Attack Room.")
    html += sectie(f'<div class="e-tekst">{t}</div>', na_strook=True)
    return {"titel": "Algemene voorwaarden | Art Attack Room", "kort": "Algemene voorwaarden",
            "beschrijving": "Algemene voorwaarden en annuleringsbeleid van Art Attack Room: online "
                            "boekingen, groepen en teambuildings.",
            "html": html}


def privacy():
    t = """<p class="klein">Laatst bijgewerkt: 9 april 2026</p>
<h2>1. Wie zijn wij?</h2>
<p>Art Attack Room<br>Oudenaardsesteenweg 701<br>9420 Erpe-Mere<br>BTW: BE 0672.920.474<br>E-mail: <a href="mailto:artattackroom@gmail.com">artattackroom@gmail.com</a><br>Telefoon: +32 469 40 97 61<br>Website: www.artattackroom.be</p>
<p>Art Attack Room is de verwerkingsverantwoordelijke voor de persoonsgegevens die in dit privacybeleid worden beschreven. Dat betekent dat wij bepalen waarom en hoe uw persoonsgegevens worden verwerkt.</p>
<h2>2. Welke persoonsgegevens verwerken wij?</h2>
<p>Afhankelijk van uw contact met ons kunnen wij onder meer de volgende persoonsgegevens verwerken:</p>
<ul><li>identiteits- en contactgegevens, zoals voornaam, achternaam, e-mailadres en telefoonnummer</li>
<li>reservatie- en workshopgegevens, zoals gekozen datum, aantal deelnemers, type aanvraag (particulier of zakelijk), gekozen formule en praktische informatie rond uw boeking</li>
<li>communicatiegegevens, zoals de inhoud van uw bericht of correspondentie met ons</li>
<li>betalings- en facturatiegegevens, wanneer u een reservatie maakt of een factuur ontvangt</li>
<li>gegevens over hoe u ons hebt leren kennen, wanneer u die via het contactformulier invult</li>
<li>foto- of videobeelden, maar alleen in de gevallen en onder de voorwaarden die hieronder worden uitgelegd</li>
<li>technische gegevens die ontstaan wanneer u onze website, sociale mediapagina's of externe boekingsomgeving gebruikt.</li></ul>
<p>Wij verwerken in principe geen bijzondere categorieën van persoonsgegevens, tenzij u die zelf spontaan met ons deelt en dit noodzakelijk is voor de veilige of correcte organisatie van uw deelname.</p>
<h2>3. Waarom verwerken wij uw gegevens en op welke rechtsgrond?</h2>
<p>Wij verwerken uw persoonsgegevens uitsluitend voor welbepaalde doeleinden en steeds op een geldige rechtsgrond. Onder de AVG zijn er zes mogelijke rechtsgronden; voor Art Attack Room zijn vooral overeenkomst, wettelijke verplichting, gerechtvaardigd belang en toestemming relevant.</p>
<p>Concreet verwerken wij uw gegevens voor de volgende doeleinden:</p>
<h3>Om uw reservatie of aanvraag te behandelen en uit te voeren.</h3>
<p>Wanneer u contact opneemt, een datum aanvraagt, een groep reserveert of online boekt, verwerken wij uw gegevens omdat dit noodzakelijk is om op uw verzoek stappen te zetten of om een overeenkomst uit te voeren.</p>
<h3>Om met u te communiceren.</h3>
<p>Wij gebruiken uw gegevens om uw vragen te beantwoorden, praktische informatie te sturen, uw boeking te bevestigen of wijzigingen op te volgen. Dat gebeurt op basis van de uitvoering van de overeenkomst of ons gerechtvaardigd belang om onze dienstverlening correct te organiseren.</p>
<h3>Om betalingen, facturatie en administratie te verwerken.</h3>
<p>Voor boekhouding, facturen, creditnota's en fiscale verplichtingen verwerken wij persoonsgegevens omdat dit noodzakelijk is om te voldoen aan wettelijke verplichtingen. Belgische ondernemingen moeten boekhoudkundige stukken en documenten die relevant zijn voor belastbare inkomsten gedurende de toepasselijke wettelijke bewaartermijnen bewaren.</p>
<h3>Om onze werking te beveiligen en geschillen op te volgen.</h3>
<p>In bepaalde gevallen verwerken wij gegevens ook op basis van ons gerechtvaardigd belang, bijvoorbeeld om misbruik te voorkomen, betwistingen op te volgen of onze planning en klantenservice te verbeteren. Die verwerking blijft beperkt tot wat redelijk en noodzakelijk is.</p>
<h2>4. Van wie krijgen wij uw gegevens?</h2>
<p>In de meeste gevallen krijgen wij uw gegevens rechtstreeks van u, bijvoorbeeld via het contactformulier, per e-mail, telefonisch, via sociale media of via de online boekingsomgeving. In beperkte gevallen kunnen wij gegevens ontvangen via een externe boekings- of betaalpartner wanneer u daar een reservatie of cadeaubon bestelt.</p>
<h2>5. Met wie delen wij uw gegevens?</h2>
<p>Wij verkopen uw persoonsgegevens nooit. Wij delen ze alleen wanneer dat nodig is voor onze dienstverlening of wanneer wij daartoe wettelijk verplicht zijn.</p>
<p>Dat kan bijvoorbeeld met:</p>
<ul><li>onze externe boekingspartner, voor online reservaties en cadeaubonnen</li>
<li>leveranciers van website-, e-mail-, IT- of betaaloplossingen</li>
<li>onze boekhouder of administratieve dienstverleners</li>
<li>bevoegde overheden, wanneer de wet ons daartoe verplicht.</li></ul>
<p>Met partijen die voor ons persoonsgegevens verwerken, sluiten wij waar nodig passende afspraken.</p>
<h2>6. Doorgifte buiten de Europese Economische Ruimte</h2>
<p>Sommige dienstverleners kunnen gevestigd zijn buiten de Europese Economische Ruimte of daar gegevens laten verwerken. In dat geval zorgen wij ervoor dat dit alleen gebeurt wanneer er een passend beschermingsniveau bestaat, bijvoorbeeld via een adequaatheidsbesluit of via de standaardcontractbepalingen van de Europese Commissie.</p>
<h2>7. Hoe lang bewaren wij uw gegevens?</h2>
<p>Wij bewaren uw persoonsgegevens niet langer dan nodig is voor het doel waarvoor ze zijn verzameld.</p>
<p>Als praktische bewaartermijnen hanteert Art Attack Room in principe het volgende:</p>
<ul><li>contactaanvragen zonder reservatie: maximaal 12 maanden na het laatste relevante contact;</li>
<li>offerte- of groepsaanvragen zonder definitieve boeking: maximaal 24 maanden na het laatste contact;</li>
<li>klant- en reservatiegegevens: zolang nodig voor de uitvoering en opvolging van de workshop, en daarna nog zolang redelijk nodig is voor administratie, bewijs en eventuele betwistingen;</li>
<li>facturatie- en boekhoudgegevens: zolang de toepasselijke wettelijke fiscale en boekhoudkundige bewaartermijnen lopen;</li>
<li>foto's en video's op basis van toestemming: tot u uw toestemming intrekt, of eerder wanneer het doel is bereikt of de publicatie niet langer relevant is.</li></ul>
<p>Wanneer een langere bewaring nodig is voor een lopend geschil of een wettelijke verplichting, mogen wij gegevens langer bewaren.</p>
<h2>8. Hoe beveiligen wij uw gegevens?</h2>
<p>Wij nemen passende technische en organisatorische maatregelen om uw persoonsgegevens te beschermen tegen verlies, misbruik, onbevoegde toegang of onrechtmatige verwerking. De AVG verplicht verwerkingsverantwoordelijken om beveiligingsmaatregelen te nemen die passen bij het risico.</p>
<h2>9. Uw rechten</h2>
<p>U hebt onder de AVG verschillende rechten met betrekking tot uw persoonsgegevens. Zo kunt u ons vragen om:</p>
<ul><li>inzage in uw gegevens;</li><li>verbetering van onjuiste of onvolledige gegevens;</li><li>verwijdering van uw gegevens;</li><li>beperking van de verwerking;</li><li>overdracht van bepaalde gegevens;</li><li>bezwaar tegen een verwerking die steunt op gerechtvaardigd belang.</li></ul>
<p>Wanneer de verwerking op toestemming is gebaseerd, kunt u die toestemming ook op elk moment intrekken. Dat tast de rechtmatigheid van de eerdere verwerking niet aan. In principe moeten wij op uw verzoek reageren binnen één maand.</p>
<p>U kunt uw verzoek richten aan <a href="mailto:artattackroom@gmail.com">artattackroom@gmail.com</a>. Om misbruik te voorkomen, mogen wij vragen om uw identiteit redelijk te verifiëren.</p>
<h2>10. Klacht indienen</h2>
<p>Als u vindt dat wij uw persoonsgegevens niet correct verwerken, vragen wij u eerst contact met ons op te nemen zodat we dit kunnen bekijken. U hebt daarnaast altijd het recht om een klacht in te dienen bij de Belgische Gegevensbeschermingsautoriteit.</p>
<h2>11. Foto's en video's</h2>
<p>Tijdens workshops kunnen foto's of video's worden gemaakt voor promotionele doeleinden (website, social media).</p>
<p>Indien deelnemer bezwaar heeft tegen publicatie, dient dit vooraf schriftelijk (of via email) kenbaar te worden gemaakt.</p>
<h2>12. Geautomatiseerde besluitvorming</h2>
<p>Wij nemen in principe geen geautomatiseerde individuele beslissingen of profilering in de zin van artikel 22 AVG die voor u rechtsgevolgen hebben of u op vergelijkbare wijze aanzienlijk treffen.</p>
<h2>13. Wijzigingen aan dit privacybeleid</h2>
<p>Wij mogen dit privacybeleid van tijd tot tijd aanpassen, bijvoorbeeld wanneer onze dienstverlening, website of wetgeving verandert. De meest recente versie is steeds beschikbaar via onze website.</p>
<h2>14. Cookies</h2>
<p><span class="todo">Nieuw deel voor de nieuwe website — nog na te lezen.</span></p>
<p>Onze website gebruikt noodzakelijke cookies en lokale opslag om de site te laten werken: om uw cookiekeuze te onthouden, om aangemelde medewerkers aangemeld te houden, en om tijdens uw bezoek te onthouden via welke pagina of campagne u op de site kwam, zodat we dat bij uw contactaanvraag zien. Die laatste gegevens verdwijnen wanneer u het browservenster sluit.</p>
<p>Met uw toestemming gebruiken wij daarnaast:</p>
<ul><li><b>statistische cookies</b> (Google Analytics), om te meten hoe de site gebruikt wordt;</li>
<li><b>marketingcookies</b> (Google Ads en de Meta-pixel van Facebook en Instagram), om te meten welke advertenties bezoekers naar ons brengen en tot een boeking of aanvraag leiden.</li></ul>
<p>Standaard staan statistische en marketingcookies uit. U kiest zelf via de cookiebanner, en u kunt uw keuze altijd wijzigen via "Cookie-instellingen" onderaan elke pagina. Uw keuze wordt zes maanden bewaard. Zonder toestemming stuurt Google enkel anonieme signalen zonder cookies (Google Consent Mode) en laadt de Meta-pixel niet.</p>
<h3>Herkomst van boekingen en aanvragen</h3>
<p>Bij een boeking, de aankoop van een cadeaubon of een contactaanvraag bewaren wij via welk kanaal u op onze site kwam (bijvoorbeeld een advertentie of een zoekmachine), de campagnegegevens in de link en de eerste pagina die u bezocht. Zo zien wij welke advertenties werken. Gaf u toestemming voor marketingcookies, dan bewaren wij ook de klik-ID van Google of Meta, en melden wij een betaalde boeking of geboekte aanvraag aan Google en Meta. Uw e-mailadres en telefoonnummer gaan daarbij enkel onleesbaar gemaakt (gehasht) naar Meta. Dit gebeurt op basis van uw toestemming, die u op elk moment kunt intrekken.</p>"""
    html = kop("Juridisch", "blauw", "Privacybeleid",
               "Hoe Art Attack Room met uw persoonsgegevens omgaat.")
    html += sectie(f'<div class="e-tekst">{t}</div>', na_strook=True)
    return {"titel": "Privacybeleid | Art Attack Room", "kort": "Privacybeleid",
            "beschrijving": "Privacybeleid van Art Attack Room: welke gegevens we verwerken, "
                            "waarom, hoe lang, en welke cookies de website gebruikt.",
            "html": html}


# ───────────────────────────────────────────────────────────── rage-roompagina's
PRIJZEN = [("2 personen", "€60 p.p."), ("3 personen", "€58 p.p."), ("4 personen", "€55 p.p."),
           ("5 personen", "€53 p.p."), ("Vanaf 6 personen", "€52 p.p.")]

STEDEN = {
 "rage-room-gent": {
  "vraag": "vlakbij Gent",
  "tekst2": "Ons atelier ligt in Erpe-Mere, op 15 minuten van Gent. Ideaal voor een date in Gent die eens iets "
            "anders is, een vriendenuitje, een vrijgezellenfeest of een teambuilding met collega's uit Gent "
            "en omstreken.",
  "naam": "Gent", "kleur": "koraal",
  "titel": "Rage room vlakbij Gent, maar dan met verf",
  "lead": "Op 15 minuten van Gent laat je in een privéruimte alles los op een doek. Geen borden "
          "kapotslaan: bij Art Attack Room gooi, spat en druppel je verf tot er een kunstwerk staat.",
  "intro": [
   "Zoek je een rage room in Gent? Art Attack Room is de kleurrijke variant: een privéruimte "
   "waar je je frustraties, stress of gewoon je energie kwijt kan op een doek. Je krijgt een "
   "overall aan, wij geven uitleg over action painting, en daarna is de ruimte van jullie.",
   "Ons atelier ligt in Erpe-Mere, op 15 minuten van Gent. Ideaal voor een date in Gent die "
   "eens iets anders is, een vriendenuitje, een vrijgezellenfeest of een teambuilding met "
   "collega's uit Gent en omstreken.",
  ],
  "route": "Vanuit Gent rij je via de E40 richting Brussel naar Erpe-Mere. Je parkeert gratis "
           "in de straat.",
 },
 "rage-room-aalst": {
  "vraag": "vlakbij Aalst",
  "naam": "Aalst", "kleur": "flamingo",
  "titel": "Rage room vlakbij Aalst, maar dan met verf",
  "lead": "Vlak naast Aalst, in Erpe-Mere, gooi je in een privéruimte verf op een doek in plaats "
          "van borden tegen de muur.",
  "intro": [
   "Een rage room in Aalst zoeken, en een splatter studio om de hoek vinden: Art Attack Room "
   "ligt in Erpe-Mere, de buurgemeente van Aalst. Bij ons laat je alles los met verf. Je "
   "spat, gooit en druppelt, en je gaat naar huis met je eigen abstracte kunstwerk.",
   "Perfect voor een avond met vrienden uit Aalst, een verjaardag, een vrijgezellen of een "
   "teambuilding vlak bij kantoor. Wij zorgen voor de verf, de overalls en de opkuis.",
  ],
  "route": "Erpe-Mere grenst aan Aalst. Ons atelier ligt aan de Oudenaardsesteenweg; je parkeert "
           "gratis in de straat.",
 },
 "rage-room-brussel": {
  "vraag": "in de regio Brussel",
  "naam": "Brussel", "kleur": "blauw",
  "titel": "Rage room voor Brussel en omstreken, maar dan met verf",
  "lead": "Een kleurrijke uitlaatklep op een korte rit van Brussel: een privéruimte waar je verf "
          "op het doek gooit in plaats van dingen kapot te slaan.",
  "intro": [
   "Op zoek naar een rage room in Brussel? Rij de stad uit en ga los met verf in Art Attack "
   "Room in Erpe-Mere. In een privéruimte leer je action painting: verf gooien, spatten en "
   "laten druppelen, tot er een abstract kunstwerk staat dat je mee naar huis neemt.",
   "De workshop is standaard in het Nederlands, maar kan op aanvraag in het Engels — handig "
   "voor internationale teams en vriendengroepen uit Brussel. Ideaal als teambuilding, date of "
   "vrijgezellen.",
  ],
  "route": "Vanuit Brussel rij je via de E40 richting Gent naar Erpe-Mere. Je parkeert gratis in "
           "de straat.",
 },
 "rage-room-oost-vlaanderen": {
  "vraag": "in Oost-Vlaanderen",
  "naam": "Oost-Vlaanderen", "kleur": "turkoois",
  "titel": "Rage room in Oost-Vlaanderen, maar dan met verf",
  "lead": "Tussen Gent en Aalst, in Erpe-Mere, ligt een splatter studio waar je in een "
          "privéruimte helemaal losgaat met verf.",
  "intro": [
   "Art Attack Room is een rage room met verf in het hart van Oost-Vlaanderen. Geen "
   "kapotte borden, wel verf die door de lucht vliegt: je krijgt een overall, wij leggen "
   "action painting uit, en jullie hebben de ruimte voor jezelf.",
   "Welkom vanuit heel de provincie: van Gent, Aalst en Dendermonde tot Ninove, Zottegem en "
   "Oudenaarde. Voor een date, een vrijgezellen, een verjaardag of een teambuilding.",
  ],
  "route": "Ons atelier ligt aan de Oudenaardsesteenweg 701 in Erpe-Mere, vlak bij de E40. Je "
           "parkeert gratis in de straat.",
 },
 "rage-room-west-vlaanderen": {
  "vraag": "in West-Vlaanderen",
  "naam": "West-Vlaanderen", "kleur": "geel",
  "titel": "Rage room voor West-Vlaanderen, maar dan met verf",
  "lead": "Een uitje dat de rit waard is: in een privéruimte verf op het doek gooien, met je "
          "eigen kunstwerk als souvenir.",
  "intro": [
   "Vanuit West-Vlaanderen is Art Attack Room een uitje dat je niet elke dag doet: een rage "
   "room met verf, waar je in een privéruimte spat, gooit en druppelt tot er een abstract "
   "kunstwerk staat.",
   "Kom met een groep uit Brugge, Kortrijk, Roeselare of Oostende en maak er een dag van, "
   "bijvoorbeeld samen met een bezoek aan Gent. Voor een vrijgezellen, een verjaardag of een "
   "teambuilding die eens anders is.",
  ],
  "route": "Vanuit Brugge rij je via de E40 voorbij Gent naar Erpe-Mere; vanuit Kortrijk via de "
           "E17 tot Gent en dan de E40. Je parkeert gratis in de straat.",
 },
 "rage-room-kortrijk": {
  "vraag": "in de regio Kortrijk",
  "naam": "Kortrijk", "kleur": "violet",
  "titel": "Rage room voor Kortrijk en omstreken, maar dan met verf",
  "lead": "Geen borden, wel verf: in Erpe-Mere gooi je in een privéruimte verf op het doek, "
          "en je neemt je kunstwerk mee naar huis.",
  "intro": [
   "Een rage room zoeken vanuit Kortrijk? Art Attack Room is een splatter studio waar je "
   "jezelf uitleeft met verf in plaats van met een hamer. Je krijgt een overall en uitleg over "
   "action painting, en daarna is de ruimte voor jullie alleen.",
   "Ideaal voor een vrijgezellenfeest, verjaardag of teambuilding met een groep uit de regio "
   "Kortrijk.",
  ],
  "route": "Vanuit Kortrijk rij je via de E17 richting Gent en dan de E40 richting Brussel naar "
           "Erpe-Mere. Je parkeert gratis in de straat.",
 },
 "rage-room-brugge": {
  "vraag": "in de regio Brugge",
  "naam": "Brugge", "kleur": "klei",
  "titel": "Rage room voor Brugge en omstreken, maar dan met verf",
  "lead": "Spatten, gooien en druppelen in een privéruimte: een rage room met verf, met je eigen "
          "kunstwerk als aandenken.",
  "intro": [
   "Zoek je een rage room vanuit Brugge? Bij Art Attack Room in Erpe-Mere ga je los met verf: "
   "in een privéruimte leer je action painting en gooi je verf op het doek tot er een uniek "
   "abstract werk staat.",
   "Onze Fluid Art-lesgever Philippe heeft trouwens zijn eigen atelier in Brugge. Kom je met "
   "een groep? Dan is dit een vrijgezellen, verjaardag of teambuilding om niet te vergeten.",
  ],
  "route": "Vanuit Brugge rij je via de E40 voorbij Gent richting Brussel naar Erpe-Mere. Je "
           "parkeert gratis in de straat.",
 },
}


def art_attack_vragen():
    """FAQ voor de rage-room-, Action Painting- en Blacklight-pagina's (Robin, 4-5 dec 2026)."""
    # FAQ rage-roompagina's, tekst van Robin (4 dec 2026).
    prijzen = [("2 personen", "€60"), ("3 personen", "€58"), ("4 personen", "€55"), ("5 personen", "€53"),
               ("6 personen of meer", "€52")]
    tabel = ('<table class="prijstabel"><thead><tr><th>Aantal personen</th><th>Prijs per persoon</th></tr>'
             '</thead><tbody>' + "".join('<tr><td>%s</td><td>%s</td></tr>' % r for r in prijzen) +
             '</tbody></table>')
    vragen = [
     ("Hoeveel kost een private Art Attack Room?", tabel),
     ("Heb je liever een ander formaat?",
      "We hebben ter plaatse een aanbod van allerlei canvassen, waaronder 50x60, 60x80, 60x120, 100x100 "
      "en 160x100 cm. Wil je nog groter of een specifiek formaat? Dan vraag je dit gewoon aan via een "
      '<a href="mailto:artattackroom@gmail.com">mailtje</a>.'),
     ("Hoe lang duurt het?",
      "Een sessie duurt 90 minuten, uitleg inbegrepen."),
     ("Moet ik kunnen schilderen?",
      "Nee, helemaal niet! Iedereen die zich wil uitleven of eens zijn creativiteit wil loslaten, is "
      "hier aan het juiste adres."),
     ("Wat moet ik aandoen?",
      "Je wordt van kop tot teen beschermd. Maar we raden toch comfortabele kledij aan die al eens een "
      "spatje mag vangen."),
     ("Hoe nemen we ons werk mee naar huis?",
      "Canvassen tot 120x60 cm kunnen in een doos. Is je canvas groter? Dan kan je het bij ons laten "
      "drogen en later ophalen."),
     ("Kan ik annuleren?",
      "Annuleren kan kosteloos tot 72 uur voor aanvang van de activiteit. Van 72 tot 24 uur op voorhand "
      "kan je de boeking omzetten naar een cadeaubon. Minder dan 24 uur voor de activiteit is er geen "
      "restitutie mogelijk."),
     ("Kunnen we daar parkeren?",
      "Er is gratis parking langs de kant van de baan."),
    ]
    return vragen


PRIJZEN_PP = [("2 personen", "€60"), ("3 personen", "€58"), ("4 personen", "€55"), ("5 personen", "€53"),
              ("6 personen of meer", "€52")]


def faq_html(vragen):
    return "".join('<details><summary>%s</summary>%s</details>'
                   % (v, a if a.startswith("<table") else "<p>%s</p>" % a) for v, a in vragen)


def faq_tekst_(vragen):
    return [(v, "Prijs per persoon: " + ", ".join("%s %s" % r for r in PRIJZEN_PP) + "."
             if a.startswith("<table") else re.sub(r"<[^>]+>", "", a)) for v, a in vragen]


def rage(slug, s):
    vragen = art_attack_vragen()
    faq = faq_html(vragen)
    # Indeling Robin (3 dec 2026): vraag als titel, tekst met links het filmpje van
    # de homepagina, dan de kleurrijke strook en de veelgestelde vragen. Meer niet.
    import build_steden
    waar = build_steden.PLAATS[slug][1]
    tekst = [
     "Laat je verrassen en ontdek onze creatieve variatie. Een privéruimte waar je je frustraties, "
     "stress of gewoon je energie kwijt kan op een doek. Gooi alles eruit, maar dan met verf! En "
     "nadien kan je het nog meenemen naar huis ook. Beter, niet?",
     s.get("tekst2") or ("Ons atelier ligt in Erpe-Mere, %s. Ideaal voor een date die eens iets anders "
                          "is, een vriendenuitje, een vrijgezellenfeest of een teambuilding met collega's "
                          "uit %s en omstreken." % (waar, s["naam"])),
    ]
    html = (f'<header class="pkop pkop-duo"><div class="pkop-bg"></div><div class="pkop-in">'
            f'<div class="pkop-tekst"><h1>Op zoek naar een rage room {s["vraag"]}?</h1>'
            + "".join(f'<p class="hlead">{t}</p>' for t in tekst) +
            f'<div class="pkop-knoppen"><a class="btn boeknu" href="{WIDGET}">Reserveer →</a>'
            '<a class="btn boeknu" href="/contact/groepen">Met meer dan 7 →</a></div></div>'
            '<div class="hero-art hero-kopie shot r32"><span class="sl">Hero</span>'
            '<span class="sh">Zelfde filmpje als de homepagina</span></div>'
            '</div></header><div class="bstrook"></div>')
    import reviews
    html += reviews.blok()
    html += sectie(f'<div class="e-tekst vragen">{faq}</div>', None, "geel",
                   "Veelgestelde vragen")
    faq_tekst = faq_tekst_(vragen)
    return {"titel": "Rage room %s met verf | Art Attack Room" % s["naam"],
            "beschrijving": "Rage room %s met verf: action painting in een privéruimte. 90 min, "
                            "vanaf €52 p.p. Voor dates, vrijgezellen en teams." % s["naam"],
            "kort": "Rage room %s" % s["naam"], "faq": faq_tekst,
            "html": html}


def paginas():
    uit = {
        "team": team(), "fotos": fotos(), "collectie": collectie(),
        "andereworkshops": andere(), "splashpainting": splash(), "vacatures": vacatures(),
        "algemene-voorwaarden": voorwaarden(), "privacybeleid": privacy(),
    }
    for slug, s in STEDEN.items():
        uit[slug] = rage(slug, s)
    return uit

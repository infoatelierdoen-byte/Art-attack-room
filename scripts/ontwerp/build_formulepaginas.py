#!/usr/bin/env python3
"""Bouwt één pagina per formule, met de tekst van de huidige website.

Indeling 3: titel links, de feiten in een kolom ernaast. De feitenlijst begint
op exact dezelfde hoogte als de bovenkant van de titel.

Kopie van claude/bouw/build_formulepaginas.py uit het project (26 nov 2026),
ongewijzigd op het uitvoerpad na (eerste argument, standaard de huidige map).
"""
import pathlib
import sys
import basis
from formules_data import FORMULES

EXTRA = """
/* ── enkel voor de formulepagina's ── */
.f-tekst{max-width:62ch;margin:0 auto}
.f-tekst p{color:#DDD9D1;font-size:16.5px;line-height:1.7;margin-top:16px}
/* op deze pagina's beginnen de lijstjes gewoon bovenaan */
.lst ul{align-content:start;gap:11px}
.lst{padding:28px 30px 32px}
/* drie kolommen naast elkaar; bij minder lijstjes schuift het mee */
.lists.drie{grid-template-columns:repeat(3,1fr)}
.lists.drie.van2{grid-template-columns:repeat(2,1fr)}
.lists.drie.van1{grid-template-columns:1fr}
@media(max-width:1000px){.lists.drie{grid-template-columns:1fr 1fr}}
@media(max-width:700px){.lists.drie,.lists.drie.van2{grid-template-columns:1fr}}
/* titel links, feiten in een kolom ernaast */
#top.vorm3{margin-top:-40px;padding-top:clamp(34px,5vw,70px)}
.kop3{display:grid;grid-template-columns:minmax(0,1.3fr) minmax(260px,.7fr);gap:44px;
  align-items:start;margin-top:12px}
.kop3 h1{margin-top:0;max-width:14ch}
.f-lead3{font-size:clamp(17px,1.9vw,20px);line-height:1.55;color:#D8D3CB;max-width:44ch;
  margin-top:18px}
/* de lijn boven de eerste regel valt samen met de bovenkant van de titel */
.feitlijst{margin:0;border-top:1px solid var(--line);
  /* kleine optische correctie: de letters beginnen iets lager dan het tekstvak */
  margin-top:calc(.105 * clamp(44px,7.4vw,104px))}
.feitlijst>div{display:flex;justify-content:space-between;gap:16px;padding:15px 0;
  border-bottom:1px solid var(--line)}
.feitlijst dt{font-family:"Trebuchet MS",Helvetica,Arial,sans-serif;font-size:11px;
  letter-spacing:.17em;text-transform:uppercase;color:var(--muted);font-weight:700;padding-top:3px}
.feitlijst dd{margin:0;color:#fff;font-size:15.5px;text-align:right}
.f-knoppen{display:flex;gap:14px;flex-wrap:wrap;justify-content:center;margin-top:30px}
.f-knoppen.links{justify-content:flex-start}
@media(max-width:860px){.kop3{grid-template-columns:1fr;gap:26px}.kop3 h1{max-width:none}}
/* de hoofdknop krijgt dezelfde rand als Book now */
body .btn.hoofd{position:relative;background:var(--ink);color:#fff;border-radius:10px;
  padding:15px 28px;overflow:hidden;transition:box-shadow .25s}
body .btn.hoofd:before{content:"";position:absolute;inset:0;padding:2px;border-radius:inherit;
  background:linear-gradient(95deg,#FF6A18,#D6185C,#119694,#FFC93C);
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  -webkit-mask-composite:xor;mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);
  mask-composite:exclude;pointer-events:none;opacity:.62;transition:opacity .25s}
body .btn.hoofd.zacht:before{background:linear-gradient(95deg,#8E8A84,#6F6B66,#8E8A84);opacity:.5}
body .btn.hoofd.zacht:hover:before,body .btn.hoofd.zacht:focus-visible:before{
  background:linear-gradient(95deg,#FF6A18,#D6185C,#119694,#FFC93C);opacity:1}
body .btn.hoofd:hover,body .btn.hoofd:focus-visible{background:#17171b;color:#fff;
  box-shadow:0 0 0 1px rgba(255,106,24,.25),0 6px 26px rgba(214,24,92,.30)}
body .btn.hoofd:hover:before,body .btn.hoofd:focus-visible:before{opacity:1}
@media(prefers-reduced-motion:reduce){body .btn.hoofd,body .btn.hoofd:before{transition:none}}
/* prijstabel */
.prijzen{border:1px solid var(--line)}
.prijzen .pr{display:flex;justify-content:space-between;gap:20px;padding:13px 20px;
  border-bottom:1px solid var(--line);font-size:15.5px;color:#DDD9D1}
.prijzen .pr:last-child{border-bottom:none}
.prijzen .pr b{color:#fff;font-weight:600;white-space:nowrap}
.f-slot p{color:var(--muted);font-size:15.5px;line-height:1.7;margin-top:14px}
/* fotosectie */
.fotos{display:grid;grid-template-columns:repeat(3,1fr);gap:3px}
.fotos .shot{aspect-ratio:4/3}
.fotos .shot.groot{grid-column:span 2;aspect-ratio:8/3}
@media(max-width:760px){.fotos{grid-template-columns:1fr 1fr}
  .fotos .shot.groot{grid-column:span 2;aspect-ratio:16/9}}
/* doorklikken naar de andere formules */
.f-ander{display:grid;grid-template-columns:repeat(4,1fr);gap:1px;background:var(--line);
  border:1px solid var(--line)}
.f-ander a{background:var(--ink2);padding:18px 20px;text-decoration:none;display:block;
  border-left:3px solid var(--kl);transition:border-left-width .15s ease,background .15s ease}
.f-ander a:hover{background:rgba(255,255,255,.05);border-left-width:6px}
.f-ander b{display:block;font-size:15.5px;color:#fff;font-weight:600;line-height:1.35}
@media(max-width:900px){.f-ander{grid-template-columns:1fr 1fr}}
@media(max-width:560px){.f-ander{grid-template-columns:1fr}}
"""

KLEURENREEKS = ["koraal", "flamingo", "geel", "turkoois", "blauw", "violet", "creme", "klei"]


SPATKLEUREN = {
    "action-painting": ("koraal", "turkoois"), "fluid-art": ("turkoois", "flamingo"),
    "blacklight-edition": ("violet", "geel"), "groepen-vrijgezellen": ("flamingo", "turkoois"),
    "op-locatie": ("blauw", "koraal"), "keramiek-houtbrand": ("koraal", "geel"),
    "spin-art": ("geel", "violet"), "teambuilding-formule": ("blauw", "koraal"),
}


def lijst(titel, punten, kleuren):
    if not punten:
        return ""
    items = "".join('<li style="--kl:var(--%s)">%s</li>' % (kleuren[i % len(kleuren)], p)
                    for i, p in enumerate(punten))
    return '<div class="lst"><h3>%s</h3><ul>%s</ul></div>' % (titel, items)


def bouw(f):
    kl = f["kleur"]

    feiten = []
    if f.get("duur"):
        feiten.append(("Duur", f["duur"]))
    if f.get("personen"):
        feiten.append(("Personen", f["personen"]))
    if f["prijzen"]:
        feiten.append(("Prijs", f["prijzen"][0][1]))
    feiten.append(("Waar", "Erpe-Mere, op 15 min. van Gent"))
    feitendl = "".join("<div><dt>%s</dt><dd>%s</dd></div>" % (k, v) for k, v in feiten)

    # "Wat kun je verwachten?" en "Wat is inbegrepen?" zijn weg (Robin, 23 dec 2026).
    delen = [
        lijst("Praktisch", f["praktisch"], ["flamingo", "turkoois", "geel", "blauw"]),
    ]
    delen = [d for d in delen if d]
    kolommen = ('<div class="lists drie%s">%s</div>'
                % ("" if len(delen) == 3 else " van%d" % len(delen), "".join(delen))
                ) if delen else ""

    prijzen = ""
    if f["prijzen"]:
        rijen = "".join('<div class="pr"><span>%s</span><b>%s</b></div>' % (a, b)
                        for a, b in f["prijzen"])
        prijzen = f"""
<section style="padding-top:0"><div class="wrap">
  <div class="shead mid"><div><span class="eyebrow lbl" style="color:var(--{kl})">Prijs</span>
    <h2 style="margin-top:10px">Wat kost het?</h2></div></div>
  <div class="f-tekst"><div class="prijzen">{rijen}</div></div>
</div></section>"""

    slot = ""
    if f["slot"]:
        slot = ('<div class="f-tekst f-slot" style="margin-top:34px">%s</div>'
                % "".join("<p>%s</p>" % p for p in f["slot"]))

    letop = ""
    if f.get("let_op"):
        letop = ('<div class="f-tekst" style="margin-top:26px;text-align:center">'
                 '<span class="todo">%s</span></div>' % f["let_op"])

    knop2 = ""
    if f.get("cta2"):
        knop2 = ('<a class="btn hoofd zacht" href="%s">%s →</a>' % (f["cta2"][1], f["cta2"][0]))
    knoppen = f"""<a class="btn hoofd" href="{f['cta'][1]}">{f['cta'][0]} →</a>{knop2}"""

    # Verfspatten links en rechts van de tekst in het midden (Robin, 23 dec 2026):
    # links de kleur van de formule, rechts een tweede themakleur.
    links_kl, rechts_kl = SPATKLEUREN.get(f["slug"], ("koraal", "turkoois"))
    spatten = ('<img class="vs vs-rand vs-links" src="/ontwerp/verfspat/spat-%s.webp" alt="" aria-hidden="true" '
               'loading="lazy" decoding="async">'
               '<img class="vs vs-rand vs-rechts vs-klein" src="/ontwerp/verfspat/spat-%s.webp" alt="" aria-hidden="true" '
               'loading="lazy" decoding="async">' % (links_kl, rechts_kl))
    intro = "".join("<p>%s</p>" % p for p in f["intro"])
    tussen = "".join("<p>%s</p>" % p for p in f["tussen"])
    anderen = "".join('<a href="formule-%s.html" style="--kl:var(--%s)"><b>%s</b></a>'
                      % (g["slug"], g["kleur"], g["titel"])
                      for g in FORMULES if g["slug"] != f["slug"])

    return f"""<div class="bstrook"></div>
<section id="top" class="nastrook vorm3"><div class="wrap">
  <span class="eyebrow lbl" style="color:var(--{kl})">Formule</span>
  <div class="kop3">
    <div>
      <h1>{f['titel']}</h1>
      <p class="f-lead3">{f['onder']}</p>
      <div class="f-knoppen links">{knoppen}</div>
    </div>
    <div class="kop-dia-plek"></div>
  </div>
</div></section>

<section class="vs-sectie f-intro" style="padding-top:0"><div class="wrap">
  <div class="f-tekst">{intro}</div>
  {('<div class="f-tekst">' + tussen + '</div>') if tussen else ''}
</div>{spatten}</section>

<section style="padding-top:0"><div class="wrap">{kolommen}</div></section>
{prijzen}
<section style="padding-top:0"><div class="wrap">
  {slot}
  {letop}
  <div class="f-knoppen">{knoppen}</div>
</div></section>

<section style="padding-top:0"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--{kl})">Beeld</span>
      <h2 style="margin-top:10px">Zo ziet het eruit</h2></div>
    <p>Foto's van deze workshop — nog toe te voegen.</p>
  </div>
  <div class="fotos">
    <div class="shot groot"><span class="sl">Breed · 16:9 · min. 1800×1013</span>
      <span class="sh">De sfeerfoto van deze formule</span></div>
    <div class="shot"><span class="sl">4:3 · min. 1600×1200</span>
      <span class="sh">Detail: handen, verf of materiaal</span></div>
    <div class="shot"><span class="sl">4:3 · min. 1600×1200</span>
      <span class="sh">De ruimte of de opstelling</span></div>
    <div class="shot"><span class="sl">4:3 · min. 1600×1200</span>
      <span class="sh">Mensen midden in de actie</span></div>
    <div class="shot"><span class="sl">4:3 · min. 1600×1200</span>
      <span class="sh">Het resultaat, net af</span></div>
  </div>
</div></section>

<div class="bstrook sp"></div>
<section class="nastrook"><div class="wrap">
  <div class="shead mid">
    <div><span class="eyebrow lbl" style="color:var(--turkoois)">Verder kijken</span>
      <h2 style="margin-top:10px">De andere formules</h2></div>
  </div>
  <div class="f-ander">{anderen}</div>
</div></section>
"""


if __name__ == "__main__":
    uit = pathlib.Path(sys.argv[1] if len(sys.argv) > 1 else ".")
    uit.mkdir(parents=True, exist_ok=True)
    for f in FORMULES:
        naam = "formule-%s.html" % f["slug"]
        (uit / naam).write_text(
            basis.pagina("%s — Art Attack Room" % f["titel"], bouw(f), EXTRA, huidig="formules"),
            encoding="utf-8")
        print("geschreven:", naam)

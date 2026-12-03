# -*- coding: utf-8 -*-
"""Google-reviews voor de site (Robin, 3 dec 2026). Enkel echte reviews uit het
Google Bedrijfsprofiel, letterlijk overgenomen: (naam zoals op Google, sterren, tekst).
Zolang de lijst leeg is, tonen de pagina's lege vakken als voorbeeld."""

REVIEWS = [
    # ("Voornaam N.", 5, "Letterlijke tekst van de review."),
]

GOOGLE = ("https://www.google.com/maps/search/?api=1&amp;query=Art+Attack+Room+Erpe-Mere")


def kaart(naam, sterren, tekst):
    return ('<figure class="rev rc-kaart"><div class="stars rc-sterren">%s</div>'
            '<blockquote>%s</blockquote><figcaption>%s</figcaption></figure>'
            % ("★" * sterren + "☆" * (5 - sterren), tekst, naam))


def blok():
    if REVIEWS:
        kaarten = "".join(kaart(*r) for r in REVIEWS)
    else:
        kaarten = "".join('<figure class="rev rc-kaart"><div class="stars">★★★★★</div>'
                          '<div class="ph">Echte review uit<br>Google Bedrijfsprofiel</div></figure>'
                          for _ in range(5))
    return ('<section class="seg-grijs rc-blok"><div class="wrap">'
            '<div class="shead mid"><div><span class="eyebrow lbl" style="color:var(--creme)">Ervaringen</span>'
            '<h2 style="margin-top:10px">Wat bezoekers zeggen</h2></div></div>'
            '<div class="rc"><button type="button" class="rc-knop rc-vorige" aria-label="Vorige reviews">‹</button>'
            f'<div class="rc-spoor" tabindex="0">{kaarten}</div>'
            '<button type="button" class="rc-knop rc-volgende" aria-label="Volgende reviews">›</button></div>'
            f'<div class="pkop-knoppen" style="justify-content:center"><a class="btn knop-zacht" href="{GOOGLE}" '
            'target="_blank" rel="noopener">Alle reviews op Google ↗</a></div>'
            '</div></section>'
            '<div class="rule rule-vol"><i></i><i></i><i></i><i></i><i></i><i></i></div>')

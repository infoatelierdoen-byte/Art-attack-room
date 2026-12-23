# -*- coding: utf-8 -*-
"""Google-reviews voor de site (Robin, 3 dec 2026). Enkel echte reviews uit het
Google Bedrijfsprofiel, letterlijk overgenomen: (naam zoals op Google, sterren, tekst).
Zolang de lijst leeg is, tonen de pagina's lege vakken als voorbeeld."""

# Gekozen door Robin (23 dec 2026), letterlijk overgenomen van Google. Naam als
# voornaam + eerste letter van de achternaam; de link gaat naar de review zelf.
REVIEWS = [
    ("Wouter S.", 5,
     "Superleuke ervaring met de kids. We maakten een groot canvas voor in onze hal. Dankjewel voor de "
     "begeleiding en de fijne namiddag.",
     "https://maps.app.goo.gl/Y9v9bTuu3YeGeJAz6"),
    ("Kelly S.", 5,
     "Een fantastische ervaring! We deden hier een teambuilding en het was precies wat we nodig hadden. "
     "Iedereen kon zijn creativiteit (en frustraties 😉) kwijt, wat zorgde voor veel gelach en verrassend "
     "mooie kunstwerken.<br>Annelies en Robin zijn zeer enthousiast en duidelijk, en we voelden ons meteen "
     "op ons gemak.<br>Een absolute aanrader voor iedereen die iets unieks en onvergetelijks wil doen. "
     "Ik kom zeker terug!",
     "https://maps.app.goo.gl/KcEvCy3G4YPbGauK7"),
    ("Cindy G.", 5,
     "Super leuke teambuilding! Leuke sfeer. Goede uitleg!",
     "https://maps.app.goo.gl/SfwQVcC9UB3rVvdNA"),
]

# Art Attack Room op Google Maps (alle reviews).
GOOGLE = "https://www.google.com/maps?cid=9856152644816791068"


def kaart(naam, sterren, tekst, link=None, klasse="rev rc-kaart"):
    naamdeel = naam
    if link:
        naamdeel += (' · <a href="%s" target="_blank" rel="noopener">op Google</a>' % link)
    return ('<figure class="%s"><div class="stars rc-sterren" aria-label="%d op 5 sterren">%s</div>'
            '<blockquote>%s</blockquote><figcaption>%s</figcaption></figure>'
            % (klasse, sterren, "★" * sterren + "☆" * (5 - sterren), tekst, naamdeel))


def home_kaarten():
    """De drie kaarten voor 'Wat bezoekers zeggen' op de homepagina."""
    return "".join(kaart(*r, klasse="rev rev-echt") for r in REVIEWS[:3])


def alle_knop():
    return ('<div class="pkop-knoppen rev-meer" style="justify-content:center"><a class="btn knop-zacht" href="%s" '
            'target="_blank" rel="noopener">Alle reviews op Google</a></div>' % GOOGLE)


def blok():
    if REVIEWS:
        kaarten = "".join(kaart(*r) for r in REVIEWS)
    else:
        kaarten = "".join('<figure class="rev rc-kaart"><div class="stars">★★★★★</div>'
                          '<div class="ph">Echte review uit<br>Google Bedrijfsprofiel</div></figure>'
                          for _ in range(5))
    return ('<section class="seg-grijs rc-blok"><div class="wrap">'
            '<div class="shead mid"><div><h2>Wat bezoekers zeggen</h2></div></div>'
            '<div class="rc"><button type="button" class="rc-knop rc-vorige" aria-label="Vorige reviews">‹</button>'
            f'<div class="rc-spoor" tabindex="0">{kaarten}</div>'
            '<button type="button" class="rc-knop rc-volgende" aria-label="Volgende reviews">›</button></div>'
            + alle_knop() +
            '</div></section>'
            '<div class="rule rule-vol"><i></i><i></i><i></i><i></i><i></i><i></i></div>')

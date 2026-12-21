"""Alle teksten aanpasbaar in de bewerkmodus (Robin, 13 dec 2026).

Zet op elk tekstelement van een pagina een vaste sleutel: data-tekst="…". In de
bewerkmodus kan Robin die tekst dan aanpassen (components/website/OntwerpPagina.js,
lib/teksten.js).

Welke elementen? Het buitenste element dat enkel tekst bevat, met hoogstens wat
opmaak erin (vet, schuin, link, regeleinde): een titel, een alinea, een
opsommingspunt, een knop, een prijs... Een element met een blok erin (een kaart
met een titel en een tekst) krijgt zelf geen sleutel, de titel en de tekst
erin wel elk apart.

De sleutel is <pagina>.t.<vingerafdruk van de standaardtekst>. Zo blijft een
aangepaste tekst bij hetzelfde element, ook als er elders op de pagina iets
bijkomt. Verandert de standaardtekst zelf in de code, dan krijgt die een
nieuwe sleutel en staat de nieuwe standaardtekst er (de oude aanpassing hoort
bij de oude tekst). Dezelfde tekst twee keer op één pagina (bv. "Meer info")
deelt één sleutel: aanpassen past ze allebei aan.
"""
import hashlib
import re
from html.parser import HTMLParser

# Elementen die een aanpasbare tekst kunnen zijn.
TEKSTUEEL = {"h1", "h2", "h3", "h4", "h5", "h6", "p", "li", "summary", "td", "th", "blockquote",
             "figcaption", "a", "button", "label", "dt", "dd", "span", "strong", "b", "em", "small", "div"}
# Opmaak die binnen een aanpasbare tekst mag staan (zie lib/website/veiligeHtml.js).
OPMAAK = {"a", "br", "b", "strong", "i", "em", "u", "s", "small", "span", "sup", "sub", "mark", "wbr"}
LEEG = {"br", "img", "input", "hr", "meta", "link", "source", "wbr", "area", "col", "embed", "param", "track"}
# Hierin wordt niets aangepast (code, iconen, foto- en galerijvakken).
NOOIT = {"script", "style", "svg", "template", "noscript", "select", "option", "textarea", "iframe", "video", "picture"}


class Knoop:
    __slots__ = ("tag", "attrs", "begin", "begin_eind", "eind_begin", "eind", "kinderen", "tekst", "eigen")

    def __init__(self, tag, attrs, begin, begin_eind):
        self.tag, self.attrs, self.begin, self.begin_eind = tag, dict(attrs), begin, begin_eind
        self.eind_begin = self.eind = None
        self.kinderen = []
        self.tekst = ""   # alle tekst erin
        self.eigen = ""   # tekst rechtstreeks in dit element (niet in een kind)


class Boom(HTMLParser):
    def __init__(self, html):
        super().__init__(convert_charrefs=False)
        self.html = html
        self.regels = [0]
        for m in re.finditer("\n", html):
            self.regels.append(m.end())
        self.wortel = Knoop("#wortel", [], 0, 0)
        self.stapel = [self.wortel]
        self.feed(html)
        self.close()

    def _pos(self):
        lijn, kol = self.getpos()
        return self.regels[lijn - 1] + kol

    def handle_starttag(self, tag, attrs):
        begin = self._pos()
        ruw = self.get_starttag_text()
        k = Knoop(tag, attrs, begin, begin + len(ruw))
        self.stapel[-1].kinderen.append(k)
        if tag not in LEEG and not ruw.rstrip().endswith("/>"):
            self.stapel.append(k)
        else:
            k.eind_begin = k.eind = k.begin_eind

    def handle_endtag(self, tag):
        pos = self._pos()
        for i in range(len(self.stapel) - 1, 0, -1):
            if self.stapel[i].tag == tag:
                for k in self.stapel[i:]:
                    k.eind_begin = pos
                    k.eind = self.html.index(">", pos) + 1
                del self.stapel[i:]
                return

    def handle_data(self, data):
        for k in self.stapel:
            k.tekst += data
        self.stapel[-1].eigen += data

    def handle_entityref(self, naam):
        self.handle_data("&%s;" % naam)

    def handle_charref(self, naam):
        self.handle_data("&#%s;" % naam)


def _afstammelingen(k):
    for c in k.kinderen:
        yield c
        yield from _afstammelingen(c)


def _heeft_tekst(k):
    t = re.sub(r"&[#a-z0-9]+;", " ", k.tekst, flags=re.I)
    return re.search(r"[A-Za-z0-9À-ÿ€]", t) is not None


def _verboden(k):
    a = k.attrs
    return (k.tag in NOOIT or "data-foto" in a or "data-galerij" in a or "data-tekst" in a
            or a.get("aria-hidden") == "true"
            # Het menu onder de formules staat dicht (hidden) tot je klikt, maar moet aanpasbaar blijven.
            or ("hidden" in a and "fk-paneel" not in (a.get("class") or "").split()))


def _aanpasbaar(k):
    if k.tag not in TEKSTUEEL or k.eind is None or not _heeft_tekst(k):
        return False
    # Een omhulsel met enkel knoppen of links erin (geen eigen tekst): liever
    # elke knop apart aanpasbaar.
    if k.kinderen and not re.sub(r"&[#a-z0-9]+;|[\s·|/–—-]", "", k.eigen, flags=re.I) and \
            all(c.tag in ("a", "button", "span", "strong", "b", "em", "small") for c in k.kinderen) and \
            (k.tag in ("div", "span", "p", "li", "td") and len([c for c in k.kinderen if c.tag != "br"]) > 1 or k.tag == "div"):
        return False
    for d in _afstammelingen(k):
        if d.tag not in OPMAAK or d.tag == k.tag or _verboden(d):
            return False
    return True


def vingerafdruk(binnen):
    norm = re.sub(r"\s+", " ", binnen).strip()
    return hashlib.sha1(norm.encode("utf-8")).hexdigest()[:10]


def markeer(html, pagina):
    """Geef html terug met data-tekst op elk aanpasbaar tekstelement."""
    boom = Boom(html)
    invoegen = []  # (positie, tekst)

    def loop(k, menu=None):
        for c in k.kinderen:
            if _verboden(c):
                continue
            # Teksten in het menu onder een formule staan op zichzelf: eigen
            # sleutel per menu, los van dezelfde tekst op de kaart erboven
            # (Robin, 21 dec 2026).
            m = c.attrs.get("data-fk") if "fk-paneel" in (c.attrs.get("class") or "").split() else menu
            if _aanpasbaar(c):
                binnen = html[c.begin_eind:c.eind_begin]
                if m:
                    sleutel = "%s.m.%s" % (pagina, vingerafdruk(m + "|" + binnen))
                else:
                    sleutel = "%s.t.%s" % (pagina, vingerafdruk(binnen))
                einde = c.begin_eind - 1
                if html[einde - 1] == "/":
                    einde -= 1
                invoegen.append((einde, ' data-tekst="%s"' % sleutel))
            else:
                loop(c, m)

    loop(boom.wortel)
    uit = html
    for pos, t in sorted(invoegen, reverse=True):
        uit = uit[:pos] + t + uit[pos:]
    return uit, len(invoegen)

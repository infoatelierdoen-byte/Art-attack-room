#!/usr/bin/env python3
"""Gemeenschappelijke schil voor de onderliggende pagina's.

De opmaak wordt niet een tweede keer onderhouden maar uit de homepagina
gehaald. Deze versie leest de gepubliceerde homepagina (index.html, uit het
ontwerp op claude.ai), die naast mijn eigen opmaak ook een eigen stijlblok van
de artifact-omgeving heeft — vandaar dat we het grootste stijlblok nemen.

Overgenomen uit het project (claude/bouw/basis.py, 26 nov 2026). Enige
wijziging: het pad naar de homepagina komt uit ONTWERP_HOME (of het eerste
argument), zodat het script ook vanuit de app-repository draait.
"""
import os
import re
import pathlib

HOME = os.environ.get("ONTWERP_HOME", "/home/claude/herstel/index.html")


def onderdelen(home=None):
    home = home or HOME
    h = pathlib.Path(home).read_text(encoding="utf-8")
    stijlen = re.findall(r"<style>(.*?)</style>", h, re.S)
    if not stijlen:
        raise SystemExit("geen stijlblok gevonden in " + home)
    eigen = max(stijlen, key=len)          # het grootste blok is dat van de site zelf

    def stuk(patroon, naam):
        m = re.search(patroon, h, re.S)
        if not m:
            raise SystemExit("niet gevonden in de homepagina: " + naam)
        return m.group(1)

    return {
        "stijl":  eigen,
        "balk":   stuk(r'(<div class="tbar">.*?</div></div>)', "ontwerpbalk"),
        "nav":    stuk(r'(<nav class="nav">.*?</nav>)', "navigatie"),
        "voet":   stuk(r'(<footer>.*?</footer>)', "voettekst"),
        "script": stuk(r"<script>(.*?)</script>", "script"),
    }


def _naar_home(markup):
    """Op een onderliggende pagina wijzen de ankers naar de homepagina."""
    return re.sub(r'href="#(?!\w*menu)([a-z]+)"', r'href="index.html#\1"', markup)


def pagina(titel, inhoud, extra_css="", huidig=None, home=None):
    o = onderdelen(home)
    nav = _naar_home(o["nav"])
    if huidig:
        nav = nav.replace('href="index.html#%s"' % huidig,
                          'href="index.html#%s" aria-current="page"' % huidig)
    return ("<!DOCTYPE html>\n<html lang=\"nl\"><head><meta charset=\"utf-8\">\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n"
            "<title>%s</title>\n<style>%s\n%s</style></head>\n<body>\n"
            "%s\n%s\n%s\n%s\n<script>%s</script>\n</body></html>"
            % (titel, o["stijl"], extra_css,
               o["balk"], nav, inhoud, _naar_home(o["voet"]), o["script"]))


if __name__ == "__main__":
    for k, v in onderdelen().items():
        print(k, len(v), "tekens")

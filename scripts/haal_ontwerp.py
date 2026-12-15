#!/usr/bin/env python3
"""Haalt de opmaak van het websiteontwerp in de app.

Bron: de gepubliceerde homepagina van het ontwerp
(https://claude.ai/artifact/KFDdHjjknjyVaCCqYf4qbV), opgeslagen als HTML-bestand.
Gebruik:  python3 scripts/haal_ontwerp.py pad/naar/index.html

Schrijft:
  lib/website/ontwerpCss.js   de stijl van de site, zonder ingebakken lettertypes
                              en afbeeldingen (die worden losse bestanden)
  public/ontwerp/*            de afbeeldingen uit de stijl en het logo

Zo blijft het ontwerp de enige bron van de opmaak: na een wijziging aan de
homepagina volstaat het dit script opnieuw te draaien.
"""
import base64, hashlib, json, pathlib, re, sys

APP = pathlib.Path(__file__).resolve().parent.parent
html = pathlib.Path(sys.argv[1]).read_text(encoding="utf-8")
stijl = max(re.findall(r"<style>(.*?)</style>", html, re.S), key=len)

uit = APP / "public" / "ontwerp"
uit.mkdir(parents=True, exist_ok=True)
EXT = {"image/gif": "gif", "image/webp": "webp", "image/png": "png", "image/jpeg": "jpg", "image/svg+xml": "svg"}

def bewaar(mime, data, naam=None):
    ruw = base64.b64decode(data)
    naam = naam or hashlib.sha1(ruw).hexdigest()[:10]
    bestand = f"{naam}.{EXT[mime]}"
    (uit / bestand).write_bytes(ruw)
    return f"/ontwerp/{bestand}"

# lettertypes eruit: de app host ze zelf in public/fonts (zie lib/huisstijl.js)
css = re.sub(r"@font-face\{[^}]*\}", "", stijl)
# ingebakken afbeeldingen -> losse bestanden
css = re.sub(r'url\("?data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)"?\)',
             lambda m: f'url("{bewaar(m.group(1), m.group(2))}")', css)

# logo uit de navigatie
logo = re.search(r'<a class="brand"[^>]*><img src="data:([\w/+.-]+);base64,([A-Za-z0-9+/=]+)"', html)
if logo:
    print("logo:", bewaar(logo.group(1), logo.group(2), "logo"))

doel = APP / "lib" / "website" / "ontwerpCss.js"
doel.parent.mkdir(parents=True, exist_ok=True)
doel.write_text(
    "// GEGENEREERD door scripts/haal_ontwerp.py uit het websiteontwerp.\n"
    "// Niet met de hand aanpassen: wijzig het ontwerp en draai het script opnieuw.\n"
    "// Eigen aanvullingen horen in lib/website/aanvulling.js.\n"
    f"export const ONTWERP_CSS = {json.dumps(css, ensure_ascii=False)};\n",
    encoding="utf-8")
print("css:", len(css), "tekens ->", doel.relative_to(APP))

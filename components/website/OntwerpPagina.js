import Head from "next/head";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BewerkbareFoto, FotoProvider, VrijeGalerij, galerijItems, useFotos, verhouding } from "../Foto";
import Nav from "./Nav";
import Voet from "./Voet";
import { ONTWERP_CSS } from "../../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../../lib/website/aanvulling";
import { LETTERTYPEN_CSS } from "../../lib/huisstijl";
import { srcsetVoor, STANDAARD_SIZES } from "../../lib/website/beeld";

// Een websitepagina uit het ontwerp (lib/website/paginas.js, gegenereerd door
// scripts/ontwerp/naar_app.py). De inhoud staat als vaste html in de pagina;
// in elk fotovak (data-foto="<plaats>") hangt de app een BewerkbareFoto, zodat
// Robin in de bewerkmodus er een foto op kan slepen (nov 2026).
//
// Voor Google (dec 2026): canonieke link naar www.artattackroom.be, de
// voorvertoning bij delen (Open Graph), gestructureerde gegevens (JSON-LD) en
// de eigen foto's meteen in de html (`fotos` komt uit getStaticProps), met
// een beschrijving (alt-tekst) per foto.
const SITE = "https://www.artattackroom.be";

const useIsoLayoutEffect = typeof window === "undefined" ? useEffect : useLayoutEffect;

function esc(t) {
  return String(t).replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Standaardbeschrijving van een fotovak: wat er volgens het ontwerp op hoort
// te staan, met de naam van de pagina erbij. In de bewerkmodus aan te passen.
function standaardAlt(label, pagina) {
  const hint = String(label || "").split(" — ").pop().trim();
  const naam = pagina.kort || "Art Attack Room";
  return hint ? `${hint} — ${naam}` : naam;
}

// Zelfde verschuiving en zoom als beeldStijl() in components/Foto.js.
function stijlAttr(f) {
  const punt = `${(f.focusX * 100).toFixed(1)}% ${(f.focusY * 100).toFixed(1)}%`;
  return f.zoom > 1 ? `object-position:${punt};transform:scale(${f.zoom});transform-origin:${punt}` : `object-position:${punt}`;
}

function metHero(html, fotos) {
  const r = heroVerhouding(fotos && fotos["home.hero"]);
  if (!r) return html;
  return html.replace(/(<div class="[^"]*\bshot\b[^"]*")([^>]*data-foto="home\.hero")/, `$1 style="aspect-ratio:${r.toFixed(4)}"$2`);
}

// Zet de eigen foto's al in de html, zodat ze er staan vóór JavaScript laadt
// (sneller, en Google ziet ze). Na het laden vervangt de bewerkbare foto ze.
function metFotos(html, fotos, pagina) {
  if (!fotos || !Object.keys(fotos).length) return html;
  return html.replace(/(<div class="[^"]*\bshot\b[^"]*"[^>]*data-foto="([^"]+)" data-label="([^"]*)"(?: data-alt="([^"]*)")?[^>]*>)/g,
    (geheel, open, plaats, label, dataAlt) => {
      const f = fotos[plaats];
      if (!f) return geheel;
      const alt = f.alt || (dataAlt ? dataAlt.replace(/&quot;/g, '"') : standaardAlt(label.replace(/&quot;/g, '"'), pagina));
      // De grote foto bovenaan de homepagina meteen laden (dat is wat Google als
      // "grootste element" meet); de rest pas als ze in beeld komt.
      const laden = plaats === "home.hero" ? 'fetchpriority="high"' : 'loading="lazy"';
      const set = srcsetVoor(f.url);
      const formaten = set ? `srcset="${esc(set)}" sizes="${STANDAARD_SIZES}" ` : "";
      return `${open}<img class="vak-foto ssr" src="${esc(f.url)}" ${formaten}alt="${esc(alt)}" ${laden} decoding="async" ` +
        `style="${stijlAttr(f)}">`;
    });
}

// Vrije fotoreeksen (dec 2026): de containers met data-galerij (zie
// scripts/ontwerp/naar_app.py → galerijen()) krijgen hun foto's al in de html,
// elk in haar eigen formaat. De oude vaste vakken erin verdwijnen.
function zoekGalerijen(html) {
  const uit = [];
  const open = /<div class="[^"]*" data-galerij="([^"]+)" data-vakken="([^"]*)">/g;
  let m;
  while ((m = open.exec(html))) {
    let diepte = 1, i = open.lastIndex;
    const tag = /<(\/?)div\b[^>]*>/g;
    tag.lastIndex = i;
    let t;
    while ((t = tag.exec(html))) {
      diepte += t[1] ? -1 : 1;
      if (diepte === 0) { i = t.index; break; }
    }
    uit.push({ start: m.index, binnen: open.lastIndex, einde: i, galerij: m[1], vakken: m[2] ? m[2].split(",") : [] });
    open.lastIndex = i;
  }
  return uit;
}

function figuurHtml(it, alt) {
  const r = verhouding(it);
  const set = srcsetVoor(it.url);
  const formaten = set ? `srcset="${esc(set)}" sizes="(max-width: 720px) 100vw, 50vw" ` : "";
  return `<figure style="flex-grow:${r.toFixed(4)};flex-basis:calc(var(--rij-hoogte, 240px) * ${r.toFixed(4)});aspect-ratio:${r.toFixed(4)}">` +
    `<img src="${esc(it.url)}" ${formaten}alt="${esc(alt)}" loading="lazy" decoding="async"></figure>`;
}

function metGalerijen(html, fotos, galerijen, pagina) {
  const lijst = zoekGalerijen(html);
  if (!lijst.length) return html;
  let uit = "", pos = 0;
  for (const g of lijst) {
    const items = galerijItems(galerijen || {}, fotos || {}, g.galerij, g.vakken);
    const naam = pagina.kort || "Art Attack Room";
    const inhoud = items.length
      ? `<div class="vrije-galerij">${items.map((it, i) => figuurHtml(it, it.alt || `${naam} (${i + 1})`)).join("")}</div>`
      : "";
    uit += html.slice(pos, g.start) +
      `<div class="galerij-vak" data-galerij="${esc(g.galerij)}" data-vakken="${esc(g.vakken.join(","))}">` + inhoud;
    pos = g.einde;
  }
  return uit + html.slice(pos);
}

// Het vak bovenaan de homepagina neemt het formaat van de foto (of het
// filmpje) over, binnen redelijke grenzen.
function heroVerhouding(f) {
  if (!f) return null;
  const v = f.video && f.video.breedte && f.video.hoogte ? f.video : f;
  if (!v.breedte || !v.hoogte) return null;
  return Math.min(2.2, Math.max(0.8, v.breedte / v.hoogte));
}

export default function OntwerpPagina({ pagina, huidig, fotos = null, galerijen = null }) {
  const url = SITE + (pagina.pad && pagina.pad !== "/" ? pagina.pad : "/");
  const plaatsen = fotos ? Object.keys(fotos) : [];
  const eerste = plaatsen.find(k => k === "home.hero") || plaatsen.find(k => k.endsWith(".sfeer")) || plaatsen[0];
  const deelBeeld = SITE + (eerste ? fotos[eerste].url : "/ontwerp/logo.png");

  return (
    <>
      <Head>
        <title>{pagina.titel}</title>
        {pagina.beschrijving && <meta name="description" content={pagina.beschrijving} />}
        <link rel="canonical" href={url} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Art Attack Room" />
        <meta property="og:locale" content="nl_BE" />
        <meta property="og:title" content={pagina.titel} />
        {pagina.beschrijving && <meta property="og:description" content={pagina.beschrijving} />}
        <meta property="og:url" content={url} />
        <meta property="og:image" content={deelBeeld} />
        <meta name="twitter:card" content="summary_large_image" />
        {(pagina.jsonld || []).map((j, i) => (
          <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(j).replace(/</g, "\\u003c") }} />
        ))}
      </Head>
      <style dangerouslySetInnerHTML={{ __html: LETTERTYPEN_CSS + ONTWERP_CSS + AANVULLING_CSS + FOTOVAK_CSS + (pagina.css || "") }} />
      <Nav huidig={huidig} />
      <FotoProvider bewerkbaar begin={fotos} beginGalerijen={galerijen}>
        <Inhoud html={pagina.html} fotos={fotos} galerijen={galerijen} pagina={pagina} />
      </FotoProvider>
      <Voet />
    </>
  );
}

function Inhoud({ html, fotos, galerijen, pagina }) {
  const ref = useRef(null);
  const [vakken, setVakken] = useState([]);
  const [reeksen, setReeksen] = useState([]);
  const { plaatsen } = useFotos();
  const volledig = useMemo(() => metHero(metFotos(metGalerijen(html, fotos, galerijen, pagina), fotos, pagina), fotos),
    [html, fotos, galerijen, pagina]);

  // Vóór het scherm tekent: de vaste foto's uit de html weghalen en meteen de
  // bewerkbare foto's ervoor in de plaats zetten (FotoProvider kent ze al via
  // `begin`), zodat er niets knippert.
  useIsoLayoutEffect(() => {
    if (!ref.current) return;
    ref.current.querySelectorAll("img.ssr").forEach(img => img.remove());
    const gs = [...ref.current.querySelectorAll("[data-galerij]")];
    gs.forEach(el => { el.innerHTML = ""; });
    setReeksen(gs.map(el => ({ el, galerij: el.dataset.galerij, vakken: (el.dataset.vakken || "").split(",").filter(Boolean) })));
    setVakken([...ref.current.querySelectorAll("[data-foto]")].map(el => ({
      el, plaats: el.dataset.foto,
      label: el.dataset.foto === "home.hero" ? "Bovenaan · foto (en eventueel een filmpje) · het vak neemt het formaat over" : el.dataset.label,
      alt: el.dataset.alt || standaardAlt(el.dataset.label, pagina),
    })));
  }, [volledig]);

  // Vangnet: lukt een verkleinde versie (/_next/image) niet, bv. omdat de
  // testversie achter de Vercel-login zit en de beeldoptimalisatie de foto dan
  // niet kan ophalen, dan gewoon het origineel tonen in plaats van een leeg vak.
  useEffect(() => {
    function terugval(e) {
      const img = e.target;
      if (!img || img.tagName !== "IMG" || !img.getAttribute("srcset") || img.dataset.terugval) return;
      img.dataset.terugval = "1";
      const origineel = img.getAttribute("src");
      img.removeAttribute("srcset");
      img.removeAttribute("sizes");
      if (origineel) img.src = origineel;
    }
    document.addEventListener("error", terugval, true);
    // Foto's die al mislukt waren vóór dit vangnet er stond.
    document.querySelectorAll("img[srcset]").forEach(img => {
      if (img.complete && img.naturalWidth === 0) terugval({ target: img });
    });
    return () => document.removeEventListener("error", terugval, true);
  }, []);

  // Kleurlijnen laten oplichten zodra ze in beeld komen (telkens opnieuw).
  useEffect(() => {
    const root = ref.current;
    if (!root || typeof IntersectionObserver === "undefined") return;
    const waarnemer = new IntersectionObserver(items => items.forEach(it => {
      it.target.classList.toggle("licht", it.isIntersecting);
    }), { threshold: 1, rootMargin: "0px 0px -12% 0px" });
    root.querySelectorAll(".rule").forEach(el => waarnemer.observe(el));
    return () => waarnemer.disconnect();
  }, [volledig]);

  // Formule-overzicht op de homepagina: hoofdformule aanklikken klapt de varianten
  // open op dezelfde plek, zonder de pagina te verlaten (5 dec 2026).
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const opruimen = [];
    root.querySelectorAll(".fk").forEach(fk => {
      const kies = sleutel => {
        fk.querySelectorAll(".fk-hoofd").forEach(h => {
          const aan = h.dataset.fk === sleutel;
          h.classList.toggle("actief", aan);
          h.setAttribute("aria-expanded", aan ? "true" : "false");
        });
        fk.querySelectorAll(".fk-paneel").forEach(p => {
          const aan = p.dataset.fk === sleutel;
          p.hidden = !aan;
          if (aan) { p.classList.remove("fk-in"); void p.offsetWidth; p.classList.add("fk-in"); }
        });
      };
      const klik = e => {
        if (e.target.closest(".foto-knoppen, .foto-bewerk, button, input, a")) return;
        const h = e.target.closest(".fk-hoofd");
        if (h && fk.contains(h)) kies(h.dataset.fk);
      };
      const toets = e => {
        const h = e.target.closest(".fk-hoofd");
        if (h && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); kies(h.dataset.fk); }
      };
      fk.addEventListener("click", klik);
      fk.addEventListener("keydown", toets);
      opruimen.push(() => { fk.removeEventListener("click", klik); fk.removeEventListener("keydown", toets); });
    });
    return () => opruimen.forEach(f => f());
  }, [volledig]);

  // Reviews doorbladeren met de pijltjes (op de gsm met de vinger).
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const opruimen = [];
    root.querySelectorAll(".rc").forEach(rc => {
      const spoor = rc.querySelector(".rc-spoor");
      const vorige = rc.querySelector(".rc-vorige");
      const volgende = rc.querySelector(".rc-volgende");
      if (!spoor || !vorige || !volgende) return;
      const stap = () => { const k = spoor.querySelector(".rc-kaart"); return k ? k.getBoundingClientRect().width + 16 : spoor.clientWidth; };
      const knoppen = () => {
        vorige.disabled = spoor.scrollLeft <= 2;
        volgende.disabled = spoor.scrollLeft + spoor.clientWidth >= spoor.scrollWidth - 2;
      };
      const terug = () => spoor.scrollBy({ left: -stap(), behavior: "smooth" });
      const verder = () => spoor.scrollBy({ left: stap(), behavior: "smooth" });
      vorige.addEventListener("click", terug);
      volgende.addEventListener("click", verder);
      spoor.addEventListener("scroll", knoppen, { passive: true });
      knoppen();
      opruimen.push(() => { vorige.removeEventListener("click", terug); volgende.removeEventListener("click", verder); spoor.removeEventListener("scroll", knoppen); });
    });
    return () => opruimen.forEach(f => f());
  }, [volledig]);

  // Formaat van het vak bovenaan de homepagina volgen als de foto of het
  // filmpje in de bewerkmodus verandert.
  const hero = plaatsen && plaatsen["home.hero"];
  useEffect(() => {
    const el = ref.current && ref.current.querySelector('[data-foto="home.hero"]');
    const r = heroVerhouding(hero);
    if (el && r) el.style.aspectRatio = r.toFixed(4);
  }, [hero]);

  return (
    <>
      <main className="site" ref={ref} dangerouslySetInnerHTML={{ __html: volledig }} />
      {vakken.map(v => createPortal(
        <BewerkbareFoto plaats={v.plaats} label={v.label} standaard={{ alt: v.alt }} className="vak-foto" />,
        v.el, v.plaats
      ))}
      {reeksen.map(g => createPortal(
        <VrijeGalerij galerij={g.galerij} vakken={g.vakken} standaardAlt={pagina.kort || "Art Attack Room"} />,
        g.el, g.galerij
      ))}
    </>
  );
}

// Bezoekers zien geen ontwerpaanwijzingen in een leeg fotovak (die staan in
// de bewerkmodus in het gele label). Een gezette foto vult het hele vak.
const FOTOVAK_CSS = `
  .site .shot { outline: none; }
  .site .shot > .sl, .site .shot > .sh, .site .shot::before { display: none; }
  .site .shot > img.vak-foto, .site .shot > video.vak-foto, .site .shot > .bw-kader { position: absolute; inset: 0; z-index: 4; width: 100%; height: 100%; }
  .site .shot img.vak-foto, .site .shot video.vak-foto { display: block; width: 100%; height: 100%; object-fit: cover; }
  /* Vrije fotoreeksen: rijen van gelijke hoogte, elke foto in haar eigen formaat. */
  .site .galerij-vak { display: block; }
  .site .vrije-galerij { --rij-hoogte: 260px; display: flex; flex-wrap: wrap; gap: 3px; }
  .site .vrije-galerij::after { content: ""; flex-grow: 999; }
  .site .vrije-galerij figure { margin: 0; position: relative; overflow: hidden; background: #101014; min-width: 0; }
  .site .vrije-galerij figure img { display: block; width: 100%; height: 100%; object-fit: cover; }
  /* Op gsm: elke foto over de volle breedte, in haar eigen formaat. */
  @media (max-width: 720px) {
    .site .vrije-galerij { display: block; }
    .site .vrije-galerij::after { display: none; }
    .site .vrije-galerij figure, .site .vrije-galerij .bw-galerij-item { width: 100%; margin-bottom: 3px; }
  }
  /* Een lege reeks (nog geen foto's) toont bezoekers niets, ook de kop niet. */
  .site section:has(.galerij-vak:empty) { display: none; }
  .site .shot .bw-leeg { min-height: 0; height: 100%; }
  .site .shot .bw-kader .bw-label { text-transform: none; letter-spacing: .02em; }
`;

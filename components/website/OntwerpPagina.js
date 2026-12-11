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

// Aanpasbare teksten (dec 2026): elementen met data-tekst="sleutel" krijgen de
// eigen tekst uit de bewerkmodus, als die er is. Een eigen tekst is gewone tekst
// (geen html); bij data-soort="alinea" wordt elke alinea een <p>.
function tekstHtml(tekst, alinea) {
  if (alinea) return tekst.split(/\n\s*\n/).map(a => `<p>${esc(a).replace(/\n/g, "<br>")}</p>`).join("");
  return esc(tekst.replace(/\s*\n\s*/g, " "));
}

function metTeksten(html, teksten) {
  if (!teksten || !Object.keys(teksten).length) return html;
  return html.replace(/(<(h[1-6]|p|div|span)\b[^>]*?\sdata-tekst="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g,
    (geheel, open, tag, sleutel, binnen, sluit) => {
      const t = teksten[sleutel];
      if (typeof t !== "string" || !t) return geheel;
      return open + tekstHtml(t, /data-soort="alinea"/.test(open)) + sluit;
    });
}

// Het vak bovenaan de homepagina neemt het formaat van de foto (of het
// filmpje) over, binnen redelijke grenzen.
function heroVerhouding(f) {
  if (!f) return null;
  const v = f.video && f.video.breedte && f.video.hoogte ? f.video : f;
  if (!v.breedte || !v.hoogte) return null;
  return Math.min(2.2, Math.max(0.8, v.breedte / v.hoogte));
}

export default function OntwerpPagina({ pagina, huidig, fotos = null, galerijen = null, teksten = null }) {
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
      <style dangerouslySetInnerHTML={{ __html: LETTERTYPEN_CSS + ONTWERP_CSS + AANVULLING_CSS + FOTOVAK_CSS + TEKST_BEWERK_CSS + (pagina.css || "") }} />
      <Nav huidig={huidig} />
      <FotoProvider bewerkbaar begin={fotos} beginGalerijen={galerijen}>
        <Inhoud html={pagina.html} fotos={fotos} galerijen={galerijen} teksten={teksten} pagina={pagina} />
      </FotoProvider>
      <Voet />
    </>
  );
}

function Inhoud({ html, fotos, galerijen, teksten, pagina }) {
  const ref = useRef(null);
  const [vakken, setVakken] = useState([]);
  const [reeksen, setReeksen] = useState([]);
  const [eigenTeksten, setEigenTeksten] = useState(teksten || {});
  const { plaatsen, bewerk } = useFotos();
  const volledig = useMemo(() => metHero(metFotos(metGalerijen(metTeksten(html, eigenTeksten), fotos, galerijen, pagina), fotos, pagina), fotos),
    [html, fotos, galerijen, pagina, eigenTeksten]);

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

  const actief = useTekstBewerking(ref, volledig, bewerk, setEigenTeksten);

  return (
    <>
      <main className="site" ref={ref} dangerouslySetInnerHTML={{ __html: volledig }} />
      {actief}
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

// De tekst zoals ze getypt is. Niet innerText: dat geeft de tekst zoals ze
// getoond wordt, dus een titel in HOOFDLETTERS (text-transform) zou zo bewaard
// worden. Elke alinea (p, div) en elke <br> wordt een nieuwe regel.
function platteTekst(el) {
  let uit = "";
  const blok = /^(P|DIV|LI|H[1-6]|BLOCKQUOTE)$/;
  (function loop(n) {
    n.childNodes.forEach(c => {
      if (c.nodeType === 3) uit += c.nodeValue;
      else if (c.nodeName === "BR") uit += "\n";
      else if (c.nodeType === 1) {
        const b = blok.test(c.nodeName);
        if (b) uit += "\n";
        loop(c);
        if (b) uit += "\n";
      }
    });
  })(el);
  return uit.replace(/\u00A0/g, " ");
}

// Teksten aanpassen in de bewerkmodus (Robin, dec 2026). In de bewerkmodus
// krijgen alle elementen met data-tekst een gele stippellijn; erin klikken en
// typen, dan "Bewaren". Bewaard wordt gewone tekst (geen opmaak); bij een
// tekst met alinea's wordt elke nieuwe regel een nieuwe alinea.
function useTekstBewerking(ref, volledig, bewerk, setEigenTeksten) {
  const [actief, setActief] = useState(null); // { el, sleutel, alinea, origineel, gewijzigd, bezig, fout, top, left }

  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const els = [...root.querySelectorAll("[data-tekst]")];
    if (!bewerk) {
      els.forEach(el => { el.removeAttribute("contenteditable"); el.classList.remove("bw-tekst"); });
      setActief(null);
      return;
    }
    const plaats = el => {
      const r = el.getBoundingClientRect();
      return { top: r.bottom + window.scrollY + 12, left: r.left + window.scrollX };
    };
    const opruimen = [];
    els.forEach(el => {
      el.setAttribute("contenteditable", "true");
      el.setAttribute("spellcheck", "true");
      el.classList.add("bw-tekst");
      const alinea = el.dataset.soort === "alinea";
      const focus = () => setActief(a => (a && a.el === el ? a : {
        el, sleutel: el.dataset.tekst, alinea, origineel: el.innerHTML, gewijzigd: false, bezig: false, fout: "", ...plaats(el),
      }));
      const invoer = () => setActief(a => (a && a.el === el ? { ...a, gewijzigd: true, fout: "", ...plaats(el) } : a));
      const blur = () => setActief(a => (a && a.el === el && !a.gewijzigd ? null : a));
      const toets = e => {
        if (e.key === "Escape") { e.preventDefault(); el.dispatchEvent(new CustomEvent("bw-annuleer")); }
        else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); el.dispatchEvent(new CustomEvent("bw-bewaar")); }
        else if (e.key === "Enter" && !alinea) e.preventDefault(); // een titel blijft één regel
      };
      // Plakken altijd als gewone tekst, zonder opmaak van elders.
      const plak = e => {
        e.preventDefault();
        const t = (e.clipboardData || window.clipboardData).getData("text/plain");
        document.execCommand("insertText", false, alinea ? t : t.replace(/\s*\n\s*/g, " "));
      };
      el.addEventListener("focus", focus);
      el.addEventListener("input", invoer);
      el.addEventListener("blur", blur);
      el.addEventListener("keydown", toets);
      el.addEventListener("paste", plak);
      opruimen.push(() => {
        el.removeEventListener("focus", focus);
        el.removeEventListener("input", invoer);
        el.removeEventListener("blur", blur);
        el.removeEventListener("keydown", toets);
        el.removeEventListener("paste", plak);
      });
    });
    return () => opruimen.forEach(f => f());
  }, [ref, volledig, bewerk]);

  async function stuur(body) {
    const res = await fetch("/api/admin/teksten", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) throw new Error("Je bent niet (meer) aangemeld als Admin. Meld je opnieuw aan via /backend.");
      throw new Error(data.error || "Bewaren lukte niet. Probeer opnieuw.");
    }
    return data.teksten || {};
  }

  async function bewaar() {
    if (!actief) return;
    const { el, sleutel, alinea } = actief;
    const ruw = platteTekst(el);
    const tekst = alinea
      ? ruw.split(/\n+/).map(r => r.trim()).filter(Boolean).join("\n\n")
      : ruw.replace(/\s+/g, " ").trim();
    setActief(a => ({ ...a, bezig: true, fout: "" }));
    try {
      const nieuw = await stuur({ actie: "zet", sleutel, tekst });
      setEigenTeksten(nieuw);
      el.blur();
      setActief(null);
    } catch (e) {
      setActief(a => (a ? { ...a, bezig: false, fout: e.message } : a));
    }
  }

  function annuleer() {
    if (!actief) return;
    actief.el.innerHTML = actief.origineel;
    actief.el.blur();
    setActief(null);
  }

  async function vorige() {
    if (!actief) return;
    setActief(a => ({ ...a, bezig: true, fout: "" }));
    try {
      const nieuw = await stuur({ actie: "terug", sleutel: actief.sleutel });
      actief.el.blur();
      setActief(null);
      setEigenTeksten(nieuw);
    } catch (e) {
      setActief(a => (a ? { ...a, bezig: false, fout: e.message } : a));
    }
  }

  // Sneltoetsen in de tekst zelf (Esc en Ctrl/Cmd+Enter).
  const bewaarRef = useRef(bewaar);
  const annuleerRef = useRef(annuleer);
  bewaarRef.current = bewaar;
  annuleerRef.current = annuleer;
  useEffect(() => {
    if (!actief) return;
    const el = actief.el;
    const b = () => bewaarRef.current();
    const a = () => annuleerRef.current();
    el.addEventListener("bw-bewaar", b);
    el.addEventListener("bw-annuleer", a);
    return () => { el.removeEventListener("bw-bewaar", b); el.removeEventListener("bw-annuleer", a); };
  }, [actief && actief.el]);

  if (!actief || typeof document === "undefined") return null;
  // Knoppen houden de tekst in focus (anders verdwijnt de balk bij het klikken).
  const houd = e => e.preventDefault();
  return createPortal(
    <div className="bw-tekstbalk" style={{ top: actief.top, left: actief.left }} role="toolbar" aria-label="Tekst bewerken">
      <button type="button" onMouseDown={houd} onClick={bewaar} disabled={actief.bezig} className="bw-tb-hoofd">
        {actief.bezig ? "Bezig…" : "Bewaren"}
      </button>
      <button type="button" onMouseDown={houd} onClick={annuleer} disabled={actief.bezig}>Annuleren</button>
      <button type="button" onMouseDown={houd} onClick={vorige} disabled={actief.bezig}>Vorige versie</button>
      <span className="bw-tb-uitleg">
        {actief.fout || (actief.alinea ? "Enter = nieuwe alinea · Esc = annuleren" : "Esc = annuleren")}
      </span>
    </div>,
    document.body
  );
}

const TEKST_BEWERK_CSS = `
  .site .bw-tekst { outline: 2px dashed #FFC93C; outline-offset: 8px; cursor: text; border-radius: 2px; }
  .site .bw-tekst:hover { outline-color: #ffe08a; }
  .site .bw-tekst:focus { outline-style: solid; background: rgba(255, 201, 60, .06); }
  .bw-tekstbalk { position: absolute; z-index: 1000; display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
    max-width: min(560px, calc(100vw - 24px)); background: #FFC93C; color: #0b0b0d; padding: 6px; border-radius: 6px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, .5); font: 500 13px/1.2 Inter, system-ui, sans-serif; }
  .bw-tekstbalk button { font: inherit; border: 1px solid rgba(11, 11, 13, .35); background: #fff3cc; color: #0b0b0d;
    padding: 7px 12px; border-radius: 4px; cursor: pointer; }
  .bw-tekstbalk button.bw-tb-hoofd { background: #0b0b0d; color: #fff; border-color: #0b0b0d; }
  .bw-tekstbalk button:disabled { opacity: .6; cursor: default; }
  .bw-tekstbalk .bw-tb-uitleg { padding: 0 6px; font-weight: 400; font-size: 12px; }
`;

import Head from "next/head";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BewerkbareFoto, FotoProvider, VrijeGalerij, galerijItems, useFotos, verhouding } from "../Foto";
import { useTeksten } from "./Teksten";
import { metTeksten, metGoogleScore } from "../../lib/website/tekstHtml";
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

// Een fotoreeks waarvan de naam op "-dia" eindigt, toont bezoekers een
// diavoorstelling in plaats van een fotomuur (teambuilding, Robin 22 dec 2026).
const isDia = galerij => /-dia$/.test(galerij);

function metGalerijen(html, fotos, galerijen, pagina) {
  const lijst = zoekGalerijen(html);
  if (!lijst.length) return html;
  let uit = "", pos = 0;
  for (const g of lijst) {
    const items = galerijItems(galerijen || {}, fotos || {}, g.galerij, g.vakken);
    const naam = pagina.kort || "Art Attack Room";
    const dia = isDia(g.galerij);
    const inhoud = !items.length ? ""
      : dia
        // Diavoorstelling: in de html enkel de eerste foto; de rest komt erbij zodra de pagina draait.
        ? `<div class="dia-reeks"><img class="aan" src="${esc(items[0].url)}" alt="${esc(items[0].alt || `${naam} (1)`)}" loading="lazy" decoding="async"></div>`
        : `<div class="vrije-galerij">${items.map((it, i) => figuurHtml(it, it.alt || `${naam} (${i + 1})`)).join("")}</div>`;
    uit += html.slice(pos, g.start) +
      `<div class="galerij-vak${dia ? " dia-vak" : ""}" data-galerij="${esc(g.galerij)}" data-vakken="${esc(g.vakken.join(","))}">` + inhoud;
    pos = g.einde;
  }
  return uit + html.slice(pos);
}

// Verschoven foto's (dec 2026): elementen met data-verplaats="sleutel" krijgen
// hun verschuiving als --dx/--dy mee (in verhouding tot de blokbreedte), al in
// de html, zodat er niets verspringt. De CSS (VERPLAATS_CSS) doet de rest.
function metPlaatsing(html, plaatsingen) {
  if (!plaatsingen || !Object.keys(plaatsingen).length) return html;
  return html.replace(/(<[a-z]+\b[^>]*?\sdata-verplaats="([^"]+)")([^>]*>)/g, (geheel, open, sleutel, rest) => {
    const v = plaatsingen[sleutel];
    if (!v || (!v.dx && !v.dy) || /\sstyle="/.test(open + rest)) return geheel;
    return `${open} style="--dx:${Number(v.dx) || 0};--dy:${Number(v.dy) || 0}"${rest}`;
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

export default function OntwerpPagina({ pagina, huidig, fotos = null, galerijen = null, teksten = null, plaatsingen = null }) {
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
      <style dangerouslySetInnerHTML={{ __html: LETTERTYPEN_CSS + ONTWERP_CSS + AANVULLING_CSS + FOTOVAK_CSS + TEKST_BEWERK_CSS + VERPLAATS_CSS + (pagina.css || "") }} />
      <Nav huidig={huidig} />
      <FotoProvider bewerkbaar begin={fotos} beginGalerijen={galerijen}>
        <Inhoud html={pagina.html} fotos={fotos} galerijen={galerijen} teksten={teksten} plaatsingen={plaatsingen} pagina={pagina} />
      </FotoProvider>
      <Voet />
    </>
  );
}

function Inhoud({ html, fotos, galerijen, teksten, plaatsingen, pagina }) {
  const ref = useRef(null);
  const [vakken, setVakken] = useState([]);
  const [reeksen, setReeksen] = useState([]);
  // Aangepaste teksten: gedeeld met het menu en de voettekst (Teksten.js).
  const { teksten: eigenTeksten, setTeksten: setEigenTeksten } = useTeksten();
  const [eigenPlaatsingen, setEigenPlaatsingen] = useState(plaatsingen || {});
  const { plaatsen, bewerk } = useFotos();
  const volledig = useMemo(() => metHero(metFotos(metGalerijen(metPlaatsing(metGoogleScore(metTeksten(html, eigenTeksten), pagina.google), eigenPlaatsingen),
    fotos, galerijen, pagina), fotos, pagina), fotos),
    [html, fotos, galerijen, pagina, eigenTeksten, eigenPlaatsingen]);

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
      const kies = gekozen => {
        // Nog eens op dezelfde formule klikken sluit de keuzes weer (Robin, 16 dec 2026).
        const open = fk.querySelector(".fk-hoofd.actief");
        const sleutel = open && open.dataset.fk === gekozen ? null : gekozen;
        fk.classList.toggle("niets-open", !sleutel);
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
      // In de bewerkmodus: typen of klikken in een tekst van de kaart mag de
      // kaart niet openen of sluiten, en een spatie moet gewoon een spatie zijn
      // (Robin, 21 dec 2026).
      const inTekst = e => e.target instanceof Element && !!e.target.closest('[contenteditable="true"]');
      const klik = e => {
        if (inTekst(e)) return;
        if (e.target.closest(".foto-knoppen, .foto-bewerk, button, input, a")) return;
        const h = e.target.closest(".fk-hoofd");
        if (h && fk.contains(h)) kies(h.dataset.fk);
      };
      const toets = e => {
        if (inTekst(e)) return;
        const h = e.target.closest(".fk-hoofd");
        if (h && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); kies(h.dataset.fk); }
      };
      fk.addEventListener("click", klik);
      fk.addEventListener("keydown", toets);
      opruimen.push(() => { fk.removeEventListener("click", klik); fk.removeEventListener("keydown", toets); });
    });
    return () => opruimen.forEach(f => f());
  }, [volledig]);

  // Voorstel verfspatten (Robin, 23 dec 2026): bekijken via ?verfspat=1, 2, 3 of 4 (alles samen).
  // Tijdelijk: na de keuze wordt het gewone html en verdwijnt dit blok.
  useEffect(() => {
    const root = ref.current;
    const v = new URLSearchParams(window.location.search).get("verfspat");
    const html = document.documentElement;
    const zetKlassen = lijst => ["1", "2", "3"].forEach(n => html.classList.toggle(`vs-${n}`, lijst.includes(n)));
    if (!root || !/^[1234]$/.test(v || "")) { delete html.dataset.verfspat; zetKlassen([]); return undefined; }
    const P = "/ontwerp/verfspat/spat-";
    const extra = [];
    let plaats = [];
    const maak = (klasse, kleur) => {
      const i = document.createElement("img");
      i.src = `${P}${kleur}.webp`; i.alt = ""; i.decoding = "async";
      i.setAttribute("aria-hidden", "true");
      i.className = `vs ${klasse}`;
      extra.push(i);
      return i;
    };
    // Achter een foto: de spat steekt aan twee kanten uit.
    const zetAchter = () => plaats.forEach(({ img, f, dx, dy, h, r }) => {
      img.style.height = `${f.offsetHeight * h}px`;
      img.style.left = `${f.offsetLeft + f.offsetWidth * dx}px`;
      img.style.top = `${f.offsetTop + f.offsetHeight * dy}px`;
      img.style.transform = `translate(-50%, -50%) rotate(${r}deg)`;
    });
    const bouw = k => {
      extra.splice(0).forEach(e => e.remove());
      root.querySelectorAll(".vs-houder,.vs-sectie,.vs-voor").forEach(e => e.classList.remove("vs-houder", "vs-sectie", "vs-voor"));
      plaats = [];
      html.dataset.verfspat = k;
      const welke = k === "4" ? ["1", "2", "3"] : [k];
      zetKlassen(welke);
      if (welke.includes("1")) {
        root.querySelectorAll(".rule").forEach(r => r.after(maak("vs-lijn", "regenboog-liggend")));
      }
      if (welke.includes("2")) {
        [["header.hero", "koraal", "rechts"], ["#cadeaubon", "flamingo", "links"], ["#teambuilding", "turkoois", "rechts"],
          ["#waar-staan-we-voor", "geel", "links"], ["#contact", "violet", "rechts"]].forEach(([sel, kl, kant]) => {
          // Alles samen: geen randspat in segmenten die al een spat achter hun foto krijgen.
          if (k === "4" && (sel === "#teambuilding" || sel === "#waar-staan-we-voor")) return;
          const sec = root.querySelector(sel);
          if (sec) { sec.classList.add("vs-sectie"); sec.appendChild(maak(`vs-rand vs-${kant}`, kl)); }
        });
      }
      if (welke.includes("3")) {
        [[".hero-art:not(.hero-kopie)", "flamingo", -0.02, 0.5, 1.25, 6],
          ["#teambuilding .galerij-vak", "turkoois", 0.62, 0.5, 3.1, 64],
          [".wv-foto", "geel", 0.45, 0.5, 2.1, -30]].forEach(([sel, kl, dx, dy, h, r]) => {
          const f = root.querySelector(sel);
          if (!f || !f.parentNode) return;
          f.parentNode.classList.add("vs-houder");
          f.classList.add("vs-voor");
          const img = maak("vs-achter", kl);
          f.parentNode.insertBefore(img, f);
          plaats.push({ img, f, dx, dy, h, r });
        });
        zetAchter();
      }
      blok.querySelectorAll("button").forEach(b => b.classList.toggle("aan", b.dataset.vs === k));
      const u = new URL(window.location.href); u.searchParams.set("verfspat", k);
      window.history.replaceState(window.history.state, "", u);
    };
    const NAMEN = { 1: "1 · Lijn", 2: "2 · Rand", 3: "3 · Achter foto", 4: "4 · Alles" };
    const blok = document.createElement("div");
    blok.className = "vs-keuze";
    blok.innerHTML = "<span>Voorstel verfspat</span>" +
      Object.keys(NAMEN).map(k => `<button type="button" data-vs="${k}">${NAMEN[k]}</button>`).join("");
    blok.addEventListener("click", e => { const b = e.target.closest("button"); if (b) bouw(b.dataset.vs); });
    document.body.appendChild(blok);
    bouw(v);
    const opnieuw = () => zetAchter();
    window.addEventListener("resize", opnieuw);
    window.addEventListener("load", opnieuw);
    const t = setTimeout(opnieuw, 1200);
    return () => {
      clearTimeout(t);
      window.removeEventListener("resize", opnieuw);
      window.removeEventListener("load", opnieuw);
      extra.forEach(e => e.remove());
      blok.remove();
      zetKlassen([]);
    };
  }, [volledig]);

  // Voorstel fotostijl van de formulekaarten bekijken via ?fotostijl=a, b of c
  // (tijdelijk, Robin 21 dec 2026).
  useEffect(() => {
    const st = new URLSearchParams(window.location.search).get("fotostijl");
    if (!st || !/^[ad]$/.test(st)) { delete document.documentElement.dataset.fotostijl; return; }
    document.documentElement.dataset.fotostijl = st;
    // Keuzeblokje rechtsboven om tussen de voorstellen te wisselen.
    const NAMEN = { a: "A · Doek", d: "D · Wiel" };
    const blok = document.createElement("div");
    blok.className = "fs-keuze";
    blok.innerHTML = '<span>Voorstel foto\'s</span>' +
      Object.keys(NAMEN).map(k => `<button type="button" data-st="${k}">${NAMEN[k]}</button>`).join("");
    // Voorstel D: de formules als wiel rond het logo (Robin, 21 dec 2026). Het
    // wiel leest naam, zin, kleur en foto van de gewone kaarten (die verborgen
    // blijven) en een klik op een stuk klikt de echte kaart aan, zodat de
    // keuzes eronder openklappen zoals altijd.
    let wiel = null;
    const esc = t => String(t).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
    const regels = (t, max) => {
      const uit = []; let r = "";
      String(t).split(/\s+/).filter(Boolean).forEach(w => {
        if ((r + " " + w).trim().length > max && r) { uit.push(r); r = w; } else r = (r + " " + w).trim();
      });
      if (r) uit.push(r);
      return uit;
    };
    let podiumTerug = null;
    const bouwWiel = () => {
      const fk = document.querySelector("#formules .fk");
      if (!fk) return;
      if (wiel) wiel.remove();
      const kaarten = [...fk.querySelectorAll(".fk-hoofd")];
      const N = kaarten.length, C = 400, RU = 372, RI = 112, GAP = 4.5;
      // Alle stukken blijven even groot; het gekozen stuk wordt als geheel
      // groter en schuift daardoor naar buiten (Robin, 21 dec 2026, via CSS).
      const BREED = 360 / N, SMAL = 360 / N;
      const rad = a => a * Math.PI / 180;
      const pt = (r, a) => [C + r * Math.cos(rad(a)), C + r * Math.sin(rad(a))];
      const wig = (a0, a1) => {
        const [x0, y0] = pt(RU, a0), [x1, y1] = pt(RU, a1), [x2, y2] = pt(RI, a1), [x3, y3] = pt(RI, a0);
        const g = a1 - a0 > 180 ? 1 : 0;
        return `M${x0} ${y0}A${RU} ${RU} 0 ${g} 1 ${x1} ${y1}L${x2} ${y2}A${RI} ${RI} 0 ${g} 0 ${x3} ${y3}Z`;
      };
      const boog = (a0, a1, r) => { const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1); return `M${x0} ${y0}A${r} ${r} 0 ${a1 - a0 > 180 ? 1 : 0} 1 ${x1} ${y1}`; };
      let defs = "", delen = "";
      kaarten.forEach((k, i) => {
        const kl = getComputedStyle(k).getPropertyValue("--kl").trim() || "#FF3D8B";
        const img = k.querySelector("img.vak-foto");
        const src = img ? (img.currentSrc || img.getAttribute("src") || "") : "";
        const naam = (k.querySelector(".fk-naam") || {}).textContent || "";
        const sub = (k.querySelector(".fk-sub") || {}).textContent || "";
        const nr = regels(naam.toUpperCase(), 13), sr = regels(sub, 24).slice(0, 3);
        const hoogte = nr.length * 24 + 8 + sr.length * 18;
        let y = -hoogte / 2 + 18;
        let tekst = nr.map(r => { const t = `<text class="wd-naam" data-off="${y}">${esc(r)}</text>`; y += 24; return t; }).join("");
        y += 6;
        tekst += sr.map(r => { const t = `<text class="wd-sub" data-off="${y}">${esc(r)}</text>`; y += 18; return t; }).join("");
        defs += `<clipPath id="wk${i}"><path class="wd-clip"/></clipPath>`;
        delen += `<g class="wd" data-fk="${esc(k.dataset.fk)}" style="--kl:${esc(kl)}" tabindex="0" role="button" aria-label="${esc(naam)}">` +
          `<g clip-path="url(#wk${i})"><rect x="0" y="0" width="800" height="800" fill="#141417"/>` +
          (src ? `<image class="wd-img" href="${esc(src)}" preserveAspectRatio="xMidYMid slice"/>` : "") +
          `<path class="wd-sluier"/></g><path class="wd-rand"/><path class="wd-boog"/><g class="wd-tekst">${tekst}</g></g>`;
      });
      const kern = `<defs>${defs}<linearGradient id="wk-regenboog" x1="0" y1="0" x2="1" y2="1">` +
        `<stop offset="0" stop-color="#FF4526"/><stop offset=".25" stop-color="#FF3D8B"/><stop offset=".5" stop-color="#9B5DE5"/>` +
        `<stop offset=".75" stop-color="#17C3B2"/><stop offset="1" stop-color="#FFC93C"/></linearGradient></defs>` +
        delen +
        `<circle class="wk-hart" cx="${C}" cy="${C}" r="${RI - 10}"/>` +
        `<image href="/images/logo-rond.png" x="${C - RI + 14}" y="${C - RI + 14}" width="${2 * (RI - 14)}" height="${2 * (RI - 14)}"/>` +
        `<circle class="wk-ring" cx="${C}" cy="${C}" r="${RI - 10}" stroke="url(#wk-regenboog)"/>`;
      // Podium: het wiel links, de keuzes schuiven er rechts uit.
      const podium = document.createElement("div");
      podium.className = "wk-podium";
      wiel = document.createElement("div");
      wiel.className = "fk-wiel";
      wiel.innerHTML = `<svg viewBox="-40 -40 880 880" role="group" aria-label="Formules">${kern}</svg>` +
        `<p class="wk-hint">Klik op een workshop om je keuzes te zien</p>`;
      const ouder = fk.parentNode, volgende = fk.nextSibling;
      ouder.insertBefore(podium, fk);
      podium.append(wiel, fk);
      podiumTerug = () => { ouder.insertBefore(fk, volgende); podium.remove(); };

      const stukken = [...wiel.querySelectorAll(".wd")].map((g, i) => ({
        g, clip: wiel.querySelector(`#wk${i} .wd-clip`), sluier: g.querySelector(".wd-sluier"), rand: g.querySelector(".wd-rand"),
        boog: g.querySelector(".wd-boog"), img: g.querySelector(".wd-img"), teksten: [...g.querySelectorAll("text")],
      }));
      // Indeling: welk stuk waar staat (midden en breedte in graden).
      const gelijk = () => stukken.map((_, i) => ({ mid: -90 + i * 360 / N, w: 360 / N }));
      const gekozen = s => {
        const uit = [];
        uit[s] = { mid: 0, w: BREED };
        for (let j = 1; j < N; j++) uit[(s + j) % N] = { mid: BREED / 2 + (j - 1) * SMAL + SMAL / 2, w: SMAL };
        return uit;
      };
      let draai = 0;
      const teken = lay => {
        stukken.forEach((st, i) => {
          const mid = lay[i].mid + draai, w = lay[i].w;
          const a0 = mid - w / 2 + GAP / 2, a1 = mid + w / 2 - GAP / 2, d = wig(a0, a1);
          st.clip.setAttribute("d", d); st.sluier.setAttribute("d", d); st.rand.setAttribute("d", d);
          st.boog.setAttribute("d", boog(a0 + 1.5, a1 - 1.5, RU + 18));
          const rc = (RU + RI) / 2 + 20, [cx, cy] = pt(rc, mid);
          if (st.img) {
            // De foto vult precies het kader rond het vak, zodat er zo weinig mogelijk wegvalt.
            const ps = [];
            for (let t = 0; t <= 16; t++) { const a = a0 + (a1 - a0) * t / 16; ps.push(pt(RU, a), pt(RI, a)); }
            const xs = ps.map(q => q[0]), ys = ps.map(q => q[1]);
            const bx = Math.min(...xs), by = Math.min(...ys);
            st.img.setAttribute("x", bx); st.img.setAttribute("y", by);
            st.img.setAttribute("width", Math.max(...xs) - bx); st.img.setAttribute("height", Math.max(...ys) - by);
          }
          st.teksten.forEach(t => { t.setAttribute("x", cx); t.setAttribute("y", cy + Number(t.dataset.off)); });
        });
      };
      let nu = gelijk(), anim = 0;
      teken(nu);
      const naar = doel => {
        cancelAnimationFrame(anim);
        const van = nu.map(x => ({ ...x }));
        // Langs de kortste weg draaien.
        const doelU = doel.map((d, i) => { let m = d.mid; while (m - van[i].mid > 180) m -= 360; while (m - van[i].mid < -180) m += 360; return { mid: m, w: d.w }; });
        if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) { nu = doelU; teken(nu); return; }
        const t0 = performance.now(), duur = 750;
        const stap = t => {
          const p = Math.min((t - t0) / duur, 1), e = 1 - Math.pow(1 - p, 3);
          nu = van.map((v, i) => ({ mid: v.mid + (doelU[i].mid - v.mid) * e, w: v.w + (doelU[i].w - v.w) * e }));
          teken(nu);
          if (p < 1) anim = requestAnimationFrame(stap);
        };
        anim = requestAnimationFrame(stap);
      };
      const sync = () => {
        const actief = fk.querySelector(".fk-hoofd.actief");
        podium.classList.toggle("iets", !!actief);
        wiel.classList.toggle("iets", !!actief);
        let s = -1;
        stukken.forEach((st, i) => { const aan = !!actief && st.g.dataset.fk === actief.dataset.fk; st.g.classList.toggle("actief", aan); if (aan) s = i; });
        // Het gekozen stuk bovenaan tekenen, zodat zijn rand over de buren valt.
        if (s >= 0) stukken[s].g.parentNode.insertBefore(stukken[s].g, wiel.querySelector(".wk-hart"));
        // Niets gekozen: het wiel blijft staan waar het staat (start op Art Attack).
        if (s >= 0) naar(gekozen(s));
        wiel.querySelector(".wk-hint").textContent = actief
          ? `${(actief.querySelector(".fk-naam") || {}).textContent}: je keuzes staan hiernaast`
          : "Klik op een workshop om je keuzes te zien";
      };
      const kies = g => {
        const k = fk.querySelector(`.fk-hoofd[data-fk="${g.dataset.fk}"]`);
        if (k) k.dispatchEvent(new MouseEvent("click", { bubbles: true }));
        sync();
      };
      wiel.addEventListener("click", e => { const g = e.target.closest(".wd"); if (g) kies(g); });
      wiel.addEventListener("keydown", e => {
        const g = e.target.closest(".wd");
        if (g && (e.key === "Enter" || e.key === " ")) { e.preventDefault(); kies(g); }
      });
      // Het wiel start altijd met Art Attack rechts. Scrol je ernaartoe, dan
      // schuift het wiel van het midden naar links en gaat Art Attack open
      // (Robin, 21 dec 2026). Dat gebeurt één keer.
      const iAA = Math.max(0, stukken.findIndex(st => st.g.dataset.fk === "art-attack"));
      nu = gekozen(iAA);
      teken(nu);
      sync();
      if ("IntersectionObserver" in window) {
        const io = new IntersectionObserver(items => {
          if (!items.some(it => it.intersectionRatio >= 0.6)) return;
          io.disconnect();
          if (fk.querySelector(".fk-hoofd.actief")) return;
          const kaart = fk.querySelector('.fk-hoofd[data-fk="art-attack"]');
          if (kaart) kaart.dispatchEvent(new MouseEvent("click", { bubbles: true }));
          sync();
        }, { threshold: [0, 0.3, 0.6, 1] });
        io.observe(wiel.querySelector("svg"));
      }
    };
    const wielWeg = () => { if (wiel) { wiel.remove(); wiel = null; } if (podiumTerug) { podiumTerug(); podiumTerug = null; } };
    const zet = k => {
      document.documentElement.dataset.fotostijl = k;
      if (k === "d") setTimeout(() => { wielWeg(); bouwWiel(); }, 60); else wielWeg();
      blok.querySelectorAll("button").forEach(b => b.classList.toggle("aan", b.dataset.st === k));
      const u = new URL(window.location.href); u.searchParams.set("fotostijl", k);
      window.history.replaceState(window.history.state, "", u);
    };
    blok.addEventListener("click", e => { const b = e.target.closest("button"); if (b) zet(b.dataset.st); });
    const stijl = document.createElement("style");
    stijl.textContent = `.fs-keuze{position:fixed;top:96px;right:16px;z-index:2000;display:flex;gap:6px;align-items:center;
      background:#FFC93C;color:#0b0b0d;padding:6px;border-radius:8px;box-shadow:0 10px 30px rgba(0,0,0,.5);
      font:500 13px/1 Inter,system-ui,sans-serif}.fs-keuze span{padding:0 6px}
      .fs-keuze button{font:inherit;border:1px solid rgba(11,11,13,.35);background:#fff3cc;color:#0b0b0d;padding:8px 12px;border-radius:5px;cursor:pointer}
      .fs-keuze button.aan{background:#0b0b0d;color:#fff;border-color:#0b0b0d}`;
    document.body.append(stijl, blok);
    zet(st);
    return () => { blok.remove(); stijl.remove(); wielWeg(); };
  }, []);

  // Cadeaubon: bedrag kiezen op de regenbooglijn. Het bolletje en de gloed
  // nemen de kleur aan van de plek op de lijn (Robin, 16 dec 2026).
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    const KLEUREN = [[255, 69, 38], [255, 61, 139], [155, 93, 229], [61, 123, 255], [23, 195, 178], [255, 201, 60]];
    const kleurOp = p => {
      const x = Math.min(Math.max(p, 0), 1) * (KLEUREN.length - 1);
      const i = Math.min(Math.floor(x), KLEUREN.length - 2), f = x - i;
      const c = KLEUREN[i].map((v, k) => Math.round(v + (KLEUREN[i + 1][k] - v) * f));
      return `rgb(${c[0]},${c[1]},${c[2]})`;
    };
    const opruimen = [];
    root.querySelectorAll(".bon-schuif").forEach(bs => {
      const inp = bs.querySelector('input[type="range"]');
      const bedragen = (bs.dataset.bedragen || "").split(",").map(Number).filter(Boolean);
      if (!inp || !bedragen.length) return;
      const getal = bs.querySelector(".bs-getal");
      const knop = bs.querySelector(".bs-knop"), knopTekst = bs.querySelector(".bs-knop .bs-knoptekst");
      const lijn = bs.querySelector(".bs-lijn");
      let vorige = Math.round(Number(inp.value));
      const zet = () => {
        const i = Math.round(Number(inp.value));
        // De flamingo kijkt in de richting waarin je schuift.
        if (lijn && i !== vorige) lijn.classList.toggle("rechts", i > vorige);
        vorige = i;
        const v = bedragen[i] || bedragen[0];
        const p = bedragen.length > 1 ? i / (bedragen.length - 1) : 0;
        bs.style.setProperty("--p", String(p));
        bs.style.setProperty("--kl", kleurOp(p));
        if (getal) getal.textContent = String(v);
        if (knop) knop.setAttribute("href", `/cadeaubon?bedrag=${v}`);
        if (knopTekst) knopTekst.textContent = `Bestel een bon van €${v}`;
        inp.setAttribute("aria-valuetext", `€${v}`);
      };
      inp.addEventListener("input", zet);
      zet();
      opruimen.push(() => inp.removeEventListener("input", zet));
      // De flamingo zelf vastpakken en slepen (Robin, 16 dec 2026). Waar je hem
      // vastneemt blijft onder je vinger, zodat hij niet verspringt.
      const fl = bs.querySelector(".bs-flamingo");
      if (fl && lijn) {
        let greep = 0;
        const plek = () => {
          const r = lijn.getBoundingClientRect();
          const p = bedragen.length > 1 ? Number(inp.value) / (bedragen.length - 1) : 0;
          return { r, x: r.left + 14 + p * (r.width - 28) };
        };
        const naar = clientX => {
          const { r } = plek();
          const p = Math.min(Math.max((clientX - greep - r.left - 14) / Math.max(r.width - 28, 1), 0), 1);
          const nieuw = String(Math.round(p * (bedragen.length - 1)));
          if (nieuw !== inp.value) { inp.value = nieuw; zet(); }
        };
        const neer = e => {
          if (e.button !== undefined && e.button !== 0) return;
          e.preventDefault();
          greep = e.clientX - plek().x;
          try { fl.setPointerCapture(e.pointerId); } catch (_) { /* oude browser */ }
          lijn.classList.add("sleept");
          inp.focus({ preventScroll: true });
        };
        const beweeg = e => { if (lijn.classList.contains("sleept")) naar(e.clientX); };
        const los = e => {
          lijn.classList.remove("sleept");
          try { fl.releasePointerCapture(e.pointerId); } catch (_) { /* al los */ }
        };
        fl.addEventListener("pointerdown", neer);
        fl.addEventListener("pointermove", beweeg);
        fl.addEventListener("pointerup", los);
        fl.addEventListener("pointercancel", los);
        opruimen.push(() => {
          fl.removeEventListener("pointerdown", neer); fl.removeEventListener("pointermove", beweeg);
          fl.removeEventListener("pointerup", los); fl.removeEventListener("pointercancel", los);
        });
      }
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
  const verplaatsen = useVerplaatsen(ref, volledig, bewerk, setEigenPlaatsingen);

  return (
    <>
      <main className="site" ref={ref} dangerouslySetInnerHTML={{ __html: volledig }} />
      {actief}
      {verplaatsen}
      {vakken.map(v => createPortal(
        <BewerkbareFoto plaats={v.plaats} label={v.label} standaard={{ alt: v.alt }} className="vak-foto" />,
        v.el, v.plaats
      ))}
      {reeksen.map(g => createPortal(
        <VrijeGalerij galerij={g.galerij} vakken={g.vakken} standaardAlt={pagina.kort || "Art Attack Room"} dia={isDia(g.galerij)} />,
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
  .site section.team:has(.galerij-vak:empty) { display: block; }
  /* Diavoorstelling (teambuilding): om de 3 seconden de volgende foto, pijlen en bolletjes om zelf te kiezen. */
  .site .dia-vak { display: block; }
  .site .dia-reeks { position: relative; aspect-ratio: 16 / 9; border-radius: 4px; overflow: hidden; background: #101014; }
  .site .dia-reeks img { position: absolute; inset: 0; width: 100%; height: 100%; object-fit: cover; opacity: 0; transition: opacity .8s ease; }
  .site .dia-reeks img.aan { opacity: 1; }
  .site .dia-pijl { position: absolute; top: 50%; z-index: 2; width: 44px; height: 44px; margin-top: -22px; padding: 0; border: 0; border-radius: 50%;
    display: grid; place-items: center; background: rgba(0,0,0,.5); color: #F0EAD6; cursor: pointer; opacity: 0; transition: opacity .25s, background .2s; }
  .site .dia-pijl svg { width: 20px; height: 20px; }
  .site .dia-pijl.vorige { left: 12px; } .site .dia-pijl.volgende { right: 12px; }
  .site .dia-reeks:hover .dia-pijl, .site .dia-pijl:focus-visible { opacity: 1; }
  .site .dia-pijl:hover { background: rgba(0,0,0,.75); }
  .site .dia-pijl:focus-visible, .site .dia-bolletjes button:focus-visible { outline: 2px solid #F0EAD6; outline-offset: 2px; }
  @media (hover: none) { .site .dia-pijl { opacity: .85; } }
  .site .dia-bolletjes { position: absolute; right: 14px; bottom: 12px; z-index: 2; display: flex; align-items: center; gap: 8px;
    padding: 7px 10px; border-radius: 999px; background: rgba(0,0,0,.4); }
  .site .dia-bolletjes button { position: relative; width: 8px; height: 8px; padding: 0; border: 0; border-radius: 999px;
    background: rgba(240,234,214,.5); cursor: pointer; transition: width .3s, background .3s; }
  .site .dia-bolletjes button::after { content: ""; position: absolute; inset: -8px -4px; }
  .site .dia-bolletjes button.aan { width: 22px; background: #F0EAD6; }
  @media (prefers-reduced-motion: reduce) { .site .dia-reeks img, .site .dia-bolletjes button { transition: none; } }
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
// krijgen alle teksten met data-tekst een gele stippellijn, op de pagina én in
// het menu en de voettekst; erin klikken en typen, dan "Bewaren".
//   - data-soort="alinea": gewone tekst, Enter = nieuwe alinea
//   - data-soort="regel":  gewone tekst op één regel
//   - anders: de tekst met de opmaak die erin stond (vet, links...), Enter =
//     nieuwe regel; opgekuist door lib/website/veiligeHtml.js
// Links en uitklapvragen reageren in de bewerkmodus niet op een klik in de
// tekst (anders kom je op een andere pagina of klapt de vraag dicht); alle
// vragen staan dan open, zodat ook de antwoorden aan te passen zijn.
export function useTekstBewerking(ref, volledig, bewerk, setEigenTeksten) {
  const [actief, setActief] = useState(null); // { el, sleutel, soort, origineel, gewijzigd, bezig, fout, top, left }

  useEffect(() => {
    const els = [...document.querySelectorAll("[data-tekst]")];
    if (!bewerk) {
      els.forEach(el => { el.removeAttribute("contenteditable"); el.classList.remove("bw-tekst"); });
      setActief(null);
      return;
    }
    if (ref.current) ref.current.querySelectorAll("details").forEach(d => { d.open = true; });
    const plaats = el => {
      const r = el.getBoundingClientRect();
      return { top: r.bottom + window.scrollY + 12, left: Math.max(8, Math.min(r.left, window.innerWidth - 360)) + window.scrollX };
    };
    // Een klik in een tekst mag geen link volgen en geen vraag dichtklappen.
    const klik = e => {
      const t = e.target instanceof Element ? e.target : null;
      if (t && t.closest('[contenteditable="true"]') && (t.closest("a") || t.closest("summary") || t.closest("button"))) {
        e.preventDefault();
      }
    };
    document.addEventListener("click", klik, true);
    const opruimen = [() => document.removeEventListener("click", klik, true)];
    els.forEach(el => {
      el.setAttribute("contenteditable", "true");
      el.setAttribute("spellcheck", "true");
      el.classList.add("bw-tekst");
      const soort = el.dataset.soort === "alinea" ? "alinea" : el.dataset.soort === "regel" ? "regel" : "html";
      const focus = () => setActief(a => (a && a.el === el ? a : {
        el, sleutel: el.dataset.tekst, soort, origineel: el.innerHTML, gewijzigd: false, bezig: false, fout: "", ...plaats(el),
      }));
      const invoer = () => setActief(a => (a && a.el === el ? { ...a, gewijzigd: true, fout: "", ...plaats(el) } : a));
      const blur = () => setActief(a => (a && a.el === el && !a.gewijzigd ? null : a));
      const toets = e => {
        if (e.key === "Escape") { e.preventDefault(); el.dispatchEvent(new CustomEvent("bw-annuleer")); }
        else if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) { e.preventDefault(); el.dispatchEvent(new CustomEvent("bw-bewaar")); }
        else if (e.key === "Enter" && soort === "regel") e.preventDefault(); // een titel blijft één regel
        else if (e.key === "Enter" && soort === "html") {
          // Een gewone regelovergang, geen nieuw blok (dat hoort niet in een knop of titel).
          e.preventDefault();
          document.execCommand("insertLineBreak");
        } else if (e.key === " " && el.closest("summary, button")) {
          // Een spatie in een vraag of knop klapt die anders open of dicht.
          e.preventDefault();
          document.execCommand("insertText", false, " ");
        }
      };
      // Plakken altijd als gewone tekst, zonder opmaak van elders.
      const plak = e => {
        e.preventDefault();
        const t = (e.clipboardData || window.clipboardData).getData("text/plain");
        document.execCommand("insertText", false, soort === "alinea" ? t : t.replace(/\s*\n\s*/g, " "));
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
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, pad: window.location.pathname }),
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
    const { el, sleutel, soort } = actief;
    let body;
    if (soort === "html") {
      body = { actie: "zet", sleutel, html: el.innerHTML };
    } else {
      const ruw = platteTekst(el);
      const tekst = soort === "alinea"
        ? ruw.split(/\n+/).map(r => r.trim()).filter(Boolean).join("\n\n")
        : ruw.replace(/\s+/g, " ").trim();
      body = { actie: "zet", sleutel, tekst };
    }
    setActief(a => ({ ...a, bezig: true, fout: "" }));
    try {
      const nieuw = await stuur(body);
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
      // Tekst in het menu of de voettekst: React zet de nieuwe tekst pas terug
      // als hij verandert, dus eerst de oorspronkelijke weer in het element.
      actief.el.innerHTML = actief.origineel;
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
  const uitleg = actief.soort === "alinea" ? "Enter = nieuwe alinea · Esc = annuleren"
    : actief.soort === "html" ? "Enter = nieuwe regel · Esc = annuleren" : "Esc = annuleren";
  return createPortal(
    <div className="bw-tekstbalk" style={{ top: actief.top, left: actief.left }} role="toolbar" aria-label="Tekst bewerken">
      <button type="button" onMouseDown={houd} onClick={bewaar} disabled={actief.bezig} className="bw-tb-hoofd">
        {actief.bezig ? "Bezig…" : "Bewaren"}
      </button>
      <button type="button" onMouseDown={houd} onClick={annuleer} disabled={actief.bezig}>Annuleren</button>
      <button type="button" onMouseDown={houd} onClick={vorige} disabled={actief.bezig}>Vorige versie</button>
      <span className="bw-tb-uitleg">{actief.fout || uitleg}</span>
    </div>,
    document.body
  );
}

export const TEKST_BEWERK_CSS = `
  .bw-tekst { outline: 2px dashed #FFC93C; outline-offset: 6px; cursor: text; border-radius: 2px; }
  .bw-tekst:hover { outline-color: #ffe08a; }
  .bw-tekst:focus { outline-style: solid; background: rgba(255, 201, 60, .06); }
  .bw-tekst .bw-tekst { outline: none; }
  .bw-tekstbalk { position: absolute; z-index: 1000; display: flex; flex-wrap: wrap; align-items: center; gap: 6px;
    max-width: min(560px, calc(100vw - 24px)); background: #FFC93C; color: #0b0b0d; padding: 6px; border-radius: 6px;
    box-shadow: 0 10px 30px rgba(0, 0, 0, .5); font: 500 13px/1.2 Inter, system-ui, sans-serif; }
  .bw-tekstbalk button { font: inherit; border: 1px solid rgba(11, 11, 13, .35); background: #fff3cc; color: #0b0b0d;
    padding: 7px 12px; border-radius: 4px; cursor: pointer; }
  .bw-tekstbalk button.bw-tb-hoofd { background: #0b0b0d; color: #fff; border-color: #0b0b0d; }
  .bw-tekstbalk button:disabled { opacity: .6; cursor: default; }
  .bw-tekstbalk .bw-tb-uitleg { padding: 0 6px; font-weight: 400; font-size: 12px; }
`;

// Foto's vrij verschuiven in de bewerkmodus (Robin, dec 2026). Bij een element
// met data-verplaats staat in de bewerkmodus de knop "Verplaatsen"; daarna sleep
// je de foto waar je wil. Hulplijnen tonen wanneer de foto gelijk staat met de
// titel, de tekst, het midden of haar standaardplek, en de foto klikt er even
// vast. Bewaard in verhouding tot de breedte van het blok (zie metPlaatsing).
// Enkel op een computerscherm: op een gsm blijft alles op de standaardplek.
const GSM_GRENS = 820;
const KLIK = 8; // px: zo dicht bij een hulplijn klikt de foto vast

function useVerplaatsen(ref, volledig, bewerk, setEigenPlaatsingen) {
  const [els, setEls] = useState([]);
  const [breed, setBreed] = useState(true);
  const [bezig, setBezig] = useState(null); // { el, sleutel, dx0, dy0, dx, dy, lijnen, bewaren, fout }
  const sleep = useRef(null);

  useEffect(() => {
    const kijk = () => setBreed(window.innerWidth > GSM_GRENS);
    kijk();
    window.addEventListener("resize", kijk);
    return () => window.removeEventListener("resize", kijk);
  }, []);

  useEffect(() => {
    const root = ref.current;
    setEls(root && bewerk ? [...root.querySelectorAll("[data-verplaats]")] : []);
    if (!bewerk) setBezig(null);
  }, [ref, volledig, bewerk]);

  const waarde = (el, v) => Number(getComputedStyle(el).getPropertyValue(v)) || 0;
  const zet = (el, dx, dy) => { el.style.setProperty("--dx", String(dx)); el.style.setProperty("--dy", String(dy)); };

  function start(el) {
    setBezig({ el, sleutel: el.dataset.verplaats, dx0: waarde(el, "--dx"), dy0: waarde(el, "--dy"),
      dx: waarde(el, "--dx"), dy: waarde(el, "--dy"), lijnen: [], bewaren: false, fout: "" });
  }

  function omlaag(e) {
    if (!bezig) return;
    e.preventDefault();
    const el = bezig.el;
    const blok = el.parentElement;
    const sectie = el.closest("section") || blok;
    // 100cqw in de CSS = de binnenbreedte van het blok (zonder zijmarges).
    const cs = getComputedStyle(blok);
    const b = (blok.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) || 1;
    const r = el.getBoundingClientRect();
    // De foto zoals ze zonder verschuiving zou staan (in px, op de pagina).
    const basis = { left: r.left - bezig.dx * b, top: r.top - bezig.dy * b, w: r.width, h: r.height };
    // Waar de foto mee kan uitlijnen: de andere delen van het blok (tekst), de
    // titel daarin, het blok zelf, en de standaardplek.
    const andere = [...blok.children].filter(c => c !== el).map(c => c.getBoundingClientRect());
    const kop = blok.querySelector("h1, h2, h3");
    const kb = blok.getBoundingClientRect();
    const sr = sectie.getBoundingClientRect();
    const ys = [basis.top, basis.top + basis.h / 2, basis.top + basis.h, kb.top + kb.height / 2];
    andere.forEach(a => ys.push(a.top, a.top + a.height / 2, a.bottom));
    if (kop) ys.push(kop.getBoundingClientRect().top);
    const xs = [basis.left, basis.left + basis.w, basis.left + basis.w / 2, kb.left, kb.left + kb.width / 2, kb.right];
    andere.forEach(a => xs.push(a.left));
    sleep.current = { x0: e.clientX, y0: e.clientY, dx0: bezig.dx, dy0: bezig.dy, b, basis, ys, xs, sr, kb };
    e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
  }

  function beweeg(e) {
    const s = sleep.current;
    if (!s || !bezig) return;
    let dxPx = s.dx0 * s.b + (e.clientX - s.x0);
    let dyPx = s.dy0 * s.b + (e.clientY - s.y0);
    // Binnen het segment blijven (met wat marge) en niet buiten het scherm.
    const marge = 16;
    dxPx = Math.min(window.innerWidth - marge - s.basis.left - s.basis.w, Math.max(marge - s.basis.left, dxPx));
    dyPx = Math.min(s.sr.bottom - marge - s.basis.top - s.basis.h, Math.max(s.sr.top + marge - s.basis.top, dyPx));
    // Vastklikken op de dichtste hulplijn, horizontaal en verticaal apart.
    const lijnen = [];
    let besteY = null;
    for (const rand of [0, s.basis.h / 2, s.basis.h]) {
      for (const y of s.ys) {
        const d = y - (s.basis.top + dyPx + rand);
        if (Math.abs(d) <= KLIK && (!besteY || Math.abs(d) < Math.abs(besteY.d))) besteY = { d, y };
      }
    }
    if (besteY) { dyPx += besteY.d; lijnen.push({ soort: "h", pos: besteY.y, van: s.sr.left, lengte: s.sr.width }); }
    let besteX = null;
    for (const rand of [0, s.basis.w / 2, s.basis.w]) {
      for (const x of s.xs) {
        const d = x - (s.basis.left + dxPx + rand);
        if (Math.abs(d) <= KLIK && (!besteX || Math.abs(d) < Math.abs(besteX.d))) besteX = { d, x };
      }
    }
    if (besteX) { dxPx += besteX.d; lijnen.push({ soort: "v", pos: besteX.x, van: s.sr.top, lengte: s.sr.height }); }
    const dx = Math.round((dxPx / s.b) * 10000) / 10000;
    const dy = Math.round((dyPx / s.b) * 10000) / 10000;
    zet(bezig.el, dx, dy);
    setBezig(v => (v ? { ...v, dx, dy, lijnen, fout: "" } : v));
  }

  function los() {
    sleep.current = null;
    setBezig(v => (v ? { ...v, lijnen: [] } : v));
  }

  async function stuur(body) {
    const res = await fetch("/api/admin/plaatsing", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 401 || res.status === 403) throw new Error("Je bent niet (meer) aangemeld als Admin. Meld je opnieuw aan via /backend.");
      throw new Error(data.error || "Bewaren lukte niet. Probeer opnieuw.");
    }
    return data.plaatsingen || {};
  }

  async function bewaar(standaard) {
    if (!bezig) return;
    setBezig(v => ({ ...v, bewaren: true, fout: "" }));
    try {
      const nieuw = await stuur(standaard ? { actie: "wis", sleutel: bezig.sleutel }
        : { actie: "zet", sleutel: bezig.sleutel, dx: bezig.dx, dy: bezig.dy });
      if (standaard) zet(bezig.el, 0, 0);
      setBezig(null);
      setEigenPlaatsingen(nieuw);
    } catch (e) {
      setBezig(v => (v ? { ...v, bewaren: false, fout: e.message } : v));
    }
  }

  function annuleer() {
    if (!bezig) return;
    zet(bezig.el, bezig.dx0, bezig.dy0);
    setBezig(null);
  }

  if (!bewerk || !breed || typeof document === "undefined") return null;
  return (
    <>
      {els.map(el => (bezig && bezig.el === el ? createPortal(
        <div className="bw-verplaats-laag" onPointerDown={omlaag} onPointerMove={beweeg} onPointerUp={los} onPointerCancel={los}>
          <span>Sleep de foto · hulplijnen helpen uitlijnen</span>
        </div>, el, "laag-" + el.dataset.verplaats
      ) : !bezig ? createPortal(
        <button type="button" className="bw-verplaats-knop" onClick={() => start(el)}>✥ Verplaatsen</button>,
        el, "knop-" + el.dataset.verplaats
      ) : null))}
      {bezig && createPortal(
        <>
          {bezig.lijnen.map((l, i) => (
            <div key={i} className={`bw-hulplijn bw-hulplijn-${l.soort}`}
              style={l.soort === "h"
                ? { top: l.pos + window.scrollY, left: l.van + window.scrollX, width: l.lengte }
                : { left: l.pos + window.scrollX, top: l.van + window.scrollY, height: l.lengte }} />
          ))}
          <div className="bw-tekstbalk bw-verplaats-balk" role="toolbar" aria-label="Foto verplaatsen"
            style={{ top: bezig.el.getBoundingClientRect().bottom + window.scrollY + 12, left: bezig.el.getBoundingClientRect().left + window.scrollX }}>
            <button type="button" className="bw-tb-hoofd" onClick={() => bewaar(false)} disabled={bezig.bewaren}>
              {bezig.bewaren ? "Bezig…" : "Bewaren"}
            </button>
            <button type="button" onClick={annuleer} disabled={bezig.bewaren}>Annuleren</button>
            <button type="button" onClick={() => bewaar(true)} disabled={bezig.bewaren}>Standaardplek</button>
            <span className="bw-tb-uitleg">{bezig.fout || "Enkel op computer; op gsm blijft de foto op haar plek"}</span>
          </div>
        </>,
        document.body
      )}
    </>
  );
}

const VERPLAATS_CSS = `
  .site .waarvoor .wv-in { container-type: inline-size; }
  @media (min-width: ${GSM_GRENS + 1}px) {
    .site [data-verplaats] { transform: translate(calc(var(--dx, 0) * 100cqw), calc(var(--dy, 0) * 100cqw)); }
  }
  .site [data-verplaats] .bw-verplaats-knop { position: absolute; right: 10px; bottom: 10px; z-index: 30;
    font: 600 12px/1 Inter, system-ui, sans-serif; letter-spacing: .04em; text-transform: uppercase;
    background: #FFC93C; color: #0b0b0d; border: 0; padding: 8px 11px; border-radius: 3px; cursor: pointer; }
  .site [data-verplaats] .bw-verplaats-laag { position: absolute; inset: 0; z-index: 30; cursor: move; touch-action: none;
    outline: 3px solid #FFC93C; outline-offset: -3px; background: rgba(255, 201, 60, .12);
    display: flex; align-items: flex-start; justify-content: center; }
  .site [data-verplaats] .bw-verplaats-laag span { margin-top: 10px; background: #FFC93C; color: #0b0b0d;
    font: 600 12px/1.2 Inter, system-ui, sans-serif; padding: 6px 10px; border-radius: 3px; pointer-events: none; }
  .bw-hulplijn { position: absolute; z-index: 999; pointer-events: none; background: #FF3D8B; }
  .bw-hulplijn-h { height: 1px; box-shadow: 0 0 0 .5px rgba(255, 61, 139, .5); }
  .bw-hulplijn-v { width: 1px; box-shadow: 0 0 0 .5px rgba(255, 61, 139, .5); }
`;

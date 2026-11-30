import Head from "next/head";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BewerkbareFoto, FotoProvider } from "../Foto";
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
        `style="object-position:${(f.focusX * 100).toFixed(1)}% ${(f.focusY * 100).toFixed(1)}%">`;
    });
}

export default function OntwerpPagina({ pagina, huidig, fotos = null }) {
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
      <FotoProvider bewerkbaar begin={fotos}>
        <Inhoud html={pagina.html} fotos={fotos} pagina={pagina} />
      </FotoProvider>
      <Voet />
    </>
  );
}

function Inhoud({ html, fotos, pagina }) {
  const ref = useRef(null);
  const [vakken, setVakken] = useState([]);
  const volledig = useMemo(() => metFotos(html, fotos, pagina), [html, fotos, pagina]);

  // Vóór het scherm tekent: de vaste foto's uit de html weghalen en meteen de
  // bewerkbare foto's ervoor in de plaats zetten (FotoProvider kent ze al via
  // `begin`), zodat er niets knippert.
  useIsoLayoutEffect(() => {
    if (!ref.current) return;
    ref.current.querySelectorAll("img.ssr").forEach(img => img.remove());
    setVakken([...ref.current.querySelectorAll("[data-foto]")].map(el => ({
      el, plaats: el.dataset.foto, label: el.dataset.label, alt: el.dataset.alt || standaardAlt(el.dataset.label, pagina),
    })));
  }, [volledig]);

  return (
    <>
      <main className="site" ref={ref} dangerouslySetInnerHTML={{ __html: volledig }} />
      {vakken.map(v => createPortal(
        <BewerkbareFoto plaats={v.plaats} label={v.label} standaard={{ alt: v.alt }} className="vak-foto" />,
        v.el, v.plaats
      ))}
    </>
  );
}

// Bezoekers zien geen ontwerpaanwijzingen in een leeg fotovak (die staan in
// de bewerkmodus in het gele label). Een gezette foto vult het hele vak.
const FOTOVAK_CSS = `
  .site .shot { outline: none; }
  .site .shot > .sl, .site .shot > .sh, .site .shot::before { display: none; }
  .site .shot > img.vak-foto, .site .shot > .bw-kader { position: absolute; inset: 0; z-index: 4; width: 100%; height: 100%; }
  .site .shot img.vak-foto { display: block; width: 100%; height: 100%; object-fit: cover; }
  .site .shot .bw-leeg { min-height: 0; height: 100%; }
  .site .shot .bw-kader .bw-label { text-transform: none; letter-spacing: .02em; }
`;

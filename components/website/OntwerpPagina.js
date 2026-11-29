import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BewerkbareFoto, FotoProvider } from "../Foto";
import Nav from "./Nav";
import Voet from "./Voet";
import { ONTWERP_CSS } from "../../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../../lib/website/aanvulling";
import { LETTERTYPEN_CSS } from "../../lib/huisstijl";

// Een websitepagina uit het ontwerp (lib/website/paginas.js, gegenereerd door
// scripts/ontwerp/naar_app.py). De inhoud staat als vaste html in de pagina;
// in elk fotovak (data-foto="<plaats>") hangt de app een BewerkbareFoto, zodat
// Robin in de bewerkmodus er een foto op kan slepen (nov 2026).
export default function OntwerpPagina({ pagina, huidig, canonical }) {
  return (
    <>
      <Head>
        <title>{pagina.titel}</title>
        {pagina.beschrijving && <meta name="description" content={pagina.beschrijving} />}
        {canonical && <link rel="canonical" href={canonical} />}
      </Head>
      <style dangerouslySetInnerHTML={{ __html: LETTERTYPEN_CSS + ONTWERP_CSS + AANVULLING_CSS + FOTOVAK_CSS + (pagina.css || "") }} />
      <Nav huidig={huidig} />
      <FotoProvider bewerkbaar>
        <Inhoud html={pagina.html} />
      </FotoProvider>
      <Voet />
    </>
  );
}

function Inhoud({ html }) {
  const ref = useRef(null);
  const [vakken, setVakken] = useState([]);

  useEffect(() => {
    if (!ref.current) return;
    setVakken([...ref.current.querySelectorAll("[data-foto]")].map(el => ({
      el, plaats: el.dataset.foto, label: el.dataset.label
    })));
  }, [html]);

  return (
    <>
      <main className="site" ref={ref} dangerouslySetInnerHTML={{ __html: html }} />
      {vakken.map(v => createPortal(
        <BewerkbareFoto plaats={v.plaats} label={v.label} className="vak-foto" />,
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

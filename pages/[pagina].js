import OntwerpPagina from "../components/website/OntwerpPagina";
import { PAGINAS } from "../lib/website/paginas";
import { paginaProps } from "../lib/website/paginaProps";

// De overige pagina's met hetzelfde adres als op de Wix-site: team, foto's,
// collectie, andere workshops, splash painting, vacatures, privacybeleid,
// algemene voorwaarden en de rage-roompagina's (scripts/ontwerp/build_extra.py).
export default function Pagina({ pagina, fotos, galerijen, teksten, plaatsingen, pad }) {
  return <OntwerpPagina pagina={pagina} fotos={fotos} galerijen={galerijen} teksten={teksten} plaatsingen={plaatsingen} huidig={pad} />;
}

export function getStaticPaths() {
  return { paths: Object.keys(PAGINAS.extra).map(pagina => ({ params: { pagina } })), fallback: false };
}

export function getStaticProps({ params }) {
  // Een pagina met eigen opmaak (bv. /splashpainting als formulepagina) brengt haar eigen css mee.
  return paginaProps({ ...PAGINAS.extra[params.pagina], css: PAGINAS.extra[params.pagina].css || PAGINAS.extraCss }, { pad: params.pagina });
}

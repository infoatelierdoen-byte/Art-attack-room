import OntwerpPagina from "../components/website/OntwerpPagina";
import { PAGINAS } from "../lib/website/paginas";

// De overige pagina's met hetzelfde adres als op de Wix-site: team, foto's,
// collectie, andere workshops, splash painting, vacatures, privacybeleid,
// algemene voorwaarden en de rage-roompagina's (scripts/ontwerp/build_extra.py).
export default function Pagina({ pagina, pad }) {
  return <OntwerpPagina pagina={pagina} huidig={pad} />;
}

export function getStaticPaths() {
  return { paths: Object.keys(PAGINAS.extra).map(pagina => ({ params: { pagina } })), fallback: false };
}

export function getStaticProps({ params }) {
  return { props: { pad: params.pagina, pagina: { ...PAGINAS.extra[params.pagina], css: PAGINAS.extraCss } } };
}

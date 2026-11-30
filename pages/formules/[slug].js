import OntwerpPagina from "../../components/website/OntwerpPagina";
import { PAGINAS } from "../../lib/website/paginas";

// Eén pagina per formule (acht in totaal), uit het ontwerp (nov 2026).
export default function Formule({ pagina }) {
  return <OntwerpPagina pagina={pagina} huidig="formules" />;
}

export function getStaticPaths() {
  return { paths: Object.keys(PAGINAS.formule).map(slug => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  return { props: { pagina: { ...PAGINAS.formule[params.slug], css: PAGINAS.formuleCss } } };
}

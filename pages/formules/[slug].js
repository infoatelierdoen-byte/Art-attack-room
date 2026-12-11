import OntwerpPagina from "../../components/website/OntwerpPagina";
import { PAGINAS } from "../../lib/website/paginas";
import { paginaProps } from "../../lib/website/paginaProps";

// Eén pagina per formule (acht in totaal), uit het ontwerp (nov 2026).
export default function Formule({ pagina, fotos, galerijen, teksten, plaatsingen }) {
  return <OntwerpPagina pagina={pagina} fotos={fotos} galerijen={galerijen} teksten={teksten} plaatsingen={plaatsingen} huidig="formules" />;
}

export function getStaticPaths() {
  return { paths: Object.keys(PAGINAS.formule).map(slug => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  return paginaProps({ ...PAGINAS.formule[params.slug], css: PAGINAS.formuleCss });
}

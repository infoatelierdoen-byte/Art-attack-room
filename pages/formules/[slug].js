import OntwerpPagina from "../../components/website/OntwerpPagina";
import { PAGINAS } from "../../lib/website/paginas";

// Eén pagina per formule (acht in totaal), uit het ontwerp (nov 2026).
export default function Formule({ slug }) {
  const p = PAGINAS.formule[slug];
  return <OntwerpPagina pagina={{ ...p, css: PAGINAS.formuleCss }} huidig="formules" />;
}

export function getStaticPaths() {
  return { paths: Object.keys(PAGINAS.formule).map(slug => ({ params: { slug } })), fallback: false };
}

export function getStaticProps({ params }) {
  // Enkel de slug meegeven: de inhoud zit al in de paginabundel.
  return { props: { slug: params.slug } };
}

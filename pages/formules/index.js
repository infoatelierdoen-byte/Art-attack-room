import OntwerpPagina from "../../components/website/OntwerpPagina";
import { PAGINAS } from "../../lib/website/paginas";
import { paginaProps } from "../../lib/website/paginaProps";

// Overzicht van alle formules, uit het ontwerp (nov 2026).
export default function Formules({ pagina, fotos }) {
  return <OntwerpPagina pagina={pagina} fotos={fotos} huidig="formules" />;
}

export function getStaticProps() {
  return paginaProps(PAGINAS.formules);
}

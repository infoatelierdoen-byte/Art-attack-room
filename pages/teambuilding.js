import OntwerpPagina from "../components/website/OntwerpPagina";
import { PAGINAS } from "../lib/website/paginas";
import { paginaProps } from "../lib/website/paginaProps";

// Teambuilding voor bedrijven, uit het ontwerp (nov 2026).
export default function Teambuilding({ pagina, fotos, galerijen, teksten }) {
  return <OntwerpPagina pagina={pagina} fotos={fotos} galerijen={galerijen} teksten={teksten} huidig="teambuilding" />;
}

export function getStaticProps() {
  return paginaProps(PAGINAS.teambuilding);
}

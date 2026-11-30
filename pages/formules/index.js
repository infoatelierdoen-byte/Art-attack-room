import OntwerpPagina from "../../components/website/OntwerpPagina";
import { PAGINAS } from "../../lib/website/paginas";

// Overzicht van alle formules, uit het ontwerp (nov 2026).
export default function Formules({ pagina }) {
  return <OntwerpPagina pagina={pagina} huidig="formules" />;
}

export function getStaticProps() {
  return { props: { pagina: PAGINAS.formules } };
}

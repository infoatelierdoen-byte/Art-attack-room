import OntwerpPagina from "../components/website/OntwerpPagina";
import { PAGINAS } from "../lib/website/paginas";

// Teambuilding voor bedrijven, uit het ontwerp (nov 2026).
export default function Teambuilding({ pagina }) {
  return <OntwerpPagina pagina={pagina} huidig="teambuilding" />;
}

export function getStaticProps() {
  return { props: { pagina: PAGINAS.teambuilding } };
}

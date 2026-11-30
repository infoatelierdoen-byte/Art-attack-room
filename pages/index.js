import OntwerpPagina from "../components/website/OntwerpPagina";
import { PAGINAS } from "../lib/website/paginas";

// De homepagina van de nieuwe website, uit het ontwerp (nov 2026).
// De back-end blijft op /backend, de boekingen op /boeken.
export default function Home({ pagina }) {
  return <OntwerpPagina pagina={pagina} huidig="home" />;
}

// De inhoud wordt bij het bouwen ingevuld, zodat de paginabundel niet alle
// pagina's van de site meestuurt.
export function getStaticProps() {
  return { props: { pagina: PAGINAS.home } };
}

import OntwerpPagina from "../components/website/OntwerpPagina";
import { PAGINAS } from "../lib/website/paginas";

// De homepagina van de nieuwe website, uit het ontwerp (nov 2026).
// De back-end blijft op /backend, de boekingen op /boeken.
export default function Home() {
  return <OntwerpPagina pagina={PAGINAS.home} huidig="home" />;
}

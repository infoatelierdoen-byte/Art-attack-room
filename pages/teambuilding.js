import OntwerpPagina from "../components/website/OntwerpPagina";
import { PAGINAS } from "../lib/website/paginas";

// Teambuilding voor bedrijven, uit het ontwerp (nov 2026).
export default function Teambuilding() {
  return <OntwerpPagina pagina={PAGINAS.teambuilding} huidig="teambuilding" />;
}

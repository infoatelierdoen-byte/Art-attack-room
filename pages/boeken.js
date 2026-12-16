import Head from "next/head";
import Boeking, { BOEKING_CSS } from "../components/Boeking";
import { FotoProvider } from "../components/Foto";
import BewerkTeksten from "../components/website/BewerkTeksten";
import Nav from "../components/website/Nav";
import Voet from "../components/website/Voet";
import { HUISSTIJL_CSS } from "../lib/huisstijl";
import { ONTWERP_CSS } from "../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../lib/website/aanvulling";

// De boekingspagina van de nieuwe website (beslist nov 2026: een gewone
// pagina in plaats van een pop-up). Navigatie en voettekst komen uit het
// websiteontwerp; daartussen de boekingspanelen in het ontwerp van de pop-up,
// zonder bladstrook of aparte paginakop. De agenda blijft altijd zichtbaar;
// het boekingsscherm verschijnt pas na een klik op een tijdstip.
export default function Boeken() {
  return (
    <>
      <Head>
        <title>Boek je workshop online | Art Attack Room</title>
        <link rel="canonical" href="https://www.artattackroom.be/boeken" />
        <meta name="description" content="Bekijk in één agenda wanneer Action Painting, Fluid Art en de andere workshops van Art Attack Room nog vrij zijn, en boek meteen online." />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: ONTWERP_CSS + HUISSTIJL_CSS + AANVULLING_CSS + BOEKING_CSS + PAGINA_CSS }} />

      <Nav huidig="boeken" />

      <main className="aar paneel-main boeken-main">
        <div className="aar-wrap">
          <FotoProvider bewerkbaar>
            <BewerkTeksten />
            <Boeking weergave="naast" />
          </FotoProvider>
        </div>
      </main>

      <Voet />
    </>
  );
}

// Algemene paneelopmaak staat in lib/website/aanvulling.js (.paneel-main).
const PAGINA_CSS = `
  .boeken-main .abr-naast { width: 100%; }
  @media (max-width: 420px) {
    .boeken-main .abr-naast { gap: 0; }
    .boeken-main .abr-naast-boek { border-top: 1px solid var(--rand); }
  }
`;

import Head from "next/head";
import Boeking, { BOEKING_CSS } from "../components/Boeking";
import Nav from "../components/website/Nav";
import Voet from "../components/website/Voet";
import { HUISSTIJL_CSS } from "../lib/huisstijl";
import { ONTWERP_CSS } from "../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../lib/website/aanvulling";
import { LINKS } from "../lib/website/links";

// De boekingspagina van de nieuwe website (beslist nov 2026: een gewone
// pagina in plaats van een pop-up). Opbouw zoals de onderliggende pagina's
// van het ontwerp: navigatie, paginakop, bladstrook, inhoud, voettekst.
// De boekingsmodule is dezelfde als in de pop-up, hier in twee kolommen.
export default function Boeken() {
  return (
    <>
      <Head>
        <title>Boek je workshop — Art Attack Room</title>
        <meta name="description" content="Bekijk in één agenda wanneer Action Painting, Fluid Art en de andere workshops van Art Attack Room nog vrij zijn, en boek meteen online." />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: ONTWERP_CSS + HUISSTIJL_CSS + AANVULLING_CSS + BOEKING_CSS }} />

      <Nav huidig="boeken" />

      <header className="pkop"><div className="pkop-bg" /><div className="pkop-in">
        <span className="eyebrow" style={{ color: "var(--koraal)" }}>Online boeken</span>
        <h1>Boek je workshop</h1>
        <p className="hlead">
          Alle workshops in één agenda. Kies een dag en je ziet meteen wat er die dag nog vrij is,
          ook als je voor een andere workshop kwam. Iemand verrassen?{" "}
          <a href={LINKS.cadeaubon}>Koop een cadeaubon</a>.
        </p>
      </div></header>
      <div className="bstrook" />

      <section className="nastrook"><div className="wrap">
        <div className="shead">
          <div><span className="eyebrow lbl" style={{ color: "var(--turkoois)" }}>Agenda</span></div>
          <p>Elke workshop heeft zijn eigen kleur. Een leeg blokje betekent dat die workshop die dag volzet is.</p>
        </div>
        <Boeking weergave="pagina" />
      </div></section>

      <Voet />
    </>
  );
}

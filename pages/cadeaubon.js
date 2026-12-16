import Head from "next/head";
import Nav from "../components/website/Nav";
import Voet from "../components/website/Voet";
import CadeaubonFormulier from "../components/CadeaubonFormulier";
import { FotoProvider } from "../components/Foto";
import { BT } from "../components/website/Teksten";
import BewerkTeksten from "../components/website/BewerkTeksten";
import { HUISSTIJL_CSS, Regenboog } from "../lib/huisstijl";
import { ONTWERP_CSS } from "../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../lib/website/aanvulling";

// /cadeaubon — de cadeaubon als gewone websitepagina (dec 2026), zodat ze in
// Google kan staan (de oude /widget/cadeaubon staat op noindex). Zelfde
// formulier als in de pop-up, met ernaast de praktische info.
const SITE = "https://www.artattackroom.be";
const TITEL = "Cadeaubon schilderworkshop | Art Attack Room";
const OMSCHRIJVING = "Geef een creatieve workshop cadeau: action painting, blacklight of fluid art bij Gent. " +
  "Vrij te kiezen bedrag, 1 jaar geldig, de code meteen per e-mail.";

const KRUIMELPAD = {
  "@context": "https://schema.org",
  "@type": "BreadcrumbList",
  itemListElement: [
    { "@type": "ListItem", position: 1, name: "Home", item: `${SITE}/` },
    { "@type": "ListItem", position: 2, name: "Cadeaubon", item: `${SITE}/cadeaubon` },
  ],
};

export default function Cadeaubon() {
  return (
    <>
      <Head>
        <title>{TITEL}</title>
        <meta name="description" content={OMSCHRIJVING} />
        <link rel="canonical" href={`${SITE}/cadeaubon`} />
        <meta property="og:type" content="website" />
        <meta property="og:site_name" content="Art Attack Room" />
        <meta property="og:locale" content="nl_BE" />
        <meta property="og:title" content={TITEL} />
        <meta property="og:description" content={OMSCHRIJVING} />
        <meta property="og:url" content={`${SITE}/cadeaubon`} />
        <meta property="og:image" content={`${SITE}/ontwerp/logo.png`} />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(KRUIMELPAD) }} />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: ONTWERP_CSS + HUISSTIJL_CSS + AANVULLING_CSS + PAGINA_CSS }} />
      <Nav huidig="cadeaubon" />
      <FotoProvider bewerkbaar>
      <BewerkTeksten />
      <main className="aar paneel-main cb-main">
        <div className="aar-wrap cb-wrap">
          <CadeaubonFormulier Schil={Paneel} />
          <section className="cb-info" aria-label="Over de cadeaubon">
            <h2><BT k="cadeaubon.info.titel">Een workshop cadeau geven</BT></h2>
            <p><BT k="cadeaubon.info.intro">Met een cadeaubon van Art Attack Room geef je een namiddag of avond vol verf: action painting in een privéruimte, schilderen met fluoverf onder blacklight, of fluid art.</BT></p>
            <h3><BT k="cadeaubon.info.hoe">Hoe het werkt</BT></h3>
            <ul>
              <li style={{ "--kl": "var(--koraal)" }}><BT k="cadeaubon.info.stap1">Kies een bedrag: €25, €50, €75, €100 of een eigen bedrag tussen €5 en €500.</BT></li>
              <li style={{ "--kl": "var(--flamingo)" }}><BT k="cadeaubon.info.stap2">Betaal online. Zodra de betaling bevestigd is, krijg je de code per e-mail.</BT></li>
              <li style={{ "--kl": "var(--turkoois)" }}><BT k="cadeaubon.info.stap3">De ontvanger vult de code in bij het online boeken. Dekt de bon niet het hele bedrag, dan betaalt die enkel het verschil.</BT></li>
              <li style={{ "--kl": "var(--geel)" }}><BT k="cadeaubon.info.stap4">Bruikbaar voor al onze workshops en 1 jaar geldig.</BT></li>
              <li style={{ "--kl": "var(--violet)" }}><BT k="cadeaubon.info.stap5">Voor een bedrijf? Vink "Ik wens een factuur" aan en vul het BTW-nummer in.</BT></li>
            </ul>
            <p className="cb-klein"><BT k="cadeaubon.info.vragen" html={'Vragen over een cadeaubon? <a href="/contact" class="aar-link">Stuur ons een bericht</a>.'} /></p>
          </section>
        </div>
      </main>
      </FotoProvider>
      <Voet />
    </>
  );
}

function Paneel({ children }) {
  return (
    <div className="aar-paneel cb-paneel">
      <Regenboog />
      <div className="aar-paneel-in">{children}</div>
    </div>
  );
}

const PAGINA_CSS = `
  .cb-wrap { display: grid; grid-template-columns: minmax(0, 480px) minmax(0, 1fr); gap: 48px; align-items: start; max-width: 1080px; margin: 0 auto; }
  .cb-paneel { width: 100%; max-width: 480px; }
  .cb-info { padding-top: 8px; color: #ddd9d1; }
  .cb-info h2 { font-family: 'Archivo Black', Impact, sans-serif; text-transform: uppercase; font-size: clamp(24px, 3vw, 34px); line-height: 1; letter-spacing: -.02em; color: var(--paper); margin: 0 0 16px; }
  .cb-info h3 { font-family: 'Archivo Black', Impact, sans-serif; text-transform: uppercase; font-size: 17px; letter-spacing: -.01em; color: var(--paper); margin: 26px 0 12px; }
  .cb-info p { font-size: 16px; line-height: 1.65; margin: 0; }
  .cb-info ul { list-style: none; padding: 0; margin: 0; display: grid; gap: 10px; }
  .cb-info li { position: relative; padding-left: 26px; font-size: 15.5px; line-height: 1.55; }
  .cb-info li::before { content: "\\2713"; position: absolute; left: 0; top: 0; color: var(--kl); font-weight: 700; }
  .cb-info .cb-klein { margin-top: 22px; color: var(--muted); font-size: 14.5px; }
  @media (max-width: 860px) {
    .cb-wrap { grid-template-columns: 1fr; gap: 28px; }
    .cb-paneel { max-width: none; }
    .cb-info { padding: 0 18px 8px; }
  }
`;

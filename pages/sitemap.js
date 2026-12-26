import Head from "next/head";
import { FotoProvider } from "../components/Foto";
import { BT } from "../components/website/Teksten";
import BewerkTeksten from "../components/website/BewerkTeksten";
import Nav from "../components/website/Nav";
import Voet from "../components/website/Voet";
import { LETTERTYPEN_CSS } from "../lib/huisstijl";
import { ONTWERP_CSS } from "../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../lib/website/aanvulling";
import { LINKS } from "../lib/website/links";

// /sitemap — overzicht van alle pagina's voor bezoekers (dec 2026). De voettekst
// is op advies van het bureau kort gehouden; wat daar niet meer staat, vind je
// hier. (Voor zoekmachines is er daarnaast /sitemap.xml.)
const SITE = "https://www.artattackroom.be";
const TITEL = "Sitemap | Art Attack Room";
const OMSCHRIJVING = "Alle pagina's van Art Attack Room op een rij: formules, boeken, cadeaubon, team, foto's en meer.";

// Landingspagina's per stad of regio (niet in menu of footer, wel hier en in sitemap.xml).
const REGIO = [["gent", "Gent"], ["aalst", "Aalst"], ["brussel", "Brussel"], ["oost-vlaanderen", "Oost-Vlaanderen"],
  ["west-vlaanderen", "West-Vlaanderen"], ["kortrijk", "Kortrijk"], ["brugge", "Brugge"]];
const perRegio = (titel, kleur, voor, naam) => [titel, kleur, REGIO.map(([k, n]) => [naam + " " + n, "/" + voor + "-" + k])];

const GROEPEN = [
  ["Formules", "var(--koraal)", [
    ["Alle formules", LINKS.formules],
    ["Art Attack", "/formules/action-painting"],
    ["Art Attack teambuilding", "/formules/teambuilding-formule"],
    ["Art Attack groepen / vrijgezellen", "/formules/groepen-vrijgezellen"],
    ["Fluid Art initiatielessen en cursus", "/formules/fluid-art"],
    ["Fluid Art teambuilding", "/formules/fluid-art-teambuilding"],
    ["Fluid Art groepen / vrijgezellen", "/formules/fluid-art-groepen"],
    ["Op locatie", "/formules/op-locatie"],
    ["Keramiek", "/formules/keramiek"],
    ["Keramiek teambuilding", "/formules/keramiek-teambuilding"],
    ["Keramiek groepen / vrijgezellen", "/formules/keramiek-groepen"],
    ["Houtbranden", "/formules/houtbranden"],
    ["Houtbranden teambuilding", "/formules/houtbranden-teambuilding"],
    ["Houtbranden groepen / vrijgezellen", "/formules/houtbranden-groepen"],
    ["Special Rooms", "/formules/spin-art"],
    ["BLACKLIGHT edition", "/formules/blacklight-edition"],
    ["Blacklight teambuilding", "/formules/blacklight-teambuilding"],
    ["Blacklight groepen / vrijgezellen", "/formules/blacklight-groepen"],
    ["Teambuilding voor bedrijven", LINKS.teambuilding],
    ["Splash painting", "/splashpainting"],
  ]],
  ["Veelgestelde vragen", "var(--geel)", [
    ["Algemeen", "/faq"],
    ["Art Attack", "/faq-action-painting"],
    ["Teambuilding", "/faq-teambuilding-formule"],
    ["Groepen en vrijgezellen", "/faq-groepen-vrijgezellen"],
    ["Fluid Art", "/faq-fluid-art"],
    ["BLACKLIGHT edition", "/faq-blacklight-edition"],
    ["Op locatie", "/faq-op-locatie"],
    ["Keramiek en houtbrand", "/faq-keramiek-houtbrand"],
    ["Special Rooms", "/faq-spin-art"],
  ]],
  ["Boeken en contact", "var(--turkoois)", [
    ["Online boeken", LINKS.boeken],
    ["Cadeaubon", LINKS.cadeaubon],
    ["Contact", LINKS.contact],
    ["Offerte teambuilding", "/contact/teambuilding"],
    ["Aanvraag groepen", "/contact/groepen"],
  ]],
  ["Over ons", "var(--flamingo)", [
    ["Team", LINKS.team],
    ["Foto's", LINKS.fotos],
    ["Collectie", LINKS.collectie],
    ["Workshops by Atelier Doen", LINKS.atelierDoen],
    ["Vacatures", LINKS.vacatures],
  ]],
  ["Volg ons", "var(--violet)", [
    ["Instagram", "https://www.instagram.com/artattackroom/"],
    ["Facebook", "https://www.facebook.com/profile.php?id=61568256254347"],
    ["LinkedIn", "https://www.linkedin.com/company/105666137/"],
    ["TikTok", "https://www.tiktok.com/@atelierdoenartattackroom"],
  ]],
  ["Juridisch", "var(--creme)", [
    ["Privacybeleid", LINKS.privacy],
    ["Algemene voorwaarden", LINKS.voorwaarden],
  ]],
  perRegio("Action painting per regio", "var(--koraal)", "action-painting", "Action painting"),
  perRegio("Fluid art per regio", "var(--turkoois)", "fluid-art", "Fluid art"),
  perRegio("Blacklight per regio", "var(--violet)", "blacklight", "Blacklight"),
  perRegio("Rage room per regio", "var(--flamingo)", "rage-room", "Rage room"),
];

export default function Sitemap() {
  return (
    <>
      <Head>
        <title>{TITEL}</title>
        <meta name="description" content={OMSCHRIJVING} />
        <link rel="canonical" href={`${SITE}/sitemap`} />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: LETTERTYPEN_CSS + ONTWERP_CSS + AANVULLING_CSS + CSS }} />
      <Nav />
      <FotoProvider bewerkbaar>
        <BewerkTeksten />
        <main className="site">
          <header className="pkop"><div className="pkop-bg" /><div className="pkop-in">
            <h1><BT k="sitemap.titel">Sitemap</BT></h1>
            <p className="hlead"><BT k="sitemap.intro">Alle pagina's van Art Attack Room op een rij.</BT></p>
          </div></header>
          <div className="bstrook" />
          <section className="nastrook"><div className="wrap">
            <div className="sm-raster">
              {GROEPEN.map(([kop, kleur, items]) => (
                <div className="lst" key={kop}>
                  <h2 className="lst-kop">{kop}</h2>
                  <ul>
                    {items.map(([naam, href]) => (
                      <li key={href} style={{ "--kl": kleur }}>
                        <a href={href} {...(href.startsWith("http") ? { target: "_blank", rel: "noopener noreferrer" } : {})}>{naam}</a>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          </div></section>
        </main>
      </FotoProvider>
        <Voet />
    </>
  );
}

const CSS = `
.sm-raster{display:grid;grid-template-columns:repeat(auto-fill,minmax(240px,1fr));gap:1px;background:transparent;border-top:1px solid var(--line)}
.sm-raster .lst{border-bottom:1px solid var(--line)}
.sm-raster .lst ul{align-content:start;flex:none}
.sm-raster .lst{background:var(--ink, #0b0b0d)}
.sm-raster a{color:inherit;text-decoration:none}
.sm-raster a:hover{color:var(--paper);text-decoration:underline;text-underline-offset:4px}
`;

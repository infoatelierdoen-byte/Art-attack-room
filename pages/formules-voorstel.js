import Head from "next/head";
import Nav from "../components/website/Nav";
import Voet from "../components/website/Voet";
import { LETTERTYPEN_CSS } from "../lib/huisstijl";
import { ONTWERP_CSS } from "../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../lib/website/aanvulling";
import { beeldStijl } from "../components/Foto";

// /formules-voorstel — klikbaar voorstel (Robin, 5 dec 2026): alles onder "Art Attack"
// met één hoofdformule vooraan en drie keuzes (2 tot 7 personen, teambuilding,
// groepen), de andere workshops eronder. Niet geïndexeerd; enkel om te bekijken.

const KEUZES = [
  { titel: "2 tot 7 personen", tekst: "Met je lief, vrienden of familie. Vanaf €52 p.p.", knop: "Meteen online boeken",
    href: "/boeken", foto: "formule.action-painting.kaart", kleur: "var(--koraal)" },
  { titel: "Teambuilding", tekst: "Met collega's, eventueel met vergaderzaal of een volledige dag.", knop: "Offerte aanvragen",
    href: "/formules/teambuilding-formule", foto: "formule.teambuilding-formule.kaart", kleur: "var(--blauw)" },
  { titel: "Groepen en vrijgezellen", tekst: "Meer dan 7 personen: vrijgezellen, verjaardagen, familiefeesten.", knop: "Voorstel aanvragen",
    href: "/formules/groepen-vrijgezellen", foto: "formule.groepen-vrijgezellen.kaart", kleur: "var(--flamingo)" },
];

const ANDERE = [
  ["Fluid Art", "Vloeibare verf, op dinsdagavond", "/formules/fluid-art", "formule.fluid-art.kaart"],
  ["BLACKLIGHT edition", "Fluoverf onder blacklights", "/formules/blacklight-edition", "formule.blacklight-edition.kaart"],
  ["Op locatie", "Wij komen naar jou, vanaf 8 personen", "/formules/op-locatie", "formule.op-locatie.kaart"],
  ["Keramiek en houtbrand", "Met Atelier Doen", "/formules/keramiek-houtbrand", "formule.keramiek-houtbrand.kaart"],
  ["Special Rooms", "Spin Art, vanaf begin 2027", "/formules/spin-art", "formule.spin-art.kaart"],
];

function Beeld({ f, alt }) {
  if (!f) return <div className="fv-leeg" aria-hidden="true" />;
  return <img src={f.url} alt={f.alt || alt} loading="lazy" style={beeldStijl(f.focusX, f.focusY, f.zoom)} />;
}

function Hoofdbeeld({ fotos }) {
  const h = fotos && fotos["home.hero"];
  if (h && h.video && /^https:\/\/[a-z0-9.-]*blob\.vercel-storage\.com\//.test(h.video.url)) {
    return <video src={h.video.url} poster={h.url} autoPlay muted loop playsInline />;
  }
  return <Beeld f={h || (fotos && fotos["formule.action-painting.kaart"])} alt="Art Attack" />;
}

export default function FormulesVoorstel({ fotos }) {
  return (
    <>
      <Head>
        <title>Formules (voorstel) | Art Attack Room</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: LETTERTYPEN_CSS + ONTWERP_CSS + AANVULLING_CSS + CSS }} />
      <Nav />
      <main className="site">
        <header className="pkop"><div className="pkop-bg" /><div className="pkop-in">
          <h1>Formules</h1>
          <p className="hlead">Kies hoe je wil schilderen. Twijfel je? Begin met Art Attack.</p>
        </div></header>

        <section className="fv-hoofd"><div className="wrap">
          <div className="fv-groot">
            <div className="fv-media"><Hoofdbeeld fotos={fotos} /></div>
            <div className="fv-info">
              <span className="fv-label">Begin hier</span>
              <h2>Art Attack</h2>
              <p>Action painting in je eigen privéruimte. Gooi, spat en druppel je verf op het doek, en neem
                je kunstwerk mee naar huis. 90 minuten, geen ervaring nodig.</p>
              <ul className="fv-feiten"><li>90 minuten</li><li>Privéruimte</li><li>Vanaf €52 p.p.</li></ul>
              <p className="fv-vraag">Met wie kom je?</p>
            </div>
          </div>
          <div className="fv-keuzes">
            {KEUZES.map(k => (
              <a key={k.titel} className="fv-keuze" href={k.href} style={{ "--kl": k.kleur }}>
                <div className="fv-kbeeld"><Beeld f={fotos && fotos[k.foto]} alt={k.titel} /></div>
                <div className="fv-ktekst">
                  <h3>{k.titel}</h3>
                  <p>{k.tekst}</p>
                  <span className="fv-knop">{k.knop} →</span>
                </div>
              </a>
            ))}
          </div>
        </div></section>

        <div className="rule rule-vol"><i /><i /><i /><i /><i /><i /></div>

        <section className="fv-andere"><div className="wrap">
          <h2 className="fv-kop">Andere workshops</h2>
          <div className="fv-raster">
            {ANDERE.map(([naam, sub, href, foto]) => (
              <a key={naam} className="fv-klein" href={href}>
                <div className="fv-kbeeld"><Beeld f={fotos && fotos[foto]} alt={naam} /></div>
                <h3>{naam}</h3>
                <p>{sub}</p>
              </a>
            ))}
          </div>
        </div></section>
      </main>
      <Voet />
    </>
  );
}

export async function getStaticProps() {
  let fotos = null;
  try {
    const { lijstPlaatsen } = require("../lib/fotos");
    fotos = await lijstPlaatsen();
  } catch { fotos = null; }
  return { props: { fotos }, revalidate: 60 };
}

const CSS = `
.site .fv-hoofd{padding:120px 0!important}
.site .fv-groot{display:grid;grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:48px;align-items:center}
.site .fv-media{aspect-ratio:16/10;border-radius:14px;overflow:hidden;background:#19191d}
.site .fv-media img,.site .fv-media video{width:100%;height:100%;object-fit:cover;display:block}
.site .fv-label{display:inline-block;font-size:12px;letter-spacing:.12em;text-transform:uppercase;color:#0b0b0d;background:var(--geel);padding:5px 10px;border-radius:4px;font-weight:600}
.site .fv-info h2{font-size:clamp(44px,5vw,72px);margin:14px 0 0}
.site .fv-info p{color:#DDD9D1;font-size:17px;line-height:1.65;margin-top:14px}
.site .fv-feiten{display:flex;flex-wrap:wrap;gap:8px;list-style:none;padding:0;margin:18px 0 0}
.site .fv-feiten li{border:1px solid var(--line);border-radius:999px;padding:6px 14px;font-size:14px;color:#F4F1EA}
.site .fv-vraag{font-family:var(--kop,inherit);font-weight:700;color:#F4F1EA!important;font-size:20px!important;margin-top:30px!important}
.site .fv-keuzes{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:22px;margin-top:34px}
.site .fv-keuze{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#0f0f12;text-decoration:none;color:inherit;transition:transform .2s,border-color .2s,box-shadow .2s}
.site .fv-keuze:hover{transform:translateY(-4px);border-color:var(--kl);box-shadow:0 0 0 1px var(--kl),0 18px 40px rgba(0,0,0,.45)}
.site .fv-kbeeld{aspect-ratio:3/2;background:#19191d;overflow:hidden}
.site .fv-kbeeld img{width:100%;height:100%;object-fit:cover;display:block}
.site .fv-leeg{width:100%;height:100%;background:repeating-linear-gradient(45deg,#1d1d22 0 10px,#232329 10px 20px)}
.site .fv-ktekst{padding:22px 22px 24px;display:flex;flex-direction:column;flex:1}
.site .fv-ktekst h3{font-size:24px;margin:0;border-left:4px solid var(--kl);padding-left:12px}
.site .fv-ktekst p{color:#C9C5BD;font-size:15.5px;line-height:1.6;margin:12px 0 0;flex:1}
.site .fv-knop{display:inline-block;margin-top:18px;color:var(--kl);font-weight:700;font-size:14px;letter-spacing:.06em;text-transform:uppercase}
.site .fv-andere{padding:120px 0!important;background:#0b0b0d}
.site .fv-kop{text-align:center;font-size:clamp(30px,3.4vw,46px);margin:0 0 34px}
.site .fv-raster{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:18px}
.site .fv-klein{text-decoration:none;color:inherit;border:1px solid var(--line);border-radius:12px;overflow:hidden;background:#0f0f12;transition:transform .2s,border-color .2s}
.site .fv-klein:hover{transform:translateY(-3px);border-color:#555}
.site .fv-klein h3{font-size:16px;margin:14px 14px 0}
.site .fv-klein p{font-size:13.5px;color:#A9A49C;margin:6px 14px 16px;line-height:1.5}
@media (max-width:1000px){.site .fv-raster{grid-template-columns:repeat(3,minmax(0,1fr))}}
@media (max-width:900px){.site .fv-groot{grid-template-columns:1fr;gap:26px}.site .fv-keuzes{grid-template-columns:1fr;gap:16px}.site .fv-hoofd,.site .fv-andere{padding:72px 0!important}}
@media (max-width:600px){.site .fv-raster{grid-template-columns:repeat(2,minmax(0,1fr))}}
`;

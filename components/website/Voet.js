import { LINKS } from "../../lib/website/links";
import { openInstellingen } from "../../lib/website/toestemming";
import CookieBanner from "./CookieBanner";

const FORMULES = [
  ["Action Painting", "action-painting"], ["Teambuilding", "teambuilding-formule"],
  ["Groepen / vrijgezellen", "groepen-vrijgezellen"], ["Fluid Art", "fluid-art"],
  ["Op locatie", "op-locatie"], ["Keramiek of houtbrand", "keramiek-houtbrand"],
  ["Special Rooms", "spin-art"], ["BLACKLIGHT edition", "blacklight-edition"],
];

// Voettekst van de website, overgenomen uit het ontwerp. Hier hangt ook de
// cookiebanner aan, zodat die op elke websitepagina staat, en de link om de
// cookiekeuze achteraf te wijzigen.
export default function Voet() {
  return (
    <footer><div className="wrap">
      <div className="fgrid">
        <div>
          <a className="brand" href={LINKS.home}><img src="/ontwerp/logo.png" alt="Art Attack Room" /></a>
          <p style={{ marginTop: 14, color: "#8D8880", fontSize: 14.5, lineHeight: 1.7, maxWidth: "30ch" }}>
            Oudenaardsesteenweg 701<br />9420 Erpe-Mere<br />artattackroom@gmail.com<br />+32 469 40 97 61
          </p>
        </div>
        <div><h5>Formules</h5><ul>{FORMULES.map(([naam, slug]) => <li key={slug}><a href={`/formules/${slug}`}>{naam}</a></li>)}</ul></div>
        <div><h5>Ontdek</h5><ul><li>Rage room</li><li>Collectie</li><li>Foto&apos;s</li><li>Atelier Doen</li><li>Cadeaubon</li><li>Loyalty</li></ul></div>
        <div><h5>Volg ons</h5><ul><li>Instagram</li><li>Facebook</li><li>LinkedIn</li><li>TikTok</li></ul></div>
      </div>
      <div className="fbot">
        <span>© 2026 Art Attack Room — BE0672 920 474</span>
        <div className="drips">
          <i className="drip" style={{ color: "var(--blauw)" }} /><i className="drip" style={{ color: "var(--violet)" }} />
          <i className="drip" style={{ color: "var(--turkoois)" }} /><i className="drip" style={{ color: "var(--geel)" }} />
          <i className="drip" style={{ color: "var(--flamingo)" }} />
        </div>
        <span>
          <a className="flnk" href={LINKS.privacy}>Privacybeleid</a> · <a className="flnk" href={LINKS.voorwaarden}>Algemene voorwaarden</a> ·{" "}
          <button type="button" className="flnk ck-voetlink" onClick={openInstellingen}>Cookie-instellingen</button>
        </span>
      </div>
    </div>
    <CookieBanner />
    <style dangerouslySetInnerHTML={{ __html: ".ck-voetlink{background:none;border:none;border-bottom:1px solid rgba(255,255,255,.25);padding:0;font:inherit;color:inherit;cursor:pointer}.ck-voetlink:hover{color:var(--paper);border-bottom-color:var(--koraal)}" }} />
    </footer>
  );
}

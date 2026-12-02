import { LINKS } from "../../lib/website/links";
import { openInstellingen } from "../../lib/website/toestemming";
import CookieBanner from "./CookieBanner";

// Voettekst van de website — bewust kort (advies bureau, dec 2026): adres (met
// een link naar Google Maps), btw-nummer, Formules en Contact. Alle andere
// pagina's staan op /sitemap. Hier hangt ook de cookiebanner aan, en de link
// om de cookiekeuze achteraf te wijzigen.
export const ADRES = { straat: "Oudenaardsesteenweg 701", gemeente: "9420 Erpe-Mere" };
export const BTW = "BE 1036.174.883";
export const MAPS = "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Art Attack Room, Oudenaardsesteenweg 701, 9420 Erpe-Mere");

export default function Voet() {
  return (
    <footer><div className="wrap">
      <div className="fgrid fgrid-kort">
        <div>
          <a className="brand" href={LINKS.home}><img src="/ontwerp/logo.png" alt="Art Attack Room" /></a>
        </div>
        <div>
          <p className="fkop">Adres</p>
          <a className="fadres" href={MAPS} target="_blank" rel="noopener noreferrer">
            {ADRES.straat}<br />{ADRES.gemeente}<span className="fpijl"> ↗</span>
          </a>
          <p className="fbtw">BTW {BTW}</p>
        </div>
        <div>
          <p className="fkop">Formules</p>
          <ul><li><a href={LINKS.formules}>Alle formules</a></li><li><a href={LINKS.boeken}>Online boeken</a></li></ul>
        </div>
        <div>
          <p className="fkop">Contact</p>
          <ul>
            <li><a href={LINKS.contact}>Contactformulier</a></li>
            <li><a href="tel:+32469409761">+32 469 40 97 61</a></li>
            <li><a href="mailto:artattackroom@gmail.com">artattackroom@gmail.com</a></li>
          </ul>
        </div>
      </div>
      <div className="fbot">
        <span>© 2026 Art Attack Room</span>
        <div className="drips">
          <i className="drip" style={{ color: "var(--blauw)" }} /><i className="drip" style={{ color: "var(--violet)" }} />
          <i className="drip" style={{ color: "var(--turkoois)" }} /><i className="drip" style={{ color: "var(--geel)" }} />
          <i className="drip" style={{ color: "var(--flamingo)" }} />
        </div>
        <span>
          <a className="flnk" href="/sitemap">Sitemap</a> · <a className="flnk" href={LINKS.privacy}>Privacybeleid</a> ·{" "}
          <a className="flnk" href={LINKS.voorwaarden}>Algemene voorwaarden</a> ·{" "}
          <button type="button" className="flnk ck-voetlink" onClick={openInstellingen}>Cookie-instellingen</button>
        </span>
      </div>
    </div>
    <CookieBanner />
    <style dangerouslySetInnerHTML={{ __html: VOET_CSS }} />
    </footer>
  );
}

const VOET_CSS = `
.ck-voetlink{background:none;border:none;border-bottom:1px solid rgba(255,255,255,.25);padding:0;font:inherit;color:inherit;cursor:pointer}
.ck-voetlink:hover{color:var(--paper);border-bottom-color:var(--koraal)}
footer .fgrid-kort{grid-template-columns:1.2fr 1fr 1fr 1fr;align-items:start}
footer .fadres{display:inline-block;font-size:14.5px;line-height:1.7;color:#B9B5AE;text-decoration:none}
footer .fadres:hover{color:var(--paper)}
footer .fadres .fpijl{color:var(--koraal)}
footer .fbtw{margin-top:8px;font-size:13px;color:#8D8880}
@media (max-width: 820px){footer .fgrid-kort{grid-template-columns:1fr 1fr;gap:28px}}
`;

import { LINKS } from "../../lib/website/links";
import { openInstellingen } from "../../lib/website/toestemming";
import CookieBanner from "./CookieBanner";
import { BT } from "./Teksten";
import { esc } from "../../lib/website/tekstHtml";

// Voettekst van de website — bewust kort (advies bureau, dec 2026): adres (met
// een link naar Google Maps), btw-nummer, Formules en Contact. Alle andere
// pagina's staan op /sitemap. Hier hangt ook de cookiebanner aan, en de link
// om de cookiekeuze achteraf te wijzigen.
export const ADRES = { straat: "Oudenaardsesteenweg 701", gemeente: "9420 Erpe-Mere" };
export const BTW = "BE 1036.174.883";
// Google-reviews: opent ons bedrijfsprofiel in Google Maps (met de reviews).
export const REVIEWS = "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Art Attack Room Erpe-Mere");
export const MAPS = "https://www.google.com/maps/search/?api=1&query=" +
  encodeURIComponent("Art Attack Room, Oudenaardsesteenweg 701, 9420 Erpe-Mere");

// Sociale kanalen: naam, adres, icoon (eenvoudige vectorpaden, 24x24).
export const SOCIAAL = [
  ["Instagram", "https://www.instagram.com/artattackroom/",
   "M12 2.2c3.2 0 3.6 0 4.8.1 3.3.1 4.8 1.7 4.9 4.9.1 1.3.1 1.6.1 4.8s0 3.6-.1 4.8c-.1 3.2-1.7 4.8-4.9 4.9-1.3.1-1.6.1-4.8.1s-3.6 0-4.8-.1c-3.3-.1-4.8-1.7-4.9-4.9C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.8C2.4 3.9 3.9 2.4 7.2 2.3 8.4 2.2 8.8 2.2 12 2.2zm0 4.6a5.2 5.2 0 1 0 0 10.4 5.2 5.2 0 0 0 0-10.4zm0 8.6a3.4 3.4 0 1 1 0-6.8 3.4 3.4 0 0 1 0 6.8zm5.4-9.9a1.2 1.2 0 1 0 0 2.4 1.2 1.2 0 0 0 0-2.4z"],
  ["Facebook", "https://www.facebook.com/profile.php?id=61568256254347",
   "M24 12a12 12 0 1 0-13.9 11.9v-8.4H7.1V12h3V9.4c0-3 1.8-4.7 4.5-4.7 1.3 0 2.7.2 2.7.2v3h-1.5c-1.5 0-2 .9-2 1.9V12h3.4l-.5 3.5h-2.9v8.4A12 12 0 0 0 24 12z"],
  ["LinkedIn", "https://www.linkedin.com/company/105666137/",
   "M20.4 20.5h-3.6v-5.6c0-1.3 0-3-1.8-3s-2.1 1.4-2.1 2.9v5.7H9.4V9h3.4v1.6c.5-.9 1.6-1.8 3.4-1.8 3.6 0 4.3 2.4 4.3 5.5v6.2zM5.3 7.4a2.1 2.1 0 1 1 0-4.2 2.1 2.1 0 0 1 0 4.2zM7.1 20.5H3.6V9h3.5v11.5zM22.2 0H1.8C.8 0 0 .8 0 1.7v20.6c0 .9.8 1.7 1.8 1.7h20.4c1 0 1.8-.8 1.8-1.7V1.7C24 .8 23.2 0 22.2 0z"],
  ["TikTok", "https://www.tiktok.com/@atelierdoenartattackroom",
   "M12.5 0h3.9c.2 1.9 1.3 3.7 3 4.6.9.5 1.9.8 3 .8v3.9c-2.1 0-4.1-.6-5.9-1.8v8.1A7.6 7.6 0 1 1 9 8v4a3.6 3.6 0 1 0 3.5 3.6V0z"],
];

export default function Voet() {
  return (
    <footer><div className="wrap">
      <div className="fgrid fgrid-kort">
        <div>
          <a className="brand" href={LINKS.home}><img src="/ontwerp/logo.png" alt="Art Attack Room" /></a>
        </div>
        <div>
          <p className="fkop"><BT k="voet.adres-kop">Adres</BT></p>
          <a className="fadres" href={MAPS} target="_blank" rel="noopener noreferrer">
            <span className="fpin" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16"><path fill="#EA4335" d="M12 1.5a7.5 7.5 0 0 0-7.5 7.5c0 5.6 7.5 13.5 7.5 13.5S19.5 14.6 19.5 9A7.5 7.5 0 0 0 12 1.5z"/><circle cx="12" cy="9" r="2.8" fill="#7A1A12"/></svg></span>
            <BT k="voet.adres" html={`${esc(ADRES.straat)}<br>${esc(ADRES.gemeente)}`} />
          </a>
        </div>
        <div>
          <p className="fkop fkop-link"><a href={LINKS.formules}><BT k="voet.formules">Formules</BT></a></p>
          <ul>
            <li><a href={REVIEWS} target="_blank" rel="noopener noreferrer"><BT k="voet.reviews">Reviews</BT></a></li>
            <li><a href="/faq"><BT k="voet.faq">FAQ</BT></a></li>
          </ul>
        </div>
        <div>
          <p className="fkop"><BT k="voet.contact-kop">Contact</BT></p>
          <ul className="fcontact">
            <li><a href={LINKS.contact}><span className="fic" aria-hidden="true">✎</span><BT className="ftx" k="voet.contactformulier">Contactformulier</BT></a></li>
            <li><a href="tel:+32469409761"><span className="fic" aria-hidden="true">☎</span><span className="ftx">+32 469 40 97 61</span></a></li>
            <li><a href="mailto:artattackroom@gmail.com"><span className="fic" aria-hidden="true">✉</span><span className="ftx">artattackroom@gmail.com</span></a></li>
          </ul>
        </div>
        <div>
          <p className="fkop"><BT k="voet.volg-ons">Volg ons</BT></p>
          <div className="fsociaal">
            {SOCIAAL.map(([naam, url, pad]) => (
              <a key={naam} href={url} target="_blank" rel="noopener noreferrer" aria-label={naam} title={naam}>
                <svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d={pad} /></svg>
              </a>
            ))}
          </div>
        </div>
      </div>
      <div className="fbot">
        <BT k="voet.copyright">{`© 2026 Art Attack Room · BTW ${BTW}`}</BT>
        <div className="drips">
          <i className="drip" style={{ color: "var(--blauw)" }} /><i className="drip" style={{ color: "var(--violet)" }} />
          <i className="drip" style={{ color: "var(--turkoois)" }} /><i className="drip" style={{ color: "var(--geel)" }} />
          <i className="drip" style={{ color: "var(--flamingo)" }} />
        </div>
        <span>
          <a className="flnk" href="/sitemap"><BT k="voet.sitemap">Sitemap</BT></a> · <a className="flnk" href={LINKS.privacy}><BT k="voet.privacy">Privacybeleid</BT></a> ·{" "}
          <a className="flnk" href={LINKS.voorwaarden}><BT k="voet.voorwaarden">Algemene voorwaarden</BT></a> ·{" "}
          <button type="button" className="flnk ck-voetlink" onClick={openInstellingen}><BT k="voet.cookies">Cookie-instellingen</BT></button>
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
footer .fgrid-kort{grid-template-columns:1fr 1.1fr .8fr 1.3fr 1fr;align-items:start}
footer .fadres{display:inline-flex;gap:8px;align-items:flex-start;font-size:14.5px;line-height:1.7;color:#B9B5AE;text-decoration:none}
footer .fadres:hover{color:var(--paper)}
footer .fpin{flex:none;margin-top:4px}
footer .fkop-link a{color:var(--paper);text-decoration:none}
footer .fkop-link a:hover{color:var(--koraal)}
footer .fcontact a{display:inline-flex;align-items:center;gap:9px;text-decoration:none}
/* Links duidelijk klikbaar (Robin, 3 dec 2026): lichter, met een fijne onderlijn. */
footer .fgrid-kort ul a, footer .fcontact a span.ftx, footer .fadres > span:last-child{color:#E7E3DB;text-decoration:underline;text-decoration-color:rgba(255,255,255,.28);text-underline-offset:4px;text-decoration-thickness:1px}
footer .fgrid-kort ul a:hover, footer .fcontact a:hover span.ftx, footer .fadres:hover > span:last-child{color:var(--paper);text-decoration-color:var(--koraal)}
footer .fcontact a:hover{color:var(--paper)}
footer .fic{display:inline-grid;place-items:center;width:26px;height:26px;border-radius:50%;border:1px solid rgba(255,255,255,.18);font-size:12px;color:var(--koraal);flex:none}
footer .fsociaal{display:flex;gap:10px;flex-wrap:wrap}
footer .fsociaal a{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;border:1px solid rgba(255,255,255,.18);color:#B9B5AE;transition:color .2s,border-color .2s,transform .2s}
footer .fsociaal a:hover{color:var(--paper);border-color:var(--koraal);transform:translateY(-2px)}
@media (max-width: 820px){footer .fgrid-kort{grid-template-columns:1fr 1fr;gap:28px}}
`;

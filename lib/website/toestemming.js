// Cookietoestemming voor de website, met Google Consent Mode v2.
//
// Regels die hier gevolgd worden (GBA-cookiechecklist; Robin, nov 2026):
//  - "Alles accepteren" en "Alles weigeren" op dezelfde (eerste) laag, even
//    groot; weigeren mag niet moeilijker zijn dan accepteren.
//  - Niets is vooraf aangevinkt; zonder keuze geldt "geweigerd".
//  - De keuze is op elk moment te wijzigen (link "Cookie-instellingen" in de
//    voettekst), even eenvoudig als ze gegeven werd.
//  - Consent Mode: de standaard ("denied" voor alle vier de signalen) moet
//    gezet zijn vóór er een Google-tag laadt — zie STANDAARD_SCRIPT, dat in
//    de <head> van elke websitepagina staat.
//
// De keuze zelf wordt in localStorage bewaard (strikt noodzakelijk: zonder
// zou de banner op elke pagina terugkomen). Na 6 maanden vragen we opnieuw.
//
// Verhoog VERSIE als de soorten cookies wijzigen (bv. een nieuwe dienst):
// dan krijgt iedereen de vraag opnieuw.

export const VERSIE = 1;
const SLEUTEL = "aar-toestemming";
const GELDIG_MS = 182 * 24 * 60 * 60 * 1000;
export const OPEN_EVENT = "aar-cookie-instellingen";
// Wordt verstuurd zodra de bezoeker een keuze maakt of wijzigt, zodat de
// meting (components/Meting.js) meteen de juiste tags laadt.
export const KEUZE_EVENT = "aar-toestemming-gewijzigd";

// Loopt als inline script in <head>, vóór alles (en maar één keer, ook als
// React de <head> opnieuw opbouwt). Zet de standaard op
// geweigerd en past meteen een eerder bewaarde keuze toe, zodat een
// terugkerende bezoeker geen flits van "geweigerd" krijgt.
export const STANDAARD_SCRIPT = `
(function(){
if (window.__aarConsent) return; window.__aarConsent = true;
window.dataLayer = window.dataLayer || [];
window.gtag = window.gtag || function(){dataLayer.push(arguments);};
var gtag = window.gtag;
gtag('consent', 'default', {
  ad_storage: 'denied', ad_user_data: 'denied', ad_personalization: 'denied',
  analytics_storage: 'denied', wait_for_update: 500
});
gtag('set', 'ads_data_redaction', true);
try {
  var k = JSON.parse(localStorage.getItem('${SLEUTEL}') || 'null');
  if (k && k.versie === ${VERSIE} && Date.now() - k.tijd < ${GELDIG_MS}) {
    gtag('consent', 'update', {
      analytics_storage: k.statistiek ? 'granted' : 'denied',
      ad_storage: k.marketing ? 'granted' : 'denied',
      ad_user_data: k.marketing ? 'granted' : 'denied',
      ad_personalization: k.marketing ? 'granted' : 'denied'
    });
  }
} catch (e) {}
})();
`;

export function leesKeuze() {
  try {
    const k = JSON.parse(window.localStorage.getItem(SLEUTEL) || "null");
    if (!k || k.versie !== VERSIE || Date.now() - k.tijd > GELDIG_MS) return null;
    return k;
  } catch { return null; }
}

export function bewaarKeuze({ statistiek, marketing }) {
  const k = { versie: VERSIE, tijd: Date.now(), statistiek: !!statistiek, marketing: !!marketing };
  try { window.localStorage.setItem(SLEUTEL, JSON.stringify(k)); } catch { /* opslag geblokkeerd */ }
  if (typeof window.gtag === "function") {
    window.gtag("consent", "update", {
      analytics_storage: k.statistiek ? "granted" : "denied",
      ad_storage: k.marketing ? "granted" : "denied",
      ad_user_data: k.marketing ? "granted" : "denied",
      ad_personalization: k.marketing ? "granted" : "denied",
    });
  }
  try { window.dispatchEvent(new CustomEvent(KEUZE_EVENT, { detail: k })); } catch { /* oude browser */ }
  return k;
}

export function openInstellingen() {
  window.dispatchEvent(new Event(OPEN_EVENT));
}

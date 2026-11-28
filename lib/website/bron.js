// Onthoudt waar een bezoeker vandaan kwam, zodat een contactaanvraag kan
// meegeven via welke campagne ze binnenkwam (Robin, nov 2026).
//
// Bewaard in sessionStorage: enkel voor dit tabblad en deze sessie, en het
// verlaat de browser pas als de bezoeker zelf een formulier verstuurt.
// We bewaren campagnegegevens uit de link (utm_*), of er een Google Ads-klik
// was (ja/nee) en de eerste pagina — NIET de klik-ID zelf (gclid). Die is een
// advertentie-identificator; die bewaren we pas als er een cookiebanner met
// toestemming is (stap 3 van het stappenplan).
const SLEUTEL = "aar-bron";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
const KLIK = ["gclid", "gbraid", "wbraid"];

function lees() {
  try { return JSON.parse(window.sessionStorage.getItem(SLEUTEL) || "null"); } catch { return null; }
}

// Op elke websitepagina aanroepen (gebeurt in de navigatie). De eerste
// pagina van de sessie telt; een latere link mét campagnegegevens (bv. een
// tweede advertentie) overschrijft die wel.
export function vangBron() {
  if (typeof window === "undefined") return;
  const q = new URLSearchParams(window.location.search);
  const heeftCampagne = UTM.some(k => q.get(k)) || KLIK.some(k => q.get(k));
  if (lees() && !heeftCampagne) return;

  const bron = {};
  for (const k of UTM) if (q.get(k)) bron[k] = q.get(k).slice(0, 150);
  if (KLIK.some(k => q.get(k))) bron.googleAds = "ja";
  bron.landing = window.location.pathname;
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.host !== window.location.host) bron.verwijzer = ref.host;
  } catch { /* ongeldige verwijzer: negeren */ }
  try { window.sessionStorage.setItem(SLEUTEL, JSON.stringify(bron)); } catch { /* opslag geblokkeerd: geen bron */ }
}

export function haalBron() {
  if (typeof window === "undefined") return {};
  return lees() || {};
}

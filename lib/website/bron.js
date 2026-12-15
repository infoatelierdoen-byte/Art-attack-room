// Onthoudt waar een bezoeker vandaan kwam, zodat een boeking, cadeaubon of
// contactaanvraag kan meegeven via welk kanaal en welke campagne ze
// binnenkwam (Robin, nov 2026). Zie ook lib/herkomst.js op de server.
//
// Bewaard in sessionStorage: enkel voor dit tabblad en deze sessie, en het
// verlaat de browser pas als de bezoeker zelf een formulier verstuurt.
// Klik-ID's van Google en Meta (gclid, gbraid, wbraid, fbclid) blijven in de
// browser; haalHerkomst() stuurt ze enkel mee als de bezoeker toestemming gaf
// voor marketingcookies. De server bewaart ze ook enkel in dat geval.
import { leesKeuze } from "./toestemming";

const SLEUTEL = "aar-bron";
const UTM = ["utm_source", "utm_medium", "utm_campaign", "utm_term", "utm_content"];
const KLIK = ["gclid", "gbraid", "wbraid"];
const META_KLIK = ["fbclid"];

function lees() {
  try { return JSON.parse(window.sessionStorage.getItem(SLEUTEL) || "null"); } catch { return null; }
}

// Op elke websitepagina aanroepen (gebeurt in de navigatie). De eerste
// pagina van de sessie telt; een latere link mét campagnegegevens (bv. een
// tweede advertentie) overschrijft die wel.
export function vangBron() {
  if (typeof window === "undefined") return;
  const q = new URLSearchParams(window.location.search);
  const heeftCampagne = UTM.some(k => q.get(k)) || KLIK.some(k => q.get(k)) || META_KLIK.some(k => q.get(k));
  if (lees() && !heeftCampagne) return;

  const bron = {};
  for (const k of UTM) if (q.get(k)) bron[k] = q.get(k).slice(0, 150);
  if (KLIK.some(k => q.get(k))) bron.googleAds = "ja";
  if (META_KLIK.some(k => q.get(k))) bron.metaAds = "ja";
  const klik = {};
  for (const k of [...KLIK, ...META_KLIK]) if (q.get(k)) klik[k] = q.get(k).slice(0, 300);
  if (Object.keys(klik).length) bron.klik = klik;
  bron.landing = window.location.pathname;
  try {
    const ref = document.referrer ? new URL(document.referrer) : null;
    if (ref && ref.host !== window.location.host) bron.verwijzer = ref.host;
  } catch { /* ongeldige verwijzer: negeren */ }
  try { window.sessionStorage.setItem(SLEUTEL, JSON.stringify(bron)); } catch { /* opslag geblokkeerd: geen bron */ }
}

// Voor de mail van het contactformulier: zonder klik-ID's.
export function haalBron() {
  if (typeof window === "undefined") return {};
  const { klik, ...rest } = lees() || {};
  return rest;
}

function cookie(naam) {
  const m = document.cookie.match(new RegExp("(?:^|; )" + naam + "=([^;]*)"));
  return m ? decodeURIComponent(m[1]) : "";
}

// Voor boekingen, cadeaubonnen en aanvragen: de herkomst, met de klik-ID's en
// Meta's _fbc/_fbp-cookies erbij als de bezoeker marketing toestond.
export function haalHerkomst() {
  if (typeof window === "undefined") return {};
  const { klik, ...rest } = lees() || {};
  const keuze = leesKeuze();
  if (!keuze || !keuze.marketing) return { ...rest, toestemming: { marketing: false } };
  const uit = { ...rest, ...(klik || {}), toestemming: { marketing: true } };
  const fbc = cookie("_fbc"), fbp = cookie("_fbp");
  if (fbc) uit.fbc = fbc;
  if (fbp) uit.fbp = fbp;
  return uit;
}

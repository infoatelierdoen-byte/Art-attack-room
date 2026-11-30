// Herkomst en doelgroep van boekingen, cadeaubonnen en aanvragen (Robin, nov 2026).
//
// Doel: per kanaal en per doelgroep zien hoeveel mensen effectief betalen en
// hoeveel er een aanvraag doen, om de kost per klant (CAC) te berekenen.
//
// De browser stuurt mee wat lib/website/bron.js onthield. Hier wordt dat
// opgekuist tot een vaste, beperkte set velden. Klik-ID's van Google en Meta
// (gclid, gbraid, wbraid, fbclid, en Meta's _fbc/_fbp) zijn advertentie-
// identificatoren: die bewaren we ENKEL als de bezoeker toestemming gaf voor
// marketingcookies. Zonder toestemming blijft alleen over wat in de link
// stond (utm-campagnegegevens), de eerste pagina en de verwijzende site.

const VELDEN = {
  utm_source: 100, utm_medium: 100, utm_campaign: 150, utm_term: 150, utm_content: 150,
  landing: 300, verwijzer: 300, googleAds: 5, metaAds: 5,
};
const KLIK_VELDEN = { gclid: 200, gbraid: 200, wbraid: 200, fbclid: 300, fbc: 400, fbp: 200 };

function schoon(waarde, max) {
  return String(waarde ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
}

// Geeft een object terug dat veilig in de database kan, met `kanaal` erbij.
function schoonHerkomst(ruw) {
  const r = ruw && typeof ruw === "object" ? ruw : {};
  const uit = {};
  for (const [k, max] of Object.entries(VELDEN)) {
    const w = schoon(r[k], max);
    if (w) uit[k] = w;
  }
  const marketing = r.toestemming === true || (r.toestemming && r.toestemming.marketing === true);
  if (marketing) {
    for (const [k, max] of Object.entries(KLIK_VELDEN)) {
      const w = schoon(r[k], max);
      if (w && /^[\w.\-~]+$/.test(w)) uit[k] = w;
    }
    uit.marketing = true;
  }
  uit.kanaal = kanaal(uit, r);
  return uit;
}

// Eén woord per bron, zodat het overzicht per kanaal kan tellen.
//   google_ads, meta_ads, google_organisch, meta_organisch, ander, direct
function kanaal(h, ruw = {}) {
  const bron = String(h.utm_source || "").toLowerCase();
  const medium = String(h.utm_medium || "").toLowerCase();
  const betaald = /^(cpc|ppc|paid|paidsocial|paid_social|paid-social|cpm|ads?)$/.test(medium);
  if (h.gclid || h.gbraid || h.wbraid || h.googleAds === "ja" || ruw.googleAds === "ja" ||
      (/google/.test(bron) && betaald)) return "google_ads";
  if (h.fbclid || h.metaAds === "ja" || ruw.metaAds === "ja" ||
      (/(facebook|instagram|meta|fb|ig)/.test(bron) && betaald)) return "meta_ads";
  const verwijzer = String(h.verwijzer || "").toLowerCase();
  if (/(^|\.)google\./.test(verwijzer) || /(^|\.)bing\.com$/.test(verwijzer)) return "google_organisch";
  if (/(facebook|instagram|fb\.com|l\.messenger)/.test(verwijzer) || /(facebook|instagram)/.test(bron)) return "meta_organisch";
  if (verwijzer || bron) return "ander";
  return "direct";
}

// Doelgroep van een online boeking: per formule, en bij Action Painting per
// groepsgrootte (een duo is een ander publiek dan een vriendengroep).
function doelgroepBoeking(serviceCode, partySize) {
  const code = String(serviceCode || "");
  if (code.startsWith("blacklight")) return "blacklight";
  if (code === "fluid_art") return "fluid_art";
  if (code === "spin_art") return "spin_art";
  if (code === "action_painting") return Number(partySize) <= 2 ? "duo" : "kleine_groep";
  return code || "onbekend";
}

function doelgroepAanvraag(soort) {
  if (soort === "teambuilding") return "teambuilding";
  if (soort === "groepen") return "groepen";
  return "algemeen";
}

const DOELGROEP_NAMEN = {
  duo: "Duo / date",
  kleine_groep: "Kleine groep (3–5)",
  blacklight: "Blacklight",
  fluid_art: "Fluid Art",
  spin_art: "Spin Art",
  teambuilding: "Teambuilding",
  groepen: "Groepen / vrijgezellen",
  algemeen: "Algemene vraag",
  cadeaubon: "Cadeaubon",
};

const KANAAL_NAMEN = {
  google_ads: "Google Ads",
  meta_ads: "Meta-advertenties",
  google_organisch: "Google (gratis)",
  meta_organisch: "Facebook/Instagram (gratis)",
  ander: "Andere website",
  direct: "Rechtstreeks / onbekend",
  manueel: "Manueel ingevoerd (telefoon/mail)",
};

module.exports = {
  schoonHerkomst, kanaal, doelgroepBoeking, doelgroepAanvraag,
  DOELGROEP_NAMEN, KANAAL_NAMEN,
};

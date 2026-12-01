// De contactformulieren van de website en hun controle. Eén bestand voor de
// pagina's én de API-route, zodat de velden op beide plaatsen dezelfde zijn.
// Zonder server te testen (zie contact_test.js).
//
// Drie formulieren (Robin, nov 2026): een algemeen, en een apart voor
// teambuilding en voor groepen — elk met een eigen adres en een eigen
// bedankpagina, zodat Google Ads ze als aparte conversies kan meten.

// type: text | email | tel | number | date | select | checkbox | textarea
// max: maximale lengte; verplicht: moet ingevuld zijn; volle: neemt de volle
// breedte (anders twee naast elkaar waar dat past).
// Optionele vraag in elk formulier: vangt op wat geen enkele meetcode ziet
// (mond-tot-mond, voorbij gereden, een cadeaubon gekregen, ...).
const LEREN_KENNEN = [
  "Google", "Instagram", "Facebook", "TikTok", "Via vrienden of familie",
  "Een cadeaubon gekregen", "Voorbij gereden", "Al eerder geweest", "Andere",
];

const SOORTEN = {
  algemeen: {
    pad: "/contact",
    titel: "Contact",
    intro: "Een vraag over een workshop, een cadeaubon of een boeking? Stuur ons een bericht.",
    mailLabel: "Contactformulier",
    velden: [
      { naam: "naam", label: "Naam", type: "text", verplicht: true, max: 120, autoComplete: "name" },
      { naam: "email", label: "E-mail", type: "email", verplicht: true, max: 200, autoComplete: "email" },
      { naam: "telefoon", label: "Telefoon (optioneel)", type: "tel", max: 40, autoComplete: "tel" },
      { naam: "onderwerp", label: "Waarover gaat het?", type: "select", max: 80,
        keuzes: ["Een workshop", "Op locatie", "Keramiek of houtbrand", "Cadeaubon", "Een bestaande boeking", "Andere vraag"],
        standaard: "Andere vraag" },
      { naam: "leren_kennen", label: "Hoe heb je ons leren kennen?", type: "select", max: 60, volle: true,
        plaatshouder: "Kies (optioneel)", standaard: "", keuzes: LEREN_KENNEN },
      { naam: "bericht", label: "Je bericht", type: "textarea", verplicht: true, max: 5000, minLengte: 5 },
    ],
  },
  teambuilding: {
    pad: "/contact/teambuilding",
    titel: "Teambuilding aanvragen",
    intro: "Vertel ons met hoeveel jullie zijn en wanneer, dan maken we een voorstel op maat.",
    mailLabel: "Teambuilding-aanvraag",
    velden: [
      { naam: "naam", label: "Naam", type: "text", verplicht: true, max: 120, autoComplete: "name" },
      { naam: "bedrijf", label: "Bedrijf", type: "text", verplicht: true, max: 120, autoComplete: "organization" },
      { naam: "email", label: "E-mail", type: "email", verplicht: true, max: 200, autoComplete: "email" },
      { naam: "telefoon", label: "Telefoon", type: "tel", max: 40, autoComplete: "tel" },
      { naam: "personen", label: "Aantal deelnemers", type: "number", verplicht: true, max: 5 },
      { naam: "datum", label: "Gewenste datum of periode", type: "text", max: 80, plaatshouder: "bv. 14 maart of eind april" },
      { naam: "locatie", label: "Waar?", type: "select", max: 60, volle: true,
        keuzes: ["In het atelier in Erpe-Mere", "Op onze locatie", "Weet ik nog niet"], standaard: "Weet ik nog niet" },
      { naam: "factuur", label: "Factuur op naam van het bedrijf", type: "checkbox" },
      { naam: "leren_kennen", label: "Hoe heb je ons leren kennen?", type: "select", max: 60, volle: true,
        plaatshouder: "Kies (optioneel)", standaard: "", keuzes: LEREN_KENNEN },
      { naam: "bericht", label: "Nog iets dat we moeten weten? (optioneel)", type: "textarea", max: 5000 },
    ],
  },
  groepen: {
    pad: "/contact/groepen",
    titel: "Groep of vrijgezellen",
    intro: "Vrijgezellenfeest, verjaardag of gewoon met vrienden? Laat weten met hoeveel jullie zijn en wanneer.",
    mailLabel: "Groepsaanvraag",
    velden: [
      { naam: "naam", label: "Naam", type: "text", verplicht: true, max: 120, autoComplete: "name" },
      { naam: "email", label: "E-mail", type: "email", verplicht: true, max: 200, autoComplete: "email" },
      { naam: "telefoon", label: "Telefoon", type: "tel", max: 40, autoComplete: "tel" },
      { naam: "gelegenheid", label: "Gelegenheid", type: "select", max: 60,
        keuzes: ["Vrijgezellenfeest", "Verjaardag", "Gezinsuitstap", "Met vrienden", "Andere"], standaard: "Vrijgezellenfeest" },
      { naam: "personen", label: "Aantal personen", type: "number", verplicht: true, max: 5 },
      { naam: "datum", label: "Gewenste datum (optioneel)", type: "date", max: 40 },
      { naam: "leren_kennen", label: "Hoe heb je ons leren kennen?", type: "select", max: 60, volle: true,
        plaatshouder: "Kies (optioneel)", standaard: "", keuzes: LEREN_KENNEN },
      { naam: "bericht", label: "Nog iets dat we moeten weten? (optioneel)", type: "textarea", max: 5000 },
    ],
  },
};

// Waar iemand vandaan kwam (zie lib/website/bron.js). Enkel campagnegegevens
// uit de link en of er een Google Ads-klik was — niet de klik-ID zelf; die
// bewaren we pas zodra er een cookiebanner met toestemming is.
const BRON_VELDEN = {
  utm_source: 100, utm_medium: 100, utm_campaign: 150, utm_term: 150, utm_content: 150,
  googleAds: 5, landing: 300, verwijzer: 300,
};

// Wie het formulier sneller dan dit invult en verstuurt, is vrijwel zeker
// een bot. Zo'n bericht krijgt een "gelukt" te zien maar wordt niet gemaild,
// zodat de bot niet leert wat hem tegenhield.
const MIN_INVULTIJD_MS = 3000;

function schoon(waarde, max) {
  return String(waarde ?? "").replace(/\u0000/g, "").trim().slice(0, max);
}

// Geeft { ok: true, soort, bericht, bron } of { ok: false, fout } of
// { ok: true, spam: true }. `bericht` bevat enkel de velden van dat formulier.
function controleerContact(invoer, nu = Date.now()) {
  const b = invoer || {};

  // Honingpot: een veld dat mensen niet zien maar bots wel invullen.
  if (schoon(b.website, 200)) return { ok: true, spam: true };
  // Het formulier stuurt altijd mee wanneer het geopend werd. Ontbreekt dat,
  // dan komt het bericht niet uit ons formulier (externe audit, dec 2026).
  const gestart = Number(b.gestart);
  if (!Number.isFinite(gestart) || nu - gestart < MIN_INVULTIJD_MS) return { ok: true, spam: true };

  const soort = SOORTEN[b.soort] ? b.soort : "algemeen";
  const bericht = {};
  for (const v of SOORTEN[soort].velden) {
    if (v.type === "checkbox") { bericht[v.naam] = b[v.naam] === true; continue; }
    let w = schoon(b[v.naam], v.max);
    if (v.type === "select" && !v.keuzes.includes(w)) w = v.standaard;
    // plaatshouder = optionele keuze: leeg blijft leeg.
    bericht[v.naam] = w;
  }

  for (const v of SOORTEN[soort].velden) {
    const w = bericht[v.naam];
    if (v.verplicht && !w) return { ok: false, fout: `Vul "${v.label}" in.` };
    if (v.minLengte && w.length < v.minLengte) return { ok: false, fout: "Schrijf kort waarover je vraag gaat." };
  }
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(bericht.email)) return { ok: false, fout: "Vul een geldig e-mailadres in." };
  if (bericht.personen && !/^\d{1,4}$/.test(bericht.personen)) return { ok: false, fout: "Vul het aantal als getal in." };
  // Geen nieuwe regels in velden die in de kopregels van de mail kunnen komen.
  const kop = [bericht.naam, bericht.email, bericht.bedrijf, bericht.onderwerp].join("");
  if (/[\r\n]/.test(kop)) return { ok: false, fout: "Ongeldige invoer." };

  const bron = {};
  const ruw = b.bron && typeof b.bron === "object" ? b.bron : {};
  for (const [k, max] of Object.entries(BRON_VELDEN)) {
    const w = schoon(ruw[k], max).replace(/[\r\n]/g, " ");
    if (w) bron[k] = w;
  }

  return { ok: true, soort, bericht, bron };
}

module.exports = { LEREN_KENNEN, SOORTEN, controleerContact, MIN_INVULTIJD_MS };

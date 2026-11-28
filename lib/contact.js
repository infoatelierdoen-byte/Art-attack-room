// Controle van een bericht uit het contactformulier (/contact). Los van de
// API-route, zodat het zonder server te testen is (zie contact_test.js).

const LIMIET = { naam: 120, email: 200, telefoon: 40, onderwerp: 80, datum: 40, personen: 10, bericht: 5000 };

// Keuzes in het formulier. "Andere vraag" is de standaard.
const ONDERWERPEN = [
  "Grote groep (meer dan online te boeken)",
  "Teambuilding",
  "Groepen / vrijgezellen",
  "Op locatie",
  "Keramiek of houtbrand",
  "Cadeaubon",
  "Een bestaande boeking",
  "Andere vraag",
];

// Wie het formulier sneller dan dit invult en verstuurt, is vrijwel zeker
// een bot. Zo'n bericht krijgt een "gelukt" te zien maar wordt niet gemaild,
// zodat de bot niet leert wat hem tegenhield.
const MIN_INVULTIJD_MS = 3000;

function schoon(waarde, max) {
  return String(waarde ?? "").replace(/\u0000/g, "").trim().slice(0, max);
}

// Geeft { ok: true, bericht } of { ok: false, fout } of { ok: true, spam: true }.
function controleerContact(invoer, nu = Date.now()) {
  const b = invoer || {};

  // Honingpot: een veld dat mensen niet zien maar bots wel invullen.
  if (schoon(b.website, 200)) return { ok: true, spam: true };
  const gestart = Number(b.gestart);
  if (Number.isFinite(gestart) && nu - gestart < MIN_INVULTIJD_MS) return { ok: true, spam: true };

  const bericht = {
    naam: schoon(b.naam, LIMIET.naam),
    email: schoon(b.email, LIMIET.email),
    telefoon: schoon(b.telefoon, LIMIET.telefoon),
    onderwerp: ONDERWERPEN.includes(b.onderwerp) ? b.onderwerp : "Andere vraag",
    datum: schoon(b.datum, LIMIET.datum),
    personen: schoon(b.personen, LIMIET.personen),
    bericht: schoon(b.bericht, LIMIET.bericht),
  };

  if (!bericht.naam) return { ok: false, fout: "Vul je naam in." };
  if (!/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(bericht.email)) return { ok: false, fout: "Vul een geldig e-mailadres in." };
  if (bericht.bericht.length < 5) return { ok: false, fout: "Schrijf kort waarover je vraag gaat." };
  if (bericht.personen && !/^\d{1,4}$/.test(bericht.personen)) return { ok: false, fout: "Vul het aantal personen in als getal." };
  // Geen nieuwe regels in velden die in de kopregels van de mail kunnen komen.
  if (/[\r\n]/.test(bericht.naam + bericht.email + bericht.onderwerp)) return { ok: false, fout: "Ongeldige invoer." };

  return { ok: true, bericht };
}

module.exports = { controleerContact, ONDERWERPEN, MIN_INVULTIJD_MS };

// Tests voor de contactformulieren (lib/contact.js).
const { controleerContact, MIN_INVULTIJD_MS, SOORTEN } = require("./lib/contact");

let fouten = 0;
function log(naam, ok, extra = "") {
  if (!ok) fouten++;
  console.log(`${ok ? "PASS" : "FAIL"} — ${naam}${extra ? " :: " + extra : ""}`);
}

const nu = 1_000_000_000;
const lang = nu - MIN_INVULTIJD_MS - 1000;
const goed = { naam: "Marie Peeters", email: "marie@example.be", bericht: "Kunnen we met 14 komen?", gestart: lang };

// ---- algemeen
let u = controleerContact(goed, nu);
log("Algemeen: gewoon bericht aanvaard", u.ok && !u.spam && u.soort === "algemeen" && u.bericht.naam === "Marie Peeters");
log("Onbekende soort wordt algemeen", controleerContact({ ...goed, soort: "hack" }, nu).soort === "algemeen");
log("Onbekend onderwerp wordt 'Andere vraag'", controleerContact({ ...goed, onderwerp: "<script>" }, nu).bericht.onderwerp === "Andere vraag");
log("Gekend onderwerp blijft behouden", controleerContact({ ...goed, onderwerp: "Cadeaubon" }, nu).bericht.onderwerp === "Cadeaubon");
log("Zonder naam geweigerd", !controleerContact({ ...goed, naam: "  " }, nu).ok);
log("Ongeldig e-mailadres geweigerd", !controleerContact({ ...goed, email: "marie@" }, nu).ok);
log("Algemeen: te kort bericht geweigerd", !controleerContact({ ...goed, bericht: "hoi" }, nu).ok);
log("Velden van een ander formulier worden genegeerd", !("bedrijf" in controleerContact({ ...goed, bedrijf: "X" }, nu).bericht));

// ---- teambuilding
const tb = { soort: "teambuilding", naam: "Jan", bedrijf: "Acme NV", email: "jan@acme.be", personen: "25", gestart: lang };
u = controleerContact(tb, nu);
log("Teambuilding: aanvraag zonder bericht aanvaard", u.ok && u.soort === "teambuilding" && u.bericht.bedrijf === "Acme NV");
log("Teambuilding: bedrijf verplicht", !controleerContact({ ...tb, bedrijf: "" }, nu).ok);
log("Teambuilding: aantal deelnemers verplicht", !controleerContact({ ...tb, personen: "" }, nu).ok);
log("Teambuilding: aantal moet een getal zijn", !controleerContact({ ...tb, personen: "veel" }, nu).ok);
log("Teambuilding: factuur is ja/nee", controleerContact({ ...tb, factuur: true }, nu).bericht.factuur === true
  && controleerContact({ ...tb, factuur: "ja" }, nu).bericht.factuur === false);
log("Teambuilding: onbekende locatie wordt standaard", controleerContact({ ...tb, locatie: "Mars" }, nu).bericht.locatie === "Weet ik nog niet");
log("Nieuwe regel in de bedrijfsnaam geweigerd", !controleerContact({ ...tb, bedrijf: "Acme\nBcc: x@y.z" }, nu).ok);

// ---- groepen
const gr = { soort: "groepen", naam: "Lien", email: "lien@example.be", personen: "12", gelegenheid: "Verjaardag", gestart: lang };
u = controleerContact(gr, nu);
log("Groepen: aanvraag aanvaard", u.ok && u.soort === "groepen" && u.bericht.gelegenheid === "Verjaardag");
log("Groepen: aantal personen verplicht", !controleerContact({ ...gr, personen: "" }, nu).ok);

// ---- kopregels, spam, lengte
log("Nieuwe regel in de naam geweigerd (kopregels mail)", !controleerContact({ ...goed, naam: "Marie\nBcc: x@y.z" }, nu).ok);
log("Nieuwe regel in het e-mailadres geweigerd", !controleerContact({ ...goed, email: "a@b.be\nBcc: x@y.z" }, nu).ok);
u = controleerContact({ ...goed, website: "http://spam.example" }, nu);
log("Ingevulde honingpot = spam, stil aanvaard", u.ok && u.spam === true);
u = controleerContact({ ...goed, gestart: nu - 500 }, nu);
log("Te snel ingevuld = spam, stil aanvaard", u.ok && u.spam === true);
u = controleerContact({ ...goed, bericht: "x".repeat(9000) }, nu);
log("Te lang bericht wordt ingekort", u.ok && u.bericht.bericht.length === 5000);

// ---- bron
u = controleerContact({ ...tb, bron: { utm_campaign: "teambuilding-voorjaar", googleAds: "ja", gclid: "ABC123", landing: "/contact/teambuilding" } }, nu);
log("Bron: campagne en Google Ads-klik komen mee", u.bron.utm_campaign === "teambuilding-voorjaar" && u.bron.googleAds === "ja");
log("Bron: klik-ID (gclid) wordt niet doorgegeven", !("gclid" in u.bron));
u = controleerContact({ ...tb, bron: { utm_source: "google\nBcc: x" } }, nu);
log("Bron: geen nieuwe regels", !/\n/.test(u.bron.utm_source));
log("Bron: ontbreekt = leeg", Object.keys(controleerContact(tb, nu).bron).length === 0);

// ---- elk formulier heeft een eigen adres
const paden = Object.values(SOORTEN).map(s => s.pad);
log("Elk formulier heeft een eigen, uniek adres", new Set(paden).size === paden.length, paden.join(" "));

console.log(fouten ? `${fouten} contacttest(s) mislukt.` : "Alle contacttests geslaagd.");
if (fouten) process.exitCode = 1;

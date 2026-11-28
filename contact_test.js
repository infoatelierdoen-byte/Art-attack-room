// Tests voor de controle van het contactformulier (lib/contact.js).
const { controleerContact, MIN_INVULTIJD_MS } = require("./lib/contact");

let fouten = 0;
function log(naam, ok, extra = "") {
  if (!ok) fouten++;
  console.log(`${ok ? "PASS" : "FAIL"} — ${naam}${extra ? " :: " + extra : ""}`);
}

const nu = 1_000_000_000;
const lang = nu - MIN_INVULTIJD_MS - 1000;
const goed = { naam: "Marie Peeters", email: "marie@example.be", bericht: "Kunnen we met 14 komen?", gestart: lang };

let u = controleerContact(goed, nu);
log("Een gewoon bericht wordt aanvaard", u.ok && !u.spam && u.bericht.naam === "Marie Peeters");
log("Onbekend onderwerp wordt 'Andere vraag'", controleerContact({ ...goed, onderwerp: "<script>" }, nu).bericht.onderwerp === "Andere vraag");
log("Gekend onderwerp blijft behouden", controleerContact({ ...goed, onderwerp: "Teambuilding" }, nu).bericht.onderwerp === "Teambuilding");

log("Zonder naam geweigerd", !controleerContact({ ...goed, naam: "  " }, nu).ok);
log("Ongeldig e-mailadres geweigerd", !controleerContact({ ...goed, email: "marie@" }, nu).ok);
log("Te kort bericht geweigerd", !controleerContact({ ...goed, bericht: "hoi" }, nu).ok);
log("Aantal personen moet een getal zijn", !controleerContact({ ...goed, personen: "veel" }, nu).ok);
log("Aantal personen als getal aanvaard", controleerContact({ ...goed, personen: "14" }, nu).ok);

log("Nieuwe regel in de naam geweigerd (kopregels mail)", !controleerContact({ ...goed, naam: "Marie\nBcc: x@y.z" }, nu).ok);
log("Nieuwe regel in het e-mailadres geweigerd", !controleerContact({ ...goed, email: "a@b.be\nBcc: x@y.z" }, nu).ok);

u = controleerContact({ ...goed, website: "http://spam.example" }, nu);
log("Ingevulde honingpot = spam, stil aanvaard", u.ok && u.spam === true);
u = controleerContact({ ...goed, gestart: nu - 500 }, nu);
log("Te snel ingevuld = spam, stil aanvaard", u.ok && u.spam === true);

u = controleerContact({ ...goed, bericht: "x".repeat(9000) }, nu);
log("Te lang bericht wordt ingekort", u.ok && u.bericht.bericht.length === 5000);

console.log(fouten ? `${fouten} contacttest(s) mislukt.` : "Alle contacttests geslaagd.");
if (fouten) process.exitCode = 1;

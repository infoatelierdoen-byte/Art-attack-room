// Tests voor herkomst, aanvragen, resultaten en meldingen aan Meta/Google Ads
// (lib/herkomst.js, lib/aanvragen.js, lib/meta.js, migratie 013), op een
// echte (embedded) Postgres, net als de andere tests.
process.env.TZ = "Europe/Brussels";

const path = require("path");
const fs = require("fs");
const EmbeddedPostgres = require("embedded-postgres").default || require("embedded-postgres");

const PROJECT = __dirname;
const DATA_DIR = "/tmp/embedded-pg-data-meting";

function log(label, ok, extra) {
  console.log(`${ok ? "PASS" : "FAIL"} — ${label}${extra ? " :: " + extra : ""}`);
  if (!ok) process.exitCode = 1;
}

async function verwachtFout(fn, patroon) {
  try { await fn(); return false; } catch (e) { return patroon.test(e.message); }
}

function zonderDb() {
  const h = require(path.join(PROJECT, "lib/herkomst.js"));
  const meta = require(path.join(PROJECT, "lib/meta.js"));

  // ── herkomst: klik-ID's enkel met toestemming
  const ruw = { utm_source: "google", utm_medium: "cpc", utm_campaign: "Teambuilding", gclid: "abc123", fbclid: "xyz", googleAds: "ja", landing: "/teambuilding" };
  const zonder = h.schoonHerkomst({ ...ruw, toestemming: { marketing: false } });
  log("Zonder toestemming: geen klik-ID's bewaard", !zonder.gclid && !zonder.fbclid && !zonder.marketing, JSON.stringify(zonder));
  log("Zonder toestemming: kanaal en campagne wel", zonder.kanaal === "google_ads" && zonder.utm_campaign === "Teambuilding");
  const met = h.schoonHerkomst({ ...ruw, toestemming: { marketing: true } });
  log("Met toestemming: klik-ID's bewaard", met.gclid === "abc123" && met.fbclid === "xyz" && met.marketing === true);
  const vies = h.schoonHerkomst({ gclid: "abc<script>", toestemming: { marketing: true }, onbekend: "x", utm_campaign: "a".repeat(500) });
  log("Ongeldige klik-ID en onbekende velden geweigerd, lengte begrensd",
      !vies.gclid && !("onbekend" in vies) && vies.utm_campaign.length === 150);

  // ── kanaal
  log("Kanaal: Google Ads via gclid-vlag", h.kanaal({ googleAds: "ja" }) === "google_ads");
  log("Kanaal: Meta via fbclid-vlag", h.kanaal({ metaAds: "ja" }) === "meta_ads");
  log("Kanaal: Meta via utm (instagram, paid)", h.kanaal({ utm_source: "instagram", utm_medium: "paid" }) === "meta_ads");
  log("Kanaal: Google gratis via verwijzer", h.kanaal({ verwijzer: "www.google.be" }) === "google_organisch");
  log("Kanaal: Instagram gratis via verwijzer", h.kanaal({ verwijzer: "l.instagram.com" }) === "meta_organisch");
  log("Kanaal: andere site", h.kanaal({ verwijzer: "www.uitinvlaanderen.be" }) === "ander");
  log("Kanaal: rechtstreeks", h.kanaal({}) === "direct");

  // ── doelgroep
  log("Doelgroep: Action Painting duo", h.doelgroepBoeking("action_painting", 2) === "duo");
  log("Doelgroep: Action Painting 4 p. = kleine groep", h.doelgroepBoeking("action_painting", 4) === "kleine_groep");
  log("Doelgroep: blacklight_edition = blacklight", h.doelgroepBoeking("blacklight_edition", 3) === "blacklight");
  log("Doelgroep: aanvraag teambuilding", h.doelgroepAanvraag("teambuilding") === "teambuilding");

  // ── Meta: hashing en event
  log("Meta: e-mail gehasht, kleine letters en zonder spaties",
      meta.hash(" Jan@Voorbeeld.be ") === require("crypto").createHash("sha256").update("jan@voorbeeld.be").digest("hex"));
  log("Meta: Belgisch gsm-nummer krijgt landcode", meta.telefoonHash("0477 12 34 56") === meta.hash("32477123456"));
  const ev = meta.bouwEvent({ naam: "Purchase", eventId: "boeking-1", waarde: 120, email: "a@b.be", herkomst: { fbclid: "XY", marketing: true }, tijd: "2026-11-30T10:00:00Z", url: "https://x/y" });
  log("Meta: event met event_id, waarde en fbc uit fbclid",
      ev.event_id === "boeking-1" && ev.custom_data.value === 120 && ev.custom_data.currency === "EUR" &&
      /^fb\.1\.\d+\.XY$/.test(ev.user_data.fbc) && ev.user_data.em.length === 1 && ev.event_source_url === "https://x/y",
      JSON.stringify(ev));
  log("Meta: zonder instellingen gebeurt er niets", meta.ingesteld() === false);
}

async function main() {
  zonderDb();

  if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  const pg = new EmbeddedPostgres({ databaseDir: DATA_DIR, user: "postgres", password: "postgres", port: 54332, persistent: false });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("meting_test");
  process.env.DATABASE_URL = "postgres://postgres:postgres@localhost:54332/meting_test";

  const { Pool } = require("pg");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(fs.readFileSync(path.join(PROJECT, "db/schema.sql"), "utf8"));
    await pool.query(fs.readFileSync(path.join(PROJECT, "db/seed.sql"), "utf8"));
    const m013 = fs.readFileSync(path.join(PROJECT, "db/migrations/013_herkomst_en_aanvragen.sql"), "utf8");
    let ok = true;
    try { await pool.query(m013); await pool.query(m013); } catch (e) { ok = false; console.log("   " + e.message); }
    log("013 draait over het schema en is idempotent", ok);

    const store = require(path.join(PROJECT, "lib/store-sql.js"));
    const aanvragen = require(path.join(PROJECT, "lib/aanvragen.js"));
    const { controleerContact } = require(path.join(PROJECT, "lib/contact.js"));

    // ── boeking met herkomst
    let dag = null, uur = null;
    for (let i = 2; i <= 30 && !uur; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const vrij = (await store.getAvailability("action_painting", iso, 2)).find(s => s.bookable);
      if (vrij) { dag = iso; uur = vrij.start; }
    }
    log("Vrij tijdstip gevonden", !!uur, `${dag} ${uur}`);
    const klant = { name: "Test Duo", email: "duo@test.be", phone: "0477123456", birthDate: "1990-01-01" };
    const { booking } = await store.createBooking({
      serviceCode: "action_painting", dateISO: dag, start: uur, partySize: 2, customer: klant, termsAccepted: true,
      herkomst: { googleAds: "ja", gclid: "GCLID1", utm_campaign: "Duo", landing: "/rage-room-gent", toestemming: { marketing: false } },
    });
    const { rows: [b] } = await pool.query("SELECT herkomst, doelgroep, nieuwe_klant FROM bookings WHERE id = $1", [booking.id]);
    log("Boeking bewaart kanaal, doelgroep en nieuwe klant",
        b.herkomst.kanaal === "google_ads" && b.doelgroep === "duo" && b.nieuwe_klant === true, JSON.stringify(b));
    log("Boeking zonder toestemming bewaart de gclid niet", !b.herkomst.gclid);

    // nog niet betaald → status zegt niet betaald; betaald → wel
    const { betaalStatus } = require(path.join(PROJECT, "lib/betaalstatus.js"));
    const roep = q => betaalStatus(q);
    let s = await roep({ boeking: booking.id });
    log("Status: nog niet betaald", s.code === 200 && s.body.betaald === false, JSON.stringify(s.body));
    await store.markBookingPaid(booking.id);
    s = await roep({ boeking: booking.id });
    log("Status: betaald, met waarde en transactie-ID, zonder persoonsgegevens",
        s.body.betaald === true && s.body.waarde === 120 && s.body.transactieId === `boeking-${booking.id}` &&
        s.body.doelgroep === "duo" && !JSON.stringify(s.body).includes("duo@test.be"), JSON.stringify(s.body));
    log("Status: ongeldige invoer geweigerd", (await roep({ boeking: "1 OR 1=1" })).code === 400);

    // tweede boeking van dezelfde klant = geen nieuwe klant
    let dag2 = null, uur2 = null;
    for (let i = 3; i <= 40 && !uur2; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const vrij = (await store.getAvailability("action_painting", iso, 4)).find(x => x.bookable && !(iso === dag && x.start === uur));
      if (vrij) { dag2 = iso; uur2 = vrij.start; }
    }
    const { booking: tweede } = await store.createBooking({
      serviceCode: "action_painting", dateISO: dag2, start: uur2, partySize: 4, customer: klant, termsAccepted: true,
      herkomst: { verwijzer: "www.google.be", toestemming: { marketing: true } },
    });
    await store.markBookingPaid(tweede.id);
    const { rows: [b2] } = await pool.query("SELECT herkomst, doelgroep, nieuwe_klant FROM bookings WHERE id = $1", [tweede.id]);
    log("Terugkerende klant telt niet als nieuw; kleine groep; Google gratis",
        b2.nieuwe_klant === false && b2.doelgroep === "kleine_groep" && b2.herkomst.kanaal === "google_organisch", JSON.stringify(b2));

    // ── cadeaubon met referentie
    await store.fulfillGiftCardPurchase({
      amount: 75, purchaserName: "Koper", purchaserEmail: "koper@test.be", molliePaymentId: "tr_meting1",
      herkomst: { kanaal: "meta_ads", fbclid: "F1", marketing: true }, ref: "REFabcdefgh12",
    });
    s = await roep({ cadeaubon: "REFabcdefgh12" });
    log("Cadeaubon: status op referentie, met bedrag", s.body.betaald === true && s.body.waarde === 75 && s.body.doelgroep === "cadeaubon", JSON.stringify(s.body));
    log("Cadeaubon: onbekende referentie = niet betaald", (await roep({ cadeaubon: "onbekend12345" })).body.betaald === false);

    // ── aanvragen
    const uitslag = controleerContact({
      soort: "teambuilding", naam: "Els", bedrijf: "Firma", email: "els@firma.be", telefoon: "09 123 45 67",
      personen: "25", leren_kennen: "Google", gestart: 0,
    }, Date.now());
    log("Contact: geldige teambuilding-aanvraag", uitslag.ok && !uitslag.spam, JSON.stringify(uitslag).slice(0, 200));
    const id = await aanvragen.maakAanvraag(uitslag, { googleAds: "ja", gclid: "GCLIDTEAM", toestemming: { marketing: true } });
    await aanvragen.maakAanvraag(controleerContact({ soort: "groepen", naam: "Sofie", email: "s@x.be", personen: "8", gestart: 0 }, Date.now()), { verwijzer: "l.instagram.com" });

    let lijst = await aanvragen.lijstAanvragen();
    log("Aanvragen: beide bewaard, nieuwste eerst, met kanaal", lijst.length === 2 && lijst.some(a => a.kanaal === "google_ads" && a.soort === "teambuilding"),
        JSON.stringify(lijst.map(a => [a.soort, a.kanaal, a.status])));
    log("Aanvragen: filter op status", (await aanvragen.lijstAanvragen({ status: "geboekt" })).length === 0);

    log("Geboekt zonder bedrag geweigerd", await verwachtFout(() => aanvragen.zetAanvraag(id, { status: "geboekt" }), /bedrag/));
    log("Ongeldige status geweigerd", await verwachtFout(() => aanvragen.zetAanvraag(id, { status: "betaald" }), /status/i));
    await aanvragen.zetAanvraag(id, { status: "offerte", notitie: "offerte 25p" });
    await aanvragen.zetAanvraag(id, { status: "geboekt", bedrag: "1.250,50".replace(".", ""), notitie: "akkoord" });
    lijst = await aanvragen.lijstAanvragen({ status: "geboekt" });
    log("Geboekt met bedrag (komma aanvaard)", lijst.length === 1 && lijst[0].bedrag === 1250.5 && lijst[0].geboektOp, JSON.stringify(lijst[0]));

    // ── Google Ads-export
    const csv = await aanvragen.googleAdsCsv();
    const regels = csv.trim().split("\n");
    log("Google Ads-export: kop en één regel met gclid, naam, waarde",
        regels[0] === "Parameters:TimeZone=Europe/Brussels" && regels.length === 3 &&
        /^GCLIDTEAM,Aanvraag geboekt,\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2},1250\.50,EUR$/.test(regels[2]), csv);

    // ── leads (migratie 014)
    const m014 = fs.readFileSync(path.join(PROJECT, "db/migrations/014_leads.sql"), "utf8");
    await pool.query(`INSERT INTO aanvragen (soort, doelgroep, naam, gegevens)
      VALUES ('teambuilding','teambuilding','Oude Aanvraag','{"personen":"30","bedrijf":"Oud BV","leren_kennen":"Google","datum":"maart"}')`);
    let ok14 = true;
    try { await pool.query(m014); await pool.query(m014); } catch (e) { ok14 = false; console.log("   " + e.message); }
    log("014 draait zonder fout en is idempotent", ok14);
    const { rows: [oud] } = await pool.query("SELECT is_lead, personen, klanttype, bedrijf, hoe_bij_ons, gewenste_datum FROM aanvragen WHERE naam = 'Oude Aanvraag'");
    log("014 zet bestaande teambuilding-aanvragen om naar leads",
        oud.is_lead === true && oud.personen === 30 && oud.klanttype === "zakelijk" && oud.bedrijf === "Oud BV" && oud.hoe_bij_ons === "Google" && oud.gewenste_datum === "maart",
        JSON.stringify(oud));
    await pool.query("DELETE FROM aanvragen WHERE naam = 'Oude Aanvraag'");

    let leads = await aanvragen.lijstLeads();
    const els = leads.find(l => l.naam === "Els");
    log("Formulier-leads: teambuilding en groep, algemene vraag niet",
        leads.length === 2 && els && els.personen === 25 && els.klanttype === "zakelijk" && els.bedrijf === "Firma" &&
        els.hoeBijOns === "Google" && els.kanaal === "google_ads" && leads.some(l => l.naam === "Sofie" && l.klanttype === "particulier"),
        JSON.stringify(leads.map(l => [l.naam, l.personen, l.klanttype, l.hoeBijOns, l.kanaal])));
    const algemeenId = await aanvragen.maakAanvraag(controleerContact({ soort: "algemeen", naam: "Vraag", email: "v@x.be", bericht: "hallo daar", gestart: 0 }, Date.now()), {});
    log("Algemene vraag komt niet bij de leads", !(await aanvragen.lijstLeads()).some(l => l.id === algemeenId));

    log("Manuele lead zonder naam geweigerd", await verwachtFout(() => aanvragen.maakLead({ email: "x@y.be" }), /naam/));
    log("Manuele lead met fout e-mailadres geweigerd", await verwachtFout(() => aanvragen.maakLead({ naam: "X", email: "geen-mail" }), /e-mail/));
    const telId = await aanvragen.maakLead({
      naam: "Bart", email: "Bart@Bedrijf.be", telefoon: "0478 00 00 00", klanttype: "zakelijk", bedrijf: "Bedrijf NV",
      personen: "40", workshops: ["Action Painting", "Keramiek", "Bestaat niet"], hoeBijOns: "Via vrienden of familie", gewensteDatum: "juni",
    });
    leads = await aanvragen.lijstLeads();
    const bart = leads.find(l => l.id === telId);
    log("Manuele lead: velden bewaard, onbekende workshop weg, e-mail in kleine letters, kanaal telefoon/mail",
        bart && bart.invoer === "manueel" && bart.personen === 40 && bart.email === "bart@bedrijf.be" &&
        JSON.stringify(bart.workshops) === JSON.stringify(["Action Painting", "Keramiek"]) && bart.kanaal === "manueel",
        JSON.stringify(bart));
    log("Bevestigen zonder bedrag geweigerd", await verwachtFout(() => aanvragen.zetLead(telId, { ...bart, status: "geboekt", bedrag: "" }), /bedrag/));
    await aanvragen.zetLead(telId, { ...bart, personen: 42, workshops: ["Mix van workshops"], status: "geboekt", bedrag: "2100", notitie: "factuur volgt" });
    const bart2 = (await aanvragen.lijstLeads({ status: "geboekt" })).find(l => l.id === telId);
    log("Lead aanpassen en bevestigen met bedrag",
        bart2 && bart2.personen === 42 && bart2.workshops[0] === "Mix van workshops" && bart2.bedrag === 2100 && bart2.notitie === "factuur volgt",
        JSON.stringify(bart2));
    log("Algemene vraag is geen lead en kan niet via zetLead", await verwachtFout(() => aanvragen.zetLead(algemeenId, { naam: "Vraag", status: "nieuw" }), /niet gevonden/));

    // ── resultaten
    const van = new Date(); van.setDate(1);
    const tot = new Date(van.getFullYear(), van.getMonth() + 1, 1);
    const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    const rijen = await aanvragen.resultaten(iso(van), iso(tot));
    const vind = (k, d) => rijen.find(r => r.kanaal === k && r.doelgroep === d) || {};
    log("Resultaten: Google Ads duo = 1 klant, 1 nieuw, €120", vind("google_ads", "duo").klanten === 1 && vind("google_ads", "duo").nieuweKlanten === 1 && vind("google_ads", "duo").omzet === 120, JSON.stringify(rijen));
    log("Resultaten: Google Ads teambuilding = 1 aanvraag, 1 klant, €1250,50",
        vind("google_ads", "teambuilding").aanvragen === 1 && vind("google_ads", "teambuilding").klanten === 1 && vind("google_ads", "teambuilding").omzet === 1250.5);
    log("Resultaten: Instagram groepsaanvraag zonder klant", vind("meta_organisch", "groepen").aanvragen === 1 && vind("meta_organisch", "groepen").klanten === 0);
    log("Resultaten: cadeaubon via Meta-advertentie", vind("meta_ads", "cadeaubon").klanten === 1 && vind("meta_ads", "cadeaubon").omzet === 75);
    log("Resultaten: terugkerende klant telt als klant, niet als nieuw", vind("google_organisch", "kleine_groep").klanten === 1 && vind("google_organisch", "kleine_groep").nieuweKlanten === 0);

    // ── Meta: met instellingen wordt er gemeld (met een nep-fetch)
    process.env.META_PIXEL_ID = "123"; process.env.META_CAPI_TOKEN = "tok";
    const meta = require(path.join(PROJECT, "lib/meta.js"));
    let verstuurd = null;
    const ok2 = await meta.meld({ event_name: "Purchase" }, async (url, opt) => { verstuurd = { url, body: JSON.parse(opt.body) }; return { ok: true }; });
    log("Meta: melding naar de juiste pixel, met het event", ok2 && /\/123\/events\?access_token=tok$/.test(verstuurd.url) && verstuurd.body.data[0].event_name === "Purchase");
    const mislukt = await meta.meld({ event_name: "Purchase" }, async () => { throw new Error("netwerk"); });
    log("Meta: netwerkfout geeft false, geen crash", mislukt === false);
    delete process.env.META_PIXEL_ID; delete process.env.META_CAPI_TOKEN;
  } finally {
    const dbm = require(path.join(PROJECT, "lib/db.js"));
    try { const intern = await dbm.getPool(); intern.on("error", () => {}); await intern.end(); } catch { /* */ }
    pool.on("error", () => {});
    await pool.end();
    await new Promise(r => setTimeout(r, 250));
    await pg.stop();
  }
  console.log(process.exitCode ? "\nEr zijn tests gefaald." : "\nAlle metingtests geslaagd.");
}

main().catch(e => { console.error("FATAL:", e); process.exit(1); });

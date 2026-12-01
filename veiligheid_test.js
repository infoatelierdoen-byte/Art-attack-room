// Tests voor de veiligheidsverbeteringen na de externe audit (dec 2026).
process.env.TZ = "Europe/Brussels";
const path = require("path");
const fs = require("fs");
const EmbeddedPostgres = require("embedded-postgres").default || require("embedded-postgres");

const PROJECT = __dirname;
const DATA_DIR = "/tmp/embedded-pg-data-veiligheid";
function log(label, ok, extra) {
  console.log(`${ok ? "PASS" : "FAIL"} — ${label}${extra ? " :: " + extra : ""}`);
  if (!ok) process.exitCode = 1;
}

// Een nep-request/response voor de API-routes.
function nepReq({ method = "GET", query = {}, body = {}, cookie = "", ip = "1.2.3.4" } = {}) {
  return { method, query, body, headers: { cookie, "x-forwarded-for": ip }, socket: {} };
}
// API-routes zijn ES-modules (export default); voor de test omzetten naar
// CommonJS en laden vanuit hun eigen map, zodat de require()'s kloppen.
const Module = require("module");
function laadRoute(rel) {
  const file = path.join(PROJECT, rel);
  const code = fs.readFileSync(file, "utf8")
    .replace(/export default async function handler/, "module.exports.default = async function handler")
    .replace(/export const config/, "const config");
  const m = new Module(file, module);
  m.filename = file;
  m.paths = Module._nodeModulePaths(path.dirname(file));
  m._compile(code, file);
  return m.exports;
}

function nepRes() {
  const r = { code: 200, body: null, headers: {} };
  r.status = c => { r.code = c; return r; };
  r.json = b => { r.body = b; return r; };
  r.send = b => { r.body = b; return r; };
  r.end = () => r;
  r.setHeader = (k, v) => { r.headers[k] = v; };
  return r;
}

async function main() {
  if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  const pg = new EmbeddedPostgres({ databaseDir: DATA_DIR, user: "postgres", password: "postgres", port: 54333, persistent: false });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("veiligheid_test");
  process.env.DATABASE_URL = "postgres://postgres:postgres@localhost:54333/veiligheid_test";
  process.env.AUTH_SECRET = "test-geheim-voor-de-veiligheidstest-1234567890";
  process.env.STAFF_ADMIN_PASSWORD = "admin-wachtwoord-1";
  process.env.STAFF_GUEST_PASSWORD = "gast-wachtwoord-1";

  try {
    const { Pool } = require("pg");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    await pool.query(fs.readFileSync(path.join(PROJECT, "db/schema.sql"), "utf8"));
    await pool.query(fs.readFileSync(path.join(PROJECT, "db/seed.sql"), "utf8"));

    // Migratie 015 bovenop het schema, twee keer: mag geen fout geven.
    let mig = true;
    try {
      const sql = fs.readFileSync(path.join(PROJECT, "db/migrations/015_veiligheid.sql"), "utf8");
      await pool.query(sql); await pool.query(sql);
    } catch (e) { mig = false; console.log("   " + e.message); }
    log("Migratie 015 is herhaalbaar", mig);

    const store = require(path.join(PROJECT, "lib/store-sql.js"));
    const auth = require(path.join(PROJECT, "lib/auth.js"));

    // --- Sessies vervallen bij een nieuw wachtwoord ---
    const tok = auth.createSessionToken("guest");
    log("Gastsessie geldig", !!auth.verifySessionToken(tok));
    process.env.STAFF_GUEST_PASSWORD = "gast-wachtwoord-2";
    log("Gastsessie ongeldig na nieuw gastwachtwoord", !auth.verifySessionToken(tok));
    const adminTok = auth.createSessionToken("admin");
    process.env.STAFF_GUEST_PASSWORD = "gast-wachtwoord-3";
    log("Adminsessie blijft geldig als enkel het gastwachtwoord wijzigt", !!auth.verifySessionToken(adminTok));
    const gastCookie = `${auth.SESSION_COOKIE}=${auth.createSessionToken("guest")}`;
    const adminCookie = `${auth.SESSION_COOKIE}=${auth.createSessionToken("admin")}`;

    // --- Cadeaubonnen voor de gastlogin ---
    const kaart = await store.createManualGiftCard({ amount: 50, purchaserName: "Sofie Janssens", purchaserEmail: "sofie@test.be" });
    const giftApi = laadRoute("pages/api/admin/gift-cards.js").default;
    let res = nepRes();
    await giftApi(nepReq({ query: { q: "AAR" }, cookie: gastCookie }), res);
    log("Gast: zoeken op 'AAR' geeft geen codes", res.body.cards.length === 0, JSON.stringify(res.body));
    res = nepRes();
    await giftApi(nepReq({ query: { q: "Sofie" }, cookie: gastCookie }), res);
    const gevonden = res.body.cards[0];
    log("Gast: zoeken op naam toont enkel de laatste 4 tekens",
        gevonden && gevonden.code !== kaart.code && gevonden.code.endsWith(kaart.code.slice(-4)), gevonden && gevonden.code);
    res = nepRes();
    await giftApi(nepReq({ query: { q: kaart.code.toLowerCase() }, cookie: gastCookie }), res);
    log("Gast: volledige code intypen toont die ene bon", res.body.cards.length === 1 && res.body.cards[0].code === kaart.code);
    res = nepRes();
    await giftApi(nepReq({ method: "POST", body: { amount: 500 }, cookie: gastCookie }), res);
    log("Gast: bon aanmaken zonder betaalwijze geweigerd", res.code === 400);
    res = nepRes();
    await giftApi(nepReq({ method: "POST", body: { amount: 20, betaalwijze: "gratis" }, cookie: gastCookie }), res);
    log("Gast: gratis bon geweigerd", res.code === 400);
    res = nepRes();
    await giftApi(nepReq({ method: "POST", body: { amount: 20, betaalwijze: "cash" }, cookie: gastCookie }), res);
    log("Gast: bon met betaalwijze cash aangemaakt", res.code === 201 && /cash/.test(res.body.card.recipientNote || ""));
    res = nepRes();
    await giftApi(nepReq({ query: { q: "" }, cookie: adminCookie }), res);
    log("Admin: ziet de volledige lijst", res.body.cards.some(c => c.code === kaart.code));

    // --- Manuele boekingen en bevestigen ---
    let dISO = null, st = null;
    for (let i = 2; i <= 30 && !st; i++) {
      const d = new Date(); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const av = await store.getAvailability("action_painting", iso, 2);
      const ok = av.find(x => x.bookable);
      if (ok) { dISO = iso; st = ok.start; }
    }
    const manualApi = laadRoute("pages/api/admin/manual-booking.js").default;
    res = nepRes();
    await manualApi(nepReq({ method: "POST", cookie: gastCookie, body: {
      serviceCode: "action_painting", dateISO: dISO, start: st, partySize: 2,
      customer: { name: "Gratis Poging" }, amountOverride: 0, reserveOnly: false, paymentMethod: "cash"
    } }), res);
    const { rows: mb } = await pool.query("SELECT payment_status, amount_due FROM bookings WHERE id = $1", [res.body.bookingId]);
    log("Gast: manuele boeking wordt een reservering aan het gewone tarief",
        res.code === 201 && mb[0].payment_status === "pending" && Number(mb[0].amount_due) > 0, JSON.stringify(mb[0]));
    const confirmApi = laadRoute("pages/api/admin/confirm-booking.js").default;
    res = nepRes();
    await confirmApi(nepReq({ method: "POST", cookie: gastCookie, body: { bookingId: "x" } }), res);
    log("Gast: betaling bevestigen geweigerd", res.code === 403);

    // --- Annuleren: cadeaubonsaldo maar één keer terug ---
    const bon = await store.createManualGiftCard({ amount: 100 });
    const { booking: b } = await store.createBooking({
      serviceCode: "action_painting", dateISO: dISO, start: st, partySize: 2,
      customer: { name: "Bon Klant", email: "bon@test.be", phone: "0470", birthDate: "1990-01-01" },
      note: "", termsAccepted: true, giftCardCode: bon.code
    });
    const saldo = async () => Number((await pool.query("SELECT remaining_amount FROM gift_cards WHERE id = $1", [bon.id])).rows[0].remaining_amount);
    const voor = await saldo();
    await Promise.all([store.cancelBooking(b.id, {}), store.cancelBooking(b.id, {}), store.cancelBooking(b.id, {})]);
    const na = await saldo();
    log("Drie gelijktijdige annuleringen zetten het saldo maar één keer terug", na === 100 && voor < 100, `${voor} -> ${na}`);

    // --- Bevestigingsmail maar één keer ---
    const { booking: b2 } = await store.createBooking({
      serviceCode: "action_painting", dateISO: dISO, start: st, partySize: 2,
      customer: { name: "Mail Klant", email: "mail@test.be", phone: "0470", birthDate: "1990-01-01" },
      note: "", termsAccepted: true, marketingOptIn: undefined
    });
    let mails = 0;
    const orig = console.log;
    console.log = (...a) => { if (/\[email mock\].*@/.test(a[0] || "") ) mails += 1; orig(...a); };
    await store.markBookingPaid(b2.id);
    const naEerste = mails;
    await store.markBookingPaid(b2.id);
    await store.markBookingPaid(b2.id);
    console.log = orig;
    log("Herhaalde betaalmelding stuurt geen extra bevestigingsmails", naEerste > 0 && mails === naEerste, `${naEerste} / ${mails}`);

    // --- Marketingtoestemming ---
    const c1 = (await pool.query("SELECT marketing_opt_in, marketing_opt_in_op FROM customers WHERE email = 'mail@test.be'")).rows[0];
    log("Zonder vinkje geen marketingtoestemming", c1.marketing_opt_in === false && !c1.marketing_opt_in_op);
    await store.createBooking({
      serviceCode: "action_painting", dateISO: dISO, start: st, partySize: 2,
      customer: { name: "Mail Klant", email: "mail@test.be", phone: "0470", birthDate: "1990-01-01" },
      note: "", termsAccepted: true, marketingOptIn: true
    });
    const c2 = (await pool.query("SELECT marketing_opt_in, marketing_opt_in_op FROM customers WHERE email = 'mail@test.be'")).rows[0];
    log("Met vinkje: toestemming mét datum", c2.marketing_opt_in === true && !!c2.marketing_opt_in_op);
    await store.createManualBooking({
      serviceCode: "action_painting", dateISO: dISO, start: st, partySize: 2,
      customer: { name: "Mail Klant", email: "mail@test.be" }, paymentMethod: "cash", reserveOnly: true
    });
    const c3 = (await pool.query("SELECT marketing_opt_in FROM customers WHERE email = 'mail@test.be'")).rows[0];
    log("Manuele boeking laat de toestemming van de klant staan", c3.marketing_opt_in === true);

    // --- Gedeelde rem ---
    const { teVaak } = require(path.join(PROJECT, "lib/rem.js"));
    const r = nepReq({ ip: "9.9.9.9" });
    let geblokt = false;
    for (let i = 0; i < 4; i++) geblokt = await teVaak(r, { soort: "test", max: 3, vensterMs: 60000 });
    const { rows: rp } = await pool.query("SELECT COUNT(*)::int AS n FROM rem_pogingen WHERE soort = 'test'");
    log("Rem telt in de database en blokkeert na de grens", geblokt && rp[0].n === 4, String(rp[0].n));

    pool.on("error", () => {});
    await pool.end();
    const dbModule = require(path.join(PROJECT, "lib/db.js"));
    const internalPool = await dbModule.getPool();
    internalPool.on("error", () => {});
    await internalPool.end();
    await new Promise(r2 => setTimeout(r2, 250));
    console.log("\nAlle veiligheidstests uitgevoerd.");
  } catch (err) {
    console.error("FATAL:", err && err.stack || err);
    process.exitCode = 1;
  } finally {
    await pg.stop();
  }
}
main().catch(err => { console.error("FATAL:", err && err.stack || err); process.exitCode = 1; });

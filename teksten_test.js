// Tests voor de aanpasbare teksten van de bewerkmodus (lib/teksten.js,
// migratie 017) en het inzetten ervan in de html, op een echte (embedded) Postgres.
process.env.TZ = "Europe/Brussels";

const path = require("path");
const fs = require("fs");
const EmbeddedPostgres = require("embedded-postgres").default || require("embedded-postgres");

const PROJECT = __dirname;
const DATA_DIR = "/tmp/embedded-pg-data-teksten";

function log(label, ok, extra) {
  console.log(`${ok ? "PASS" : "FAIL"} — ${label}${extra ? " :: " + extra : ""}`);
  if (!ok) process.exitCode = 1;
}
async function verwachtFout(fn, patroon) {
  try { await fn(); return false; } catch (e) { return patroon.test(e.message); }
}

async function main() {
  if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  const pg = new EmbeddedPostgres({ databaseDir: DATA_DIR, user: "postgres", password: "postgres", port: 54333, persistent: false });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("teksten_test");
  process.env.DATABASE_URL = "postgres://postgres:postgres@localhost:54333/teksten_test";
  const { Pool } = require("pg");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(fs.readFileSync(path.join(PROJECT, "db/schema.sql"), "utf8"));
    const t = require(path.join(PROJECT, "lib/teksten.js"));

    log("Zonder tabel: geen eigen teksten (geen fout)", Object.keys(await t.lijstTeksten()).length === 0);

    await t.zetTekst({ sleutel: "home.waarvoor.titel", tekst: "  Waar   staan we voor?  " });
    let lijst = await t.lijstTeksten();
    log("Eerste tekst bewaren maakt de tabellen zelf aan", lijst["home.waarvoor.titel"] === "Waar staan we voor?", JSON.stringify(lijst));

    const m017 = fs.readFileSync(path.join(PROJECT, "db/migrations/017_site_teksten.sql"), "utf8");
    let ok = true;
    try { await pool.query(m017); await pool.query(m017); } catch (e) { ok = false; console.log("   " + e.message); }
    log("017 draait na de app en is idempotent", ok);

    await t.zetTekst({ sleutel: "home.waarvoor.tekst", tekst: "Eerste alinea.\r\n\r\n\r\n\r\nTweede <b>alinea</b>." });
    lijst = await t.lijstTeksten();
    log("Alinea's opgekuist (hoogstens één lege regel)", lijst["home.waarvoor.tekst"] === "Eerste alinea.\n\nTweede <b>alinea</b>.", JSON.stringify(lijst["home.waarvoor.tekst"]));

    log("Lege tekst geweigerd", await verwachtFout(() => t.zetTekst({ sleutel: "home.x", tekst: "  \n " }), /niet leeg/));
    log("Ongeldige sleutel geweigerd", await verwachtFout(() => t.zetTekst({ sleutel: "../x", tekst: "a" }), /Ongeldige/));
    log("Te lange tekst geweigerd", await verwachtFout(() => t.zetTekst({ sleutel: "home.x", tekst: "a".repeat(5001) }), /te lang/));

    await t.zetTekst({ sleutel: "home.waarvoor.titel", tekst: "Onze missie" });
    log("Tekst vervangen", (await t.lijstTeksten())["home.waarvoor.titel"] === "Onze missie");
    log("Vorige versie terug", (await t.zetTerug({ sleutel: "home.waarvoor.titel" })) === true &&
        (await t.lijstTeksten())["home.waarvoor.titel"] === "Waar staan we voor?");
    log("Nog eens terug = de standaardtekst (eigen tekst weg)", (await t.zetTerug({ sleutel: "home.waarvoor.titel" })) === true &&
        !("home.waarvoor.titel" in (await t.lijstTeksten())));
    log("Niets meer om terug te zetten", (await t.zetTerug({ sleutel: "home.waarvoor.titel" })) === false);

    // Verschoven foto's (lib/plaatsingen.js, migratie 018).
    const pl = require(path.join(PROJECT, "lib/plaatsingen.js"));
    log("Zonder tabel: niets verschoven (geen fout)", Object.keys(await pl.lijstPlaatsingen()).length === 0);
    await pl.zetPlaatsing({ sleutel: "home.waarvoor.foto", dx: 0.12345678, dy: -3 });
    let pls = await pl.lijstPlaatsingen();
    log("Verschuiving bewaard, afgerond en begrensd tot -1…1", pls["home.waarvoor.foto"].dx === 0.1235 && pls["home.waarvoor.foto"].dy === -1, JSON.stringify(pls));
    const m018 = fs.readFileSync(path.join(PROJECT, "db/migrations/018_site_plaatsingen.sql"), "utf8");
    let ok18 = true;
    try { await pool.query(m018); await pool.query(m018); } catch (e) { ok18 = false; console.log("   " + e.message); }
    log("018 draait na de app en is idempotent", ok18);
    log("Ongeldige waarde geweigerd", await verwachtFout(() => pl.zetPlaatsing({ sleutel: "home.x", dx: "abc", dy: 0 }), /Ongeldige/));
    await pl.zetPlaatsing({ sleutel: "home.waarvoor.foto", dx: 0, dy: 0 });
    log("Verschuiving 0,0 = standaardplek (rij weg)", !("home.waarvoor.foto" in (await pl.lijstPlaatsingen())));
    await pl.zetPlaatsing({ sleutel: "home.waarvoor.foto", dx: 0.1, dy: 0.05 });
    await pl.wisPlaatsing({ sleutel: "home.waarvoor.foto" });
    log("Standaardplek terugzetten", !("home.waarvoor.foto" in (await pl.lijstPlaatsingen())));

    // De pagina zet een eigen tekst in de html, altijd als gewone tekst (geen html).
    const bron = fs.readFileSync(path.join(PROJECT, "components/website/OntwerpPagina.js"), "utf8");
    const stuk = bron.slice(bron.indexOf("function esc("), bron.indexOf("}", bron.indexOf("function esc(")) + 1) + "\n" +
      bron.slice(bron.indexOf("function tekstHtml("), bron.indexOf("// Het vak bovenaan de homepagina"));
    const { metTeksten, metPlaatsing } = new Function(stuk + "\nreturn { metTeksten, metPlaatsing };")();
    const vak = '<div class="shot wv-foto" data-foto="home.waarvoor" data-label="x" data-verplaats="home.waarvoor.foto"><span>x</span></div>';
    log("Verschuiving al in de html (--dx/--dy)", metPlaatsing(vak, { "home.waarvoor.foto": { dx: 0.1, dy: -0.05 } })
      .startsWith('<div class="shot wv-foto" data-foto="home.waarvoor" data-label="x" data-verplaats="home.waarvoor.foto" style="--dx:0.1;--dy:-0.05">'));
    log("Zonder verschuiving blijft de html gelijk", metPlaatsing(vak, {}) === vak);
    const html = '<h2 data-tekst="a.titel">Oud</h2><div class="x" data-tekst="a.tekst" data-soort="alinea"><p>Oud 1</p><p>Oud 2</p></div>';
    const uit = metTeksten(html, { "a.titel": "Nieuw <script>x</script>", "a.tekst": "Een\n\nTwee & drie" });
    log("Eigen titel in de html, ontsnapt", uit.includes('<h2 data-tekst="a.titel">Nieuw &lt;script&gt;x&lt;/script&gt;</h2>'), uit);
    log("Alinea's worden <p>", uit.includes('data-soort="alinea"><p>Een</p><p>Twee &amp; drie</p></div>'), uit);
    log("Zonder eigen tekst blijft de standaardtekst", metTeksten(html, {}) === html);
  } finally {
    pool.on("error", () => {});
    await pool.end();
    try { const libPool = await require(path.join(PROJECT, "lib/db.js")).getPool(); libPool.on && libPool.on("error", () => {}); await libPool.end(); } catch { /* al dicht */ }
    await new Promise(r => setTimeout(r, 250));
    await pg.stop();
  }
  console.log(process.exitCode ? "\nEr zijn teksttests mislukt." : "\nAlle teksttests geslaagd.");
}
main().catch(e => { console.error(e); process.exitCode = 1; });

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
    log("Eerste tekst bewaren maakt de tabellen zelf aan", lijst["home.waarvoor.titel"].t === "Waar staan we voor?", JSON.stringify(lijst));

    const m017 = fs.readFileSync(path.join(PROJECT, "db/migrations/017_site_teksten.sql"), "utf8");
    let ok = true;
    try { await pool.query(m017); await pool.query(m017); } catch (e) { ok = false; console.log("   " + e.message); }
    log("017 draait na de app en is idempotent", ok);

    await t.zetTekst({ sleutel: "home.waarvoor.tekst", tekst: "Eerste alinea.\r\n\r\n\r\n\r\nTweede <b>alinea</b>." });
    lijst = await t.lijstTeksten();
    log("Alinea's opgekuist (hoogstens één lege regel)", lijst["home.waarvoor.tekst"].t === "Eerste alinea.\n\nTweede <b>alinea</b>.", JSON.stringify(lijst["home.waarvoor.tekst"]));

    log("Lege tekst geweigerd", await verwachtFout(() => t.zetTekst({ sleutel: "home.x", tekst: "  \n " }), /niet leeg/));
    log("Ongeldige sleutel geweigerd", await verwachtFout(() => t.zetTekst({ sleutel: "../x", tekst: "a" }), /Ongeldige/));
    log("Te lange tekst geweigerd", await verwachtFout(() => t.zetTekst({ sleutel: "home.x", tekst: "a".repeat(5001) }), /te lang/));

    await t.zetTekst({ sleutel: "home.waarvoor.titel", tekst: "Onze missie" });
    log("Tekst vervangen", (await t.lijstTeksten())["home.waarvoor.titel"].t === "Onze missie");
    log("Vorige versie terug", (await t.zetTerug({ sleutel: "home.waarvoor.titel" })) === true &&
        (await t.lijstTeksten())["home.waarvoor.titel"].t === "Waar staan we voor?");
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

    // Tekst met opmaak (soort html, migratie 019).
    await t.zetTekst({ sleutel: "home.t.abc", html: 'Bel <a href="tel:+32469409761" onclick="x()">ons</a><script>alert(1)</script> nu<br><br><br><br>!' });
    lijst = await t.lijstTeksten();
    log("Html bewaard en opgekuist", lijst["home.t.abc"] && lijst["home.t.abc"].s === "html" &&
        lijst["home.t.abc"].t === 'Bel <a href="tel:+32469409761">ons</a> nu<br><br>!', JSON.stringify(lijst["home.t.abc"]));
    log("Html zonder zichtbare tekst geweigerd", await verwachtFout(() => t.zetTekst({ sleutel: "home.t.leeg", html: "<b> </b><br>" }), /niet leeg/));
    const m019 = fs.readFileSync(path.join(PROJECT, "db/migrations/019_site_teksten_opmaak.sql"), "utf8");
    let ok19 = true;
    try { await pool.query(m019); await pool.query(m019); } catch (e) { ok19 = false; console.log("   " + e.message); }
    log("019 draait na de app en is idempotent", ok19);
    await t.zetTekst({ sleutel: "home.t.abc", tekst: "Nu gewone tekst" });
    await t.zetTerug({ sleutel: "home.t.abc" });
    lijst = await t.lijstTeksten();
    log("Vorige versie zet ook de soort terug", lijst["home.t.abc"].s === "html", JSON.stringify(lijst["home.t.abc"]));

    // Opkuis van html (lib/website/veiligeHtml.js).
    const { veiligeHtml } = require(path.join(PROJECT, "lib/website/veiligeHtml.js"));
    const gevallen = [
      ['<a href="javascript:alert(1)">x</a>', "<a>x</a>"],
      ['<a href="JaVaScRiPt&#58;alert(1)">x</a>', "<a>x</a>"],
      ['<a href="//evil.com">x</a>', "<a>x</a>"],
      ['<a href="/faq" target="_blank">x</a>', '<a href="/faq" target="_blank" rel="noopener noreferrer">x</a>'],
      ['<a href="https://x.be/?a=1&b=2">x</a>', '<a href="https://x.be/?a=1&amp;b=2">x</a>'],
      ['<img src=x onerror=alert(1)>tekst', "tekst"],
      ['<b class="x" style="color:red" onmouseover="y">vet</b>', '<b class="x">vet</b>'],
      ['<span class="a&quot; onclick=&quot;x">s</span>', "<span>s</span>"],
      ["<svg><script>alert(1)</script></svg>na", "na"],
      ["<div><p>blok</p></div>", "blok"],
      ["a < b & c > d", "a &lt; b &amp; c &gt; d"],
      ["&nbsp;&amp;&#8364;", "&nbsp;&amp;&#8364;"],
      ["<b>open <i>en", "<b>open <i>en</i></b>"],
      ["</b>los", "los"],
      ["<!-- x --><style>b{}</style>ok", "ok"],
      ['<a href="mailto:artattackroom@gmail.com">m</a>', '<a href="mailto:artattackroom@gmail.com">m</a>'],
      ['<a href="&#x6A;avascript:x">x</a>', "<a>x</a>"],
      ['<a href="java\tscript:x">x</a>', "<a>x</a>"],
      ['<a href="data:text/html,x">x</a>', "<a>x</a>"],
      ['<a href="formules/fluid-art?a=b:c">x</a>', '<a href="formules/fluid-art?a=b:c">x</a>'],
      ['<a href="#vragen">x</a>', '<a href="#vragen">x</a>'],
    ];
    for (const [in_, verwacht] of gevallen) {
      const uit = veiligeHtml(in_);
      log("Opkuis: " + in_.slice(0, 40), uit === verwacht, uit);
    }

    // De pagina zet een eigen tekst in de html (lib/website/tekstHtml.js).
    const { metTeksten } = require(path.join(PROJECT, "lib/website/tekstHtml.js"));
    const bron = fs.readFileSync(path.join(PROJECT, "components/website/OntwerpPagina.js"), "utf8");
    const stuk = bron.slice(bron.indexOf("function metPlaatsing("), bron.indexOf("// Het vak bovenaan de homepagina"));
    const { metPlaatsing } = new Function(stuk + "\nreturn { metPlaatsing };")();
    const vak = '<div class="shot wv-foto" data-foto="home.waarvoor" data-label="x" data-verplaats="home.waarvoor.foto"><span>x</span></div>';
    log("Verschuiving al in de html (--dx/--dy)", metPlaatsing(vak, { "home.waarvoor.foto": { dx: 0.1, dy: -0.05 } })
      .startsWith('<div class="shot wv-foto" data-foto="home.waarvoor" data-label="x" data-verplaats="home.waarvoor.foto" style="--dx:0.1;--dy:-0.05">'));
    log("Zonder verschuiving blijft de html gelijk", metPlaatsing(vak, {}) === vak);
    const html = '<h2 data-tekst="a.titel" data-soort="regel">Oud</h2><div class="x" data-tekst="a.tekst" data-soort="alinea"><p>Oud 1</p><p>Oud 2</p></div>' +
      '<a class="btn" href="/boeken" data-tekst="a.t.1">Reserveer →</a><td data-tekst="a.t.2">€60</td>';
    const uit = metTeksten(html, {
      "a.titel": { t: "Nieuw <script>x</script>", s: "tekst" }, "a.tekst": "Een\n\nTwee & drie",
      "a.t.1": { t: 'Boek <b>nu</b><img src=x onerror=y>', s: "html" }, "a.t.2": { t: "€62", s: "html" },
    });
    log("Eigen titel in de html, ontsnapt", uit.includes('<h2 data-tekst="a.titel" data-soort="regel">Nieuw &lt;script&gt;x&lt;/script&gt;</h2>'), uit);
    log("Alinea's worden <p> (ook een oude waarde als gewone tekst)", uit.includes('data-soort="alinea"><p>Een</p><p>Twee &amp; drie</p></div>'), uit);
    log("Knoptekst met opmaak, opgekuist", uit.includes('data-tekst="a.t.1">Boek <b>nu</b></a>'), uit);
    log("Prijs in een tabelcel", uit.includes('<td data-tekst="a.t.2">€62</td>'), uit);
    log("Zonder eigen tekst blijft de standaardtekst", metTeksten(html, {}) === html);

    // Google-score (lib/googleScore.js): hoogstens één keer per dag ophalen.
    const gs = require(path.join(PROJECT, "lib/googleScore.js"));
    delete process.env.GOOGLE_PLACES_KEY;
    log("Zonder sleutel: geen koppeling (null)", (await gs.googleScore()) === null);
    let vragen = [];
    const echteFetch = global.fetch;
    global.fetch = async (url, o) => {
      vragen.push(url);
      if (url.includes("searchText")) return { ok: true, json: async () => ({ places: [{ id: "PLAATS1" }] }) };
      return { ok: true, json: async () => ({ rating: 4.94, userRatingCount: 1234 }) };
    };
    process.env.GOOGLE_PLACES_KEY = "test-sleutel";
    const nu = Date.parse("2026-12-15T10:00:00Z");
    let sc = await gs.googleScore({ nu });
    log("Score opgehaald bij Google (zoeken + score)", sc && sc.rating === 4.9 && sc.aantal === 1234 && vragen.length === 2, JSON.stringify(sc) + " " + vragen.length);
    vragen = [];
    sc = await gs.googleScore({ nu: nu + 3600e3 });
    log("Binnen de dag: niet opnieuw bij Google", vragen.length === 0 && sc.aantal === 1234);
    global.fetch = async url => { vragen.push(url); return { ok: false, status: 500, json: async () => ({}) }; };
    sc = await gs.googleScore({ nu: nu + 25 * 3600e3 });
    log("Na een dag opnieuw; bij een fout blijft de vorige score", vragen.length === 1 && sc.aantal === 1234 && !vragen[0].includes("searchText"), vragen.join(","));
    vragen = [];
    sc = await gs.googleScore({ nu: nu + 26 * 3600e3 });
    log("Na een fout niet meteen opnieuw", vragen.length === 0);
    global.fetch = echteFetch;
    delete process.env.GOOGLE_PLACES_KEY;
    const { metGoogleScore } = require(path.join(PROJECT, "lib/website/tekstHtml.js"));
    const sh = '<span class="hr-score" data-google="score" data-tekst="x">5,0 op 5</span> <span class="hr-aantal" data-google="aantal" data-tekst="y">op basis van 865 Google reviews</span>';
    const su = metGoogleScore(sh, { rating: 4.9, aantal: 1234 });
    log("Cijfers in de tekst vervangen, tekst eromheen blijft", su.includes(">4,9 op 5<") && su.includes(">op basis van 1.234 Google reviews<"), su);
    log("Zonder score blijft de tekst", metGoogleScore(sh, null) === sh);

    // Elke tekstplaats in de gegenereerde pagina's: geen geneste elementen met
    // dezelfde tag (anders klopt de vervanging niet), en geen sleutel dubbel
    // op twee verschillende standaardteksten.
    const pag = fs.readFileSync(path.join(PROJECT, "lib/website/paginas.js"), "utf8");
    const json = JSON.parse(pag.slice(pag.indexOf("{"), pag.lastIndexOf("}") + 1));
    const htmls = [json.home, json.formules, json.teambuilding, ...Object.values(json.formule), ...Object.values(json.extra)].map(p => p.html);
    let plaatsen = 0, fout = "";
    const perSleutel = {};
    for (const h of htmls) {
      const re = /<([a-z][a-z0-9]*)\b[^>]*?\sdata-tekst="([^"]+)"[^>]*>([\s\S]*?)<\/\1>/g;
      let m;
      while ((m = re.exec(h))) {
        plaatsen++;
        if (new RegExp("<" + m[1] + "\\b").test(m[3])) fout = fout || `${m[2]} bevat een <${m[1]}>`;
        if (/data-tekst=/.test(m[3])) fout = fout || `${m[2]} bevat nog een tekstplaats`;
        const norm = m[3].replace(/\s+/g, " ").trim();
        if (perSleutel[m[2]] != null && perSleutel[m[2]] !== norm) fout = fout || `${m[2]} staat op twee verschillende teksten`;
        perSleutel[m[2]] = norm;
      }
    }
    log(`Tekstplaatsen in de pagina's kloppen (${plaatsen})`, plaatsen > 1000 && !fout, fout);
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

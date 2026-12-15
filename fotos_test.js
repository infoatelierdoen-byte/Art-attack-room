// Tests voor de foto's van de bewerkmodus (lib/fotos.js, migratie 012),
// op een echte (embedded) Postgres, net als de andere tests.
process.env.TZ = "Europe/Brussels";

const path = require("path");
const fs = require("fs");
const EmbeddedPostgres = require("embedded-postgres").default || require("embedded-postgres");

const PROJECT = __dirname;
const DATA_DIR = "/tmp/embedded-pg-data-fotos";

function log(label, ok, extra) {
  console.log(`${ok ? "PASS" : "FAIL"} — ${label}${extra ? " :: " + extra : ""}`);
  if (!ok) process.exitCode = 1;
}

async function verwachtFout(fn, patroon) {
  try { await fn(); return false; } catch (e) { return patroon.test(e.message); }
}

async function main() {
  if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });
  const pg = new EmbeddedPostgres({ databaseDir: DATA_DIR, user: "postgres", password: "postgres", port: 54331, persistent: false });
  await pg.initialise();
  await pg.start();
  await pg.createDatabase("fotos_test");
  process.env.DATABASE_URL = "postgres://postgres:postgres@localhost:54331/fotos_test";

  const { Pool } = require("pg");
  const pool = new Pool({ connectionString: process.env.DATABASE_URL });
  try {
    await pool.query(fs.readFileSync(path.join(PROJECT, "db/schema.sql"), "utf8"));
    const m012 = fs.readFileSync(path.join(PROJECT, "db/migrations/012_site_fotos.sql"), "utf8");
    let ok = true;
    try { await pool.query(m012); await pool.query(m012); } catch (e) { ok = false; console.log("   " + e.message); }
    log("012 draait over het schema en is idempotent", ok);

    const fotos = require(path.join(PROJECT, "lib/fotos.js"));
    const beeld = n => Buffer.from(`webp-beeld-${n}-` + "x".repeat(100));

    log("Zonder eigen foto's is de lijst leeg", Object.keys(await fotos.lijstPlaatsen()).length === 0);

    const { bestandId: b1 } = await fotos.zetFoto({ plaats: "boeking.fluid_art", mime: "image/webp", inhoud: beeld(1), breedte: 2400, hoogte: 1600 });
    let lijst = await fotos.lijstPlaatsen();
    log("Foto op een plaats zetten", lijst["boeking.fluid_art"] && lijst["boeking.fluid_art"].url === `/api/foto/${b1}`, JSON.stringify(lijst));
    log("Standaard belangrijkste punt is het midden", lijst["boeking.fluid_art"].focusX === 0.5 && lijst["boeking.fluid_art"].focusY === 0.5);

    const bestand = await fotos.haalBestand(b1);
    log("Bestand terug op te halen, met juist type en inhoud", bestand && bestand.mime === "image/webp" && Buffer.from(bestand.inhoud).equals(beeld(1)));
    log("Onbekend of ongeldig ID geeft niets", (await fotos.haalBestand("00000000-0000-0000-0000-000000000000")) === null && (await fotos.haalBestand("../etc")) === null);

    await fotos.zetFocus({ plaats: "boeking.fluid_art", focusX: 0.25, focusY: 1.7 });
    lijst = await fotos.lijstPlaatsen();
    log("Belangrijkste punt bewaard en begrensd tot 0–1", lijst["boeking.fluid_art"].focusX === 0.25 && lijst["boeking.fluid_art"].focusY === 1, JSON.stringify(lijst["boeking.fluid_art"]));
    log("Belangrijkste punt op een plaats zonder eigen foto geweigerd",
        await verwachtFout(() => fotos.zetFocus({ plaats: "boeking.action_painting", focusX: 0.1, focusY: 0.1 }), /eerst een eigen foto/));

    await fotos.zetAlt({ plaats: "boeking.fluid_art", alt: "  Vloeiende verf <b>op</b> een doek  " });
    lijst = await fotos.lijstPlaatsen();
    log("Beschrijving (alt) bewaard, opgekuist", lijst["boeking.fluid_art"].alt === "Vloeiende verf  b op /b  een doek", JSON.stringify(lijst["boeking.fluid_art"].alt));
    log("Beschrijving op een plaats zonder eigen foto geweigerd",
        await verwachtFout(() => fotos.zetAlt({ plaats: "boeking.action_painting", alt: "x" }), /eerst een eigen foto/));
    const { bestandId: b2 } = await fotos.zetFoto({ plaats: "boeking.fluid_art", mime: "image/webp", inhoud: beeld(2) });
    lijst = await fotos.lijstPlaatsen();
    log("Nieuwe foto vervangt de oude, met een nieuw bestand", lijst["boeking.fluid_art"].url === `/api/foto/${b2}` && b2 !== b1);
    log("Oud bestand blijft bestaan (cache blijft juist)", !!(await fotos.haalBestand(b1)));

    log("Vorige terugzetten (1 stap)", (await fotos.zetTerug({ plaats: "boeking.fluid_art" })) === true
        && (await fotos.lijstPlaatsen())["boeking.fluid_art"].url === `/api/foto/${b1}`);
    lijst = await fotos.lijstPlaatsen();
    log("Teruggezette foto houdt haar belangrijkste punt", lijst["boeking.fluid_art"].focusX === 0.25, JSON.stringify(lijst["boeking.fluid_art"]));
    // focus-wijziging zelf maakte geen historiek; de stap daarvoor is "er stond de standaardfoto"
    await fotos.zetTerug({ plaats: "boeking.fluid_art" });
    log("Nog een stap terug: weer de standaardfoto", !(await fotos.lijstPlaatsen())["boeking.fluid_art"]);
    log("Niets meer terug te zetten", (await fotos.zetTerug({ plaats: "boeking.fluid_art" })) === false);

    // Wisselen
    const { bestandId: a } = await fotos.zetFoto({ plaats: "home.hero", mime: "image/webp", inhoud: beeld("a"), focusX: 0.2, focusY: 0.3 });
    const { bestandId: c } = await fotos.zetFoto({ plaats: "home.formule1", mime: "image/jpeg", inhoud: beeld("c") });
    await fotos.wissel({ van: "home.hero", naar: "home.formule1" });
    lijst = await fotos.lijstPlaatsen();
    log("Twee foto's wisselen van plaats", lijst["home.hero"].url === `/api/foto/${c}` && lijst["home.formule1"].url === `/api/foto/${a}`);
    log("Het belangrijkste punt verhuist mee", lijst["home.formule1"].focusX === 0.2 && lijst["home.formule1"].focusY === 0.3);
    await fotos.wissel({ van: "home.formule1", naar: "home.leeg" });
    lijst = await fotos.lijstPlaatsen();
    log("Naar een plaats met standaardfoto: foto verhuist, bron krijgt haar standaard terug",
        lijst["home.leeg"].url === `/api/foto/${a}` && !lijst["home.formule1"]);
    log("Wisselen is terug te zetten", (await fotos.zetTerug({ plaats: "home.formule1" })) && (await fotos.lijstPlaatsen())["home.formule1"].url === `/api/foto/${a}`);

    // Controles
    log("Ongeldige plaatsnaam geweigerd",
        await verwachtFout(() => fotos.zetFoto({ plaats: "../../x", mime: "image/webp", inhoud: beeld(9) }), /Ongeldige plaats/));
    log("Ander bestandstype geweigerd (bv. svg)",
        await verwachtFout(() => fotos.zetFoto({ plaats: "x", mime: "image/svg+xml", inhoud: Buffer.from("<svg/>") }), /bestandstype/));
    log("Te grote foto geweigerd",
        await verwachtFout(() => fotos.zetFoto({ plaats: "x", mime: "image/webp", inhoud: Buffer.alloc(fotos.MAX_BYTES + 1) }), /te groot/));
    log("Lege foto geweigerd",
        await verwachtFout(() => fotos.zetFoto({ plaats: "x", mime: "image/webp", inhoud: Buffer.alloc(0) }), /Lege foto/));

    // --- Vrije fotoreeksen en filmpje (migratie 016, dec 2026) ---
    {
      const m016 = fs.readFileSync(path.join(PROJECT, "db/migrations/016_galerijen_en_video.sql"), "utf8");
      let ok16 = true;
      try { await pool.query(m016); await pool.query(m016); } catch (e) { ok16 = false; console.log("   " + e.message); }
      log("016 draait over het schema en is idempotent", ok16);
      const gal = require(path.join(PROJECT, "lib/galerijen.js"));
      // Twee oude vaste vakken met een foto, één zonder.
      await fotos.zetFoto({ plaats: "formule.test.sfeer", mime: "image/webp", inhoud: beeld("s"), breedte: 1600, hoogte: 900 });
      await fotos.zetAlt({ plaats: "formule.test.sfeer", alt: "Sfeer" });
      await fotos.zetFoto({ plaats: "formule.test.detail", mime: "image/webp", inhoud: beeld("d"), breedte: 1200, hoogte: 1600 });
      const vakken = ["formule.test.sfeer", "formule.test.leeg", "formule.test.detail"];
      log("Nog nooit bewerkte reeks staat niet in de lijst", !(await gal.lijstGalerijen())["formule.test"]);
      await Promise.all([gal.start({ galerij: "formule.test", vakken }), gal.start({ galerij: "formule.test", vakken })]);
      let lijst = (await gal.lijstGalerijen())["formule.test"];
      log("Eerste bewerking neemt de oude foto's over, in volgorde, maar één keer",
          lijst.length === 2 && lijst[0].alt === "Sfeer" && lijst[0].breedte === 1600 && lijst[1].hoogte === 1600, JSON.stringify(lijst));
      await gal.voegToe({ galerij: "formule.test", vakken, mime: "image/webp", inhoud: beeld("n"), breedte: 3000, hoogte: 1000 });
      lijst = (await gal.lijstGalerijen())["formule.test"];
      log("Foto toevoegen komt achteraan", lijst.length === 3 && lijst[2].breedte === 3000);
      await gal.verplaats({ galerij: "formule.test", vakken, id: lijst[2].id, naar: 0 });
      const na = (await gal.lijstGalerijen())["formule.test"];
      log("Slepen naar voren", na[0].id === lijst[2].id && na[1].id === lijst[0].id);
      await gal.verplaats({ galerij: "formule.test", vakken, id: na[0].id, richting: 1 });
      const na2 = (await gal.lijstGalerijen())["formule.test"];
      log("Eén plaats naar achteren", na2[1].id === na[0].id && na2[0].id === na[1].id);
      await gal.zetAlt({ galerij: "formule.test", vakken, id: na2[0].id, alt: "Nieuwe <b>tekst</b>" });
      await gal.verwijder({ galerij: "formule.test", vakken, id: na2[2].id });
      const na3 = (await gal.lijstGalerijen())["formule.test"];
      log("Beschrijving aanpassen en foto weghalen", na3.length === 2 && na3[0].alt === "Nieuwe  b tekst /b", JSON.stringify(na3));
      for (const id of na3.map(x => x.id)) await gal.verwijder({ galerij: "formule.test", vakken, id });
      log("Leeggemaakte reeks blijft leeg (oude foto's komen niet terug)", (await gal.lijstGalerijen())["formule.test"].length === 0);
      log("Ongeldige reeksnaam geweigerd", await verwachtFout(() => gal.start({ galerij: "../x", vakken: [] }), /Ongeldige/));
      log("Ongeldig foto-ID geweigerd", await verwachtFout(() => gal.verwijder({ galerij: "formule.test", vakken, id: "1 OR 1=1" }), /niet gevonden/));

      // Uitsnede: verschuiven en zoomen
      await fotos.zetFocus({ plaats: "formule.test.sfeer", focusX: 0.3, focusY: 0.7, zoom: 2.5 });
      let z = (await fotos.lijstPlaatsen())["formule.test.sfeer"];
      log("Zoom en verschuiving bewaard", z.zoom === 2.5 && z.focusX === 0.3, JSON.stringify(z));
      await fotos.zetFocus({ plaats: "formule.test.sfeer", focusX: 0.3, focusY: 0.7, zoom: 9 });
      log("Zoom begrensd tot 4", (await fotos.lijstPlaatsen())["formule.test.sfeer"].zoom === 4);
      await fotos.wissel({ van: "formule.test.sfeer", naar: "formule.test.leeg" });
      log("Zoom verhuist mee bij wisselen", (await fotos.lijstPlaatsen())["formule.test.leeg"].zoom === 4);
      await fotos.zetFoto({ plaats: "formule.test.leeg", mime: "image/webp", inhoud: beeld("z2") });
      log("Nieuwe foto begint niet ingezoomd", (await fotos.lijstPlaatsen())["formule.test.leeg"].zoom === 1);
      await fotos.zetTerug({ plaats: "formule.test.leeg" });
      log("Terugzetten herstelt ook de zoom", (await fotos.lijstPlaatsen())["formule.test.leeg"].zoom === 4);

      // Filmpje bovenaan de homepagina
      await fotos.zetFoto({ plaats: "home.hero", mime: "image/webp", inhoud: beeld("h"), breedte: 2000, hoogte: 1000 });
      await fotos.zetVideo({ plaats: "home.hero", url: "https://abc123.public.blob.vercel-storage.com/video/clip-x.mp4", breedte: 1920, hoogte: 1080 });
      const h = (await fotos.lijstPlaatsen())["home.hero"];
      log("Filmpje bij de hero bewaard met formaat", h.video && h.video.breedte === 1920 && h.breedte === 2000, JSON.stringify(h));
      log("Filmpje van een ander adres geweigerd",
          await verwachtFout(() => fotos.zetVideo({ plaats: "home.hero", url: "https://evil.example.com/x.mp4" }), /Vimeo/));
      log("Filmpje op een andere plaats geweigerd",
          await verwachtFout(() => fotos.zetVideo({ plaats: "formule.test.sfeer", url: "https://abc.public.blob.vercel-storage.com/v.mp4" }), /geen filmpje/));
      await fotos.zetVideo({ plaats: "home.hero", url: "https://vimeo.com/123456789/abcdef1234", breedte: 1080, hoogte: 1080 });
      log("Vimeo-link (niet-openbaar) omgezet naar speleradres",
          (await fotos.lijstPlaatsen())["home.hero"].video.url === "https://player.vimeo.com/video/123456789?h=abcdef1234");
      await fotos.zetVideo({ plaats: "home.hero", url: "https://player.vimeo.com/video/987654321?h=0a1b2c", breedte: 1920, hoogte: 1080 });
      log("Vimeo-spelerlink aanvaard", (await fotos.lijstPlaatsen())["home.hero"].video.url === "https://player.vimeo.com/video/987654321?h=0a1b2c");
      log("Vimeo-link zonder filmnummer geweigerd",
          await verwachtFout(() => fotos.zetVideo({ plaats: "home.hero", url: "https://vimeo.com/artattackroom" }), /Vimeo/));
      await fotos.zetVideo({ plaats: "home.hero", url: null });
      log("Filmpje weghalen, foto blijft", !(await fotos.lijstPlaatsen())["home.hero"].video);
    }

    const internal = await require(path.join(PROJECT, "lib/db.js")).getPool();
    internal.on("error", () => {});
    await internal.end();
  } finally {
    pool.on("error", () => {});
    await pool.end();
    await new Promise(r => setTimeout(r, 250));
    await pg.stop();
  }
  console.log(process.exitCode ? "\nEr zijn fototests mislukt." : "\nAlle fototests geslaagd.");
}

main().catch(e => { console.error(e); process.exitCode = 1; });

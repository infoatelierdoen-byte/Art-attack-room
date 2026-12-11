// Teksten van de website, aan te passen in de bewerkmodus (Robin, dec 2026).
// Zie migratie 017 en components/website/OntwerpPagina.js.
//
// Een aanpasbare tekst staat in de html als <… data-tekst="sleutel">; de
// standaardtekst komt uit de code. Een eigen tekst wordt als gewone tekst
// bewaard (geen html): alinea's gescheiden door een lege regel. Zo kan er
// nooit opmaak of code via de bewerkmodus op de site belanden.
const { getPool } = require("./db");

const SLEUTEL_PATROON = /^[a-z0-9_.-]{1,80}$/;
const MAX_LENGTE = 5000;

// Zelfde inhoud als db/migrations/017_site_teksten.sql: de tabellen worden bij
// de eerste bewaarde tekst zelf aangemaakt, zodat Robin geen SQL hoeft te plakken.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS site_teksten (
    sleutel     TEXT PRIMARY KEY,
    tekst       TEXT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS site_tekst_historiek (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sleutel     TEXT NOT NULL,
    tekst       TEXT,
    vervangen_op TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_site_tekst_historiek ON site_tekst_historiek(sleutel, vervangen_op DESC);`;

let schemaKlaar = false;
async function zorgVoorSchema(pool) {
  if (schemaKlaar) return;
  await pool.query(SCHEMA);
  schemaKlaar = true;
}

function controleerSleutel(sleutel) {
  if (!SLEUTEL_PATROON.test(String(sleutel || ""))) throw new Error("Ongeldige tekstplaats.");
}

// Opkuisen: gewone tekst, regeleinden gelijkgetrokken, spaties per regel
// ingekort, hoogstens één lege regel tussen alinea's.
function kuisOp(tekst) {
  const s = String(tekst == null ? "" : tekst)
    .replace(/\r\n?/g, "\n")
    .replace(/[\u0000-\u0009\u000B-\u001F\u007F]/g, "")
    .split("\n").map(r => r.replace(/[  ]+/g, " ").trim()).join("\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
  if (!s) throw new Error("Een tekst mag niet leeg zijn. Gebruik \"Vorige versie\" om terug te gaan.");
  if (s.length > MAX_LENGTE) throw new Error(`Die tekst is te lang (hoogstens ${MAX_LENGTE} tekens).`);
  return s;
}

// Alle eigen teksten: { 'home.waarvoor.titel': 'Waar staan we voor?' }
async function lijstTeksten() {
  const pool = await getPool();
  try {
    const { rows } = await pool.query("SELECT sleutel, tekst FROM site_teksten");
    return Object.fromEntries(rows.map(r => [r.sleutel, r.tekst]));
  } catch {
    return {}; // tabel bestaat nog niet: overal de standaardtekst
  }
}

async function zetTekst({ sleutel, tekst }) {
  controleerSleutel(sleutel);
  const schoon = kuisOp(tekst);
  const pool = await getPool();
  await zorgVoorSchema(pool);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query("SELECT tekst FROM site_teksten WHERE sleutel = $1 FOR UPDATE", [sleutel]);
    const vorige = rows[0] ? rows[0].tekst : null;
    if (vorige !== schoon) {
      await client.query("INSERT INTO site_tekst_historiek (sleutel, tekst) VALUES ($1, $2)", [sleutel, vorige]);
      await client.query(
        `INSERT INTO site_teksten (sleutel, tekst, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (sleutel) DO UPDATE SET tekst = EXCLUDED.tekst, updated_at = now()`,
        [sleutel, schoon]
      );
    }
    await client.query("COMMIT");
    return schoon;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

// De vorige versie terugzetten (NULL in de historiek = de standaardtekst).
async function zetTerug({ sleutel }) {
  controleerSleutel(sleutel);
  const pool = await getPool();
  await zorgVoorSchema(pool);
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT id, tekst FROM site_tekst_historiek WHERE sleutel = $1 ORDER BY vervangen_op DESC, id DESC LIMIT 1 FOR UPDATE",
      [sleutel]
    );
    if (!rows.length) { await client.query("ROLLBACK"); return false; }
    const { id, tekst } = rows[0];
    if (tekst == null) await client.query("DELETE FROM site_teksten WHERE sleutel = $1", [sleutel]);
    else {
      await client.query(
        `INSERT INTO site_teksten (sleutel, tekst, updated_at) VALUES ($1, $2, now())
         ON CONFLICT (sleutel) DO UPDATE SET tekst = EXCLUDED.tekst, updated_at = now()`,
        [sleutel, tekst]
      );
    }
    await client.query("DELETE FROM site_tekst_historiek WHERE id = $1", [id]);
    await client.query("COMMIT");
    return true;
  } catch (e) {
    await client.query("ROLLBACK").catch(() => {});
    throw e;
  } finally {
    client.release();
  }
}

module.exports = { lijstTeksten, zetTekst, zetTerug, kuisOp, controleerSleutel };

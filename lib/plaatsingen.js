// Foto's vrij verschuiven in de bewerkmodus (Robin, dec 2026). Zie migratie 018
// en components/website/OntwerpPagina.js (useVerplaatsen).
const { getPool } = require("./db");

const SLEUTEL_PATROON = /^[a-z0-9_.-]{1,80}$/;

// Zelfde inhoud als db/migrations/018_site_plaatsingen.sql.
const SCHEMA = `
CREATE TABLE IF NOT EXISTS site_plaatsingen (
    sleutel     TEXT PRIMARY KEY,
    dx          NUMERIC(6,4) NOT NULL DEFAULT 0 CHECK (dx BETWEEN -1 AND 1),
    dy          NUMERIC(6,4) NOT NULL DEFAULT 0 CHECK (dy BETWEEN -1 AND 1),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);`;

let schemaKlaar = false;
async function zorgVoorSchema(pool) {
  if (schemaKlaar) return;
  await pool.query(SCHEMA);
  schemaKlaar = true;
}

function controleerSleutel(sleutel) {
  if (!SLEUTEL_PATROON.test(String(sleutel || ""))) throw new Error("Ongeldige plaats.");
}

function verhouding(w) {
  const n = Number(w);
  if (!Number.isFinite(n)) throw new Error("Ongeldige verschuiving.");
  return Math.round(Math.min(1, Math.max(-1, n)) * 10000) / 10000;
}

// { 'home.waarvoor.foto': { dx: 0.05, dy: -0.02 } }
async function lijstPlaatsingen() {
  const pool = await getPool();
  try {
    const { rows } = await pool.query("SELECT sleutel, dx, dy FROM site_plaatsingen");
    return Object.fromEntries(rows.map(r => [r.sleutel, { dx: Number(r.dx), dy: Number(r.dy) }]));
  } catch {
    return {}; // tabel bestaat nog niet: alles op de standaardplek
  }
}

async function zetPlaatsing({ sleutel, dx, dy }) {
  controleerSleutel(sleutel);
  const x = verhouding(dx), y = verhouding(dy);
  const pool = await getPool();
  await zorgVoorSchema(pool);
  if (x === 0 && y === 0) {
    await pool.query("DELETE FROM site_plaatsingen WHERE sleutel = $1", [sleutel]);
    return;
  }
  await pool.query(
    `INSERT INTO site_plaatsingen (sleutel, dx, dy, updated_at) VALUES ($1, $2, $3, now())
     ON CONFLICT (sleutel) DO UPDATE SET dx = EXCLUDED.dx, dy = EXCLUDED.dy, updated_at = now()`,
    [sleutel, x, y]
  );
}

async function wisPlaatsing({ sleutel }) {
  controleerSleutel(sleutel);
  const pool = await getPool();
  await zorgVoorSchema(pool);
  await pool.query("DELETE FROM site_plaatsingen WHERE sleutel = $1", [sleutel]);
}

module.exports = { lijstPlaatsingen, zetPlaatsing, wisPlaatsing, controleerSleutel };

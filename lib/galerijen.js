// Vrije fotoreeksen op de website (Robin, dec 2026): op de formulepagina's
// ("Zo ziet het eruit"), de rage-roompagina's, de pagina Foto's en de Collectie
// kiest Robin zelf hoeveel foto's er staan en in welke volgorde. Elke foto
// behoudt haar eigen formaat; het vak past zich aan (zie migratie 016).
//
// Een reeks die nog nooit bewerkt werd, toont de foto's die in de oude vaste
// vakken stonden (site_foto_plaatsen, de lijst `vakken` uit de pagina). Bij de
// eerste bewerking worden die foto's in de reeks overgenomen, zodat er niets
// verloren gaat.
const { getPool } = require("./db");
const { controleerPlaats, naarDb, TOEGELATEN, MAX_BYTES } = require("./fotos");

const GALERIJ_PATROON = /^[a-z0-9_.-]{1,80}$/;
const MAX_FOTOS = 60;

function controleerGalerij(galerij) {
  if (!GALERIJ_PATROON.test(String(galerij || ""))) throw new Error("Ongeldige fotoreeks.");
}

function schoneVakken(vakken) {
  const lijst = Array.isArray(vakken) ? vakken : String(vakken || "").split(",");
  return lijst.map(v => String(v).trim()).filter(Boolean).slice(0, 60).map(v => { controleerPlaats(v); return v; });
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
function controleerId(id) {
  if (!UUID.test(String(id || ""))) throw new Error("Foto niet gevonden.");
  return String(id);
}

function item(r) {
  return {
    id: r.id,
    url: `/api/foto/${r.bestand_id}`,
    breedte: r.breedte || null,
    hoogte: r.hoogte || null,
    alt: r.alt || null
  };
}

// Alle bewerkte reeksen: { 'formule.action-painting': [ {id, url, breedte, hoogte, alt} ] }.
// Een reeks die bewerkt werd maar leeg is, staat erin als lege lijst.
async function lijstGalerijen() {
  const pool = await getPool();
  const uit = {};
  try {
    const { rows: g } = await pool.query("SELECT galerij FROM site_galerijen");
    for (const r of g) uit[r.galerij] = [];
    const { rows } = await pool.query(
      `SELECT i.id, i.galerij, i.positie, i.bestand_id, i.alt, b.breedte, b.hoogte
       FROM site_galerij_items i JOIN site_foto_bestanden b ON b.id = i.bestand_id
       ORDER BY i.galerij, i.positie, i.created_at`
    );
    for (const r of rows) (uit[r.galerij] = uit[r.galerij] || []).push(item(r));
  } catch {
    // Migratie 016 nog niet gedraaid: dan zijn er nog geen vrije reeksen.
  }
  return uit;
}

// Eerste bewerking: de foto's uit de oude vaste vakken overnemen.
async function zorgVoorGalerij(client, galerij, vakken) {
  // Enkel wie de reeks effectief aanmaakt, neemt de oude foto's over (twee
  // gelijktijdige eerste bewerkingen mogen ze niet dubbel overnemen).
  const { rows } = await client.query(
    "INSERT INTO site_galerijen (galerij) VALUES ($1) ON CONFLICT (galerij) DO NOTHING RETURNING galerij", [galerij]
  );
  if (!rows[0]) return;
  let positie = 0;
  for (const plaats of vakken) {
    const { rows: p } = await client.query("SELECT bestand_id, alt FROM site_foto_plaatsen WHERE plaats = $1", [plaats]);
    if (!p[0]) continue;
    await client.query(
      "INSERT INTO site_galerij_items (galerij, positie, bestand_id, alt) VALUES ($1, $2, $3, $4)",
      [galerij, positie++, p[0].bestand_id, p[0].alt]
    );
  }
}

async function inTransactie(galerij, vakken, werk) {
  controleerGalerij(galerij);
  const schoon = schoneVakken(vakken);
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    await zorgVoorGalerij(client, galerij, schoon);
    await werk(client);
    // Posities opnieuw nummeren (0, 1, 2, ...) zodat ze altijd aansluiten.
    const { rows } = await client.query(
      "SELECT id FROM site_galerij_items WHERE galerij = $1 ORDER BY positie, created_at", [galerij]
    );
    for (let i = 0; i < rows.length; i++) {
      await client.query("UPDATE site_galerij_items SET positie = $2 WHERE id = $1", [rows[i].id, i]);
    }
    await client.query("UPDATE site_galerijen SET bewerkt_op = now() WHERE galerij = $1", [galerij]);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// De reeks klaarzetten voor bewerking (neemt bij de eerste keer de foto's uit
// de oude vaste vakken over). Doet niets als ze al bestaat.
async function start({ galerij, vakken }) {
  await inTransactie(galerij, vakken, async () => {});
}

// Een foto achteraan toevoegen. `inhoud` is een Buffer.
async function voegToe({ galerij, vakken, mime, inhoud, breedte, hoogte, alt }) {
  if (!TOEGELATEN.includes(mime)) throw new Error("Dit bestandstype wordt niet aanvaard. Gebruik een JPG, PNG of WebP.");
  if (!Buffer.isBuffer(inhoud) || inhoud.length === 0) throw new Error("Lege foto.");
  if (inhoud.length > MAX_BYTES) throw new Error("De foto is te groot, ook na verkleinen.");
  await inTransactie(galerij, vakken, async client => {
    const { rows: n } = await client.query("SELECT COUNT(*)::int AS n FROM site_galerij_items WHERE galerij = $1", [galerij]);
    if (n[0].n >= MAX_FOTOS) throw new Error(`Een reeks kan hoogstens ${MAX_FOTOS} foto's bevatten.`);
    const { rows: b } = await client.query(
      `INSERT INTO site_foto_bestanden (mime, inhoud, breedte, hoogte, grootte)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [mime, naarDb(inhoud), Number(breedte) || null, Number(hoogte) || null, inhoud.length]
    );
    await client.query(
      "INSERT INTO site_galerij_items (galerij, positie, bestand_id, alt) VALUES ($1, $2, $3, $4)",
      [galerij, 100000, b[0].id, schoneAlt(alt)]
    );
  });
}

async function verwijder({ galerij, vakken, id }) {
  controleerId(id);
  await inTransactie(galerij, vakken, async client => {
    await client.query("DELETE FROM site_galerij_items WHERE galerij = $1 AND id = $2", [galerij, String(id)]);
  });
}

// Een foto één plaats naar voren (-1) of naar achteren (+1), of naar een
// bepaalde plaats (`naar`, vanaf 0) bij slepen.
async function verplaats({ galerij, vakken, id, richting, naar }) {
  controleerId(id);
  await inTransactie(galerij, vakken, async client => {
    const { rows } = await client.query(
      "SELECT id FROM site_galerij_items WHERE galerij = $1 ORDER BY positie, created_at", [galerij]
    );
    const ids = rows.map(r => r.id);
    const van = ids.indexOf(String(id));
    if (van === -1) throw new Error("Foto niet gevonden.");
    let doel = Number.isInteger(Number(naar)) ? Number(naar) : van + (Number(richting) < 0 ? -1 : 1);
    doel = Math.max(0, Math.min(ids.length - 1, doel));
    ids.splice(doel, 0, ids.splice(van, 1)[0]);
    for (let i = 0; i < ids.length; i++) {
      await client.query("UPDATE site_galerij_items SET positie = $2 WHERE id = $1", [ids[i], i]);
    }
  });
}

function schoneAlt(alt) {
  const t = String(alt ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 200);
  return t || null;
}

async function zetAlt({ galerij, vakken, id, alt }) {
  controleerId(id);
  await inTransactie(galerij, vakken, async client => {
    await client.query("UPDATE site_galerij_items SET alt = $3 WHERE galerij = $1 AND id = $2", [galerij, String(id), schoneAlt(alt)]);
  });
}

module.exports = { start, lijstGalerijen, voegToe, verwijder, verplaats, zetAlt, MAX_FOTOS };

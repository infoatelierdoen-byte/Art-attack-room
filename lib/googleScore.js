// Google-score van Art Attack Room (Robin, 15 dec 2026): de score en het aantal
// reviews naast de knop Reserveer blijven vanzelf up-to-date.
//
// Haalt hoogstens één keer per dag de score op bij Google (Places API, New:
// "rating" en "userRatingCount") en bewaart die in de database. Zonder
// GOOGLE_PLACES_KEY in Vercel gebeurt er niets en blijven de cijfers staan
// die in de tekst staan (aan te passen in de bewerkmodus).
//
// Kostprijs: één opvraging per dag, ruim binnen de gratis maandelijkse
// hoeveelheid van Google.
const { getPool } = require("./db");

const ZOEKTERM = "Art Attack Room Oudenaardsesteenweg 701 Erpe-Mere";
const VERS = 24 * 60 * 60 * 1000;      // na een dag opnieuw ophalen
const OPNIEUW_NA_FOUT = 3 * 60 * 60 * 1000; // na een fout ten vroegste 3 u later

const SCHEMA = `
CREATE TABLE IF NOT EXISTS site_google_score (
    id            INT PRIMARY KEY DEFAULT 1 CHECK (id = 1),
    place_id      TEXT,
    rating        NUMERIC(2,1),
    aantal        INT,
    opgehaald_op  TIMESTAMPTZ,
    geprobeerd_op TIMESTAMPTZ,
    fout          TEXT
);`;

async function metTijdslimiet(url, opties, ms = 5000) {
  const ac = new AbortController();
  const t = setTimeout(() => ac.abort(), ms);
  try {
    return await fetch(url, { ...opties, signal: ac.signal });
  } finally {
    clearTimeout(t);
  }
}

async function vraagGoogle(sleutel, placeId) {
  const kop = { "X-Goog-Api-Key": sleutel, "Content-Type": "application/json" };
  let id = placeId || process.env.GOOGLE_PLACE_ID || null;
  if (!id) {
    // Eén keer de plaats opzoeken (enkel het id: de goedkoopste opvraging).
    const r = await metTijdslimiet("https://places.googleapis.com/v1/places:searchText", {
      method: "POST",
      headers: { ...kop, "X-Goog-FieldMask": "places.id" },
      body: JSON.stringify({ textQuery: ZOEKTERM, languageCode: "nl", regionCode: "BE" }),
    });
    if (!r.ok) throw new Error(`Google zoeken: ${r.status}`);
    const d = await r.json();
    id = d.places && d.places[0] && d.places[0].id;
    if (!id) throw new Error("Google vond de zaak niet.");
  }
  const r = await metTijdslimiet(`https://places.googleapis.com/v1/places/${encodeURIComponent(id)}`, {
    headers: { ...kop, "X-Goog-FieldMask": "rating,userRatingCount" },
  });
  if (!r.ok) throw new Error(`Google score: ${r.status}`);
  const d = await r.json();
  const rating = Number(d.rating), aantal = Number(d.userRatingCount);
  if (!(rating >= 1 && rating <= 5) || !(aantal >= 0)) throw new Error("Google gaf geen bruikbare score.");
  return { placeId: id, rating: Math.round(rating * 10) / 10, aantal: Math.round(aantal) };
}

// { rating: 5, aantal: 865, opgehaaldOp } of null (nog niet gekoppeld).
async function googleScore({ nu = Date.now() } = {}) {
  const sleutel = process.env.GOOGLE_PLACES_KEY;
  let pool;
  try { pool = await getPool(); } catch { return null; }
  let rij = null;
  try {
    rij = (await pool.query("SELECT * FROM site_google_score WHERE id = 1")).rows[0] || null;
  } catch { /* tabel bestaat nog niet */ }
  const bewaard = rij && rij.rating != null
    ? { rating: Number(rij.rating), aantal: Number(rij.aantal), opgehaaldOp: rij.opgehaald_op }
    : null;
  if (!sleutel) return bewaard;

  const laatst = rij && (rij.geprobeerd_op || rij.opgehaald_op);
  const vers = rij && rij.opgehaald_op && nu - new Date(rij.opgehaald_op).getTime() < VERS;
  const netGeprobeerd = laatst && nu - new Date(laatst).getTime() < (rij.fout ? OPNIEUW_NA_FOUT : VERS);
  if (vers || netGeprobeerd) return bewaard;

  try {
    await pool.query(SCHEMA);
    // Eerst noteren dat we het proberen, zodat gelijktijdige bezoekers niet
    // allemaal tegelijk bij Google aankloppen.
    const { rowCount } = await pool.query(
      `INSERT INTO site_google_score (id, geprobeerd_op) VALUES (1, to_timestamp($1 / 1000.0))
       ON CONFLICT (id) DO UPDATE SET geprobeerd_op = EXCLUDED.geprobeerd_op
       WHERE site_google_score.geprobeerd_op IS NULL OR site_google_score.geprobeerd_op < EXCLUDED.geprobeerd_op - interval '1 minute'`,
      [nu]
    );
    if (!rowCount) return bewaard;
    const g = await vraagGoogle(sleutel, rij && rij.place_id);
    await pool.query(
      `UPDATE site_google_score SET place_id = $1, rating = $2, aantal = $3, opgehaald_op = to_timestamp($4 / 1000.0), fout = NULL WHERE id = 1`,
      [g.placeId, g.rating, g.aantal, nu]
    );
    return { rating: g.rating, aantal: g.aantal, opgehaaldOp: new Date(nu) };
  } catch (e) {
    try { await pool.query("UPDATE site_google_score SET fout = $1 WHERE id = 1", [String(e.message).slice(0, 300)]); } catch { /* niet erg */ }
    console.error("[google-score]", e.message);
    return bewaard;
  }
}

module.exports = { googleScore, vraagGoogle };

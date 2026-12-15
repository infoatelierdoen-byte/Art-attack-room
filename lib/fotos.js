// Foto's van de website, beheerd via de bewerkmodus (zie migratie 012 en
// components/Foto.js). Elke "plaats" op de site (bv. 'boeking.fluid_art')
// heeft een standaardfoto in de code; staat er in site_foto_plaatsen een
// eigen foto voor die plaats, dan wint die.
//
// Regels:
//  - Een bestand wordt nooit overschreven. Een nieuwe foto = een nieuw
//    bestand met een nieuw ID, zodat /api/foto/<id> eeuwig gecachet mag worden.
//  - Elke wijziging aan een plaats bewaart eerst de vorige toestand in
//    site_foto_historiek, zodat "Vorige terugzetten" altijd kan.
const { getPool, isDevEngine } = require("./db");

// pg-mem (de lokale testdatabase, enkel bij ontwikkelen zonder DATABASE_URL)
// kan geen binaire parameters bewaren. Daar gaat de foto als base64-tekst in
// de kolom; op echte Postgres (Neon, en in de tests) gewoon als bytea.
const naarDb = buf => (isDevEngine() ? buf.toString("base64") : buf);
const uitDb = w => (isDevEngine() ? Buffer.from(Buffer.from(w).toString(), "base64") : Buffer.from(w));

// Enkel webp/jpeg/png: de browser zet alles om naar webp vóór het uploaden;
// de andere twee laten we toe als terugval voor oudere browsers.
const TOEGELATEN = ["image/webp", "image/jpeg", "image/png"];
const MAX_BYTES = 3 * 1024 * 1024; // na verkleinen ruim voldoende; Vercel-limiet is 4,5 MB per aanvraag
const PLAATS_PATROON = /^[a-z0-9_.-]{1,80}$/;

function controleerPlaats(plaats) {
  if (!PLAATS_PATROON.test(String(plaats || ""))) throw new Error("Ongeldige plaats.");
}

// Inzoomen: 1 = de foto vult net het vak, tot 4 keer ingezoomd.
function zoomWaarde(w) {
  const n = Number(w);
  if (!Number.isFinite(n)) return 1;
  return Math.round(Math.min(4, Math.max(1, n)) * 100) / 100;
}

function focus(w) {
  const n = Number(w);
  if (!Number.isFinite(n)) return 0.5;
  return Math.round(Math.min(1, Math.max(0, n)) * 1000) / 1000;
}

// Bestaat de kolom zoom al (migratie 016)? Eens gevonden, onthouden; zo
// werkt het bewerken van foto's ook zolang de migratie nog niet gedraaid is.
let zoomKolom = null;
async function heeftZoom(db) {
  if (zoomKolom !== true) {
    try {
      const { rows } = await db.query(
        "SELECT 1 FROM information_schema.columns WHERE table_name = 'site_foto_plaatsen' AND column_name = 'zoom'"
      );
      zoomKolom = rows.length > 0;
    } catch { zoomKolom = false; }
  }
  return zoomKolom;
}

async function bewaarHistoriek(client, plaats) {
  const { rows } = await client.query("SELECT * FROM site_foto_plaatsen WHERE plaats = $1", [plaats]);
  const huidig = rows[0];
  const z = await heeftZoom(client);
  await client.query(
    z ? `INSERT INTO site_foto_historiek (plaats, bestand_id, focus_x, focus_y, alt, zoom) VALUES ($1, $2, $3, $4, $5, $6)`
      : `INSERT INTO site_foto_historiek (plaats, bestand_id, focus_x, focus_y, alt) VALUES ($1, $2, $3, $4, $5)`,
    [plaats, huidig ? huidig.bestand_id : null, huidig ? huidig.focus_x : null, huidig ? huidig.focus_y : null, huidig ? huidig.alt : null,
     ...(z ? [huidig ? huidig.zoom : null] : [])]
  );
  return huidig;
}

// Alle plaatsen met een eigen foto: { 'boeking.fluid_art': { url, focusX, focusY, alt } }
async function lijstPlaatsen() {
  const pool = await getPool();
  let rows;
  try {
    ({ rows } = await pool.query(
      `SELECT p.plaats, p.bestand_id, p.focus_x, p.focus_y, p.alt, p.zoom, p.video_url, p.video_breedte, p.video_hoogte,
              b.breedte, b.hoogte
       FROM site_foto_plaatsen p LEFT JOIN site_foto_bestanden b ON b.id = p.bestand_id`
    ));
  } catch {
    try {
      // Migratie 016 maar half gedraaid (zonder zoom): wel formaat en filmpje.
      ({ rows } = await pool.query(
        `SELECT p.plaats, p.bestand_id, p.focus_x, p.focus_y, p.alt, p.video_url, p.video_breedte, p.video_hoogte,
                b.breedte, b.hoogte
         FROM site_foto_plaatsen p LEFT JOIN site_foto_bestanden b ON b.id = p.bestand_id`
      ));
    } catch {
      // Migratie 016 nog niet gedraaid: zonder formaat en filmpje.
      ({ rows } = await pool.query("SELECT plaats, bestand_id, focus_x, focus_y, alt FROM site_foto_plaatsen"));
    }
  }
  const uit = {};
  for (const r of rows) {
    uit[r.plaats] = {
      url: `/api/foto/${r.bestand_id}`, focusX: Number(r.focus_x), focusY: Number(r.focus_y), alt: r.alt || null,
      zoom: r.zoom ? Number(r.zoom) : 1,
      breedte: r.breedte || null, hoogte: r.hoogte || null,
      ...(r.video_url ? { video: { url: r.video_url, breedte: r.video_breedte || null, hoogte: r.video_hoogte || null } } : {})
    };
  }
  return uit;
}

async function haalBestand(id) {
  if (!/^[0-9a-f-]{36}$/i.test(String(id || ""))) return null;
  const pool = await getPool();
  const { rows } = await pool.query("SELECT mime, inhoud FROM site_foto_bestanden WHERE id = $1", [id]);
  if (!rows[0]) return null;
  return { mime: rows[0].mime, inhoud: uitDb(rows[0].inhoud) };
}

// Nieuwe foto op een plaats zetten. `inhoud` is een Buffer.
async function zetFoto({ plaats, mime, inhoud, breedte, hoogte, focusX = 0.5, focusY = 0.5 }) {
  controleerPlaats(plaats);
  if (!TOEGELATEN.includes(mime)) throw new Error("Dit bestandstype wordt niet aanvaard. Gebruik een JPG, PNG of WebP.");
  if (!Buffer.isBuffer(inhoud) || inhoud.length === 0) throw new Error("Lege foto.");
  if (inhoud.length > MAX_BYTES) throw new Error("De foto is te groot, ook na verkleinen.");

  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows: b } = await client.query(
      `INSERT INTO site_foto_bestanden (mime, inhoud, breedte, hoogte, grootte)
       VALUES ($1, $2, $3, $4, $5) RETURNING id`,
      [mime, naarDb(inhoud), breedte || null, hoogte || null, inhoud.length]
    );
    const huidig = await bewaarHistoriek(client, plaats);
    await client.query(
      `INSERT INTO site_foto_plaatsen (plaats, bestand_id, focus_x, focus_y, alt, updated_at)
       VALUES ($1, $2, $3, $4, $5, now())
       ON CONFLICT (plaats) DO UPDATE SET bestand_id = EXCLUDED.bestand_id, focus_x = EXCLUDED.focus_x,
         focus_y = EXCLUDED.focus_y, updated_at = now()`,
      [plaats, b[0].id, focus(focusX), focus(focusY), huidig ? huidig.alt : null]
    );
    // Een nieuwe foto begint weer niet ingezoomd.
    if (await heeftZoom(client)) await client.query("UPDATE site_foto_plaatsen SET zoom = 1 WHERE plaats = $1", [plaats]);
    await client.query("COMMIT");
    return { bestandId: b[0].id };
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Het belangrijkste punt van de foto (voor de uitsnede op gsm en computer).
// Werkt ook op een plaats die nog de standaardfoto toont? Nee: dan is er
// niets om de focus bij te bewaren — de bewerkmodus vraagt dan eerst een foto.
async function zetFocus({ plaats, focusX, focusY, zoom }) {
  controleerPlaats(plaats);
  const pool = await getPool();
  const metZoom = zoom !== undefined && (await heeftZoom(pool));
  const { rowCount } = await pool.query(
    metZoom
      ? "UPDATE site_foto_plaatsen SET focus_x = $2, focus_y = $3, zoom = $4, updated_at = now() WHERE plaats = $1"
      : "UPDATE site_foto_plaatsen SET focus_x = $2, focus_y = $3, updated_at = now() WHERE plaats = $1",
    [plaats, focus(focusX), focus(focusY), ...(metZoom ? [zoomWaarde(zoom)] : [])]
  );
  if (!rowCount) throw new Error("Zet eerst een eigen foto op deze plaats.");
}

// Beschrijving (alt-tekst) van de foto op een plaats, voor Google en voor
// schermlezers. Leeg = de standaardbeschrijving van die plaats.
async function zetAlt({ plaats, alt }) {
  controleerPlaats(plaats);
  const tekst = String(alt ?? "").replace(/[\u0000-\u001f<>]/g, " ").trim().slice(0, 200);
  const pool = await getPool();
  const { rowCount } = await pool.query(
    "UPDATE site_foto_plaatsen SET alt = $2, updated_at = now() WHERE plaats = $1",
    [plaats, tekst || null]
  );
  if (!rowCount) throw new Error("Zet eerst een eigen foto op deze plaats.");
}

// Twee plaatsen wisselen van foto (slepen van de ene foto naar de andere).
// Staat er op een van beide nog de standaardfoto, dan verhuist de eigen foto
// en krijgt de bron terug haar standaardfoto.
async function wissel({ van, naar }) {
  controleerPlaats(van); controleerPlaats(naar);
  if (van === naar) return;
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const a = await bewaarHistoriek(client, van);
    const b = await bewaarHistoriek(client, naar);
    if (!a && !b) throw new Error("Op geen van beide plaatsen staat een eigen foto.");
    // Bewust geen "= ANY($1)": de lokale testdatabase (pg-mem) negeert dat stil.
    await client.query("DELETE FROM site_foto_plaatsen WHERE plaats = $1 OR plaats = $2", [van, naar]);
    const z = await heeftZoom(client);
    const zet = (plaats, r) => client.query(
      z ? `INSERT INTO site_foto_plaatsen (plaats, bestand_id, focus_x, focus_y, alt, zoom, video_url, video_breedte, video_hoogte)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`
        : `INSERT INTO site_foto_plaatsen (plaats, bestand_id, focus_x, focus_y, alt) VALUES ($1, $2, $3, $4, $5)`,
      [plaats, r.bestand_id, r.focus_x, r.focus_y, r.alt, ...(z ? [r.zoom || 1, r.video_url || null, r.video_breedte || null, r.video_hoogte || null] : [])]
    );
    if (a) await zet(naar, a);
    if (b) await zet(van, b);
    await client.query("COMMIT");
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// De vorige toestand van een plaats terugzetten (meerdere keren na elkaar
// gaat telkens één stap verder terug). Geeft false als er niets terug te
// zetten valt.
async function zetTerug({ plaats }) {
  controleerPlaats(plaats);
  const pool = await getPool();
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const { rows } = await client.query(
      "SELECT * FROM site_foto_historiek WHERE plaats = $1 ORDER BY vervangen_op DESC, id DESC LIMIT 1", [plaats]
    );
    const vorige = rows[0];
    if (!vorige) { await client.query("ROLLBACK"); return false; }
    if (vorige.bestand_id) {
      await client.query(
        `INSERT INTO site_foto_plaatsen (plaats, bestand_id, focus_x, focus_y, alt, updated_at)
         VALUES ($1, $2, $3, $4, $5, now())
         ON CONFLICT (plaats) DO UPDATE SET bestand_id = EXCLUDED.bestand_id, focus_x = EXCLUDED.focus_x,
           focus_y = EXCLUDED.focus_y, alt = EXCLUDED.alt, updated_at = now()`,
        [plaats, vorige.bestand_id, vorige.focus_x ?? 0.5, vorige.focus_y ?? 0.5, vorige.alt]
      );
      if (await heeftZoom(client)) {
        await client.query("UPDATE site_foto_plaatsen SET zoom = $2 WHERE plaats = $1", [plaats, zoomWaarde(vorige.zoom ?? 1)]);
      }
    } else {
      await client.query("DELETE FROM site_foto_plaatsen WHERE plaats = $1", [plaats]);
    }
    await client.query("DELETE FROM site_foto_historiek WHERE id = $1", [vorige.id]);
    await client.query("COMMIT");
    return true;
  } catch (err) {
    await client.query("ROLLBACK").catch(() => {});
    throw err;
  } finally {
    client.release();
  }
}

// Filmpje bovenaan de homepagina (dec 2026). Het filmpje staat op Vimeo
// (advies bureau) of, vroeger, in Vercel Blob; hier enkel het adres. Er moet al
// een foto staan: die blijft het voorbeeldbeeld (meteen zichtbaar, en voor wie
// geen filmpjes wil laden).
const VIDEO_PLAATSEN = ["home.hero"];

// Vimeo-link → https://player.vimeo.com/video/<id>[?h=<hash>]. Werkt met
// vimeo.com/123, vimeo.com/123/abcdef (niet-openbare link), vimeo.com/channels/x/123
// en player.vimeo.com/video/123?h=abcdef.
function vimeoAdres(u) {
  if (!/(^|\.)vimeo\.com$/.test(u.hostname)) return null;
  const delen = u.pathname.split("/").filter(Boolean);
  const i = delen.findIndex(d => /^\d{5,12}$/.test(d));
  if (i === -1) return null;
  const id = delen[i];
  const hash = u.searchParams.get("h") || (delen[i + 1] && /^[0-9a-f]{6,20}$/i.test(delen[i + 1]) ? delen[i + 1] : null);
  return `https://player.vimeo.com/video/${id}${hash ? `?h=${hash}` : ""}`;
}

function controleerVideoUrl(url) {
  let u;
  try { u = new URL(String(url || "").trim()); } catch { throw new Error("Dit is geen geldige link. Plak de link van je filmpje op Vimeo."); }
  if (u.protocol !== "https:") throw new Error("Plak de volledige link, beginnend met https://");
  const vimeo = vimeoAdres(u);
  if (vimeo) return vimeo;
  if (/\.blob\.vercel-storage\.com$/.test(u.hostname)) {
    if (!/\.public\.blob\.vercel-storage\.com$/.test(u.hostname)) {
      throw new Error("De opslag voor filmpjes staat op 'Private'. Bezoekers kunnen het filmpje dan niet zien.");
    }
    return u.toString();
  }
  throw new Error("Plak de link van je filmpje op Vimeo (bv. https://vimeo.com/123456789).");
}

// Formaat van een Vimeo-filmpje opvragen (oEmbed), zodat het vak bovenaan de
// homepagina dat formaat kan volgen. Lukt het niet, dan zonder formaat.
async function vimeoFormaat(adres) {
  try {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 4000);
    const r = await fetch(`https://vimeo.com/api/oembed.json?url=${encodeURIComponent(adres)}`, { signal: ctrl.signal });
    clearTimeout(t);
    if (!r.ok) return {};
    const d = await r.json();
    return { breedte: d.width, hoogte: d.height };
  } catch { return {}; }
}

async function zetVideo({ plaats, url, breedte, hoogte }) {
  controleerPlaats(plaats);
  if (!VIDEO_PLAATSEN.includes(plaats)) throw new Error("Op deze plaats kan geen filmpje.");
  const schoon = url ? controleerVideoUrl(url) : null;
  if (schoon && schoon.startsWith("https://player.vimeo.com/") && !(breedte && hoogte)) {
    ({ breedte, hoogte } = await vimeoFormaat(schoon));
  }
  const maat = n => (Number.isInteger(Number(n)) && Number(n) > 0 && Number(n) < 10000 ? Number(n) : null);
  const pool = await getPool();
  const { rowCount } = await pool.query(
    "UPDATE site_foto_plaatsen SET video_url = $2, video_breedte = $3, video_hoogte = $4, updated_at = now() WHERE plaats = $1",
    [plaats, schoon, schoon ? maat(breedte) : null, schoon ? maat(hoogte) : null]
  );
  if (!rowCount) throw new Error("Zet eerst een foto op deze plaats: die dient als voorbeeldbeeld voor het filmpje.");
}

module.exports = { zetVideo, controleerPlaats, naarDb, TOEGELATEN, lijstPlaatsen, haalBestand, zetFoto, zetFocus, zetAlt, wissel, zetTerug, MAX_BYTES };

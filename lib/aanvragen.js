// Contactaanvragen bewaren en opvolgen, en het overzicht per kanaal en
// doelgroep (Robin, nov 2026). Zie migratie 013.
//
// Een aanvraag voor teambuilding of een groep is nog geen klant. Het team zet
// de status: nieuw → offerte → geboekt (met bedrag) of geen. Een geboekte
// aanvraag telt in het overzicht als betalende klant, en wordt gemeld aan
// Google Ads (via de export hieronder) en Meta (Conversions API), zodat de
// advertenties leren sturen op aanvragen die echt iets opleveren.

const { getPool } = require("./db");
const herkomstLib = require("./herkomst");
const meta = require("./meta");

const STATUSSEN = ["nieuw", "offerte", "geboekt", "geen"];

function leesJson(w) {
  if (!w) return {};
  if (typeof w === "string") { try { return JSON.parse(w); } catch { return {}; } }
  return w;
}

// `uitslag` is wat lib/contact.js -> controleerContact() teruggeeft;
// `ruweHerkomst` is wat de browser meestuurde (zie lib/website/bron.js).
async function maakAanvraag(uitslag, ruweHerkomst) {
  const pool = await getPool();
  const b = uitslag.bericht || {};
  const { rows } = await pool.query(
    `INSERT INTO aanvragen (soort, doelgroep, naam, email, telefoon, gegevens, herkomst)
     VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING id`,
    [
      uitslag.soort, herkomstLib.doelgroepAanvraag(uitslag.soort),
      b.naam || null, b.email || null, b.telefoon || null,
      JSON.stringify(b), JSON.stringify(herkomstLib.schoonHerkomst(ruweHerkomst)),
    ]
  );
  return rows[0].id;
}

async function lijstAanvragen({ status, limiet = 300 } = {}) {
  const pool = await getPool();
  const { rows } = status && STATUSSEN.includes(status)
    ? await pool.query("SELECT * FROM aanvragen WHERE status = $1 ORDER BY created_at DESC LIMIT $2", [status, limiet])
    : await pool.query("SELECT * FROM aanvragen ORDER BY created_at DESC LIMIT $1", [limiet]);
  return rows.map(r => ({
    id: r.id, soort: r.soort, doelgroep: r.doelgroep, naam: r.naam, email: r.email, telefoon: r.telefoon,
    gegevens: leesJson(r.gegevens), kanaal: leesJson(r.herkomst).kanaal || "direct",
    campagne: leesJson(r.herkomst).utm_campaign || null,
    status: r.status, bedrag: r.bedrag === null ? null : Number(r.bedrag), notitie: r.notitie || "",
    geboektOp: r.geboekt_op, aangemaakt: r.created_at,
  }));
}

async function zetAanvraag(id, { status, bedrag, notitie }) {
  if (!STATUSSEN.includes(status)) throw new Error("Ongeldige status.");
  let bedr = null;
  if (status === "geboekt") {
    bedr = Number(String(bedrag ?? "").replace(",", "."));
    if (!Number.isFinite(bedr) || bedr <= 0) throw new Error("Vul het bedrag in van wat er geboekt is.");
    bedr = Math.round(bedr * 100) / 100;
  }
  const pool = await getPool();
  const { rows } = await pool.query(
    `UPDATE aanvragen SET status = $1, bedrag = $2, notitie = $3,
       geboekt_op = CASE WHEN $1 = 'geboekt' THEN COALESCE(geboekt_op, now()) ELSE NULL END,
       updated_at = now()
     WHERE id = $4 RETURNING *`,
    [status, bedr, String(notitie || "").slice(0, 2000), id]
  );
  if (!rows[0]) throw new Error("Aanvraag niet gevonden.");
  if (status === "geboekt") await maybeMeldAanMeta(pool, rows[0]);
  return rows[0];
}

async function maybeMeldAanMeta(pool, a) {
  if (!meta.ingesteld() || a.meta_verstuurd_op) return;
  const h = leesJson(a.herkomst);
  if (!h.marketing) return;
  const ok = await meta.meld(meta.bouwEvent({
    naam: "Purchase", eventId: `aanvraag-${a.id}`, waarde: Number(a.bedrag), tijd: a.geboekt_op,
    email: a.email, telefoon: a.telefoon, herkomst: h, actionSource: "system_generated",
    extra: { content_category: a.doelgroep },
  }));
  if (ok) await pool.query("UPDATE aanvragen SET meta_verstuurd_op = now() WHERE id = $1", [a.id]);
}

// ── Overzicht per kanaal en doelgroep ────────────────────────────────────
// Telt in JavaScript in plaats van met JSON-operatoren in SQL, zodat het ook
// op de lokale testdatabase (pg-mem) werkt. Het gaat om enkele honderden
// rijen per maand.
async function resultaten(vanISO, totISO) {
  const pool = await getPool();
  const van = new Date(`${vanISO}T00:00:00`);
  const tot = new Date(`${totISO}T00:00:00`);

  const { rows: boekingen } = await pool.query(
    `SELECT b.herkomst, b.doelgroep, b.nieuwe_klant, b.amount_due, b.gift_card_amount, b.booked_via,
            b.party_size, sv.name AS dienst_naam
     FROM bookings b
     JOIN sessions s ON s.id = b.session_id
     LEFT JOIN services sv ON sv.id = s.service_id
     WHERE b.payment_status = 'paid' AND b.status NOT IN ('cancelled','rescheduled')
       AND b.created_at >= $1 AND b.created_at < $2`,
    [van, tot]
  );
  const { rows: bonnen } = await pool.query(
    `SELECT herkomst, initial_amount FROM gift_cards
     WHERE source = 'purchased' AND created_at >= $1 AND created_at < $2`,
    [van, tot]
  );
  const { rows: aanvragen } = await pool.query(
    "SELECT herkomst, doelgroep, status, bedrag FROM aanvragen WHERE created_at >= $1 AND created_at < $2",
    [van, tot]
  );

  const tabel = new Map();
  const rij = (kanaal, doelgroep) => {
    const k = `${kanaal}|${doelgroep}`;
    if (!tabel.has(k)) tabel.set(k, { kanaal, doelgroep, aanvragen: 0, klanten: 0, nieuweKlanten: 0, omzet: 0 });
    return tabel.get(k);
  };

  for (const b of boekingen) {
    const kanaal = b.booked_via === "website" ? (leesJson(b.herkomst).kanaal || "direct") : "balie";
    const r = rij(kanaal, b.doelgroep || herkomstLib.doelgroepBoeking(String(b.dienst_naam || "").toLowerCase().replace(/\s+/g, "_"), b.party_size));
    r.klanten += 1;
    if (b.nieuwe_klant) r.nieuweKlanten += 1;
    r.omzet += Number(b.amount_due) + Number(b.gift_card_amount || 0);
  }
  for (const c of bonnen) {
    const r = rij(leesJson(c.herkomst).kanaal || "direct", "cadeaubon");
    r.klanten += 1;
    r.omzet += Number(c.initial_amount);
  }
  for (const a of aanvragen) {
    const r = rij(leesJson(a.herkomst).kanaal || "direct", a.doelgroep);
    r.aanvragen += 1;
    if (a.status === "geboekt") {
      r.klanten += 1;
      r.nieuweKlanten += 1;
      r.omzet += Number(a.bedrag || 0);
    }
  }

  const rijen = [...tabel.values()].map(r => ({ ...r, omzet: Math.round(r.omzet * 100) / 100 }));
  rijen.sort((a, b) => a.kanaal.localeCompare(b.kanaal) || b.omzet - a.omzet);
  return rijen;
}

// ── Export voor Google Ads ───────────────────────────────────────────────
// Google Ads kan conversies periodiek ophalen van een adres (Doelen →
// Conversies → Uploads → Planningen, bron "HTTPS"). Hier staan de geboekte
// aanvragen met hun Google-klik-ID. De conversieactie moet in Google Ads
// bestaan met precies deze naam (type "Import", "Conversies van klikken").
const GOOGLE_ADS_CONVERSIE = "Aanvraag geboekt";

function tijdBrussel(d) {
  const f = new Intl.DateTimeFormat("sv-SE", {
    timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", second: "2-digit", hour12: false,
  });
  return f.format(new Date(d)).replace("T", " ");
}

async function googleAdsCsv() {
  const pool = await getPool();
  const { rows } = await pool.query(
    "SELECT herkomst, bedrag, geboekt_op FROM aanvragen WHERE status = 'geboekt' AND geboekt_op IS NOT NULL ORDER BY geboekt_op"
  );
  const regels = [
    "Parameters:TimeZone=Europe/Brussels",
    "Google Click ID,Conversion Name,Conversion Time,Conversion Value,Conversion Currency",
  ];
  for (const r of rows) {
    const h = leesJson(r.herkomst);
    if (!h.gclid || !/^[\w-]+$/.test(h.gclid)) continue;
    regels.push([h.gclid, GOOGLE_ADS_CONVERSIE, tijdBrussel(r.geboekt_op), Number(r.bedrag).toFixed(2), "EUR"].join(","));
  }
  return regels.join("\n") + "\n";
}

module.exports = {
  STATUSSEN, maakAanvraag, lijstAanvragen, zetAanvraag, resultaten, googleAdsCsv, GOOGLE_ADS_CONVERSIE,
};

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
  // Teambuilding en groepen zijn offerteaanvragen: die komen meteen op de
  // pagina Leads (migratie 014). Een algemene vraag niet.
  const lead = uitslag.soort === "teambuilding" || uitslag.soort === "groepen";
  const { rows } = await pool.query(
    `INSERT INTO aanvragen (soort, doelgroep, naam, email, telefoon, gegevens, herkomst,
       is_lead, personen, klanttype, bedrijf, hoe_bij_ons, gewenste_datum)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13) RETURNING id`,
    [
      uitslag.soort, herkomstLib.doelgroepAanvraag(uitslag.soort),
      b.naam || null, b.email || null, b.telefoon || null,
      JSON.stringify(b), JSON.stringify(herkomstLib.schoonHerkomst(ruweHerkomst)),
      lead, /^\d{1,4}$/.test(String(b.personen || "")) ? Number(b.personen) : null,
      lead ? (uitslag.soort === "teambuilding" ? "zakelijk" : "particulier") : null,
      b.bedrijf || null, b.leren_kennen || null, b.datum || null,
    ]
  );
  return rows[0].id;
}

// ── Leads ────────────────────────────────────────────────────────────────
const WORKSHOPS = [
  "Action Painting", "Blacklight", "Fluid Art", "Spin Art", "Keramiek", "Houtbrand",
  "Abstract schilderen op locatie", "Mix van workshops",
];
const KLANTTYPES = ["zakelijk", "particulier"];

function naarLead(r) {
  const h = leesJson(r.herkomst);
  return {
    id: r.id, invoer: r.invoer, soort: r.soort, aangemaakt: r.created_at,
    naam: r.naam || "", email: r.email || "", telefoon: r.telefoon || "", bedrijf: r.bedrijf || "",
    personen: r.personen === null ? null : Number(r.personen), klanttype: r.klanttype || "",
    workshops: Array.isArray(r.workshops) ? r.workshops : [],
    hoeBijOns: r.hoe_bij_ons || "", kanaal: h.kanaal || "direct", campagne: h.utm_campaign || null,
    gewensteDatum: r.gewenste_datum || "", bericht: leesJson(r.gegevens).bericht || "",
    status: r.status, bedrag: r.bedrag === null ? null : Number(r.bedrag), notitie: r.notitie || "",
    geboektOp: r.geboekt_op,
  };
}

async function lijstLeads({ status } = {}) {
  const pool = await getPool();
  const { rows } = status && STATUSSEN.includes(status)
    ? await pool.query("SELECT * FROM aanvragen WHERE is_lead AND status = $1 ORDER BY created_at DESC LIMIT 500", [status])
    : await pool.query("SELECT * FROM aanvragen WHERE is_lead ORDER BY created_at DESC LIMIT 500");
  return rows.map(naarLead);
}

function schoonTekst(w, max) {
  return String(w ?? "").replace(/[\u0000-\u001f]/g, " ").trim().slice(0, max);
}

// Controleert en kuist de velden die het team op de pagina Leads invult.
function leadVelden(v) {
  const uit = {
    naam: schoonTekst(v.naam, 120), email: schoonTekst(v.email, 200).toLowerCase(),
    telefoon: schoonTekst(v.telefoon, 40), bedrijf: schoonTekst(v.bedrijf, 120),
    hoeBijOns: schoonTekst(v.hoeBijOns, 80), gewensteDatum: schoonTekst(v.gewensteDatum, 80),
    notitie: schoonTekst(v.notitie, 2000),
  };
  if (!uit.naam) throw new Error("Vul een naam in.");
  if (uit.email && !/^[^\s@<>"]+@[^\s@<>"]+\.[^\s@<>"]{2,}$/.test(uit.email)) throw new Error("Dat e-mailadres klopt niet.");
  const p = String(v.personen ?? "").trim();
  if (p && !/^\d{1,4}$/.test(p)) throw new Error("Vul het aantal personen in als getal.");
  uit.personen = p ? Number(p) : null;
  uit.klanttype = KLANTTYPES.includes(v.klanttype) ? v.klanttype : null;
  uit.workshops = (Array.isArray(v.workshops) ? v.workshops : []).filter(w => WORKSHOPS.includes(w));
  return uit;
}

// Een lead die per telefoon of mail binnenkwam.
async function maakLead(v) {
  const l = leadVelden(v);
  const pool = await getPool();
  const doelgroep = l.klanttype === "zakelijk" ? "teambuilding" : "groepen";
  const { rows } = await pool.query(
    `INSERT INTO aanvragen (soort, doelgroep, naam, email, telefoon, gegevens, herkomst, is_lead, invoer,
       personen, klanttype, bedrijf, workshops, hoe_bij_ons, gewenste_datum, notitie)
     VALUES ('manueel',$1,$2,$3,$4,'{}',$5,TRUE,'manueel',$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
    [doelgroep, l.naam, l.email || null, l.telefoon || null, JSON.stringify({ kanaal: "manueel" }),
     l.personen, l.klanttype, l.bedrijf || null, l.workshops, l.hoeBijOns || null, l.gewensteDatum || null, l.notitie]
  );
  return rows[0].id;
}

// Gegevens van een lead aanpassen, en de status (bevestigd = 'geboekt', met bedrag).
async function zetLead(id, v) {
  const l = leadVelden(v);
  const pool = await getPool();
  const { rowCount } = await pool.query(
    `UPDATE aanvragen SET naam=$1, email=$2, telefoon=$3, bedrijf=$4, personen=$5, klanttype=$6,
       workshops=$7, hoe_bij_ons=$8, gewenste_datum=$9, updated_at=now()
     WHERE id=$10 AND is_lead`,
    [l.naam, l.email || null, l.telefoon || null, l.bedrijf || null, l.personen, l.klanttype,
     l.workshops, l.hoeBijOns || null, l.gewensteDatum || null, id]
  );
  if (!rowCount) throw new Error("Lead niet gevonden.");
  // Doelgroep volgt het klanttype, zodat een manuele lead juist meetelt.
  if (l.klanttype) {
    await pool.query("UPDATE aanvragen SET doelgroep = $1 WHERE id = $2 AND soort = 'manueel'",
      [l.klanttype === "zakelijk" ? "teambuilding" : "groepen", id]);
  }
  return zetAanvraag(id, { status: v.status, bedrag: v.bedrag, notitie: l.notitie });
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
  STATUSSEN, WORKSHOPS, KLANTTYPES, maakAanvraag, lijstAanvragen, zetAanvraag,
  lijstLeads, maakLead, zetLead, resultaten, googleAdsCsv, GOOGLE_ADS_CONVERSIE,
};

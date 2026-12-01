// Betaalstatus voor de bevestigingspagina's (zie pages/api/meting/status.js):
// is deze boeking of cadeaubon betaald, en voor welk bedrag? Geeft geen
// persoonsgegevens terug.
const { getPool } = require("./db");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// Geeft { code, body } terug.
async function betaalStatus({ boeking, cadeaubon }) {
  try {
    const pool = await getPool();
    if (boeking && UUID.test(String(boeking))) {
      const { rows } = await pool.query(
        `SELECT b.id, b.status, b.payment_status, b.amount_due, b.gift_card_amount, b.party_size, b.doelgroep,
                b.nieuwe_klant, sv.name AS dienst_naam
         FROM bookings b
         JOIN sessions s ON s.id = b.session_id
         LEFT JOIN services sv ON sv.id = s.service_id
         WHERE b.id = $1`,
        [boeking]
      );
      const b = rows[0];
      if (!b) return r(404, { error: "Onbekend" });
      // Geannuleerd (bv. automatisch vrijgegeven omdat er niet betaald werd).
      if (b.status === "cancelled") {
        return r(200, { betaald: false, geannuleerd: true, laatBetaald: b.payment_status === "paid" });
      }
      if (b.payment_status !== "paid") return r(200, { betaald: false, mislukt: b.payment_status === "failed" });
      return r(200, {
        betaald: true,
        soort: "boeking",
        transactieId: `boeking-${b.id}`,
        waarde: Math.round((Number(b.amount_due) + Number(b.gift_card_amount || 0)) * 100) / 100,
        doelgroep: b.doelgroep || null,
        nieuweKlant: b.nieuwe_klant === true,
        item: { id: b.dienst_naam ? b.dienst_naam.toLowerCase().replace(/\s+/g, "_") : "workshop", naam: b.dienst_naam || "Workshop", aantal: Number(b.party_size) || 1 }
      });
    }
    if (cadeaubon && /^[\w-]{8,40}$/.test(String(cadeaubon))) {
      const { rows } = await pool.query(
        "SELECT initial_amount FROM gift_cards WHERE bevestig_ref = $1", [cadeaubon]
      );
      if (!rows[0]) return r(200, { betaald: false });
      return r(200, {
        betaald: true,
        soort: "cadeaubon",
        transactieId: `cadeaubon-${cadeaubon}`,
        waarde: Number(rows[0].initial_amount),
        doelgroep: "cadeaubon",
        item: { id: "cadeaubon", naam: "Cadeaubon", aantal: 1 }
      });
    }
    return r(400, { error: "Geef een boeking of cadeaubon op." });
  } catch (err) {
    console.error("[meting/status]", err.message);
    return r(500, { error: "Kon de status niet ophalen." });
  }
}

function r(code, body) { return { code, body }; }

module.exports = { betaalStatus };

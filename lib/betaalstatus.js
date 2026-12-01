// Betaalstatus voor de bevestigingspagina: is deze boeking betaald, geannuleerd
// of nog open? Geeft geen persoonsgegevens terug.
const { getPool } = require("./db");

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

async function betaalStatus({ boeking }) {
  try {
    if (!boeking || !UUID.test(String(boeking))) return { code: 400, body: { error: "Geef een boeking op." } };
    const pool = await getPool();
    const { rows } = await pool.query("SELECT status, payment_status FROM bookings WHERE id = $1", [boeking]);
    const b = rows[0];
    if (!b) return { code: 404, body: { error: "Onbekend" } };
    if (b.status === "cancelled") {
      return { code: 200, body: { betaald: false, geannuleerd: true, laatBetaald: b.payment_status === "paid" } };
    }
    if (b.payment_status === "paid") return { code: 200, body: { betaald: true } };
    return { code: 200, body: { betaald: false, mislukt: b.payment_status === "failed" } };
  } catch (err) {
    console.error("[betaalstatus]", err.message);
    return { code: 500, body: { error: "Kon de status niet ophalen." } };
  }
}

module.exports = { betaalStatus };

const store = require("../../../lib/store-sql");
const { requireStaff } = require("../../../lib/auth");

// POST /api/admin/manual-booking
// body: { serviceCode, dateISO, start, partySize, customer:{name,email,phone,birthDate},
//         note, paymentMethod, invoiceRequested, invoiceDetails }
//
// Voor boekingen die het team zelf ingeeft (bv. na een telefoontje) — geen
// Mollie-betaallink, wordt meteen als betaald weggeschreven. Zie
// lib/store-sql.js: createManualBooking().
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = requireStaff(req, res);
  if (!session) return;

  // Gastlogin mag boekingen toevoegen, maar enkel als reservering aan het
  // gewone tarief: geen eigen bedrag en niet meteen "betaald". Een betaling
  // bevestigen of een prijs aanpassen blijft voor Admin (externe audit, dec 2026).
  const body = session.role === "admin"
    ? req.body
    : { ...(req.body || {}), reserveOnly: true, amountOverride: undefined };

  try {
    const { booking } = await store.createManualBooking(body);
    // roomCodes hoort erbij sinds grote groepen manueel geboekt kunnen worden
    // (aug 2026): een groep die niet in één room past neemt er twee in.
    res.status(201).json({
      bookingId: booking.id,
      amountDue: booking.amountDue,
      roomCodes: booking.roomCodes || []
    });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

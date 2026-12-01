const store = require("../../../lib/store-sql");
const { requireStaff } = require("../../../lib/auth");
const email = require("../../../lib/email");

// GET  /api/admin/gift-cards?q=... — zoeken op code/naam/e-mail (leeg = laatste 100)
// POST /api/admin/gift-cards — manueel een cadeaubon aanmaken (bv. cash verkocht)
//   body: { amount, purchaserName, purchaserEmail, note, expiresAtISO }
//
// Admin en gastlogin (Robin, dec 2026: de gastlogin beheert ook cadeaubonnen).
// Een cadeauboncode is een waardepapier: wie een lijst kan opvragen, ziet
// geldige codes mét restsaldo. Daarom krijgt de gastlogin geen "laatste 100"-
// lijst: zie searchGiftCardsVoorGast() in lib/store-sql.js. Aanmaken mag, met
// betaalwijze en een mail aan het team; uitschakelen/activeren blijft Admin.
export default async function handler(req, res) {
  const session = requireStaff(req, res);
  if (!session) return;
  const gast = session.role !== "admin";

  if (req.method === "GET") {
    try {
      const q = String(req.query.q || "").trim();
      if (gast) {
        const cards = await store.searchGiftCardsVoorGast(q);
        const hint = cards.length ? undefined
          : "Typ de volledige code (AAR-…), of zoek op naam of e-mailadres van de koper (minstens 3 tekens).";
        return res.status(200).json({ cards, hint });
      }
      const cards = await store.searchGiftCards(q);
      return res.status(200).json({ cards });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  if (req.method === "POST") {
    try {
      const b = req.body || {};
      const BETAALWIJZEN = { cash: "cash", kaart: "kaart", overschrijving: "overschrijving", gratis: "gratis (promotie)" };
      // Een bon aanmaken maakt geldwaarde aan. De gastlogin mag dat aan de
      // balie, maar moet zeggen hoe er betaald werd, "gratis" mag enkel Admin,
      // en het team krijgt van elke bon via de gastlogin een mail (externe
      // audit, dec 2026). Zo valt een bon die niet verkocht werd meteen op.
      const wijze = BETAALWIJZEN[b.betaalwijze];
      if (gast && (!wijze || b.betaalwijze === "gratis")) {
        return res.status(400).json({ error: "Kies hoe de cadeaubon betaald werd (cash, kaart of overschrijving)." });
      }
      const note = [wijze ? `Betaald: ${wijze}${gast ? " (gastlogin)" : ""}` : null, b.note || null].filter(Boolean).join(" — ");
      const card = await store.createManualGiftCard({
        amount: b.amount, purchaserName: b.purchaserName, purchaserEmail: b.purchaserEmail, note
      });
      if (gast) {
        try {
          await email.sendTeamMelding({
            onderwerp: `Cadeaubon van € ${card.initialAmount.toFixed(2)} aangemaakt via de gastlogin`,
            tekst: `Via de gastlogin werd een cadeaubon aangemaakt.\n\nBedrag: € ${card.initialAmount.toFixed(2)}\n` +
              `Betaling: ${wijze}\nKoper: ${card.purchaserName || "-"} ${card.purchaserEmail ? "(" + card.purchaserEmail + ")" : ""}\n` +
              `Code eindigt op: ${card.code.slice(-4)}\nNotitie: ${b.note || "-"}\n\n` +
              `Klopt dit niet met de kassa? Schakel de bon uit in de back-end (Cadeaubonnen).`
          });
        } catch (err) {
          console.error("[gift-cards] teammelding mislukt:", err.message);
        }
      }
      return res.status(201).json({ card });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method not allowed" });
}

const store = require("../../../lib/store-sql");
const { requireStaff } = require("../../../lib/auth");

// GET  /api/admin/gift-cards?q=... — zoeken op code/naam/e-mail (leeg = laatste 100)
// POST /api/admin/gift-cards — manueel een cadeaubon aanmaken (bv. cash verkocht)
//   body: { amount, purchaserName, purchaserEmail, note, expiresAtISO }
//
// Admin en gastlogin (Robin, dec 2026: de gastlogin beheert ook cadeaubonnen).
// Een cadeauboncode is een waardepapier: wie een lijst kan opvragen, ziet
// geldige codes mét restsaldo. Daarom krijgt de gastlogin geen "laatste 100"-
// lijst, maar enkel zoekresultaten (minstens 3 tekens, hoogstens 20). Aanmaken
// mag; uitschakelen/activeren (gift-cards/[id]) blijft voor Admin.
export default async function handler(req, res) {
  const session = requireStaff(req, res);
  if (!session) return;
  const gast = session.role !== "admin";

  if (req.method === "GET") {
    try {
      const q = String(req.query.q || "").trim();
      if (gast && q.length < 3) {
        return res.status(200).json({ cards: [], hint: "Zoek op code, naam of e-mailadres (minstens 3 tekens)." });
      }
      const cards = await store.searchGiftCards(q);
      return res.status(200).json({ cards: gast ? cards.slice(0, 20) : cards });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  if (req.method === "POST") {
    try {
      const card = await store.createManualGiftCard(req.body);
      return res.status(201).json({ card });
    } catch (err) {
      return res.status(400).json({ error: err.message });
    }
  }

  res.setHeader("Allow", "GET, POST");
  return res.status(405).json({ error: "Method not allowed" });
}

const { resultaten } = require("../../../lib/aanvragen");
const { requireStaff } = require("../../../lib/auth");

// GET /api/admin/resultaten?van=2026-11-01&tot=2026-12-01
// Betalende klanten, aanvragen en omzet per kanaal en doelgroep. Enkel Admin.
const DATUM = /^\d{4}-\d{2}-\d{2}$/;

export default async function handler(req, res) {
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const { van, tot } = req.query;
  if (!DATUM.test(String(van)) || !DATUM.test(String(tot))) return res.status(400).json({ error: "Geef van en tot als JJJJ-MM-DD." });
  try {
    return res.status(200).json({ rijen: await resultaten(van, tot) });
  } catch (err) {
    console.error("[resultaten]", err.message);
    return res.status(500).json({ error: "Kon het overzicht niet maken." });
  }
}

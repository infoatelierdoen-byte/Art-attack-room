const aanvragen = require("../../../lib/aanvragen");
const { requireStaff } = require("../../../lib/auth");

// GET  /api/admin/aanvragen?status=nieuw   — lijst (nieuwste eerst)
// POST /api/admin/aanvragen { id, status, bedrag?, notitie? } — opvolgen
// Enkel Admin.
export default async function handler(req, res) {
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });

  try {
    if (req.method === "GET") {
      return res.status(200).json({ aanvragen: await aanvragen.lijstAanvragen({ status: req.query.status }) });
    }
    if (req.method === "POST") {
      const { id, status, bedrag, notitie } = req.body || {};
      if (!/^[0-9a-f-]{36}$/i.test(String(id || ""))) return res.status(400).json({ error: "Ongeldige aanvraag." });
      await aanvragen.zetAanvraag(id, { status, bedrag, notitie });
      return res.status(200).json({ ok: true });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

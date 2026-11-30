const aanvragen = require("../../../lib/aanvragen");
const { LEREN_KENNEN } = require("../../../lib/contact");
const { requireStaff } = require("../../../lib/auth");

// GET  /api/admin/leads?status=offerte  — leads (nieuwste eerst) + keuzelijsten
// POST /api/admin/leads { actie: "nieuw", ...velden }      — manuele lead
// POST /api/admin/leads { actie: "zet", id, ...velden, status, bedrag } — aanpassen
// Enkel Admin. Zie lib/aanvragen.js en migratie 014.
export default async function handler(req, res) {
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });

  try {
    if (req.method === "GET") {
      return res.status(200).json({
        leads: await aanvragen.lijstLeads({ status: req.query.status }),
        workshops: aanvragen.WORKSHOPS,
        hoeBijOns: LEREN_KENNEN,
      });
    }
    if (req.method === "POST") {
      const b = req.body || {};
      if (b.actie === "nieuw") {
        const id = await aanvragen.maakLead(b);
        return res.status(201).json({ ok: true, id });
      }
      if (b.actie === "zet") {
        if (!/^[0-9a-f-]{36}$/i.test(String(b.id || ""))) return res.status(400).json({ error: "Ongeldige lead." });
        await aanvragen.zetLead(b.id, b);
        return res.status(200).json({ ok: true });
      }
      return res.status(400).json({ error: "Onbekende actie." });
    }
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  } catch (err) {
    return res.status(400).json({ error: err.message });
  }
}

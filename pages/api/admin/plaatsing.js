const plaatsingen = require("../../../lib/plaatsingen");
const { requireStaff } = require("../../../lib/auth");
const { herbouw } = require("../../../lib/website/herbouw");

// POST /api/admin/plaatsing — foto's vrij verschuiven in de bewerkmodus. Enkel Admin.
//   { actie: "zet", sleutel, dx, dy }   — verschuiving in verhouding tot de blokbreedte (-1 … 1)
//   { actie: "wis", sleutel }           — terug naar de standaardplek
// Geeft daarna alle verschuivingen terug.
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });

  const b = req.body || {};
  try {
    if (b.actie === "zet") await plaatsingen.zetPlaatsing({ sleutel: b.sleutel, dx: b.dx, dy: b.dy });
    else if (b.actie === "wis") await plaatsingen.wisPlaatsing({ sleutel: b.sleutel });
    else return res.status(400).json({ error: "Onbekende actie." });
    await herbouw(res, b.sleutel);
    res.status(200).json({ plaatsingen: await plaatsingen.lijstPlaatsingen() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

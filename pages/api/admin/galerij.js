const galerijen = require("../../../lib/galerijen");
const { requireStaff } = require("../../../lib/auth");
const { herbouw } = require("../../../lib/website/herbouw");

// POST /api/admin/galerij — de vrije fotoreeksen in de bewerkmodus. Enkel Admin.
//   { actie: "start",     galerij, vakken }  — de oude foto's overnemen (eerste bewerking)
//   { actie: "toevoegen", galerij, vakken, mime, data (base64), breedte, hoogte, alt }
//   { actie: "verwijder", galerij, vakken, id }
//   { actie: "verplaats", galerij, vakken, id, richting (-1/+1) | naar (positie) }
//   { actie: "alt",       galerij, vakken, id, alt }
// `vakken`: de oude vaste vakken van die reeks (uit de pagina), voor de
// eerste bewerking (zie lib/galerijen.js). Geeft alle reeksen terug.
export const config = { api: { bodyParser: { sizeLimit: "4.5mb" } } };

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });

  const b = req.body || {};
  const basis = { galerij: b.galerij, vakken: b.vakken };
  try {
    if (b.actie === "start") {
      await galerijen.start(basis);
    } else if (b.actie === "toevoegen") {
      await galerijen.voegToe({ ...basis, mime: b.mime, inhoud: Buffer.from(String(b.data || ""), "base64"),
        breedte: b.breedte, hoogte: b.hoogte, alt: b.alt });
    } else if (b.actie === "verwijder") {
      await galerijen.verwijder({ ...basis, id: b.id });
    } else if (b.actie === "verplaats") {
      await galerijen.verplaats({ ...basis, id: b.id, richting: b.richting, naar: b.naar });
    } else if (b.actie === "alt") {
      await galerijen.zetAlt({ ...basis, id: b.id, alt: b.alt });
    } else {
      return res.status(400).json({ error: "Onbekende actie." });
    }
    await herbouw(res, b.galerij);
    res.status(200).json({ galerijen: await galerijen.lijstGalerijen() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

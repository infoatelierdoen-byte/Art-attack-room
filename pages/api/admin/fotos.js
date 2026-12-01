const fotos = require("../../../lib/fotos");
const { requireStaff } = require("../../../lib/auth");
const { herbouw } = require("../../../lib/website/herbouw");

// POST /api/admin/fotos — de bewerkmodus van de website. Enkel Admin.
//   { actie: "zet",    plaats, mime, data (base64), breedte, hoogte, focusX, focusY }
//   { actie: "focus",  plaats, focusX, focusY }
//   { actie: "wissel", van, naar }
//   { actie: "terug",  plaats }
//   { actie: "alt",    plaats, alt }   — beschrijving voor Google en schermlezers
// Geeft na elke actie de volledige, nieuwe lijst van plaatsen terug, zodat
// de pagina meteen het juiste toont.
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
  try {
    if (b.actie === "zet") {
      const inhoud = Buffer.from(String(b.data || ""), "base64");
      await fotos.zetFoto({ plaats: b.plaats, mime: b.mime, inhoud, breedte: b.breedte, hoogte: b.hoogte, focusX: b.focusX, focusY: b.focusY });
    } else if (b.actie === "focus") {
      await fotos.zetFocus({ plaats: b.plaats, focusX: b.focusX, focusY: b.focusY, zoom: b.zoom });
    } else if (b.actie === "wissel") {
      await fotos.wissel({ van: b.van, naar: b.naar });
    } else if (b.actie === "video") {
      // Filmpje bovenaan de homepagina (opgeladen via /api/admin/video-upload);
      // url leeg = filmpje weghalen, de foto blijft.
      await fotos.zetVideo({ plaats: b.plaats, url: b.url || null, breedte: b.breedte, hoogte: b.hoogte });
    } else if (b.actie === "alt") {
      await fotos.zetAlt({ plaats: b.plaats, alt: b.alt });
    } else if (b.actie === "terug") {
      const gelukt = await fotos.zetTerug({ plaats: b.plaats });
      if (!gelukt) return res.status(400).json({ error: "Er is geen vorige foto om terug te zetten." });
    } else {
      return res.status(400).json({ error: "Onbekende actie." });
    }
    await herbouw(res, b.plaats, b.van, b.naar);
    res.status(200).json({ plaatsen: await fotos.lijstPlaatsen() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

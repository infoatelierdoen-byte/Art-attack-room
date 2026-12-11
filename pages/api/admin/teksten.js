const teksten = require("../../../lib/teksten");
const { requireStaff } = require("../../../lib/auth");
const { herbouw } = require("../../../lib/website/herbouw");

// POST /api/admin/teksten — teksten aanpassen in de bewerkmodus. Enkel Admin.
//   { actie: "zet",   sleutel, tekst }   — gewone tekst, alinea's met een lege regel ertussen
//   { actie: "terug", sleutel }          — vorige versie terugzetten
// Geeft daarna alle eigen teksten terug, zodat de pagina meteen het juiste toont.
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
      await teksten.zetTekst({ sleutel: b.sleutel, tekst: b.tekst });
    } else if (b.actie === "terug") {
      const gelukt = await teksten.zetTerug({ sleutel: b.sleutel });
      if (!gelukt) return res.status(400).json({ error: "Er is geen vorige versie om terug te zetten." });
    } else {
      return res.status(400).json({ error: "Onbekende actie." });
    }
    await herbouw(res, b.sleutel);
    res.status(200).json({ teksten: await teksten.lijstTeksten() });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

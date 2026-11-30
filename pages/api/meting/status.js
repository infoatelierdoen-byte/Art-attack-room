const { betaalStatus } = require("../../../lib/betaalstatus");

// GET /api/meting/status?boeking=<id>  of  ?cadeaubon=<ref>
//
// Voor de bevestigingspagina's: is deze boeking of cadeaubon betaald, en voor
// welk bedrag? Daarmee meldt de pagina de aankoop aan Google Analytics,
// Google Ads en de Meta-pixel — enkel als de betaling echt bevestigd is, en
// met het echte bedrag (niet wat er in de URL staat).
//
// Geeft geen persoonsgegevens terug. Het boekings-ID is een willekeurige UUID
// en de cadeaubon-referentie een willekeurige reeks; geen van beide is te raden.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  const { code, body } = await betaalStatus(req.query);
  return res.status(code).json(body);
}

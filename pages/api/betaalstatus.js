const { betaalStatus } = require("../../lib/betaalstatus");

// GET /api/betaalstatus?boeking=<id> — voor de bevestigingspagina na Mollie.
// Het boekings-ID is een willekeurige UUID; er komen geen persoonsgegevens terug.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  res.setHeader("Cache-Control", "no-store");
  const { code, body } = await betaalStatus(req.query);
  return res.status(code).json(body);
}

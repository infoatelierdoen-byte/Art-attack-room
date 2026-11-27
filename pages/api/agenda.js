const store = require("../../lib/store-sql");

// GET /api/agenda?year=2026&month=10
// `month` is 0-based (JS Date-conventie). Geeft voor die maand alle actieve
// workshops met hun tijdstippen en of er nog plaats is — voor de
// gezamenlijke agenda in de widget. Nooit roomdetails.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const year = Number(req.query.year);
  const month = Number(req.query.month);
  if (!Number.isInteger(year) || !Number.isInteger(month) || month < 0 || month > 11) {
    return res.status(400).json({ error: "year en month (0-11) zijn verplicht" });
  }

  try {
    const agenda = await store.getAgendaMonth(year, month);
    res.setHeader("Cache-Control", "no-store");
    res.status(200).json({ year, month, ...agenda });
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

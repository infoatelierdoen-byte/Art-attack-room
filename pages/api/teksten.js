const { lijstTeksten } = require("../../lib/teksten");

// GET /api/teksten — de aangepaste teksten (openbaar: het is wat er op de site
// staat). Voor pagina's die ze niet zelf meekrijgen, zoals het menu en de
// voettekst op /boeken of /contact.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  let teksten = {};
  try { teksten = await lijstTeksten(); } catch { teksten = {}; }
  res.setHeader("Cache-Control", "public, s-maxage=60, stale-while-revalidate=300");
  res.status(200).json({ teksten });
}

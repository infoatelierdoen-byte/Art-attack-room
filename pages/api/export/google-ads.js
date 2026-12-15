const crypto = require("crypto");
const { googleAdsCsv } = require("../../../lib/aanvragen");

// GET /api/export/google-ads?sleutel=<EXPORT_SLEUTEL>
//
// Geboekte aanvragen (teambuilding, groepen) als conversies voor Google Ads.
// Google Ads haalt dit bestand zelf periodiek op (Doelen → Conversies →
// Uploads → Planningen, bron "HTTPS"). Afgeschermd met een geheime sleutel in
// de URL, omdat Google Ads geen aanmelding kan doen; zonder EXPORT_SLEUTEL in
// Vercel staat de export uit.
function gelijk(a, b) {
  const x = Buffer.from(String(a)), y = Buffer.from(String(b));
  return x.length === y.length && crypto.timingSafeEqual(x, y);
}

export default async function handler(req, res) {
  const sleutel = process.env.EXPORT_SLEUTEL;
  if (!sleutel || sleutel.length < 20 || !gelijk(req.query.sleutel || "", sleutel)) {
    return res.status(404).send("Niet gevonden");
  }
  try {
    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader("Cache-Control", "no-store");
    res.setHeader("X-Robots-Tag", "noindex");
    return res.status(200).send(await googleAdsCsv());
  } catch (err) {
    console.error("[export/google-ads]", err.message);
    return res.status(500).send("Fout");
  }
}

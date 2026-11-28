const { haalBestand } = require("../../../lib/fotos");

// GET /api/foto/<id> — de foto zelf. Een bestand wordt nooit overschreven
// (een nieuwe foto krijgt een nieuw ID), dus mag dit "voor altijd" gecachet
// worden: Vercel leest elke foto maar één keer uit de database.
export default async function handler(req, res) {
  if (req.method !== "GET" && req.method !== "HEAD") {
    res.setHeader("Allow", "GET, HEAD");
    return res.status(405).end();
  }
  const bestand = await haalBestand(req.query.id);
  if (!bestand) return res.status(404).end();
  res.setHeader("Content-Type", bestand.mime);
  res.setHeader("Cache-Control", "public, max-age=31536000, s-maxage=31536000, immutable");
  res.setHeader("X-Content-Type-Options", "nosniff");
  res.status(200).send(Buffer.from(bestand.inhoud));
}

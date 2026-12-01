const { lijstPlaatsen } = require("../../lib/fotos");
const { lijstGalerijen } = require("../../lib/galerijen");

// GET /api/fotos — welke plaatsen op de site een eigen foto hebben, met de
// adressen en het belangrijkste punt. Openbaar: het zijn de foto's die
// bezoekers toch al zien.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  try {
    const [plaatsen, galerijen] = await Promise.all([lijstPlaatsen(), lijstGalerijen()]);
    // Kort cachen: een gewijzigde foto moet snel zichtbaar zijn.
    res.setHeader("Cache-Control", "public, max-age=0, s-maxage=30");
    res.status(200).json({ plaatsen, galerijen });
  } catch (err) {
    // Bv. migratie 012 nog niet gedraaid: dan gewoon de standaardfoto's.
    console.error("[fotos] lijst mislukt:", err.message);
    res.status(200).json({ plaatsen: {}, galerijen: {} });
  }
}

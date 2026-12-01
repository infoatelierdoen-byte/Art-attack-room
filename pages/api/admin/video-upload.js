import { handleUpload } from "@vercel/blob/client";
const { requireStaff } = require("../../../lib/auth");

// POST /api/admin/video-upload — geeft de browser van een Admin een kortlopende
// toelating om één filmpje rechtstreeks naar Vercel Blob op te laden (dec 2026).
// Filmpjes zijn te groot om via de server te sturen (grens 4,5 MB); zo gaan ze
// rechtstreeks van de browser naar de opslag. Daarna bewaart de bewerkmodus het
// adres via /api/admin/fotos (actie "video").
//
// Nodig in Vercel: een Blob-opslag (Storage → Blob, publiek) gekoppeld aan dit
// project, dat zet zelf BLOB_READ_WRITE_TOKEN.
export const config = { api: { bodyParser: { sizeLimit: "100kb" } } };

const MAX_MB = 200;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });
  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return res.status(503).json({ error: "Er is nog geen opslag voor filmpjes ingesteld (Vercel Blob)." });
  }
  try {
    const antwoord = await handleUpload({
      body: req.body,
      request: req,
      onBeforeGenerateToken: async pathname => {
        if (!/^video\/[\w.-]+$/.test(pathname)) throw new Error("Ongeldige bestandsnaam.");
        return {
          allowedContentTypes: ["video/mp4", "video/webm", "video/quicktime"],
          maximumSizeInBytes: MAX_MB * 1024 * 1024,
          addRandomSuffix: true
        };
      }
    });
    res.status(200).json(antwoord);
  } catch (err) {
    res.status(400).json({ error: err.message });
  }
}

import { handleUpload, handleUploadPresigned } from "@vercel/blob/client";
import { issueSignedToken } from "@vercel/blob";
const { requireStaff } = require("../../../lib/auth");

// POST /api/admin/video-upload — geeft de browser van een Admin een kortlopende
// toelating om één filmpje rechtstreeks naar Vercel Blob op te laden (dec 2026).
// Filmpjes zijn te groot om via de server te sturen (grens 4,5 MB); zo gaan ze
// rechtstreeks van de browser naar de opslag. Daarna bewaart de bewerkmodus het
// adres via /api/admin/fotos (actie "video").
//
// Twee soorten Blob-opslag:
//  - met een sleutel (BLOB_READ_WRITE_TOKEN): de klassieke "client token";
//  - zonder sleutel, via Vercels eigen aanmelding (OIDC, BLOB_STORE_ID): een
//    "presigned" adres. Zo staat de opslag van Art Attack Room ingesteld.
// De browser kiest de juiste weg (zie /api/auth/me → filmopslag).
export const config = { api: { bodyParser: { sizeLimit: "100kb" } } };

const MAX_MB = 200;
const TYPES = ["video/mp4", "video/webm", "video/quicktime"];

function controleerNaam(pathname) {
  if (!/^video\/[\w.-]+$/.test(String(pathname || ""))) throw new Error("Ongeldige bestandsnaam.");
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });
  if (!process.env.BLOB_READ_WRITE_TOKEN && !process.env.BLOB_STORE_ID) {
    return res.status(503).json({ error: "Er is nog geen opslag voor filmpjes ingesteld (Vercel Blob)." });
  }
  const body = req.body || {};
  try {
    if (body.type === "blob.generate-presigned-url") {
      const antwoord = await handleUploadPresigned({
        body,
        request: req,
        getSignedToken: async pathname => {
          controleerNaam(pathname);
          const token = await issueSignedToken({
            pathname,
            operations: ["put"],
            allowedContentTypes: TYPES,
            maximumSizeInBytes: MAX_MB * 1024 * 1024,
            validUntil: Date.now() + 60 * 60 * 1000
          });
          return {
            token,
            urlOptions: { allowedContentTypes: TYPES, maximumSizeInBytes: MAX_MB * 1024 * 1024, addRandomSuffix: true }
          };
        }
      });
      return res.status(200).json(antwoord);
    }
    const antwoord = await handleUpload({
      body,
      request: req,
      onBeforeGenerateToken: async pathname => {
        controleerNaam(pathname);
        return { allowedContentTypes: TYPES, maximumSizeInBytes: MAX_MB * 1024 * 1024, addRandomSuffix: true };
      }
    });
    res.status(200).json(antwoord);
  } catch (err) {
    console.error("[video-upload]", err.message);
    res.status(400).json({ error: err.message });
  }
}

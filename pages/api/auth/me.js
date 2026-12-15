const { requireStaff, sessieCookie } = require("../../../lib/auth");

// GET /api/auth/me — geeft de huidige rol terug als er een geldige sessie
// is (401 anders), zodat /backend bij het laden kan weten of er al
// ingelogd is (bv. na een pagina-herlaad) zonder het wachtwoord opnieuw te
// moeten vragen.
export default async function handler(req, res) {
  if (req.method !== "GET") {
    res.setHeader("Allow", "GET");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = requireStaff(req, res);
  if (!session) return;
  // Sessie verlengen: wie de back-end of de website als Admin opent, blijft
  // aangemeld (7 dagen vanaf het laatste bezoek).
  res.setHeader("Set-Cookie", sessieCookie(session.role));
  res.setHeader("Cache-Control", "no-store");
  // Voor Admin: staat Mollie op een live-sleutel? (enkel het soort, nooit de sleutel)
  const k = String(process.env.MOLLIE_API_KEY || "");
  const mollie = session.role === "admin" ? (k.startsWith("live_") ? "live" : k.startsWith("test_") ? "test" : "geen") : undefined;
  // Voor Admin: is de opslag voor filmpjes (Vercel Blob) gekoppeld? Enkel ja/nee.
  const filmopslag = session.role === "admin"
    ? (process.env.BLOB_READ_WRITE_TOKEN ? "sleutel" : process.env.BLOB_STORE_ID ? "oidc" : "geen")
    : undefined;
  res.status(200).json({ role: session.role, mollie, filmopslag });
}

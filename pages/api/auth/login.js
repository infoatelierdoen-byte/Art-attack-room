const { verifyPassword, sessieCookie } = require("../../../lib/auth");

// POST /api/auth/login — body: { password }
// Vergelijkt met STAFF_ADMIN_PASSWORD / STAFF_GUEST_PASSWORD en zet bij een
// match een ondertekende, HttpOnly sessie-cookie (7 dagen, verlengd bij elk bezoek).
//
// Rem tegen wachtwoorden raden (veiligheidscheck dec 2026): per IP-adres
// hoogstens 10 foute pogingen per 15 minuten, over alle servers heen
// (lib/rem.js). Een lang, willekeurig wachtwoord (Bitwarden) blijft de echte
// bescherming.
const { teVaak, noteer, wis } = require("../../../lib/rem");
const VENSTER_MS = 15 * 60 * 1000;
const MAX_FOUT = 10;

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  if (await teVaak(req, { soort: "login", max: MAX_FOUT, vensterMs: VENSTER_MS, tel: false })) {
    return res.status(429).json({ error: "Te veel foute pogingen. Probeer het over een kwartier opnieuw." });
  }

  const { password } = req.body || {};
  const role = verifyPassword(typeof password === "string" ? password : "");
  if (!role) {
    await noteer(req, "login");
    return res.status(401).json({ error: "Onjuist wachtwoord." });
  }

  await wis(req, "login");
  res.setHeader("Set-Cookie", sessieCookie(role));
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ role });
}

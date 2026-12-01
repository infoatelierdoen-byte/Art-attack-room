const { verifyPassword, sessieCookie } = require("../../../lib/auth");

// POST /api/auth/login — body: { password }
// Vergelijkt met STAFF_ADMIN_PASSWORD / STAFF_GUEST_PASSWORD en zet bij een
// match een ondertekende, HttpOnly sessie-cookie (7 dagen, verlengd bij elk bezoek).
//
// Rem tegen wachtwoorden raden (veiligheidscheck dec 2026): per IP-adres
// hoogstens 10 foute pogingen per 15 minuten. Op Vercel geldt dat per draaiende
// instantie, dus het is een rem en geen waterdichte grens; een lang, willekeurig
// wachtwoord (Bitwarden) blijft de echte bescherming.
const VENSTER_MS = 15 * 60 * 1000;
const MAX_FOUT = 10;
const fouten = new Map();

function geblokkeerd(ip, nu) {
  const lijst = (fouten.get(ip) || []).filter(t => nu - t < VENSTER_MS);
  fouten.set(ip, lijst);
  return lijst.length >= MAX_FOUT;
}

function noteerFout(ip, nu) {
  if (fouten.size > 5000) fouten.clear();
  fouten.set(ip, [...(fouten.get(ip) || []), nu]);
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const nu = Date.now();
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (geblokkeerd(ip, nu)) {
    return res.status(429).json({ error: "Te veel foute pogingen. Probeer het over een kwartier opnieuw." });
  }

  const { password } = req.body || {};
  const role = verifyPassword(typeof password === "string" ? password : "");
  if (!role) {
    noteerFout(ip, nu);
    return res.status(401).json({ error: "Onjuist wachtwoord." });
  }

  fouten.delete(ip);
  res.setHeader("Set-Cookie", sessieCookie(role));
  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({ role });
}

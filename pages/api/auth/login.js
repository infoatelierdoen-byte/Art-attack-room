const { verifyPassword, sessieCookie } = require("../../../lib/auth");

// POST /api/auth/login — body: { password }
// Vergelijkt met STAFF_ADMIN_PASSWORD / STAFF_GUEST_PASSWORD en zet bij een
// match een ondertekende, HttpOnly sessie-cookie (90 dagen, verlengd bij elk bezoek).
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { password } = req.body || {};
  const role = verifyPassword(password);
  if (!role) {
    return res.status(401).json({ error: "Onjuist wachtwoord." });
  }

  res.setHeader("Set-Cookie", sessieCookie(role));
  res.status(200).json({ role });
}

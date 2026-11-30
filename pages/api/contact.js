const { controleerContact } = require("../../lib/contact");
const { sendContactMessage } = require("../../lib/email");
const { maakAanvraag } = require("../../lib/aanvragen");

// POST /api/contact — bericht uit het contactformulier, als mail naar
// CONTACT_EMAIL (standaard artattackroom@gmail.com) via de Gmail-koppeling
// die het boekingssysteem al gebruikt.
//
// Eenvoudige rem tegen misbruik: per IP-adres hoogstens 5 berichten per
// 10 minuten. Op Vercel geldt dat per draaiende instantie, dus het is een rem
// en geen waterdichte grens; de honingpot en de minimale invultijd in
// lib/contact.js houden de meeste bots al tegen.
const VENSTER_MS = 10 * 60 * 1000;
const MAX_PER_VENSTER = 5;
const recent = new Map();

function teVaak(ip, nu) {
  const lijst = (recent.get(ip) || []).filter(t => nu - t < VENSTER_MS);
  lijst.push(nu);
  recent.set(ip, lijst);
  if (recent.size > 5000) recent.clear();
  return lijst.length > MAX_PER_VENSTER;
}

export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const nu = Date.now();
  const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
  if (teVaak(ip, nu)) {
    return res.status(429).json({ error: "Je hebt net al een paar berichten gestuurd. Probeer het over enkele minuten opnieuw." });
  }

  const uitslag = controleerContact(req.body, nu);
  if (!uitslag.ok) return res.status(400).json({ error: uitslag.fout });
  if (uitslag.spam) return res.status(200).json({ ok: true });

  // Eerst bewaren (voor de opvolging in de back-end en het overzicht per
  // kanaal), dan mailen. Lukt één van beide, dan is de aanvraag niet verloren.
  let bewaard = false;
  try {
    await maakAanvraag(uitslag, req.body && req.body.herkomst);
    bewaard = true;
  } catch (err) {
    console.error("[contact] bewaren mislukt:", err.message);
  }

  try {
    await sendContactMessage(uitslag);
    return res.status(200).json({ ok: true });
  } catch (err) {
    console.error("[contact] versturen mislukt:", err.message);
    if (bewaard) return res.status(200).json({ ok: true });
    return res.status(502).json({
      error: "Je bericht kon niet verstuurd worden. Probeer het later opnieuw, of bel ons op +32 469 40 97 61."
    });
  }
}

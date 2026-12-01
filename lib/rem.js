// Eenvoudige rem per IP-adres tegen misbruik van openbare formulieren
// (veiligheidscheck dec 2026). Op Vercel geldt de teller per draaiende
// instantie: het is een rem, geen waterdichte grens.
function maakRem({ max, vensterMs }) {
  const pogingen = new Map();
  return function teVaak(req, nu = Date.now()) {
    const ip = String(req.headers["x-forwarded-for"] || req.socket?.remoteAddress || "").split(",")[0].trim();
    const lijst = (pogingen.get(ip) || []).filter(t => nu - t < vensterMs);
    lijst.push(nu);
    if (pogingen.size > 5000) pogingen.clear();
    pogingen.set(ip, lijst);
    return lijst.length > max;
  };
}
module.exports = { maakRem };

// Rem per IP-adres tegen misbruik van inloggen, boeken en openbare formulieren
// (veiligheidscheck en externe audit, dec 2026).
//
// De tellers staan in de database (tabel rem_pogingen, migratie 015), zodat de
// rem geldt over alle servers van Vercel heen. Lukt de database niet (bv.
// migratie nog niet gedraaid), dan valt de rem terug op een teller in het
// geheugen van deze server: minder sterk, maar nooit een reden om een klant
// te weigeren.
const { getPool } = require("./db");

const geheugen = new Map();

function ipVan(req) {
  return String(req.headers["x-forwarded-for"] || req.headers["x-real-ip"] || req.socket?.remoteAddress || "onbekend")
    .split(",")[0].trim().slice(0, 64);
}

function geheugenTel(soort, ip, vensterMs, nu, tel) {
  const k = `${soort}|${ip}`;
  const lijst = (geheugen.get(k) || []).filter(t => nu - t < vensterMs);
  if (tel) lijst.push(nu);
  if (geheugen.size > 5000) geheugen.clear();
  geheugen.set(k, lijst);
  return lijst.length;
}

// Telt deze poging (tenzij tel = false) en zegt of de grens overschreden is.
async function teVaak(req, { soort, max, vensterMs, tel = true }) {
  const ip = ipVan(req);
  const nu = Date.now();
  try {
    const pool = await getPool();
    const { rows } = await pool.query(
      "SELECT COUNT(*)::int AS n FROM rem_pogingen WHERE soort = $1 AND sleutel = $2 AND tijd > now() - ($3::int * interval '1 millisecond')",
      [soort, ip, vensterMs]
    );
    let n = rows[0].n;
    if (tel) {
      await pool.query("INSERT INTO rem_pogingen (soort, sleutel) VALUES ($1, $2)", [soort, ip]);
      n += 1;
      if (Math.random() < 0.02) {
        pool.query("DELETE FROM rem_pogingen WHERE tijd < now() - interval '1 day'").catch(() => {});
      }
    }
    return tel ? n > max : n >= max;
  } catch {
    const n = geheugenTel(soort, ip, vensterMs, nu, tel);
    return tel ? n > max : n >= max;
  }
}

// Een (foute) poging noteren zonder te controleren, bv. een fout wachtwoord.
async function noteer(req, soort) {
  const ip = ipVan(req);
  try {
    const pool = await getPool();
    await pool.query("INSERT INTO rem_pogingen (soort, sleutel) VALUES ($1, $2)", [soort, ip]);
  } catch {
    geheugenTel(soort, ip, 24 * 60 * 60 * 1000, Date.now(), true);
  }
}

// De tellers van dit IP-adres voor deze soort wissen (bv. na een geslaagde login).
async function wis(req, soort) {
  const ip = ipVan(req);
  geheugen.delete(`${soort}|${ip}`);
  try {
    const pool = await getPool();
    await pool.query("DELETE FROM rem_pogingen WHERE soort = $1 AND sleutel = $2", [soort, ip]);
  } catch { /* niets */ }
}

module.exports = { teVaak, noteer, wis };

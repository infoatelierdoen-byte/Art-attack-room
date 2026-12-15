// Na een wijziging in de bewerkmodus meteen de betrokken pagina opnieuw laten
// opbouwen (dec 2026). Anders zien bezoekers tot een minuut lang de vorige
// versie (ISR, zie paginaProps.js) — en bij een vervangen filmpje verwijst die
// vorige versie naar een bestand dat misschien al weg is.
function padVoor(sleutel) {
  const s = String(sleutel || "");
  const [eerste, tweede] = s.split(".");
  if (eerste === "home") return "/";
  if (eerste === "formule" && tweede) return `/formules/${tweede}`;
  if (eerste === "formules") return "/formules";
  if (eerste === "teambuilding") return "/teambuilding";
  if (eerste.startsWith("rage_room_")) return "/" + eerste.replace(/_/g, "-");
  if (/^[a-z0-9-]+$/.test(eerste)) return "/" + eerste;
  return null;
}

async function herbouw(res, ...sleutels) {
  const paden = new Set(sleutels.map(padVoor).filter(Boolean));
  // Formulekaarten staan ook op /formules en de homepagina.
  if ([...paden].some(p => p.startsWith("/formules/"))) { paden.add("/formules"); paden.add("/"); }
  for (const pad of paden) {
    try { await res.revalidate(pad); } catch { /* pagina bestaat niet of bouwt later: niet erg */ }
  }
}

module.exports = { herbouw, padVoor };

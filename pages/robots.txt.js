/*
 * robots.txt — houdt Google weg van het vercel.app-adres.
 *
 * Tot nu toe gaf /robots.txt een 404, waardoor zoekmachines
 * art-attack-room.vercel.app vrij mochten indexeren. Dat adres concurreert
 * dan met artattackroom.be in de zoekresultaten, en /backend zou er zelfs
 * in kunnen belanden.
 *
 * Bewust afhankelijk van de hostnaam, niet één vast bestand: zodra de
 * eigenlijke website op dezelfde app draait (artattackroom.be) moet die wél
 * geïndexeerd worden. Een blanco "Disallow: /" zou dan de hele site uit
 * Google gooien — precies het omgekeerde van wat we willen.
 */

function regels(host) {
  const eigenDomein = /(^|\.)artattackroom\.be$/i.test(host);
  if (!eigenDomein) {
    // vercel.app of een voorbeeld-URL: helemaal niet indexeren
    return ["User-agent: *", "Disallow: /", ""].join("\n");
  }
  return [
    "User-agent: *",
    "Disallow: /backend",
    "Disallow: /api/",
    "Disallow: /widget/bevestiging",
    "Disallow: /widget/cadeaubon-bevestiging",
    "",
    `Sitemap: https://${host}/sitemap.xml`,
    "",
  ].join("\n");
}

export async function getServerSideProps({ req, res }) {
  const host = String(req.headers["x-forwarded-host"] || req.headers.host || "")
    .split(":")[0]
    .toLowerCase();
  res.setHeader("Content-Type", "text/plain; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
  res.write(regels(host));
  res.end();
  return { props: {} };
}

export default function Robots() {
  return null;
}

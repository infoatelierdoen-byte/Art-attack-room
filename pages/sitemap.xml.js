import { PAGINAS } from "../lib/website/paginas";

// /sitemap.xml — alle pagina's van de website, voor Google en Bing (dec 2026).
// Altijd met de adressen op www.artattackroom.be, ook als dit op een
// testadres opgevraagd wordt (dat adres zelf staat afgeschermd in robots.txt).
// Niet in de lijst: de back-end, de widget-pagina's en bedankpagina's.
const SITE = "https://www.artattackroom.be";

function adressen() {
  const vast = ["/", "/formules", "/teambuilding", "/boeken", "/cadeaubon", "/contact", "/contact/teambuilding", "/contact/groepen", "/sitemap"];
  const formules = Object.keys(PAGINAS.formule).map(s => `/formules/${s}`);
  const extra = Object.keys(PAGINAS.extra).map(s => `/${s}`);
  return [...vast, ...formules, ...extra];
}

export async function getServerSideProps({ res }) {
  const prioriteit = pad => (pad === "/" ? "1.0" : /^\/(rage-room|action-painting|fluid-art|blacklight)-/.test(pad) || pad === "/formules" || pad === "/boeken" ? "0.9" : "0.7");
  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    adressen().map(p => `  <url><loc>${SITE}${p === "/" ? "/" : p}</loc><priority>${prioriteit(p)}</priority></url>`).join("\n") +
    "\n</urlset>\n";
  res.setHeader("Content-Type", "application/xml; charset=utf-8");
  res.setHeader("Cache-Control", "public, max-age=0, s-maxage=3600");
  res.write(xml);
  res.end();
  return { props: {} };
}

export default function Sitemap() {
  return null;
}

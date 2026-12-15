// Aangepaste teksten in de html zetten (dec 2026). Gedeeld door de website
// (components/website/OntwerpPagina.js en Teksten.js) en de tests.
const { veiligeHtml } = require("./veiligeHtml");

function esc(s) {
  return String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

// De html voor een aangepaste tekst. `waarde` is { t, s } (s = 'tekst' of
// 'html'); oudere waarden zijn gewone tekst. Gewone tekst: bij een tekst met
// alinea's wordt elke alinea een <p>, anders één regel. Html wordt altijd
// opgekuist (veiligeHtml), ook al gebeurde dat al bij het bewaren.
function tekstHtml(waarde, alinea) {
  const w = typeof waarde === "string" ? { t: waarde, s: "tekst" } : waarde;
  if (!w || typeof w.t !== "string" || !w.t) return null;
  if (w.s === "html") return veiligeHtml(w.t);
  if (alinea) return w.t.split(/\n\s*\n/).map(a => `<p>${esc(a).replace(/\n/g, "<br>")}</p>`).join("");
  return esc(w.t.replace(/\s*\n\s*/g, " "));
}

// Elementen met data-tekst="sleutel" krijgen de aangepaste tekst, als die er
// is. Een gemarkeerd element bevat nooit een element met dezelfde tag (zie
// scripts/ontwerp/tekstplaatsen.py), dus de eerste sluittag is de juiste.
function metTeksten(html, teksten) {
  if (!teksten || !Object.keys(teksten).length) return html;
  return html.replace(/(<([a-z][a-z0-9]*)\b[^>]*?\sdata-tekst="([^"]+)"[^>]*>)([\s\S]*?)(<\/\2>)/g,
    (geheel, open, tag, sleutel, binnen, sluit) => {
      const nieuw = tekstHtml(teksten[sleutel], /data-soort="alinea"/.test(open));
      return nieuw ? open + nieuw + sluit : geheel;
    });
}

module.exports = { esc, tekstHtml, metTeksten };

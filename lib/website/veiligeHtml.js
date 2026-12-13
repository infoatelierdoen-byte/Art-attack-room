// Opkuis van teksten uit de bewerkmodus (dec 2026). Een aangepaste tekst mag
// een beetje opmaak bevatten die er al stond (vet, schuin, een link, een
// regeleinde), maar nooit code: alles buiten deze korte lijst valt weg.
// Wordt gebruikt bij het bewaren (lib/teksten.js) én bij het tonen
// (components/website/OntwerpPagina.js), dus dubbel beveiligd.

const TOEGELATEN = {
  br: [], b: ["class"], strong: ["class"], i: ["class"], em: ["class"], u: [], s: [],
  small: ["class"], span: ["class"], sup: [], sub: [], mark: [],
  a: ["href", "class", "target", "rel"],
};
const LEEG = new Set(["br"]);
// Van deze elementen valt ook de inhoud weg.
const MET_INHOUD_WEG = new Set(["script", "style", "iframe", "object", "embed", "svg", "math", "template", "noscript", "textarea", "select"]);

const ENTITEIT = /^&(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});/i;

function tekstVeilig(t) {
  let uit = "";
  for (let i = 0; i < t.length; i++) {
    const c = t[i];
    if (c === "<") uit += "&lt;";
    else if (c === ">") uit += "&gt;";
    else if (c === "&") uit += ENTITEIT.test(t.slice(i)) ? "&" : "&amp;";
    else uit += c;
  }
  return uit;
}

function attrVeilig(v) {
  return String(v).replace(/&(?!(#\d{1,7}|#x[0-9a-f]{1,6}|[a-z][a-z0-9]{1,31});)/gi, "&amp;")
    .replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

function hrefVeilig(v) {
  const s = String(v).trim();
  // Zoals de browser het leest: tekens als &#58; worden ":".
  const ontcijferd = s
    .replace(/&#x([0-9a-f]+);?/gi, (m, h) => String.fromCodePoint(parseInt(h, 16) || 63))
    .replace(/&#(\d+);?/g, (m, d) => String.fromCodePoint(Number(d) || 63))
    .replace(/&colon;/gi, ":").replace(/&tab;|&newline;/gi, "")
    .replace(/[\u0000-\u0020\u007F-\u009F]/g, "").toLowerCase();
  if (/^\/\//.test(ontcijferd) || /^\\/.test(ontcijferd)) return null; // //andere-site.be
  const schema = /^([a-z][a-z0-9+.-]*):/.exec(ontcijferd);
  if (schema) return ["http", "https", "mailto", "tel"].includes(schema[1]) ? s : null;
  return ontcijferd.includes(":") && !/^[^:]*[/?#]/.test(ontcijferd) ? null : s;
}

function attributen(tag, ruw) {
  const mag = TOEGELATEN[tag];
  const uit = [];
  const re = /([a-zA-Z_:][-a-zA-Z0-9_:.]*)\s*(?:=\s*("([^"]*)"|'([^']*)'|([^\s"'>]+)))?/g;
  let m;
  let blank = false;
  while ((m = re.exec(ruw))) {
    const naam = m[1].toLowerCase();
    const waarde = m[3] != null ? m[3] : m[4] != null ? m[4] : m[5] != null ? m[5] : "";
    if (!mag.includes(naam)) continue;
    if (naam === "class") {
      if (/^[a-zA-Z0-9 _-]{1,80}$/.test(waarde)) uit.push(`class="${waarde}"`);
    } else if (naam === "href") {
      const h = hrefVeilig(waarde);
      if (h != null) uit.push(`href="${attrVeilig(h)}"`);
    } else if (naam === "target") {
      if (waarde === "_blank") { uit.push('target="_blank"'); blank = true; }
    }
    // rel wordt hieronder zelf gezet
  }
  if (blank) uit.push('rel="noopener noreferrer"');
  return uit.length ? " " + uit.join(" ") : "";
}

function veiligeHtml(invoer) {
  const html = String(invoer == null ? "" : invoer);
  const re = /<!--[\s\S]*?(?:-->|$)|<(\/?)([a-zA-Z][a-zA-Z0-9]*)\b((?:[^>"']|"[^"]*"|'[^']*')*)>|([^<]+)|(<)/g;
  const uit = [];
  const stapel = [];
  let weg = null; // naam van een element waarvan we de inhoud overslaan
  let m;
  while ((m = re.exec(html))) {
    const [, sluit, naamRuw, attrs, tekst, losseKleiner] = m;
    if (weg) {
      if (sluit && naamRuw && naamRuw.toLowerCase() === weg) weg = null;
      continue;
    }
    if (tekst != null) { uit.push(tekstVeilig(tekst)); continue; }
    if (losseKleiner) { uit.push("&lt;"); continue; }
    if (!naamRuw) continue; // commentaar
    const naam = naamRuw.toLowerCase();
    if (MET_INHOUD_WEG.has(naam)) { if (!sluit && !/\/\s*$/.test(attrs || "")) weg = naam; continue; }
    if (!TOEGELATEN[naam]) continue; // tag weg, inhoud blijft
    if (LEEG.has(naam)) { if (!sluit) uit.push(`<${naam}>`); continue; }
    if (!sluit) {
      uit.push(`<${naam}${attributen(naam, attrs || "")}>`);
      stapel.push(naam);
    } else {
      const i = stapel.lastIndexOf(naam);
      if (i === -1) continue; // sluittag zonder begin
      while (stapel.length > i) uit.push(`</${stapel.pop()}>`);
    }
  }
  while (stapel.length) uit.push(`</${stapel.pop()}>`);
  return uit.join("");
}

// De zichtbare tekst, zonder opmaak (om te controleren dat er iets staat).
function zichtbareTekst(html) {
  return String(html || "").replace(/<[^>]*>/g, " ").replace(/&nbsp;|&#160;/g, " ").replace(/\s+/g, " ").trim();
}

module.exports = { veiligeHtml, zichtbareTekst };

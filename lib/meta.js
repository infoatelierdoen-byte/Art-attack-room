// Meta Conversions API: betaalde boekingen, gekochte cadeaubonnen en geboekte
// aanvragen rechtstreeks vanaf de server aan Meta melden (Robin, nov 2026).
//
// Waarom ook vanaf de server: de pixel in de browser mist een deel van de
// aankopen (adblockers, Safari, iPhones), en een geboekte teambuilding-
// aanvraag gebeurt niet eens op de website. Meta houdt browser- en
// servermelding uit elkaar via `event_id`: de bevestigingspagina stuurt
// dezelfde id mee, zodat één aankoop maar één keer telt.
//
// Enkel voor klanten die toestemming gaven voor marketing (herkomst.marketing).
// E-mail en telefoon gaan enkel gehasht (SHA-256) naar Meta, zoals Meta vraagt.
//
// Nodig in Vercel (anders gebeurt er niets, zonder fout):
//   META_PIXEL_ID          26645573325105777
//   META_CAPI_TOKEN        toegangstoken uit Meta Events Manager
//   META_TEST_EVENT_CODE   (optioneel) om te testen in Events Manager

const crypto = require("crypto");

const API_VERSIE = "v21.0";

function hash(waarde) {
  const w = String(waarde || "").trim().toLowerCase();
  return w ? crypto.createHash("sha256").update(w).digest("hex") : undefined;
}

function telefoonHash(tel) {
  let t = String(tel || "").replace(/[^\d+]/g, "");
  if (!t) return undefined;
  if (t.startsWith("+")) t = t.slice(1);
  else if (t.startsWith("00")) t = t.slice(2);
  else if (t.startsWith("0")) t = "32" + t.slice(1); // Belgisch nummer zonder landcode
  return hash(t);
}

function ingesteld() {
  return !!(process.env.META_PIXEL_ID && process.env.META_CAPI_TOKEN);
}

// Bouwt het event; los van het versturen, zodat het te testen is.
function bouwEvent({ naam, eventId, tijd, waarde, email, telefoon, herkomst, url, actionSource = "website", extra = {} }) {
  const h = herkomst || {};
  const userData = {
    em: email ? [hash(email)] : undefined,
    ph: telefoon ? [telefoonHash(telefoon)].filter(Boolean) : undefined,
    fbc: h.fbc || (h.fbclid ? `fb.1.${Date.parse(tijd || new Date()) || Date.now()}.${h.fbclid}` : undefined),
    fbp: h.fbp || undefined,
  };
  for (const k of Object.keys(userData)) if (userData[k] === undefined || (Array.isArray(userData[k]) && !userData[k].length)) delete userData[k];
  const ev = {
    event_name: naam,
    event_time: Math.floor((tijd ? new Date(tijd) : new Date()).getTime() / 1000),
    event_id: eventId,
    action_source: actionSource,
    user_data: userData,
    custom_data: { currency: "EUR", value: Math.round(Number(waarde || 0) * 100) / 100, ...extra },
  };
  if (actionSource === "website" && url) ev.event_source_url = url;
  return ev;
}

// Verstuurt één event. Geeft true terug als Meta het aanvaardde.
// `doeFetch` is enkel om te testen.
async function meld(event, doeFetch = globalThis.fetch) {
  if (!ingesteld()) return false;
  const body = { data: [event] };
  if (process.env.META_TEST_EVENT_CODE) body.test_event_code = process.env.META_TEST_EVENT_CODE;
  const url = `https://graph.facebook.com/${API_VERSIE}/${process.env.META_PIXEL_ID}/events?access_token=${encodeURIComponent(process.env.META_CAPI_TOKEN)}`;
  try {
    const res = await doeFetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    if (!res.ok) {
      console.error("[meta] melding geweigerd:", res.status, (await res.text()).slice(0, 300));
      return false;
    }
    return true;
  } catch (err) {
    console.error("[meta] melding mislukt:", err.message);
    return false;
  }
}

module.exports = { ingesteld, bouwEvent, meld, hash, telefoonHash };

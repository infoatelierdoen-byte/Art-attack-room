// Meting voor Google Analytics 4, Google Ads en de Meta-pixel (Robin, nov 2026).
//
// Regels:
//  - Enkel op artattackroom.be. Op de testversie, het vercel.app-adres en
//    lokaal wordt er niets verstuurd, zodat testboekingen nooit in de cijfers
//    belanden. Om te controleren wat er gemeten zou worden: open een pagina
//    met ?meting=droog — dan komt alles enkel in de console en in
//    window.__aarMeting, zonder iets te versturen.
//  - Nooit in de back-end.
//  - Google: Consent Mode v2. De standaard staat op "geweigerd" (zie
//    lib/website/toestemming.js, in de <head> van elke pagina). Zonder
//    toestemming zet Google geen cookies en stuurt het enkel anonieme signalen.
//  - Meta: de pixel laadt pas na toestemming voor marketing.
//
// De codes komen van het bestaande account (overgenomen van de Wix-site):
//   GA4  G-CMCN4EGJBZ · Google Ads AW-17125081285 · Meta-pixel 26645573325105777
// De Google Ads-conversielabels horen bij de bestaande conversieacties.
// Een label op null = nog geen conversieactie in Google Ads; dan meet enkel
// Google Analytics (en Meta).

export const CODES = {
  ga4: "G-CMCN4EGJBZ",
  ads: "AW-17125081285",
  metaPixel: "26645573325105777",
};

export const ADS_LABELS = {
  boeking: "SzTFCLT3_pMbEMWB8OU_",            // "Boeking"
  aanvraag_algemeen: "KYulCP-owPgcEMWB8OU_",   // "Contact"
  aanvraag_teambuilding: "iU9zCKHzxfgcEMWB8OU_", // "Leadformulier Teambuilding"
  aanvraag_groepen: null,                      // nog aan te maken in Google Ads
  cadeaubon: null,                             // nog aan te maken in Google Ads
};

const DOMEINEN = /(^|\.)artattackroom\.be$/i;

function staat() {
  if (typeof window === "undefined") return { actief: false, droog: false };
  if (window.__aarMetingStaat) return window.__aarMetingStaat;
  const droog = /[?&]meting=droog\b/.test(window.location.search) ||
    (() => { try { return window.sessionStorage.getItem("aar-meting-droog") === "1"; } catch { return false; } })();
  if (droog) { try { window.sessionStorage.setItem("aar-meting-droog", "1"); } catch { /* */ } }
  const actief = DOMEINEN.test(window.location.hostname) && !window.location.pathname.startsWith("/backend");
  window.__aarMetingStaat = { actief, droog };
  return window.__aarMetingStaat;
}

export function meetIets() {
  const s = staat();
  return s.actief || s.droog;
}

function log(kanaal, ...args) {
  window.__aarMeting = window.__aarMeting || [];
  window.__aarMeting.push([kanaal, ...args]);
  // eslint-disable-next-line no-console
  console.info("[meting]", kanaal, ...args);
}

function gtag(...args) {
  const s = staat();
  if (s.droog) return log("google", ...args);
  if (!s.actief || typeof window.gtag !== "function") return;
  window.gtag(...args);
}

function fbq(...args) {
  const s = staat();
  if (s.droog) return log("meta", ...args);
  if (!s.actief || typeof window.fbq !== "function") return;
  window.fbq(...args);
}

// ── Laden ────────────────────────────────────────────────────────────────
export function laadGoogle() {
  const s = staat();
  if (!s.actief || s.droog || window.__aarGoogleGeladen) return;
  window.__aarGoogleGeladen = true;
  window.dataLayer = window.dataLayer || [];
  window.gtag = window.gtag || function () { window.dataLayer.push(arguments); };
  window.gtag("set", "url_passthrough", true);
  window.gtag("js", new Date());
  window.gtag("config", CODES.ga4, { send_page_view: false });
  window.gtag("config", CODES.ads, { send_page_view: false });
  const el = document.createElement("script");
  el.async = true;
  el.src = `https://www.googletagmanager.com/gtag/js?id=${CODES.ga4}`;
  document.head.appendChild(el);
}

export function laadMeta(marketing) {
  const s = staat();
  if (s.droog) { if (marketing) log("meta", "pixel geladen (toestemming marketing)"); return; }
  if (!s.actief || !marketing || window.__aarMetaGeladen) return;
  window.__aarMetaGeladen = true;
  /* eslint-disable */
  !function(f,b,e,v,n,t,s){if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};if(!f._fbq)f._fbq=n;
  n.push=n;n.loaded=!0;n.version='2.0';n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];s.parentNode.insertBefore(t,s)}(window,
  document,'script','https://connect.facebook.net/en_US/fbevents.js');
  /* eslint-enable */
  window.fbq("init", CODES.metaPixel);
  window.fbq("track", "PageView");
}

// ── Gebeurtenissen ───────────────────────────────────────────────────────
export function paginaWeergave(pad) {
  gtag("event", "page_view", { page_path: pad, page_location: window.location.href, page_title: document.title });
  if (window.__aarMetaGeladen) fbq("track", "PageView");
}

// Iemand klikte een tijdstip aan in de agenda.
export function tijdstipGekozen({ dienst, dienstNaam }) {
  gtag("event", "select_item", {
    item_list_name: "agenda",
    items: [{ item_id: dienst, item_name: dienstNaam || dienst }],
  });
}

// Iemand vertrekt naar de betaling (boeking of cadeaubon).
export function naarBetaling({ soort, waarde, dienst, dienstNaam, aantal }) {
  const items = [{ item_id: dienst || soort, item_name: dienstNaam || soort, quantity: aantal || 1 }];
  gtag("event", "begin_checkout", { currency: "EUR", value: Number(waarde) || 0, items });
  fbq("track", "InitiateCheckout", { currency: "EUR", value: Number(waarde) || 0, content_category: soort });
}

function alGemeten(id) {
  try {
    if (window.localStorage.getItem(`aar-gemeten-${id}`)) return true;
    window.localStorage.setItem(`aar-gemeten-${id}`, String(Date.now()));
  } catch { /* geen opslag: dan maar zonder deze extra rem */ }
  return false;
}

// Een betaalde boeking of cadeaubon. `status` komt van /api/meting/status;
// enkel na een bevestigde betaling, en per transactie maar één keer.
export function aankoop(status) {
  if (!status || !status.betaald || alGemeten(status.transactieId)) return;
  const items = [{
    item_id: status.item?.id, item_name: status.item?.naam, item_category: status.doelgroep,
    quantity: status.item?.aantal || 1,
  }];
  gtag("event", "purchase", {
    transaction_id: status.transactieId, currency: "EUR", value: status.waarde, items,
    doelgroep: status.doelgroep, nieuwe_klant: status.nieuweKlant ? "ja" : "nee",
  });
  const label = status.soort === "cadeaubon" ? ADS_LABELS.cadeaubon : ADS_LABELS.boeking;
  if (label) {
    gtag("event", "conversion", {
      send_to: `${CODES.ads}/${label}`, value: status.waarde, currency: "EUR", transaction_id: status.transactieId,
    });
  }
  fbq("track", "Purchase", { currency: "EUR", value: status.waarde, content_category: status.doelgroep },
    { eventID: status.transactieId });
}

// Een verstuurd contactformulier (algemeen, teambuilding of groepen).
export function aanvraag(soort) {
  const doelgroep = soort === "teambuilding" || soort === "groepen" ? soort : "algemeen";
  gtag("event", "generate_lead", { lead_type: soort, doelgroep });
  const label = ADS_LABELS[`aanvraag_${doelgroep}`];
  if (label) gtag("event", "conversion", { send_to: `${CODES.ads}/${label}` });
  fbq("track", "Lead", { content_category: doelgroep });
}

// Vraagt /api/meting/status op tot de betaling bevestigd is (de Mollie-
// webhook komt soms een paar seconden na de terugkeer naar de site).
export async function wachtOpBetaling(query, pogingen = 6) {
  for (let i = 0; i < pogingen; i++) {
    try {
      const res = await fetch(`/api/meting/status?${query}`);
      if (res.ok) {
        const d = await res.json();
        if (d.betaald) return d;
        // Definitief niet betaald: niet langer wachten.
        if (d.geannuleerd || d.mislukt) return null;
      }
    } catch { /* netwerk: opnieuw proberen */ }
    await new Promise(r => setTimeout(r, 2000 + i * 1000));
  }
  return null;
}

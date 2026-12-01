import { useEffect, useState } from "react";
import { useRouter } from "next/router";
import { HOUD_MINUTEN } from "../../lib/houdtijd";

// Redirect-pagina na Mollie. Mollie stuurt de klant hierheen na het betalen,
// maar óók na een geannuleerde of mislukte betaling. Daarom eerst bij de
// server navragen hoe het zit (Mollie's webhook is de bron van waarheid) en
// pas dan "bevestigd" tonen (dec 2026).
async function vraagStatus(booking, pogingen = 8) {
  let laatste = null;
  for (let i = 0; i < pogingen; i++) {
    try {
      const res = await fetch(`/api/betaalstatus?boeking=${encodeURIComponent(booking)}`);
      if (res.ok) {
        laatste = await res.json();
        if (laatste.betaald || laatste.geannuleerd || laatste.mislukt) return laatste;
      }
    } catch { /* netwerk: opnieuw proberen */ }
    await new Promise(r => setTimeout(r, 1500 + i * 1000));
  }
  return laatste;
}

const TEKST = {
  bezig: { kop: "Even geduld…", tekst: "We kijken je betaling na." },
  betaald: { kop: "Bedankt voor je boeking!", tekst: "Je boeking is bevestigd. Je ontvangt zo een bevestigingsmail." },
  mislukt: { kop: "Je betaling is niet gelukt", tekst: "Er werd niets afgerekend en je plaats is weer vrijgegeven. Je kan gewoon opnieuw boeken." },
  laat: {
    kop: "Betaling ontvangen",
    tekst: "Je betaling kwam binnen nadat je plaats al vrijgegeven was. Geen zorgen: we nemen zo snel mogelijk contact met je op om je opnieuw in te plannen of je terug te betalen."
  },
  onbekend: {
    kop: "We wachten nog op je betaling",
    tekst: `Heb je betaald? Dan krijg je binnen enkele minuten een bevestigingsmail. Niet betaald? Dan wordt je plaats na ${HOUD_MINUTEN} minuten automatisch weer vrijgegeven.`
  }
};

export default function Bevestiging() {
  const router = useRouter();
  const { booking, mock_payment } = router.query;
  const [stand, setStand] = useState("bezig");

  useEffect(() => {
    if (!booking) return;
    let weg = false;
    vraagStatus(booking).then(d => {
      if (weg) return;
      if (d && d.betaald) setStand("betaald");
      else if (d && d.geannuleerd && d.laatBetaald) setStand("laat");
      else if (d && (d.geannuleerd || d.mislukt)) setStand("mislukt");
      else setStand("onbekend");
    });
    return () => { weg = true; };
  }, [booking]);

  const t = TEKST[stand];
  return (
    <div style={{ minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "center", padding: 24 }}>
      <div style={{ maxWidth: 420, textAlign: "center" }}>
        <h1 style={{ color: "var(--accent)" }}>{t.kop}</h1>
        <p>{t.tekst}</p>
        {stand === "mislukt" && <p><a href="/widget">Opnieuw boeken</a></p>}
        {mock_payment && (
          <p style={{ color: "var(--muted)", fontSize: 13 }}>
            (Dev-modus: mock-betaling {mock_payment} — geen echte transactie.)
          </p>
        )}
      </div>
    </div>
  );
}

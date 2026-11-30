import { useEffect } from "react";
import { useRouter } from "next/router";
import { HUISSTIJL_CSS, Regenboog } from "../../lib/huisstijl";
import { aankoop, wachtOpBetaling } from "../../lib/website/meting";

// Redirect-pagina na Mollie-betaling. In productie: status opvragen via
// GET /api/bookings/:id (nog te bouwen) i.p.v. enkel op de query-param te
// vertrouwen — Mollie's webhook blijft de bron van waarheid.
export default function Bevestiging() {
  const router = useRouter();
  const { booking, mock_payment } = router.query;

  // Meting: de aankoop pas melden als de betaling echt bevestigd is, met het
  // echte bedrag (lib/website/meting.js — enkel op artattackroom.be).
  useEffect(() => {
    if (!booking) return;
    wachtOpBetaling(`boeking=${encodeURIComponent(booking)}`).then(aankoop);
  }, [booking]);

  return (
    <div className="aar">
      <style dangerouslySetInnerHTML={{ __html: HUISSTIJL_CSS }} />
      <div className="aar-wrap" style={{ alignItems: "center" }}>
        <div className="aar-paneel">
          <Regenboog />
          <div className="aar-paneel-in">
            <p className="aar-eyebrow">Art Attack Room</p>
            <h1 style={{ fontSize: 34, margin: "0 0 14px" }}>Bedankt voor je boeking</h1>
            <p>Boeking #{booking} is bevestigd. Je ontvangt zo een bevestigingsmail.</p>
            {mock_payment && (
              <p style={{ color: "var(--muted)", fontSize: 13 }}>
                (Dev-modus: mock-betaling {mock_payment} — geen echte transactie.)
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

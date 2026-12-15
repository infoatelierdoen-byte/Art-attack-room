import { useEffect } from "react";
import { useRouter } from "next/router";
import { HUISSTIJL_CSS, Regenboog } from "../../lib/huisstijl";
import { aankoop, wachtOpBetaling } from "../../lib/website/meting";

// Redirect-pagina na de Mollie-betaling van een cadeaubon. Bewust geen
// paymentId/code in de URL (enkel een willekeurige ?ref= voor de meting) of hier opgevraagd — de effectieve code wordt
// pas gegenereerd zodra de Mollie-webhook de betaling bevestigt, en meteen
// naar de koper gemaild (zie lib/store-sql.js -> fulfillGiftCardPurchase()).
export default function CadeaubonBevestiging() {
  // Meting: de willekeurige ?ref= uit de terugkeer-URL zegt of de bon betaald
  // is en voor welk bedrag (zie /api/meting/status), zonder code of Mollie-ID.
  const { ref } = useRouter().query;
  useEffect(() => {
    if (!ref) return;
    wachtOpBetaling(`cadeaubon=${encodeURIComponent(ref)}`).then(aankoop);
  }, [ref]);

  return (
    <div className="aar">
      <style dangerouslySetInnerHTML={{ __html: HUISSTIJL_CSS }} />
      <div className="aar-wrap" style={{ alignItems: "center" }}>
        <div className="aar-paneel">
          <Regenboog />
          <div className="aar-paneel-in">
            <p className="aar-eyebrow">Art Attack Room</p>
            <h1 style={{ fontSize: 34, margin: "0 0 14px" }}>Bedankt voor je aankoop</h1>
            <p>Zodra je betaling bevestigd is, ontvang je de cadeaubon-code per e-mail.</p>
            <p style={{ marginTop: 18 }}>
              <a href="/widget" className="aar-link">← Terug naar de agenda</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

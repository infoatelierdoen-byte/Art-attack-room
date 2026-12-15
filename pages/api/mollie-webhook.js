const store = require("../../lib/store-sql");
const mollie = require("../../lib/mollie");

// POST /api/mollie-webhook — Mollie roept dit aan bij elke statuswijziging
// van een betaling. De echte Mollie stuurt hier ENKEL het payment-ID naartoe
// (form-urlencoded, veld "id") — nooit onze eigen bookingId. Next.js'
// ingebouwde bodyParser ontleedt zowel JSON als x-www-form-urlencoded
// automatisch op basis van de Content-Type header, dus req.body.id werkt
// in beide gevallen.
//
// De bookingId halen we dus altijd op via Mollie zelf (payment.metadata),
// nooit vertrouwen op wat in de inkomende request zelf zou staan — dat zou
// door eender wie vervalst kunnen worden.
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const { id } = req.body || {};
  if (!id) {
    return res.status(400).json({ error: "Geen payment-ID meegegeven." });
  }

  try {
    const payment = await mollie.getPaymentStatus(id);
    const meta = payment.metadata || {};
    // Tweede slot naast de live_-sleutel: een testbetaling telt in productie nooit.
    if (process.env.NODE_ENV === "production" && payment.mode && payment.mode !== "live") {
      console.error("[mollie-webhook] testbetaling genegeerd:", payment.id);
      return res.status(200).json({ received: true });
    }

    if (payment.status === "paid" && meta.giftCardPurchase) {
      // Aankoop van een cadeaubon (niet gekoppeld aan een boeking) — de
      // gift_cards-rij (met gegenereerde code) wordt hier pas aangemaakt,
      // en fulfillGiftCardPurchase() is zelf idempotent (mollie_payment_id
      // als unieke sleutel) mocht Mollie deze webhook dubbel afvuren.
      await store.fulfillGiftCardPurchase({
        amount: meta.amount,
        purchaserName: meta.purchaserName,
        purchaserEmail: meta.purchaserEmail,
        recipientNote: meta.recipientNote,
        molliePaymentId: payment.id,
        invoiceRequested: meta.invoiceRequested === true,
        invoiceVatNumber: meta.invoiceVatNumber,
        invoiceCompanyName: meta.invoiceCompanyName,
        herkomst: meta.herkomst,
        ref: meta.ref
      });
    } else if (payment.status === "paid" && meta.bookingId) {
      // Al vrijgegeven omdat het betalen te lang duurde? Dan geen gewone
      // bevestiging (de plaats kan intussen weg zijn), maar het team verwittigen.
      if (await store.betaaldNaVrijgeven(meta.bookingId, payment.id)) {
        return res.status(200).json({ received: true });
      }
      await store.markBookingPaid(meta.bookingId);
      // De bevestigingsmail (klant + team), de Billit-factuur (bij "ik
      // wens een factuur"), en het afschrijven van een eventueel gebruikte
      // cadeaubon gebeuren alle drie automatisch binnen markBookingPaid(),
      // zie lib/store-sql.js.
      // TODO productie: loyaltypunten (+10) toekennen via Wix Members/Loyalty Program.
    } else if (["failed", "canceled", "expired"].includes(payment.status) && meta.bookingId) {
      // Niet betaald: de plaats meteen vrijgeven (Robin, dec 2026).
      await store.geefOnbetaaldVrij(meta.bookingId,
        "Betaling " + payment.status + " bij Mollie (automatisch vrijgegeven)");
    }
    res.status(200).json({ received: true });
  } catch (err) {
    console.error("Mollie-webhook fout:", err.message);
    // Onbekend betaal-ID (bv. iemand die zelf iets naar deze URL stuurt): niets
    // te doen, gewoon 200.
    if (err && (err.statusCode === 404 || err.status === 404)) {
      return res.status(200).json({ received: true });
    }
    // Elke andere fout (bv. de database even onbereikbaar): een 500, zodat
    // Mollie de melding later opnieuw stuurt (tot 10 keer, gespreid over een
    // dag). De verwerking is daarop voorzien: bevestigingsmail, factuur en
    // cadeaubon gebeuren elk maar één keer (externe audit, dec 2026).
    // Nooit de interne foutmelding teruggeven.
    res.status(500).json({ received: false });
  }
}

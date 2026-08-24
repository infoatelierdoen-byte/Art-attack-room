const email = require("../../../lib/email");
const { requireStaff } = require("../../../lib/auth");
const { toISODate, addDaysISO } = require("../../../lib/dateUtils");

// Mailkoppeling nakijken vanuit de backoffice.
//
//   GET  /api/admin/mail-test    zegt of Gmail ingesteld is. Verstuurt niets.
//   POST /api/admin/mail-test    { soort, naar } — stuurt één echte voorbeeldmail.
//
// Waarom dit bestaat: "de klant kreeg geen mail" kan betekenen dat het
// app-wachtwoord ontbreekt, dat Gmail het adres weigert, of dat de mail wél
// vertrok maar in spam belandde. Een echte boeking maken om dat uit te zoeken
// is omslachtig (en kost een Mollie-betaling). Deze knop stuurt dezelfde mail
// als het systeem zelf, met voorbeeldgegevens, naar een adres dat jij kiest.
//
// De teksten komen uit lib/email.js — dit endpoint verzint niets, zodat wat je
// in je mailbox ziet exact is wat een klant zou krijgen.
//
// Enkel Admin.
const SOORTEN = ["bevestiging", "cadeaubon", "herinnering", "verjaardag"];

export default async function handler(req, res) {
  if (!["GET", "POST"].includes(req.method)) {
    res.setHeader("Allow", "GET, POST");
    return res.status(405).json({ error: "Method not allowed" });
  }
  const session = requireStaff(req, res);
  if (!session) return;
  if (session.role !== "admin") {
    return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });
  }

  // Vorm van het app-wachtwoord, zonder het wachtwoord zelf prijs te geven.
  // Bij "535 Username and Password not accepted" is dit de enige manier om te
  // zien of Vercel iets anders binnenkreeg dan je dacht: 19 tekens betekent
  // dat de spaties van Google mee gekopieerd zijn, 0 dat de variabele niet in
  // deze deploy zit, en 16 dat de vorm klopt en het wachtwoord zelf geweigerd
  // wordt (ingetrokken of van een ander account).
  const ruwWachtwoord = process.env.GMAIL_APP_PASSWORD || "";
  const status = {
    geconfigureerd: email.isConfigured(),
    afzender: process.env.GMAIL_USER || null,
    internAdres: process.env.NOTIFY_EMAIL || "info.atelierdoen@gmail.com",
    praktischeInfoIngevuld: !!(process.env.PRAKTISCHE_INFO || "").trim(),
    wachtwoord: {
      aanwezig: ruwWachtwoord.length > 0,
      tekensRuw: ruwWachtwoord.length,
      tekensNaOpkuis: ruwWachtwoord.replace(/\s+/g, "").length,
      bevatWitruimte: /\s/.test(ruwWachtwoord)
    },
    soorten: SOORTEN
  };

  if (req.method === "GET") return res.status(200).json(status);

  if (!status.geconfigureerd) {
    return res.status(400).json({
      ...status,
      error: "GMAIL_USER en/of GMAIL_APP_PASSWORD ontbreken in de omgevingsvariabelen."
    });
  }

  const soort = SOORTEN.includes(req.body?.soort) ? req.body.soort : "bevestiging";
  const naar = (req.body?.naar || "").trim() || status.internAdres;
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(naar)) {
    return res.status(400).json({ ...status, error: "Geef een geldig e-mailadres op." });
  }

  const overDrieDagen = addDaysISO(toISODate(new Date()), 3);
  const overDrieMaanden = toISODate(new Date(Date.now() + 90 * 24 * 3600 * 1000));

  try {
    if (soort === "bevestiging") {
      await email.sendBookingConfirmation({
        customerName: "Voorbeeld Klant",
        customerEmail: naar,
        serviceName: "Action Painting",
        dateISO: overDrieDagen,
        start: "14:00",
        partySize: 4,
        amount: 220,
        note: "TESTMAIL — dit is een voorbeeld, geen echte boeking."
      });
    } else if (soort === "cadeaubon") {
      await email.sendGiftCardCode({
        purchaserName: "Voorbeeld Klant",
        purchaserEmail: naar,
        code: "AAR-VOORBEELD",
        amount: 120,
        expiresAtISO: overDrieMaanden
      });
    } else if (soort === "herinnering") {
      await email.sendReminderMail({
        customerName: "Voorbeeld Klant",
        customerEmail: naar,
        serviceName: "Action Painting",
        dateISO: overDrieDagen,
        start: "14:00",
        partySize: 4
      });
    } else {
      await email.sendBirthdayMail({
        customerName: "Voorbeeld Klant",
        customerEmail: naar,
        code: "AAR-VOORBEELD",
        amount: Number(process.env.VERJAARDAGSBON_BEDRAG || 20),
        expiresAtISO: overDrieMaanden
      });
    }
    // Let op: bij "bevestiging" en "cadeaubon" vertrekt er ook een interne
    // kopie naar NOTIFY_EMAIL — precies zoals bij een echte boeking.
    res.status(200).json({ ...status, ok: true, soort, naar });
  } catch (err) {
    res.status(502).json({ ...status, ok: false, soort, naar, error: err.message });
  }
}

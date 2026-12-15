// Bevestigingsmail na een geslaagde betaling — één mail naar de klant, één
// naar het team (NOTIFY_EMAIL, incl. de notitie van de klant indien
// ingevuld). Bewust twee aparte mails i.p.v. één met CC, zodat de klant het
// interne teamadres nooit in de kopregels te zien krijgt.
//
// Verstuurd via Gmail's eigen SMTP-server met een "app-wachtwoord" (Google
// Account > Beveiliging > App-wachtwoorden, vereist 2-stapsverificatie) —
// geen aparte transactionele e-maildienst nodig. Voldoende voor dit volume
// (Gmail staat tot ~500 e-mails per dag toe via deze weg).
//
// Zonder GMAIL_USER/GMAIL_APP_PASSWORD (lokale ontwikkeling) wordt enkel
// naar de console gelogd — zelfde mock-patroon als lib/mollie.js en
// lib/billit.js, zodat de volledige boekingsflow lokaal te testen is zonder
// dat er iets echt verstuurd wordt.

// Google toont een app-wachtwoord als "abcd efgh ijkl mnop" — vier groepjes met
// spaties ertussen. Die spaties horen NIET bij het wachtwoord, maar ze worden
// wel mee gekopieerd, en een omgevingsvariabele in Vercel kan er ook een
// nieuwe regel of spatie aan het einde bij krijgen. Gmail antwoordt dan met
// "535 Username and Password not accepted", wat lijkt alsof het wachtwoord
// fout is terwijl enkel de opmaak niet klopt. Vandaar hier alles wegpoetsen
// wat geen teken van het wachtwoord zelf is.
const GMAIL_USER = (process.env.GMAIL_USER || "").trim();
const GMAIL_APP_PASSWORD = (process.env.GMAIL_APP_PASSWORD || "").replace(/\s+/g, "");
const NOTIFY_EMAIL = process.env.NOTIFY_EMAIL || "info.atelierdoen@gmail.com";

// >>> NOG AAN TE VULLEN (Robin, aug 2026) <<<
// Praktische info die onderaan de bevestigings- en herinneringsmail komt:
// adres, hoe laat aanwezig zijn, wat aandoen, parkeren, ophalen van het werk.
// Zolang dit leeg is, staat er niets in de plaats — beter geen info dan
// verzonnen info. Gewoon de tekst hieronder invullen, meerdere regels mag.
const PRAKTISCHE_INFO = process.env.PRAKTISCHE_INFO || "";

function isConfigured() {
  return !!(GMAIL_USER && GMAIL_APP_PASSWORD);
}

// "marie.peeters@gmail.com" -> "m***@gmail.com". Genoeg om lokaal te zien of de
// juiste mail vertrekt, zonder een adreslijst in de logs op te bouwen.
function maskRecipient(to) {
  return String(to)
    .split(",")
    .map(addr => {
      const [user, domain] = addr.trim().split("@");
      if (!domain) return "***";
      return `${user.slice(0, 1)}***@${domain}`;
    })
    .join(", ");
}

let transporterPromise = null;
function getTransporter() {
  if (!transporterPromise) {
    const nodemailer = require("nodemailer");
    transporterPromise = nodemailer.createTransport({
      service: "gmail",
      auth: { user: GMAIL_USER, pass: GMAIL_APP_PASSWORD },
      // Zonder deze grenzen blijft een verzending bij een netwerkprobleem
      // minutenlang hangen. Op Vercel loopt de functie dan gewoon af in een
      // time-out en weet je niet wát er misging; met deze waarden krijg je
      // binnen ~15 seconden een echte foutmelding te zien.
      connectionTimeout: 15000,
      greetingTimeout: 10000,
      socketTimeout: 20000
    });
  }
  return transporterPromise;
}

// De mock logde vroeger de VOLLEDIGE mailtekst. Voor de interne melding is dat
// klantnaam, e-mailadres en de vrije notitie (waarin volgens het schema
// allergieën terechtkomen), en voor een cadeaubon de code zelf. Op Vercel
// belandt dat in de function logs, die bewaard blijven en leesbaar zijn voor
// iedereen met projecttoegang — een AVG-verwerking zonder grondslag, veroorzaakt
// door één vergeten omgevingsvariabele (preview-deployments erven die standaard
// niet). Daarom: in productie hard falen, lokaal enkel ontvanger en onderwerp
// loggen, nooit de inhoud.
async function sendMail({ to, subject, text, html, replyTo }) {
  if (!isConfigured()) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "E-mail is niet geconfigureerd (GMAIL_USER/GMAIL_APP_PASSWORD ontbreken). " +
        "Zet ze in de Vercel-omgevingsvariabelen en redeploy."
      );
    }
    console.log(`[email mock] naar ${maskRecipient(to)} — "${subject}" (${text.length} tekens${html ? " + html" : ""}, inhoud niet gelogd)`);
    return { mocked: true };
  }
  const transporter = getTransporter();
  try {
  // `text` blijft altijd meegaan, ook bij een HTML-mail: sommige klanten (en
  // spamfilters) lezen enkel de tekstversie, en een mail zonder tekstversie
  // scoort slechter. Nodemailer stuurt dan beide varianten mee.
    const info = await transporter.sendMail({
      from: `Art Attack Room <${GMAIL_USER}>`,
      to,
      subject,
      text,
      ...(html ? { html } : {}),
      ...(replyTo ? { replyTo } : {})
    });
    return { messageId: info.messageId };
  } catch (err) {
    // Gmail's eigen foutmeldingen zijn cryptisch ("535-5.7.8 ... BadCredentials").
    // Die vertalen naar iets waar je effectief mee verder kan.
    throw new Error(vertaalMailFout(err));
  }
}


// ---------------------------------------------------------------------------
// HTML-mails
// ---------------------------------------------------------------------------
// E-mail is geen webpagina: Outlook rendert met de HTML-engine van Word, Gmail
// gooit <style>-blokken weg. Daarom hieronder tabellen in plaats van flexbox,
// alle opmaak inline, en geen externe afbeeldingen (die worden standaard
// geblokkeerd — een cadeaubon die er als een leeg kader uitziet is erger dan
// geen afbeelding). De feestelijke look komt dus uit kleur, letters en emoji.
const KLEUR = {
  accent: "#C1653A",     // hetzelfde oranjebruin als de widget
  donker: "#2A1B14",
  creme: "#FBE9E1",
  papier: "#FFFFFF",
  grijs: "#7A6E66"
};

function htmlEscape(waarde) {
  return String(waarde ?? "")
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

/**
 * Zet een blok inhoud in een deftige mail-omslag: gecentreerde kaart van
 * 560px op een crème achtergrond, met de naam van de zaak bovenaan.
 */
function htmlOmslag({ titel, inhoud, voettekst }) {
  return `<!DOCTYPE html>
<html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${htmlEscape(titel)}</title></head>
<body style="margin:0;padding:0;background:${KLEUR.creme};">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${KLEUR.creme};padding:24px 12px;">
<tr><td align="center">
  <table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:${KLEUR.papier};border-radius:16px;overflow:hidden;font-family:'Trebuchet MS',Verdana,sans-serif;color:${KLEUR.donker};">
    <tr><td style="background:${KLEUR.accent};padding:18px 28px;">
      <span style="color:#fff;font-size:18px;font-weight:bold;letter-spacing:0.5px;">Art Attack Room</span>
    </td></tr>
    <tr><td style="padding:28px;">${inhoud}</td></tr>
    <tr><td style="padding:0 28px 26px;color:${KLEUR.grijs};font-size:12px;line-height:1.6;">
      ${voettekst || "Art Attack Room · info.atelierdoen@gmail.com"}
    </td></tr>
  </table>
</td></tr></table>
</body></html>`;
}

// "€312.00" leest in het Nederlands verkeerd — bedragen krijgen een komma.
function euro(bedrag) {
  return `€${Number(bedrag).toFixed(2).replace(".", ",")}`;
}

/**
 * Zet een SMTP-fout om in een zin die zegt wát je moet doen. De originele
 * melding blijft er achteraan staan, voor als het toch iets anders is.
 */
function vertaalMailFout(err) {
  const tekst = String(err && err.message ? err.message : err);
  if (/BadCredentials|535|Username and Password not accepted/i.test(tekst)) {
    return (
      "Google weigert de inlog. Bijna altijd is het app-wachtwoord ingetrokken of " +
      "verlopen — maak een nieuw aan (Google-account > Beveiliging > 2-stapsverificatie > " +
      "App-wachtwoorden), zet het in Vercel bij GMAIL_APP_PASSWORD en deploy opnieuw. " +
      "Kijk ook na of GMAIL_USER exact het account is waar dat wachtwoord bij hoort. " +
      `(Gmail zei: ${tekst.split("\n")[0]})`
    );
  }
  if (/timeout/i.test(tekst)) {
    return `Geen verbinding met Gmail gekregen binnen de tijdslimiet. (${tekst})`;
  }
  if (/Invalid recipient|550/i.test(tekst)) {
    return `Gmail weigert het ontvangeradres. (${tekst})`;
  }
  return tekst;
}

function formatDateLabel(dateISO) {
  return new Date(dateISO + "T00:00:00").toLocaleDateString("nl-BE", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  });
}

/**
 * Stuurt de bevestigingsmail voor een betaalde boeking. Faalt deze aanroep
 * (bv. verkeerd app-wachtwoord, of nog niet geconfigureerd), dan mag dat
 * — net als bij Billit — nooit de betaling zelf blokkeren; de aanroeper
 * (store-sql.js) vangt fouten hier bewust op en logt ze enkel.
 */
async function sendBookingConfirmation({
  customerName, customerEmail, serviceName, dateISO, start, partySize, amount, note
}) {
  const dateLabel = formatDateLabel(dateISO);
  const personsLabel = partySize === 1 ? "1 persoon" : `${partySize} personen`;

  // De notitie van de klant staat sinds aug 2026 ook in ZIJN eigen mail — zo
  // ziet hij meteen of we goed genoteerd hebben wat hij doorgaf.
  const customerText =
    `Hallo ${customerName},\n\n` +
    `Je boeking is bevestigd:\n` +
    `${serviceName} — ${dateLabel} om ${start} (${personsLabel})\n` +
    `Bedrag: ${euro(amount)}\n` +
    (note ? `Jouw notitie: ${note}\n` : "") +
    (PRAKTISCHE_INFO ? `\n${PRAKTISCHE_INFO}\n` : "") +
    `\nTot dan!\nArt Attack Room`;

  const internalText =
    `Nieuwe betaalde boeking:\n\n` +
    `Klant: ${customerName} (${customerEmail})\n` +
    `Dienst: ${serviceName}\n` +
    `Datum/tijd: ${dateLabel} om ${start}\n` +
    `Aantal personen: ${partySize}\n` +
    `Bedrag: ${euro(amount)}\n` +
    (note ? `Notitie van de klant: ${note}\n` : `Geen notitie.\n`);

  const customerHtml = htmlOmslag({
    titel: "Boeking bevestigd",
    inhoud: `
    <p style="margin:0 0 4px;font-size:15px;">Hallo ${htmlEscape(customerName)},</p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">Je boeking is bevestigd. 🎨</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="border-left:4px solid ${KLEUR.accent};background:${KLEUR.creme};border-radius:10px;">
      <tr><td style="padding:16px 18px;font-size:16px;line-height:1.7;">
        <strong>${htmlEscape(serviceName)}</strong><br>
        ${htmlEscape(dateLabel)} om ${htmlEscape(start)}<br>
        ${htmlEscape(personsLabel)} · ${euro(amount)}
      </td></tr>
    </table>
    ${note ? `<p style="margin:16px 0 0;font-size:14px;line-height:1.6;color:${KLEUR.grijs};"><strong style="color:${KLEUR.donker};">Jouw notitie:</strong> ${htmlEscape(note)}</p>` : ""}
    ${PRAKTISCHE_INFO ? `<p style="margin:16px 0 0;font-size:15px;line-height:1.6;">${htmlEscape(PRAKTISCHE_INFO).replace(/\n/g, "<br>")}</p>` : ""}
    <p style="margin:18px 0 0;font-size:15px;">Tot dan!</p>`
  });

  await sendMail({
    to: customerEmail,
    subject: `Bevestiging van je boeking — ${serviceName}`,
    text: customerText,
    html: customerHtml
  });
  await sendMail({
    to: NOTIFY_EMAIL,
    subject: `Nieuwe boeking: ${customerName} — ${serviceName}`,
    text: internalText
  });
}

/**
 * Cadeaubon naar de koper — bewust een feestelijke HTML-mail: dit is een
 * cadeau, geen kassabon. De code staat groot in een "gescheurd" kaartje met
 * een stippellijn errond, zodat hij ook uitgeprint of doorgestuurd nog leest
 * als een bon.
 */
function htmlCadeaubon({ purchaserName, code, amount, expiresLabel }) {
  const inhoud = `
    <p style="margin:0 0 4px;font-size:15px;">Hallo ${htmlEscape(purchaserName)},</p>
    <p style="margin:0 0 20px;font-size:15px;line-height:1.6;">
      Bedankt voor je aankoop! Hier is de cadeaubon — geef hem gerust door. 🎁
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="border:2px dashed ${KLEUR.accent};border-radius:14px;background:${KLEUR.creme};">
      <tr><td align="center" style="padding:22px 18px;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${KLEUR.grijs};">Cadeaubon</div>
        <div style="font-size:40px;font-weight:bold;color:${KLEUR.accent};padding:6px 0 2px;">${euro(amount)}</div>
        <div style="font-size:12px;color:${KLEUR.grijs};padding-bottom:14px;">voor een workshop naar keuze</div>
        <div style="background:${KLEUR.papier};border-radius:10px;padding:12px 16px;display:inline-block;">
          <span style="font-family:'Courier New',monospace;font-size:22px;font-weight:bold;letter-spacing:2px;color:${KLEUR.donker};">${htmlEscape(code)}</span>
        </div>
        <div style="font-size:12px;color:${KLEUR.grijs};padding-top:12px;">Geldig tot ${htmlEscape(expiresLabel)}</div>
      </td></tr>
    </table>

    <p style="margin:22px 0 6px;font-size:15px;line-height:1.6;">
      <strong>Hoe gebruik je hem?</strong><br>
      Geef de code door bij het boeken — online in het laatste scherm, of gewoon
      telefonisch. Het bedrag wordt dan van de prijs afgetrokken. Blijft er iets
      over, dan blijft dat op de bon staan voor een volgende keer.
    </p>
    <p style="margin:18px 0 0;font-size:15px;">Tot binnenkort! 🎨</p>`;
  return htmlOmslag({ titel: "Je cadeaubon", inhoud });
}

/**
 * Verjaardagsmail, een maand vooraf, mét een eenmalige kortingsbon.
 */
function htmlVerjaardag({ customerName, code, amount, expiresLabel }) {
  const inhoud = `
    <p style="margin:0 0 4px;font-size:15px;">Hallo ${htmlEscape(customerName)},</p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">
      Volgende maand ben je jarig! 🎈 Zoek je nog een plan: bij ons gooi, spat en
      schilder je een uur lang op muziek, en ga je naar huis met een doek dat je
      zelf gemaakt hebt. Leuk met vrienden, met familie of met de kinderen.
    </p>

    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="border:2px dashed ${KLEUR.accent};border-radius:14px;background:${KLEUR.creme};">
      <tr><td align="center" style="padding:20px 18px;">
        <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:${KLEUR.grijs};">Ons verjaardagscadeau</div>
        <div style="font-size:38px;font-weight:bold;color:${KLEUR.accent};padding:4px 0 2px;">${euro(amount)}</div>
        <div style="font-size:12px;color:${KLEUR.grijs};padding-bottom:12px;">korting op je volgende workshop</div>
        <div style="background:${KLEUR.papier};border-radius:10px;padding:12px 16px;display:inline-block;">
          <span style="font-family:'Courier New',monospace;font-size:22px;font-weight:bold;letter-spacing:2px;color:${KLEUR.donker};">${htmlEscape(code)}</span>
        </div>
        <div style="font-size:12px;color:${KLEUR.grijs};padding-top:12px;">Geldig tot ${htmlEscape(expiresLabel)} · één keer te gebruiken</div>
      </td></tr>
    </table>

    <p style="margin:20px 0 6px;font-size:15px;line-height:1.6;">
      Vul de code in bij het boeken, of vermeld hem even als je belt.
    </p>
    <p style="margin:16px 0 0;font-size:15px;">Alvast een fijne verjaardag! 🎨</p>`;
  const voettekst =
    `Je kreeg deze mail omdat je bij een boeking aangaf nieuws en promoties te willen ontvangen.<br>` +
    `Liever niet meer? Antwoord op deze mail en we zetten het uit.`;
  return htmlOmslag({ titel: "Bijna jarig", inhoud, voettekst });
}

/**
 * Cadeaubon-mail naar de koper (HTML + tekstversie).
 */
async function sendGiftCardCode({ purchaserName, purchaserEmail, code, amount, expiresAtISO }) {
  const expiresLabel = formatDateLabel(expiresAtISO);
  const text =
    `Hallo ${purchaserName},\n\n` +
    `Bedankt voor je aankoop! Hier is je cadeaubon voor Art Attack Room:\n\n` +
    `Code: ${code}\n` +
    `Waarde: ${euro(amount)}\n` +
    `Geldig tot: ${expiresLabel}\n\n` +
    `Deze code is te gebruiken voor al onze workshops — geef hem gewoon door ` +
    `bij het boeken (online of telefonisch).\n\n` +
    `Tot binnenkort!\nArt Attack Room`;

  await sendMail({
    to: purchaserEmail,
    subject: "Je cadeaubon voor Art Attack Room",
    text,
    html: htmlCadeaubon({ purchaserName, code, amount, expiresLabel })
  });
  await sendMail({
    to: NOTIFY_EMAIL,
    subject: `Nieuwe cadeaubon verkocht: ${code} (${euro(amount)})`,
    text: `Cadeaubon ${code} verkocht aan ${purchaserName} (${purchaserEmail}) voor ${euro(amount)}.`
  });
}

/**
 * Verjaardagsmail met eenmalige kortingsbon. Gaat enkel naar de klant — geen
 * interne kopie, anders staat de mailbox van het team elke dag vol.
 */
async function sendBirthdayMail({ customerName, customerEmail, code, amount, expiresAtISO }) {
  const expiresLabel = formatDateLabel(expiresAtISO);
  const text =
    `Hallo ${customerName},\n\n` +
    `Volgende maand ben je jarig! Zoek je nog een plan: bij ons gooi, spat en ` +
    `schilder je een uur lang op muziek, en ga je naar huis met een doek dat je ` +
    `zelf gemaakt hebt.\n\n` +
    `Ons verjaardagscadeau: ${euro(amount)} korting op je volgende workshop.\n` +
    `Code: ${code}\n` +
    `Geldig tot: ${expiresLabel} (één keer te gebruiken)\n\n` +
    `Vul de code in bij het boeken, of vermeld hem even als je belt.\n\n` +
    `Alvast een fijne verjaardag!\nArt Attack Room`;

  await sendMail({
    to: customerEmail,
    subject: "Bijna jarig — een cadeautje van ons 🎈",
    text,
    html: htmlVerjaardag({ customerName, code, amount, expiresLabel })
  });
}

/**
 * Herinnering, standaard 3 dagen voor de workshop. Enkel naar de klant.
 *
 * PRAKTISCHE_INFO hierboven is voorlopig leeg: Robin vult die tekst later aan
 * (aug 2026). Zolang die leeg is, staat er gewoon niets in de plaats — beter
 * geen praktische info dan verzonnen praktische info.
 */
async function sendReminderMail({ customerName, customerEmail, serviceName, dateISO, start, partySize }) {
  const dateLabel = formatDateLabel(dateISO);
  const personsLabel = partySize === 1 ? "1 persoon" : `${partySize} personen`;
  const text =
    `Hallo ${customerName},\n\n` +
    `Een kleine herinnering: ${dateLabel} om ${start} verwachten we je voor ` +
    `${serviceName}, met ${personsLabel}.\n\n` +
    (PRAKTISCHE_INFO ? `${PRAKTISCHE_INFO}\n\n` : "") +
    `Kan je er toch niet bij zijn? Laat het ons even weten, dan zoeken we samen ` +
    `een ander moment.\n\n` +
    `Tot dan!\nArt Attack Room`;

  const inhoud = `
    <p style="margin:0 0 4px;font-size:15px;">Hallo ${htmlEscape(customerName)},</p>
    <p style="margin:0 0 18px;font-size:15px;line-height:1.6;">Een kleine herinnering — we zien je binnenkort!</p>
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0"
           style="border-left:4px solid ${KLEUR.accent};background:${KLEUR.creme};border-radius:10px;">
      <tr><td style="padding:16px 18px;font-size:16px;line-height:1.7;">
        <strong>${htmlEscape(serviceName)}</strong><br>
        ${htmlEscape(dateLabel)} om ${htmlEscape(start)}<br>
        ${htmlEscape(personsLabel)}
      </td></tr>
    </table>
    ${PRAKTISCHE_INFO ? `<p style="margin:18px 0 0;font-size:15px;line-height:1.6;">${htmlEscape(PRAKTISCHE_INFO).replace(/\n/g, "<br>")}</p>` : ""}
    <p style="margin:18px 0 0;font-size:15px;line-height:1.6;">
      Kan je er toch niet bij zijn? Laat het ons even weten, dan zoeken we samen een ander moment.
    </p>
    <p style="margin:16px 0 0;font-size:15px;">Tot dan! 🎨</p>`;

  await sendMail({
    to: customerEmail,
    subject: `Binnenkort: jouw ${serviceName}`,
    text,
    html: htmlOmslag({ titel: "Herinnering", inhoud })
  });
}

// ---------------------------------------------------------------------------
// Contactformulier van de website (/contact)
// ---------------------------------------------------------------------------
// Elk bericht gaat als mail naar CONTACT_EMAIL (standaard artattackroom@gmail.com,
// Robin, nov 2026), met het adres van de afzender als "Beantwoorden", zodat een
// gewone antwoordmail meteen bij de klant aankomt. Bewust een eigen variabele en
// niet NOTIFY_EMAIL: boekingsmeldingen en klantvragen kunnen naar een ander adres.
const CONTACT_EMAIL = (process.env.CONTACT_EMAIL || "artattackroom@gmail.com").trim();

// Leesbare namen voor de bron-gegevens onderaan de mail.
const BRON_LABEL = {
  googleAds: "Google Ads-klik", utm_source: "Bron (utm_source)", utm_medium: "Medium (utm_medium)",
  utm_campaign: "Campagne (utm_campaign)", utm_term: "Zoekwoord (utm_term)", utm_content: "Advertentie (utm_content)",
  landing: "Binnengekomen op", verwijzer: "Doorverwezen door",
};

// `invoer` is wat controleerContact() teruggeeft: { soort, bericht, bron }.
async function sendContactMessage({ soort = "algemeen", bericht: b, bron = {} }) {
  const { SOORTEN } = require("./contact");
  const def = SOORTEN[soort] || SOORTEN.algemeen;

  const regels = def.velden
    .filter(v => v.naam !== "bericht")
    .map(v => [v.label.replace(/\s*\(optioneel\)$/, ""), v.type === "checkbox" ? (b[v.naam] ? "ja" : "") : b[v.naam]])
    .filter(([, w]) => w);
  const bronRegels = Object.entries(BRON_LABEL)
    .filter(([k]) => bron[k])
    .map(([k, label]) => [label, k === "googleAds" ? "ja" : bron[k]]);
  const bronTekst = bronRegels.length ? bronRegels : [["Bron", "rechtstreeks of onbekend (geen campagnegegevens in de link)"]];

  const tabel = rijen =>
    `<table role="presentation" cellpadding="0" cellspacing="0" style="width:100%;font-size:15px;line-height:1.5">` +
    rijen.map(([k, w]) =>
      `<tr><td style="padding:4px 12px 4px 0;color:${KLEUR.grijs};white-space:nowrap;vertical-align:top">${htmlEscape(k)}</td>` +
      `<td style="padding:4px 0">${htmlEscape(w)}</td></tr>`).join("") +
    `</table>`;
  const kopje = t => `<p style="margin:20px 0 6px;color:${KLEUR.grijs};font-size:13px;text-transform:uppercase;letter-spacing:.08em">${t}</p>`;

  const text =
    `${def.mailLabel}\n\n` +
    regels.map(([k, w]) => `${k}: ${w}`).join("\n") +
    (b.bericht ? `\n\nBericht:\n${b.bericht}` : "") +
    `\n\nWaar kwam deze aanvraag vandaan?\n` + bronTekst.map(([k, w]) => `${k}: ${w}`).join("\n") +
    `\n\n— Verstuurd via ${def.pad} op de website. Beantwoord deze mail om ${b.naam} rechtstreeks te antwoorden.`;

  const html = htmlOmslag({
    titel: `${def.mailLabel} van ${b.naam}`, // htmlOmslag escapet de titel zelf
    inhoud:
      `<p style="margin:0 0 14px;font-size:20px;font-weight:bold">${htmlEscape(def.mailLabel)}</p>` +
      tabel(regels) +
      (b.bericht ? kopje("Bericht") + `<p style="margin:0;white-space:pre-wrap;font-size:15px;line-height:1.6">${htmlEscape(b.bericht)}</p>` : "") +
      kopje("Waar kwam deze aanvraag vandaan?") + tabel(bronTekst),
    voettekst: `Verstuurd via ${htmlEscape(def.pad)} op de website. Beantwoord deze mail om ${htmlEscape(b.naam)} rechtstreeks te antwoorden.`
  });

  const extra = b.bedrijf ? ` (${b.bedrijf})` : b.onderwerp && b.onderwerp !== "Andere vraag" ? ` — ${b.onderwerp}` : "";
  const aantal = b.personen ? `, ${b.personen} pers.` : "";
  return sendMail({
    to: CONTACT_EMAIL,
    subject: `${def.mailLabel}: ${b.naam}${extra}${aantal}`,
    text,
    html,
    replyTo: `${b.naam.replace(/[<>"\r\n]/g, "")} <${b.email}>`
  });
}

// Korte interne melding aan het team (NOTIFY_EMAIL), bv. wanneer er iets
// manueel opgevolgd moet worden. Enkel tekst.
async function sendTeamMelding({ onderwerp, tekst }) {
  await sendMail({ to: NOTIFY_EMAIL, subject: onderwerp, text: tekst });
}

module.exports = { sendTeamMelding, sendBookingConfirmation, sendGiftCardCode, sendBirthdayMail, sendReminderMail, sendContactMessage, isConfigured };

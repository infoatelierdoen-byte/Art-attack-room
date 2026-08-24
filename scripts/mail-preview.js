// Schrijft de HTML-mails naar één bestand, zodat je ze in de browser kan
// bekijken zonder ze te versturen.
//
//   node scripts/mail-preview.js /pad/naar/voorbeeld.html
process.env.TZ = "Europe/Brussels";
const fs = require("fs");
const path = require("path");
const PROJECT = path.join(__dirname, "..");
const UIT = process.argv[2] || "/tmp/mails.html";

const nodemailer = require("nodemailer");
const gevangen = [];
nodemailer.createTransport = () => ({
  sendMail: async ({ to, subject, html, text }) => {
    if (html) gevangen.push({ to, subject, html });
    return { messageId: "voorbeeld" };
  }
});
process.env.GMAIL_USER = "info.atelierdoen@gmail.com";
process.env.GMAIL_APP_PASSWORD = "voorbeeld";

const email = require(path.join(PROJECT, "lib/email.js"));

(async () => {
  await email.sendBookingConfirmation({
    customerName: "Sofie Van den Berghe", customerEmail: "sofie@voorbeeld.be",
    serviceName: "Action Painting", dateISO: "2026-09-05", start: "14:00",
    partySize: 6, amount: 312, note: "verjaardag van mijn dochter, we brengen taart mee"
  });
  await email.sendGiftCardCode({
    purchaserName: "Kevin De Smet", purchaserEmail: "kevin@voorbeeld.be",
    code: "AAR-7KDQ2M4XPT", amount: 120, expiresAtISO: "2027-08-20"
  });
  await email.sendBirthdayMail({
    customerName: "Amina El Karoui", customerEmail: "amina@voorbeeld.be",
    code: "AAR-VJ4RDG9TQM", amount: 20, expiresAtISO: "2026-12-31"
  });
  await email.sendReminderMail({
    customerName: "Jonas Verlinden", customerEmail: "jonas@voorbeeld.be",
    serviceName: "Action Painting", dateISO: "2026-09-05", start: "16:30", partySize: 4
  });

  const blokken = gevangen.map(m => `
    <div style="max-width:640px;margin:0 auto 34px;font-family:system-ui,sans-serif;">
      <div style="padding:10px 14px;background:#2A1B14;color:#fff;border-radius:10px 10px 0 0;font-size:13px;">
        <strong>Onderwerp:</strong> ${m.subject}
      </div>
      <iframe srcdoc="${m.html.replace(/"/g, "&quot;")}" style="width:100%;height:660px;border:1px solid #ddd;border-top:none;border-radius:0 0 10px 10px;background:#fff;"></iframe>
    </div>`).join("");

  fs.writeFileSync(UIT, `<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8">
<title>Mails — voorbeeld</title></head>
<body style="margin:0;padding:28px 12px;background:#EFEAE4;">
<h1 style="font-family:system-ui,sans-serif;text-align:center;font-size:20px;color:#2A1B14;">
  Hoe de mails eruitzien</h1>
${blokken}
</body></html>`, "utf8");
  console.log(`${gevangen.length} mails weggeschreven naar ${UIT}`);
})();

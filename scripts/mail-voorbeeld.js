// Toont exact wat de bevestigingsmails bevatten, zonder ze te versturen.
//
//   node scripts/mail-voorbeeld.js            enkel tonen (niets verstuurd)
//   node scripts/mail-voorbeeld.js --echt     stuurt ze wél, naar GMAIL_USER
//
// De teksten komen uit lib/email.js zelf — dit script verzint niets, het
// onderschept enkel de verzending. Zo weet je zeker dat wat je hier leest ook
// is wat de klant krijgt.
process.env.TZ = "Europe/Brussels";
const fs = require("fs");
const path = require("path");

const PROJECT = path.join(__dirname, "..");
for (const regel of fs.readFileSync(path.join(PROJECT, ".env.local"), "utf8").split("\n")) {
  const m = regel.match(/^([A-Z_]+)=(.*)$/);
  if (m) process.env[m[1]] = m[2].trim();
}

const echt = process.argv.includes("--echt");
const nodemailer = require("nodemailer");

if (!echt) {
  nodemailer.createTransport = () => ({
    sendMail: async ({ from, to, subject, text }) => {
      console.log("\n" + "=".repeat(72));
      console.log(`VAN     : ${from}`);
      console.log(`AAN     : ${to}`);
      console.log(`ONDERWERP: ${subject}`);
      console.log("-".repeat(72));
      console.log(text);
      console.log("=".repeat(72));
      return { messageId: "voorbeeld" };
    }
  });
}

const email = require(path.join(PROJECT, "lib/email.js"));

(async () => {
  console.log(echt ? ">>> ECHT VERSTUREN via Gmail <<<" : ">>> enkel tonen, er wordt niets verstuurd <<<");

  await email.sendBookingConfirmation({
    customerName: "Sofie Van den Berghe",
    customerEmail: echt ? process.env.GMAIL_USER : "sofie.vdb@telenet.be",
    serviceName: "Action Painting",
    dateISO: "2026-09-05",
    start: "14:00",
    partySize: 6,
    amount: 312,
    note: "verjaardag van mijn dochter, we brengen taart mee"
  });

  await email.sendGiftCardCode({
    purchaserName: "Kevin De Smet",
    purchaserEmail: echt ? process.env.GMAIL_USER : "kevin.desmet@gmail.com",
    code: "AAR-7KDQ2M4XPT",
    amount: 120,
    expiresAtISO: "2027-08-20"
  });
})().catch(e => { console.log("FOUT:", e.message); process.exitCode = 1; });

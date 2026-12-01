const store = require("../../../lib/store-sql");
const { requireStaff } = require("../../../lib/auth");

// POST /api/admin/daily-mails
//
// De dagelijkse mailtaak: herinneringen voor de workshops van over 3 dagen, en
// verjaardagsmails voor wie over een maand jarig is (mét kortingsbon van €20).
//
// Draait via Vercel Cron (zie vercel.json). Net als bij de wekelijkse
// omzetfactuur wordt een cron-aanroep herkend aan de
// "Authorization: Bearer <CRON_SECRET>"-header; zonder CRON_SECRET valt dit
// terug op een gewone ingelogde staff-sessie, zodat dit endpoint nooit
// volledig openstaat.
//
// Handmatig uitproberen kan met ?droog=1: dan wordt enkel geteld wie er
// vandaag een mail zou krijgen, zonder iets te versturen of te markeren.
export default async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return res.status(405).json({ error: "Method not allowed" });
  }

  const cronSecret = process.env.CRON_SECRET;
  const authorizedByCron = cronSecret && req.headers.authorization === `Bearer ${cronSecret}`;
  if (!authorizedByCron) {
    const session = requireStaff(req, res);
    if (!session) return;
    if (session.role !== "admin") return res.status(403).json({ error: "Enkel toegankelijk voor Admin." });
  }

  try {
    // Vangnet: onbetaalde online boekingen die nog plaatsen vasthouden.
    const vrijgegeven = await store.ruimOnbetaaldOp({ forceer: true });
    const dagenVooraf = Math.min(Math.max(parseInt(req.query.dagen, 10) || 3, 0), 60);
    const [herinneringen, verjaardagen] = [
      await store.sendDueReminders({ dagenVooraf }),
      await store.sendDueBirthdayMails({})
    ];
    res.status(200).json({ herinneringen, verjaardagen, vrijgegeven });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
}

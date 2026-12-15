process.env.TZ = "Europe/Brussels";

const path = require("path");
const fs = require("fs");
const EmbeddedPostgres = require("embedded-postgres").default || require("embedded-postgres");

const PROJECT = __dirname;
const DATA_DIR = "/tmp/embedded-pg-data-giftcard";

function log(label, ok, extra) {
  console.log(`${ok ? "PASS" : "FAIL"} — ${label}${extra ? " :: " + extra : ""}`);
  if (!ok) process.exitCode = 1;
}

async function main() {
  if (fs.existsSync(DATA_DIR)) fs.rmSync(DATA_DIR, { recursive: true, force: true });

  const pg = new EmbeddedPostgres({
    databaseDir: DATA_DIR,
    user: "postgres",
    password: "postgres",
    port: 54329,
    persistent: false
  });

  await pg.initialise();
  await pg.start();
  await pg.createDatabase("booking_test");

  process.env.DATABASE_URL = `postgres://postgres:postgres@localhost:54329/booking_test`;

  try {
    const { Pool } = require("pg");
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });

    const schemaSql = fs.readFileSync(path.join(PROJECT, "db/schema.sql"), "utf8");
    await pool.query(schemaSql);
    console.log("Schema loaded OK.");

    const seedSql = fs.readFileSync(path.join(PROJECT, "db/seed.sql"), "utf8");
    await pool.query(seedSql);
    console.log("Seed loaded OK.");

    const importSql = fs.readFileSync(path.join(PROJECT, "db/import-gift-cards.sql"), "utf8");
    await pool.query(importSql);
    const { rows: countRows } = await pool.query("SELECT COUNT(*)::int AS cnt FROM gift_cards");
    log("Import script inserts gift cards", countRows[0].cnt > 300, `count=${countRows[0].cnt}`);

    // Fresh pg module cache so lib/db.js picks up DATABASE_URL set above.
    delete require.cache[require.resolve(path.join(PROJECT, "lib/db.js"))];
    delete require.cache[require.resolve(path.join(PROJECT, "lib/store-sql.js"))];
    const store = require(path.join(PROJECT, "lib/store-sql.js"));

    // Sanity: Fluid Art price is 60 now.
    const services = await store.getServices();
    const fluid = services.find(s => s.code === "fluid_art");
    log("Fluid Art price is 60/person", fluid && fluid.pricePerPerson === 60, JSON.stringify(fluid));

    // --- Test 1: manual gift card, fully covers a booking (immediate paid, no Mollie) ---
    // €150 op de bon: Action Painting 2p (€120) volledig dekken, dan blijft
    // €30 over voor een gedeeltelijke dekking van de Fluid Art-boeking verderop.
    const card1 = await store.createManualGiftCard({
      amount: 150, purchaserName: "Test Koper", purchaserEmail: "koper@test.be", note: "test"
    });
    log("createManualGiftCard returns active card w/ code", card1.status === "active" && /^AAR-/.test(card1.code), card1.code);

    // Find a bookable Action Painting slot in the near future.
    const today = new Date();
    let bookingDateISO = null, bookingSlot = null;
    for (let i = 1; i <= 21 && !bookingSlot; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const avail = await store.getAvailability("action_painting", iso, 2);
      const bookable = avail.find(s => s.bookable);
      if (bookable) { bookingDateISO = iso; bookingSlot = bookable.start; }
    }
    log("Found a bookable Action Painting slot", !!bookingSlot, `${bookingDateISO} ${bookingSlot}`);

    const { booking: b1, payment: p1 } = await store.createBooking({
      serviceCode: "action_painting", dateISO: bookingDateISO, start: bookingSlot, partySize: 2,
      customer: { name: "Klant Een", email: "klant1@test.be", phone: "0470000001", birthDate: "1990-01-01" },
      note: "", termsAccepted: true, marketingOptIn: false,
      giftCardCode: card1.code
    });
    log("Booking fully covered by gift card => amountDue 0", b1.amountDue === 0, `amountDue=${b1.amountDue}`);
    log("Payment marked coveredByGiftCard, no checkout needed", p1.coveredByGiftCard === true && p1.checkoutUrl === null);

    const { rows: cardAfter1 } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [card1.id]);
    log("Gift card balance deducted immediately (150 -> 30)", Number(cardAfter1[0].remaining_amount) === 30, cardAfter1[0].remaining_amount);
    log("Gift card still active (not depleted)", cardAfter1[0].status === "active");

    const { rows: bookingRow1 } = await pool.query("SELECT * FROM bookings WHERE id = $1", [b1.id]);
    log("Booking payment_status is paid", bookingRow1[0].payment_status === "paid");
    log("Booking gift_card_redeemed_at is set", !!bookingRow1[0].gift_card_redeemed_at);

    const { rows: redemptions1 } = await pool.query("SELECT * FROM discount_redemptions WHERE booking_id = $1", [b1.id]);
    log("discount_redemptions row created (gift_voucher, €120)", redemptions1.length === 1 && redemptions1[0].type === "gift_voucher" && Number(redemptions1[0].amount) === 120, JSON.stringify(redemptions1[0]));

    // --- Test 2: partial coverage, deferred redemption via markBookingPaid ---
    let bookingDateISO2 = null, bookingSlot2 = null;
    for (let i = 1; i <= 21 && !bookingSlot2; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      if (iso === bookingDateISO) continue;
      const avail = await store.getAvailability("fluid_art", iso, 2);
      const bookable = avail.find(s => s.bookable);
      if (bookable) { bookingDateISO2 = iso; bookingSlot2 = bookable.start; }
    }
    log("Found a bookable Fluid Art slot", !!bookingSlot2, `${bookingDateISO2} ${bookingSlot2}`);

    // Fluid Art @ 60/person x 2 = 120. Card1 has 40 left -> partial coverage, 80 due via Mollie.
    const { booking: b2, payment: p2 } = await store.createBooking({
      serviceCode: "fluid_art", dateISO: bookingDateISO2, start: bookingSlot2, partySize: 2,
      customer: { name: "Klant Twee", email: "klant2@test.be", phone: "0470000002", birthDate: "1990-01-01" },
      note: "", termsAccepted: true, marketingOptIn: false,
      giftCardCode: card1.code
    });
    log("Partial coverage: amountDue = 90 (120 - 30 remaining)", b2.amountDue === 90, `amountDue=${b2.amountDue}`);
    log("Mollie payment created (mock) for remainder", !!p2.id && !!p2.checkoutUrl);

    const { rows: cardAfter2 } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [card1.id]);
    // GEWIJZIGD GEDRAG (veiligheidscheck 19-08-2026): het saldo gaat er nu
    // METEEN af, niet pas bij betaling. Zolang het pas bij de betaling gebeurde,
    // kon dezelfde bon onbeperkt hergebruikt worden door eerst meerdere
    // boekingen aan te maken en pas daarna te betalen. Zie de regressietest
    // "double-spend" verderop.
    log("Gift card meteen afgeboekt bij het boeken (30 -> 0)", Number(cardAfter2[0].remaining_amount) === 0, cardAfter2[0].remaining_amount);
    log("Gift card status meteen 'depleted'", cardAfter2[0].status === "depleted", cardAfter2[0].status);

    const { rows: bookingRow2 } = await pool.query("SELECT * FROM bookings WHERE id = $1", [b2.id]);
    log("Booking2 payment_status still pending", bookingRow2[0].payment_status === "pending");
    log("Booking2 has gift_card_amount stored", Number(bookingRow2[0].gift_card_amount) === 30);
    log("Booking2 gift_card_redeemed_at meteen gezet", !!bookingRow2[0].gift_card_redeemed_at);

    // Now confirm payment (as the Mollie webhook would).
    await store.markBookingPaid(b2.id);

    const { rows: cardAfter3 } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [card1.id]);
    log("Saldo blijft 0 na markBookingPaid (geen dubbele afboeking)", Number(cardAfter3[0].remaining_amount) === 0, cardAfter3[0].remaining_amount);
    log("Gift card status flipped to depleted", cardAfter3[0].status === "depleted", cardAfter3[0].status);

    // Idempotency: calling markBookingPaid again must not double-deduct.
    await store.markBookingPaid(b2.id);
    const { rows: cardAfter4 } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [card1.id]);
    log("Idempotent: repeated markBookingPaid does not go negative", Number(cardAfter4[0].remaining_amount) === 0);
    const { rows: redemptions2 } = await pool.query("SELECT * FROM discount_redemptions WHERE booking_id = $1", [b2.id]);
    log("Idempotent: exactly one redemption row for booking2", redemptions2.length === 1, redemptions2.length);

    // Nieuwe, nog volledig vrije dag/slot voor de resterende validatietests
    // (los van bookingDateISO/bookingDateISO2, die al bezet zijn).
    let bookingDateISO3 = null, bookingSlot3 = null;
    for (let i = 1; i <= 28 && !bookingSlot3; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      if (iso === bookingDateISO || iso === bookingDateISO2) continue;
      const avail = await store.getAvailability("fluid_art", iso, 1);
      const bookable = avail.find(s => s.bookable);
      if (bookable) { bookingDateISO3 = iso; bookingSlot3 = bookable.start; }
    }
    log("Found a third, fresh bookable slot for validation tests", !!bookingSlot3, `${bookingDateISO3} ${bookingSlot3}`);

    // --- Test 3: depleted card can no longer be used ---
    let threw = false;
    try {
      await store.createManualBooking({
        serviceCode: "fluid_art", dateISO: bookingDateISO3, start: bookingSlot3,
        partySize: 1, customer: { name: "X", email: "x@test.be" }, giftCardCode: card1.code
      });
    } catch (err) {
      // Een opgebruikte kaart heeft status 'depleted' (niet 'active'), dus
      // de status-check in validateGiftCard() vuurt vóór de saldo-check --
      // beide foutmeldingen zijn hier een geldige afwijzing.
      threw = /saldo|actief/.test(err.message);
    }
    log("Depleted card rejected on reuse", threw);

    // --- Test 4: disabled card rejected ---
    const card2 = await store.createManualGiftCard({ amount: 30 });
    await store.setGiftCardStatus(card2.id, "disabled");
    let threw2 = false;
    try {
      await store.createManualBooking({
        serviceCode: "fluid_art", dateISO: bookingDateISO3, start: bookingSlot3,
        partySize: 1, customer: { name: "Y", email: "y@test.be" }, giftCardCode: card2.code
      });
    } catch (err) {
      threw2 = /actief/.test(err.message);
    }
    log("Disabled card rejected", threw2);

    // Re-enable and confirm it works again.
    const reactivated = await store.setGiftCardStatus(card2.id, "active");
    log("Card can be reactivated", reactivated.status === "active");

    // --- Test 5: unknown code rejected ---
    let threw3 = false;
    try {
      await store.createManualBooking({
        serviceCode: "fluid_art", dateISO: bookingDateISO3, start: bookingSlot3,
        partySize: 1, customer: { name: "Z", email: "z@test.be" }, giftCardCode: "AAR-NOPE0000"
      });
    } catch (err) {
      threw3 = /niet gekend/.test(err.message);
    }
    log("Unknown gift card code rejected", threw3);

    // --- Test 6: search ---
    const searchByCode = await store.searchGiftCards(card1.code);
    log("Search by exact code finds card1", searchByCode.some(c => c.id === card1.id));
    const searchByName = await store.searchGiftCards("Test Koper");
    log("Search by purchaser name finds card1", searchByName.some(c => c.id === card1.id));
    const searchImported = await store.searchGiftCards("");
    log("Search with empty query returns recent list (<=100)", searchImported.length <= 100 && searchImported.length > 0, searchImported.length);

    // --- Test 7: online purchase flow (mock Mollie) + webhook fulfillment ---
    const { payment: purchasePayment } = await store.createGiftCardPurchase({
      amount: 45, purchaser: { name: "Online Koper", email: "online@test.be", note: "voor Marie" }
    });
    log("Gift card purchase creates a mock Mollie payment", !!purchasePayment.id && !!purchasePayment.checkoutUrl);

    const mollie = require(path.join(PROJECT, "lib/mollie.js"));
    const purchaseStatus = await mollie.getPaymentStatus(purchasePayment.id);
    const fulfilled = await store.fulfillGiftCardPurchase({
      amount: purchaseStatus.metadata.amount,
      purchaserName: purchaseStatus.metadata.purchaserName,
      purchaserEmail: purchaseStatus.metadata.purchaserEmail,
      recipientNote: purchaseStatus.metadata.recipientNote,
      molliePaymentId: purchaseStatus.id
    });
    log("Fulfilled purchase creates a new active gift card", fulfilled.status === "active" && Number(fulfilled.initial_amount) === 45, fulfilled.code);

    // Idempotency: fulfilling twice must not create a duplicate card.
    const fulfilledAgain = await store.fulfillGiftCardPurchase({
      amount: purchaseStatus.metadata.amount,
      purchaserName: purchaseStatus.metadata.purchaserName,
      purchaserEmail: purchaseStatus.metadata.purchaserEmail,
      recipientNote: purchaseStatus.metadata.recipientNote,
      molliePaymentId: purchaseStatus.id
    });
    log("Idempotent: repeated webhook does not duplicate the card", fulfilledAgain.id === fulfilled.id);
    const { rows: dupCheck } = await pool.query("SELECT COUNT(*)::int AS cnt FROM gift_cards WHERE mollie_payment_id = $1", [purchaseStatus.id]);
    log("Exactly one gift_cards row per mollie_payment_id", dupCheck[0].cnt === 1, dupCheck[0].cnt);

    // --- Test 8: expiry default is ~1 year out ---
    const created = new Date(fulfilled.created_at);
    const expires = new Date(fulfilled.expires_at);
    const days = Math.round((expires - created) / 86400000);
    log("New gift card expires ~1 year later", days >= 360 && days <= 370, `days=${days}`);

    // ================================================================
    // Test 9-13: regressietests bij de veiligheidscheck van 19-08-2026.
    // Elk van deze tests faalt op de code van vóór die fix.
    // ================================================================

    // --- Test 9: double-spend. DE kernbevinding.
    // Vroeger werd een bon pas bij BETALING afgeboekt. Wie dus eerst meerdere
    // boekingen aanmaakte en pas daarna betaalde, kreeg elke keer opnieuw de
    // volle korting. Hier: een bon van 60 tegen Fluid Art à 60pp x 1 = 60,
    // drie keer na elkaar geboekt zonder ook maar iets te betalen.
    const dsCard = await store.createManualGiftCard({ amount: 60, purchaserName: "Double Spend", purchaserEmail: "ds@test.be" });
    const dsSlots = [];
    for (let i = 1; i <= 40 && dsSlots.length < 3; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const avail = await store.getAvailability("fluid_art", iso, 1);
      const free = avail.find(sl => sl.bookable);
      if (free) dsSlots.push({ iso, start: free.start });
    }

    let dsAccepted = 0;
    for (const slot of dsSlots) {
      try {
        await store.createBooking({
          serviceCode: "fluid_art", dateISO: slot.iso, start: slot.start, partySize: 1,
          customer: { name: "DS Klant", email: "ds.klant@test.be", phone: "0470000009", birthDate: "1990-01-01" },
          note: "", termsAccepted: true, marketingOptIn: false,
          giftCardCode: dsCard.code
        });
        dsAccepted++;
      } catch (err) {
        // verwacht vanaf de tweede poging: saldo is op
      }
    }
    const { rows: dsAfter } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [dsCard.id]);
    log("Double-spend geblokkeerd: slechts 1 van 3 onbetaalde boekingen aanvaard", dsAccepted === 1, `aanvaard=${dsAccepted}/${dsSlots.length}`);
    log("Double-spend: saldo exact 0, niet negatief", Number(dsAfter[0].remaining_amount) === 0, dsAfter[0].remaining_amount);
    const { rows: dsRedemptions } = await pool.query("SELECT * FROM discount_redemptions WHERE code = $1", [dsCard.code]);
    log("Double-spend: precies 1 verzilvering geregistreerd", dsRedemptions.length === 1, dsRedemptions.length);

    // --- Test 10: een vervallen bon wordt geweigerd.
    // expires_at werd wel gezet en getoond, maar nergens vergeleken met vandaag.
    const expCard = await store.createManualGiftCard({
      amount: 100, purchaserName: "Vervallen", purchaserEmail: "exp@test.be", expiresAtISO: "2020-01-01"
    });
    let expRejected = false;
    let expSlot = null;
    for (let i = 1; i <= 40 && !expSlot; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const avail = await store.getAvailability("fluid_art", iso, 1);
      const free = avail.find(sl => sl.bookable);
      if (free) expSlot = { iso, start: free.start };
    }
    try {
      await store.createBooking({
        serviceCode: "fluid_art", dateISO: expSlot.iso, start: expSlot.start, partySize: 1,
        customer: { name: "Exp Klant", email: "exp.klant@test.be", phone: "0470000010", birthDate: "1990-01-01" },
        note: "", termsAccepted: true, marketingOptIn: false,
        giftCardCode: expCard.code
      });
    } catch (err) {
      expRejected = /vervallen/i.test(err.message);
    }
    log("Vervallen cadeaubon (2020) geweigerd", expRejected);

    // --- Test 11: de kortingsvlag uit de request-body wordt genegeerd.
    // applyLoyaltyDiscount gaf ongecontroleerd 10% korting aan wie het veld
    // zelf meestuurde.
    let loySlot = null;
    for (let i = 1; i <= 40 && !loySlot; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const avail = await store.getAvailability("fluid_art", iso, 2);
      const free = avail.find(sl => sl.bookable);
      if (free) loySlot = { iso, start: free.start };
    }
    const { booking: loyBooking } = await store.createBooking({
      serviceCode: "fluid_art", dateISO: loySlot.iso, start: loySlot.start, partySize: 2,
      customer: { name: "Loy Klant", email: "loy@test.be", phone: "0470000011", birthDate: "1990-01-01" },
      note: "", termsAccepted: true, marketingOptIn: false,
      applyLoyaltyDiscount: true // <- de aanval
    });
    log("applyLoyaltyDiscount genegeerd: volle prijs 120, geen 108", loyBooking.amountDue === 120, `amountDue=${loyBooking.amountDue}`);

    // --- Test 12: annuleren zet het cadeaubonsaldo terug.
    // Nodig geworden doordat het saldo nu al bij het boeken afgaat.
    const canCard = await store.createManualGiftCard({ amount: 60, purchaserName: "Annulatie", purchaserEmail: "can@test.be" });
    let canSlot = null;
    for (let i = 1; i <= 40 && !canSlot; i++) {
      const d = new Date(today); d.setDate(d.getDate() + i);
      const iso = d.toISOString().slice(0, 10);
      const avail = await store.getAvailability("fluid_art", iso, 1);
      const free = avail.find(sl => sl.bookable);
      if (free) canSlot = { iso, start: free.start };
    }
    const { booking: canBooking } = await store.createBooking({
      serviceCode: "fluid_art", dateISO: canSlot.iso, start: canSlot.start, partySize: 1,
      customer: { name: "Can Klant", email: "can.klant@test.be", phone: "0470000012", birthDate: "1990-01-01" },
      note: "", termsAccepted: true, marketingOptIn: false,
      giftCardCode: canCard.code
    });
    const { rows: canMid } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [canCard.id]);
    log("Annulatie-scenario: saldo eerst afgeboekt (60 -> 0)", Number(canMid[0].remaining_amount) === 0, canMid[0].remaining_amount);
    await store.cancelBooking(canBooking.id, { reason: "test" });
    const { rows: canAfter } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [canCard.id]);
    log("Annulatie zet saldo terug (0 -> 60)", Number(canAfter[0].remaining_amount) === 60, canAfter[0].remaining_amount);
    log("Annulatie heractiveert de bon", canAfter[0].status === "active", canAfter[0].status);
    await store.cancelBooking(canBooking.id, { reason: "test" });
    const { rows: canTwice } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [canCard.id]);
    log("Tweede annulatie vult niet nogmaals aan (blijft 60)", Number(canTwice[0].remaining_amount) === 60, canTwice[0].remaining_amount);

    // --- Test 13: bedragplafond en codesterkte.
    let capRejected = false;
    try {
      await store.createManualGiftCard({ amount: 5000, purchaserName: "Te veel", purchaserEmail: "cap@test.be" });
    } catch (err) {
      capRejected = /maximum/i.test(err.message);
    }
    log("Handmatige bon boven €500 geweigerd", capRejected);
    log("Cadeauboncode is 10 tekens lang (was 8)", /^AAR-[ABCDEFGHJKLMNPQRSTUVWXYZ23456789]{10}$/.test(dsCard.code), dsCard.code);

    // ---- Factuur bij een gekochte cadeaubon (nov 2026) ----
    // Billit wordt hier vervangen door een stub: zo zien we precies wat er
    // naar Billit zou gaan, zonder echte facturen.
    {
      const billit = require(path.join(PROJECT, "lib/billit.js"));
      const echt = { isConfigured: billit.isConfigured, createSalesInvoice: billit.createSalesInvoice };
      const verstuurd = [];
      let laatFalen = false;
      billit.isConfigured = () => true;
      billit.createSalesInvoice = async (args) => {
        if (laatFalen) throw new Error("Billit tijdelijk onbereikbaar (test)");
        verstuurd.push(args);
        return { orderId: 900000 + verstuurd.length };
      };

      let geweigerd = false;
      try {
        await store.createGiftCardPurchase({
          amount: 50, purchaser: { name: "Bedrijf Zonder BTW", email: "a@b.be" },
          invoiceRequested: true, invoiceDetails: { vatNumber: "  " }
        });
      } catch (e) { geweigerd = /BTW-nummer/.test(e.message); }
      log("Cadeaubon met factuur zonder BTW-nummer wordt geweigerd", geweigerd);

      const { payment: fp } = await store.createGiftCardPurchase({
        amount: 80, purchaser: { name: "Jan Peeters", email: "jan@acme.be" },
        invoiceRequested: true, invoiceDetails: { vatNumber: "BE0123456789", companyName: "Acme NV" }
      });
      const fStatus = await mollie.getPaymentStatus(fp.id);
      const m = fStatus.metadata || {};
      log("Factuurgegevens reizen mee met de Mollie-betaling",
          m.invoiceRequested === true && m.invoiceVatNumber === "BE0123456789" && m.invoiceCompanyName === "Acme NV", JSON.stringify(m));

      const fCard = await store.fulfillGiftCardPurchase({
        amount: m.amount, purchaserName: m.purchaserName, purchaserEmail: m.purchaserEmail,
        recipientNote: m.recipientNote, molliePaymentId: fStatus.id,
        invoiceRequested: m.invoiceRequested, invoiceVatNumber: m.invoiceVatNumber, invoiceCompanyName: m.invoiceCompanyName
      });
      const { rows: fRow } = await pool.query("SELECT * FROM gift_cards WHERE id = $1", [fCard.id]);
      log("Factuur aangemaakt in Billit na betaling", verstuurd.length === 1, `${verstuurd.length} factuur/facturen`);
      const f = verstuurd[0] || {};
      log("Factuur: juist bedrag, bedrijf en BTW-nummer",
          f.amountIncl === 80 && f.invoiceVatNumber === "BE0123456789" && f.invoiceCompanyName === "Acme NV", JSON.stringify(f));
      log("Factuur: eigen ordernummer AAR-BON-…", /^AAR-BON-/.test(f.orderNumber || ""), f.orderNumber);
      log("Billit-ID bewaard bij de cadeaubon", fRow[0].billit_invoice_id === "900001" && fRow[0].invoice_requested === true, fRow[0].billit_invoice_id);

      await store.fulfillGiftCardPurchase({ amount: m.amount, purchaserName: m.purchaserName, purchaserEmail: m.purchaserEmail,
        molliePaymentId: fStatus.id, invoiceRequested: true, invoiceVatNumber: m.invoiceVatNumber });
      log("Herhaalde webhook maakt geen tweede factuur", verstuurd.length === 1, `${verstuurd.length}`);

      // Billit faalt bij de eerste poging: de bon bestaat wel, de factuur volgt bij de volgende webhook.
      const { payment: fp2 } = await store.createGiftCardPurchase({
        amount: 30, purchaser: { name: "Lien", email: "lien@firma.be" },
        invoiceRequested: true, invoiceDetails: { vatNumber: "BE0999999999" }
      });
      const s2 = await mollie.getPaymentStatus(fp2.id);
      const args2 = { amount: s2.metadata.amount, purchaserName: s2.metadata.purchaserName, purchaserEmail: s2.metadata.purchaserEmail,
        molliePaymentId: s2.id, invoiceRequested: true, invoiceVatNumber: s2.metadata.invoiceVatNumber };
      laatFalen = true;
      const c2 = await store.fulfillGiftCardPurchase(args2);
      const { rows: r2 } = await pool.query("SELECT billit_invoice_id FROM gift_cards WHERE id = $1", [c2.id]);
      log("Mislukte factuur houdt de cadeaubon niet tegen", !!c2.code && r2[0].billit_invoice_id === null);
      laatFalen = false;
      await store.fulfillGiftCardPurchase(args2);
      const { rows: r3 } = await pool.query("SELECT billit_invoice_id FROM gift_cards WHERE id = $1", [c2.id]);
      log("Volgende webhook maakt de ontbrekende factuur alsnog", !!r3[0].billit_invoice_id, r3[0].billit_invoice_id);

      const voor = verstuurd.length;
      const { payment: fp3 } = await store.createGiftCardPurchase({ amount: 25, purchaser: { name: "Zonder Factuur", email: "z@f.be" } });
      const s3 = await mollie.getPaymentStatus(fp3.id);
      await store.fulfillGiftCardPurchase({ amount: s3.metadata.amount, purchaserName: s3.metadata.purchaserName,
        purchaserEmail: s3.metadata.purchaserEmail, molliePaymentId: s3.id, invoiceRequested: s3.metadata.invoiceRequested === true });
      log("Zonder factuurvraag gaat er niets naar Billit", verstuurd.length === voor);

      billit.isConfigured = echt.isConfigured;
      billit.createSalesInvoice = echt.createSalesInvoice;
    }

    // Bij het afsluiten sluit embedded-postgres de server terwijl `pg` soms nog
    // een inactieve verbinding openhoudt. Die gooit dan een niet-afgevangen
    // 'error'-event ('terminating connection due to administrator command'),
    // waardoor het proces met exit-code 1 stopt hoewel alle tests geslaagd zijn —
    // en bij `npm test` de volgende suite door de && nooit meer draaide.
    pool.on("error", () => {});
    await pool.end();
    // lib/db.js houdt zijn eigen (singleton) pool bij — die moet ook netjes
    // sluiten vóór de embedded Postgres-server stopt, anders gooit de
    // achterliggende `pg`-Pool een onafgevangen 'error'-event zodra de
    // server de resterende verbindingen hard afsluit.
    const dbModule = require(path.join(PROJECT, "lib/db.js"));
    const internalPool = await dbModule.getPool();
    internalPool.on("error", () => {});
    await internalPool.end();
    await new Promise(r => setTimeout(r, 250)); // verbindingen echt laten sluiten
    console.log("\nAll gift card tests executed.");
  } finally {
    await pg.stop();
  }
}

main().catch(err => {
  console.error("FATAL:", err);
  process.exitCode = 1;
});

import { useEffect, useMemo, useState } from "react";

const MONTHS_NL = [
  "januari", "februari", "maart", "april", "mei", "juni",
  "juli", "augustus", "september", "oktober", "november", "december"
];
const WEEKDAYS_NL = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];
const WEEKDAYS_LANG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];

// Kleur per workshop in de agenda en de legende, uit de huisstijl (de
// verfdruppels van het flamingo-logo). Een nieuwe workshop die hier nog niet
// staat, krijgt automatisch een kleur uit RESERVEKLEUREN — voeg hem gerust
// toe zodra hij live gaat, zodat zijn kleur vast blijft.
const WORKSHOP_KLEUR = {
  action_painting: "#E05A6A", // koraal
  fluid_art: "#5FB6C6",       // turkoois
  blacklight_edition: "#B79BF5", // violet
  spin_art: "#F6D95F",        // geel
};
const RESERVEKLEUREN = ["#7B9DF0", "#E6BE8C", "#E9948F", "#CE9268"];

// Sfeerfoto per workshop, bovenaan de boekingsstap. Staat in public/images/.
const WORKSHOP_FOTO = {
  action_painting: {
    src: "/images/action-painting.jpg",
    alt: "Gezin in witte overalls voor hun schilderij in de Action Painting-ruimte",
  },
  fluid_art: {
    src: "/images/fluid-art.jpg",
    alt: "Deelneemster houdt een net gegoten roze fluid art-canvas omhoog",
  },
};

// Bewust GEEN toISOString() — dat rekent om naar UTC en verschuift de datum
// met een dag t.o.v. de lokale (Europe/Brussels) kalenderdatum.
function toISO(d) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

function fromISO(iso) {
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function dagLabel(date) {
  return `${WEEKDAYS_LANG[date.getDay()]} ${date.getDate()} ${MONTHS_NL[date.getMonth()]}`;
}

// Maandag-gebaseerde kalendergrid.
function buildMonthGrid(year, month) {
  const first = new Date(year, month, 1);
  const firstWeekday = (first.getDay() + 6) % 7; // 0=ma
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < firstWeekday; i++) cells.push(null);
  for (let day = 1; day <= daysInMonth; day++) cells.push(new Date(year, month, day));
  return cells;
}

export default function Widget() {
  const today = useMemo(() => new Date(), []);
  const vandaag = useMemo(() => new Date(today.getFullYear(), today.getMonth(), today.getDate()), [today]);
  const maxDate = useMemo(() => {
    const d = new Date(vandaag);
    d.setMonth(d.getMonth() + 3);
    return d;
  }, [vandaag]);

  const [services, setServices] = useState([]);
  const [viewYear, setViewYear] = useState(today.getFullYear());
  const [viewMonth, setViewMonth] = useState(today.getMonth());

  // De gezamenlijke agenda van de getoonde maand: { "2026-11-28": [{ service, start, vrij }] }
  const [agenda, setAgenda] = useState({});
  const [agendaServices, setAgendaServices] = useState([]);
  const [loadingAgenda, setLoadingAgenda] = useState(true);
  const [selectedDateISO, setSelectedDateISO] = useState(null);

  // Gekozen tijdstip: { service, dateISO, start }. Zolang dit leeg is, zie je
  // de agenda; daarna de boekingsstap voor dat ene tijdstip.
  const [gekozen, setGekozen] = useState(null);
  const [partySize, setPartySize] = useState(2);
  // Past de gekozen groepsgrootte nog op dit tijdstip? null = nog aan het controleren.
  const [pastNog, setPastNog] = useState(true);

  const [form, setForm] = useState({
    name: "", email: "", phone: "", birthDate: "", note: "",
    termsAccepted: false, marketingOptIn: true,
    invoiceRequested: false, vatNumber: "", companyName: "",
    giftCardCode: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/services").then(r => r.json()).then(d => setServices(d.services || []));
  }, []);

  // Agenda van de getoonde maand ophalen.
  useEffect(() => {
    let actief = true;
    setLoadingAgenda(true);
    fetch(`/api/agenda?year=${viewYear}&month=${viewMonth}`)
      .then(r => r.json())
      .then(d => {
        if (!actief) return;
        setAgenda(d.days || {});
        setAgendaServices(d.services || []);
      })
      .catch(() => { if (actief) setAgenda({}); })
      .finally(() => { if (actief) setLoadingAgenda(false); });
    return () => { actief = false; };
  }, [viewYear, viewMonth]);

  // Workshops die in de legende en de kalender voorkomen, met hun kleur.
  const kleurVan = useMemo(() => {
    const map = {};
    let i = 0;
    for (const s of agendaServices) {
      map[s.code] = WORKSHOP_KLEUR[s.code] || RESERVEKLEUREN[i++ % RESERVEKLEUREN.length];
    }
    return map;
  }, [agendaServices]);

  const labelVan = useMemo(() => {
    const map = {};
    for (const s of agendaServices) map[s.code] = s.label;
    for (const s of services) map[s.code] = map[s.code] || s.label;
    return map;
  }, [agendaServices, services]);

  function binnenBereik(date) {
    return date >= vandaag && date <= maxDate;
  }

  // Na het laden van een maand: meteen de eerste dag met nog plaats openen,
  // zodat de klant niet naar een lege lijst kijkt.
  useEffect(() => {
    if (loadingAgenda) return;
    if (selectedDateISO && fromISO(selectedDateISO).getMonth() === viewMonth) return;
    const eerste = Object.keys(agenda).sort().find(iso =>
      binnenBereik(fromISO(iso)) && agenda[iso].some(s => s.vrij)
    );
    setSelectedDateISO(eerste || null);
  }, [agenda, loadingAgenda]); // eslint-disable-line react-hooks/exhaustive-deps

  const currentService = gekozen ? services.find(s => s.code === gekozen.service) : null;

  // Groepsgrootte binnen de grenzen van de gekozen workshop houden.
  useEffect(() => {
    if (!currentService) return;
    const min = currentService.minOnlinePartySize ?? 1;
    const max = currentService.maxOnlinePartySize ?? 7;
    if (partySize < min) setPartySize(min);
    if (partySize > max) setPartySize(max);
  }, [currentService]); // eslint-disable-line react-hooks/exhaustive-deps

  // Controleren of de gekozen groep nog op dit tijdstip past. De agenda zegt
  // enkel "er is nog plaats"; een groep van 7 kan daar soms net niet meer in.
  useEffect(() => {
    if (!gekozen) return;
    let actief = true;
    setPastNog(null);
    const t = setTimeout(() => {
      fetch(`/api/availability?service=${gekozen.service}&date=${gekozen.dateISO}&partySize=${partySize}`)
        .then(r => r.json())
        .then(d => {
          if (!actief) return;
          const slot = (d.slots || []).find(s => s.start === gekozen.start);
          setPastNog(!!(slot && slot.bookable));
        })
        .catch(() => { if (actief) setPastNog(true); }); // de server controleert bij het boeken sowieso nog eens
    }, 250);
    return () => { actief = false; clearTimeout(t); };
  }, [gekozen, partySize]);

  const price = useMemo(() => {
    if (!currentService) return null;
    if (currentService.pricingType === "party_tier") return currentService.pricingTable[partySize] ?? null;
    if (currentService.pricingType === "per_person") return currentService.pricePerPerson * partySize;
    return null;
  }, [currentService, partySize]);

  const pricePerPerson = useMemo(() => {
    if (price === null || !partySize) return null;
    return Math.round(price / partySize);
  }, [price, partySize]);

  async function submitBooking(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/bookings", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceCode: gekozen.service,
          dateISO: gekozen.dateISO,
          start: gekozen.start,
          partySize,
          customer: { name: form.name, email: form.email, phone: form.phone, birthDate: form.birthDate },
          note: form.note,
          termsAccepted: form.termsAccepted,
          marketingOptIn: form.marketingOptIn,
          invoiceRequested: form.invoiceRequested,
          invoiceDetails: form.invoiceRequested ? { vatNumber: form.vatNumber, companyName: form.companyName } : null,
          giftCardCode: form.giftCardCode.trim() || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Er ging iets mis.");
      setResult(data);
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function shiftMonth(n) {
    let m = viewMonth + n;
    let y = viewYear;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    setViewMonth(m);
    setViewYear(y);
  }

  const kanTerug = viewYear > vandaag.getFullYear() || (viewYear === vandaag.getFullYear() && viewMonth > vandaag.getMonth());
  const kanVerder = new Date(viewYear, viewMonth + 1, 1) <= maxDate;

  if (result) {
    return (
      <div style={styles.wrap}>
        <style>{layoutCss}</style>
        <div className="abr-panel">
          {result.coveredByGiftCard ? (
            <>
              <h2 style={{ color: "var(--accent)" }}>Boeking bevestigd!</h2>
              <p>Je cadeaubon dekte het volledige bedrag — je reservatie is meteen bevestigd. Je ontvangt zo een bevestigingsmail.</p>
            </>
          ) : (
            <>
              <h2 style={{ color: "var(--accent)" }}>Bijna klaar!</h2>
              <p>Je reservatie is aangemaakt. Rond de betaling af om ze te bevestigen.</p>
              <p style={{ fontWeight: 700 }}>Te betalen: €{result.amountDue.toFixed(2)}</p>
              {result.mocked && (
                <p style={{ color: "var(--muted)", fontSize: 13 }}>
                  (Dev-modus: er is geen echte Mollie-key ingesteld, dit is een mock-checkout-link.)
                </p>
              )}
              <a href={result.checkoutUrl} style={styles.primaryBtn}>Naar betaling</a>
            </>
          )}
        </div>
      </div>
    );
  }

  // ---------- Stap 2: het gekozen tijdstip boeken ----------
  if (gekozen) {
    const kleur = kleurVan[gekozen.service] || "var(--accent)";
    const foto = WORKSHOP_FOTO[gekozen.service];
    return (
      <div style={styles.wrap}>
        <style>{layoutCss}</style>
        <div className="abr-panel">
          <button type="button" className="abr-terug" onClick={() => { setGekozen(null); setError(""); }}>
            ‹ Ander tijdstip of andere workshop
          </button>

          {foto && <img src={foto.src} alt={foto.alt} className="abr-foto" />}

          <div className="abr-keuze" style={{ borderLeftColor: kleur }}>
            <p className="abr-keuze-titel">{labelVan[gekozen.service] || gekozen.service}</p>
            <p className="abr-keuze-wanneer">
              {dagLabel(fromISO(gekozen.dateISO))} om {gekozen.start}
            </p>
          </div>

          {currentService && (
            <>
              <div style={styles.row}>
                <span style={styles.label}>Aantal personen</span>
                <div style={styles.stepper}>
                  <button type="button" style={styles.stepBtn} aria-label="Minder personen"
                    onClick={() => setPartySize(Math.max(currentService.minOnlinePartySize ?? 1, partySize - 1))}>−</button>
                  <span style={{ minWidth: 24, textAlign: "center" }}>{partySize}</span>
                  <button type="button" style={styles.stepBtn} aria-label="Meer personen"
                    onClick={() => setPartySize(Math.min(currentService.maxOnlinePartySize ?? 7, partySize + 1))}>+</button>
                </div>
                {pricePerPerson !== null && <span style={styles.price}>€{pricePerPerson}pp</span>}
              </div>
              {currentService.maxOnlinePartySize && (
                <p style={styles.note}>
                  Groepen groter dan {currentService.maxOnlinePartySize}? Mail naar{" "}
                  <a href="mailto:artattackroom@gmail.com" style={{ color: "var(--accent)" }}>artattackroom@gmail.com</a>.
                </p>
              )}
              {pastNog === false && (
                <p className="abr-waarschuwing">
                  Voor {partySize} personen is er op dit tijdstip geen plaats meer. Kies minder personen
                  of <button type="button" className="abr-linkknop" onClick={() => setGekozen(null)}>een ander tijdstip</button>.
                </p>
              )}

              <form onSubmit={submitBooking} style={{ marginTop: 20 }}>
                <input required placeholder="Naam" value={form.name}
                  onChange={e => setForm({ ...form, name: e.target.value })} style={styles.input} />
                <input required type="email" placeholder="E-mail" value={form.email}
                  onChange={e => setForm({ ...form, email: e.target.value })} style={styles.input} />
                <input required placeholder="Telefoon" value={form.phone}
                  onChange={e => setForm({ ...form, phone: e.target.value })} style={styles.input} />
                <input required type="date" placeholder="Geboortedatum" value={form.birthDate}
                  onChange={e => setForm({ ...form, birthDate: e.target.value })} style={styles.input} />
                <textarea placeholder="Notitie (optioneel)" value={form.note}
                  onChange={e => setForm({ ...form, note: e.target.value })} style={{ ...styles.input, minHeight: 60 }} />

                <input placeholder="Cadeaubon-code (optioneel)" value={form.giftCardCode}
                  onChange={e => setForm({ ...form, giftCardCode: e.target.value })} style={styles.input} />

                <label style={styles.checkboxRow}>
                  <input type="checkbox" checked={form.invoiceRequested}
                    onChange={e => setForm({ ...form, invoiceRequested: e.target.checked })} />
                  Ik wens een factuur
                </label>
                {form.invoiceRequested && (
                  <>
                    {/* BTW-nummer verplicht bij een factuur (Robin, aug 2026) —
                        zie controleerFactuurgegevens() op de server. */}
                    <input required placeholder="BTW-nummer (verplicht)" value={form.vatNumber}
                      onChange={e => setForm({ ...form, vatNumber: e.target.value })} style={styles.input} />
                    <input placeholder="Bedrijfsnaam" value={form.companyName}
                      onChange={e => setForm({ ...form, companyName: e.target.value })} style={styles.input} />
                  </>
                )}

                <label style={styles.checkboxRow}>
                  <input type="checkbox" checked={form.marketingOptIn}
                    onChange={e => setForm({ ...form, marketingOptIn: e.target.checked })} />
                  Ik ontvang graag nieuws en promoties per e-mail
                </label>
                <label style={styles.checkboxRow}>
                  <input required type="checkbox" checked={form.termsAccepted}
                    onChange={e => setForm({ ...form, termsAccepted: e.target.checked })} />
                  Ik ga akkoord met de algemene voorwaarden
                </label>

                {error && <p style={{ color: "#FF8A8A" }}>{error}</p>}

                <button type="submit"
                  disabled={!form.termsAccepted || submitting || pastNog !== true || price === null}
                  style={{ ...styles.primaryBtn, ...((!form.termsAccepted || pastNog !== true) ? { opacity: 0.5 } : {}) }}>
                  {submitting ? "Bezig…" : price !== null ? `Bevestig en betaal — €${price}` : "Bevestig en betaal"}
                </button>
              </form>
            </>
          )}
        </div>
      </div>
    );
  }

  // ---------- Stap 1: de gezamenlijke agenda ----------
  const grid = buildMonthGrid(viewYear, viewMonth);
  const dagSessies = selectedDateISO ? (agenda[selectedDateISO] || []) : [];

  return (
    <div style={styles.wrap}>
      <style>{layoutCss}</style>
      <div className="abr-panel">
        <h1 className="abr-titel">Boek je workshop</h1>
        <p style={{ ...styles.note, margin: "0 0 4px" }}>
          Kies een dag en ontdek welke workshops er die dag nog vrij zijn.
        </p>
        <p style={{ ...styles.note, margin: 0 }}>
          Iemand verrassen? <a href="/widget/cadeaubon" style={{ color: "var(--accent)" }}>Koop een cadeaubon</a>.
        </p>

        {/* Legende: welke kleur bij welke workshop hoort, en hoe "volzet" eruitziet. */}
        <ul className="abr-legende" aria-label="Legende">
          {agendaServices.map(s => (
            <li key={s.code}>
              <span className="abr-stip" style={{ background: kleurVan[s.code] }} />
              {s.label}
            </li>
          ))}
          {agendaServices.length > 0 && (
            <li>
              <span className="abr-stip abr-stip-volzet" style={{ borderColor: "var(--muted)" }} />
              volzet
            </li>
          )}
        </ul>

        <div style={styles.calHeader}>
          <button type="button" style={{ ...styles.navBtn, ...(kanTerug ? {} : { opacity: 0.3 }) }}
            disabled={!kanTerug} onClick={() => shiftMonth(-1)} aria-label="Vorige maand">‹</button>
          <span>{MONTHS_NL[viewMonth]} {viewYear}</span>
          <button type="button" style={{ ...styles.navBtn, ...(kanVerder ? {} : { opacity: 0.3 }) }}
            disabled={!kanVerder} onClick={() => shiftMonth(1)} aria-label="Volgende maand">›</button>
        </div>

        <div className="abr-kalender" style={{ opacity: loadingAgenda ? 0.5 : 1 }}>
          {WEEKDAYS_NL.map(w => <div key={w} className="abr-dow">{w}</div>)}
          {grid.map((date, i) => {
            if (!date) return <div key={i} />;
            const iso = toISO(date);
            const actief = binnenBereik(date);
            const sessies = actief ? (agenda[iso] || []) : [];
            // Eén stip per workshop: vol als er die dag nog een tijdstip vrij
            // is, een leeg ringetje als alles van die workshop volzet is.
            const perWorkshop = [];
            for (const s of agendaServices) {
              const vanDeze = sessies.filter(x => x.service === s.code);
              if (vanDeze.length) perWorkshop.push({ code: s.code, vrij: vanDeze.some(x => x.vrij) });
            }
            const geselecteerd = iso === selectedDateISO;
            return (
              <button
                key={i}
                type="button"
                disabled={!actief || sessies.length === 0}
                onClick={() => setSelectedDateISO(iso)}
                className={`abr-dag${geselecteerd ? " abr-dag-gekozen" : ""}${!actief ? " abr-dag-buiten" : ""}`}
                aria-label={`${dagLabel(date)}${perWorkshop.length ? ": " + perWorkshop.map(p => `${labelVan[p.code]} ${p.vrij ? "vrij" : "volzet"}`).join(", ") : ""}`}
              >
                <span>{date.getDate()}</span>
                <span className="abr-dag-stippen">
                  {perWorkshop.map(p => (
                    <span
                      key={p.code}
                      className={`abr-stip abr-stip-klein${p.vrij ? "" : " abr-stip-volzet"}`}
                      style={p.vrij ? { background: kleurVan[p.code] } : { borderColor: kleurVan[p.code] }}
                    />
                  ))}
                </span>
              </button>
            );
          })}
        </div>

        <div style={{ marginTop: 18 }}>
          {loadingAgenda && <p style={{ color: "var(--muted)" }}>Agenda laden…</p>}
          {!loadingAgenda && !selectedDateISO && (
            <p style={{ color: "var(--muted)" }}>
              Deze maand is er online niets meer vrij.{kanVerder ? " Kijk eens bij de volgende maand." : ""}
            </p>
          )}
          {!loadingAgenda && selectedDateISO && (
            <>
              <p className="abr-dagtitel">{dagLabel(fromISO(selectedDateISO))}</p>
              <div style={styles.slotList}>
                {dagSessies.map(s => (
                  <div key={`${s.service}-${s.start}`}>
                    <button
                      type="button"
                      disabled={!s.vrij}
                      onClick={() => {
                        setGekozen({ service: s.service, dateISO: selectedDateISO, start: s.start });
                        setError("");
                      }}
                      className={`abr-sessie${s.vrij ? "" : " abr-sessie-volzet"}`}
                      style={{ borderLeftColor: kleurVan[s.service] }}
                    >
                      <span className="abr-sessie-uur">{s.start}</span>
                      <span className="abr-sessie-naam">{labelVan[s.service] || s.service}</span>
                      <span className="abr-sessie-status">{s.vrij ? "Boek nu" : "volzet"}</span>
                    </button>
                  </div>
                ))}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

const layoutCss = `
  .abr-panel { width: 100%; max-width: 520px; background: var(--panel); border-radius: 16px; padding: 24px; box-sizing: border-box; }
  .abr-titel { margin: 0 0 8px; font-size: 24px; }

  .abr-legende { list-style: none; display: flex; flex-wrap: wrap; gap: 6px 16px; padding: 0; margin: 16px 0 4px; font-size: 13px; color: var(--text); }
  .abr-legende li { display: inline-flex; align-items: center; gap: 6px; }

  .abr-stip { display: inline-block; width: 10px; height: 10px; border-radius: 50%; box-sizing: border-box; }
  .abr-stip-klein { width: 7px; height: 7px; }
  .abr-stip-volzet { background: transparent !important; border: 1.5px solid; }

  .abr-kalender { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; transition: opacity 0.15s; }
  .abr-dow { text-align: center; color: var(--muted); font-size: 12px; padding: 4px 0; }
  .abr-dag { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 3px; min-height: 46px; padding: 7px 0 5px; border-radius: 8px; border: 1px solid var(--line); background: transparent; color: var(--text); font-size: 14px; cursor: pointer; }
  .abr-dag:disabled { cursor: default; color: var(--muted); }
  .abr-dag-buiten { opacity: 0.25; }
  .abr-dag-gekozen { border-color: var(--text); background: rgba(255,255,255,0.08); font-weight: 700; }
  .abr-dag-stippen { display: flex; gap: 3px; min-height: 7px; }

  .abr-dagtitel { margin: 0 0 8px; font-weight: 600; }
  .abr-dagtitel::first-letter { text-transform: uppercase; }
  .abr-sessie { width: 100%; display: flex; align-items: center; gap: 12px; padding: 11px 12px; border-radius: 10px; border: 1px solid var(--line); border-left: 5px solid; background: transparent; color: var(--text); text-align: left; cursor: pointer; font-size: 15px; }
  .abr-sessie:hover:not(:disabled) { background: rgba(255,255,255,0.05); }
  .abr-sessie-uur { font-weight: 700; min-width: 46px; }
  .abr-sessie-naam { flex: 1; }
  .abr-sessie-status { font-size: 13px; font-weight: 600; color: var(--accent); }
  .abr-sessie-volzet { opacity: 0.45; cursor: default; }
  .abr-sessie-volzet .abr-sessie-status { color: var(--muted); }

  .abr-terug { border: none; background: none; color: var(--muted); font-size: 13px; padding: 0; margin-bottom: 14px; cursor: pointer; }
  .abr-foto { width: 100%; height: 170px; object-fit: cover; border-radius: 12px; display: block; margin-bottom: 14px; }
  .abr-keuze { border-left: 5px solid; padding: 2px 0 2px 12px; margin-bottom: 16px; }
  .abr-keuze-titel { margin: 0; font-size: 19px; font-weight: 700; }
  .abr-keuze-wanneer { margin: 2px 0 0; color: var(--muted); }
  .abr-waarschuwing { color: #FF8A8A; font-size: 14px; }
  .abr-linkknop { border: none; background: none; padding: 0; color: inherit; text-decoration: underline; cursor: pointer; font: inherit; }

  @media (max-width: 420px) {
    .abr-panel { padding: 18px 14px; border-radius: 0; }
    .abr-dag { min-height: 42px; font-size: 13px; }
  }
`;

const styles = {
  wrap: { minHeight: "100vh", display: "flex", justifyContent: "center", alignItems: "flex-start", padding: "24px 12px", boxSizing: "border-box" },
  row: { display: "flex", alignItems: "center", gap: 12, marginBottom: 8 },
  label: { color: "var(--muted)", fontSize: 13 },
  stepper: { display: "flex", alignItems: "center", gap: 10 },
  stepBtn: { width: 30, height: 30, borderRadius: 8, border: "1px solid var(--line)", background: "transparent", color: "var(--text)", fontSize: 18 },
  price: { marginLeft: "auto", fontWeight: 700, color: "var(--accent)", fontSize: 20 },
  note: { color: "var(--muted)", fontSize: 13 },
  calHeader: { display: "flex", justifyContent: "space-between", alignItems: "center", margin: "16px 0 8px" },
  navBtn: { background: "transparent", border: "1px solid var(--line)", color: "var(--text)", borderRadius: 8, width: 30, height: 30 },
  slotList: { display: "flex", flexDirection: "column", gap: 8 },
  input: { display: "block", width: "100%", boxSizing: "border-box", marginBottom: 10, padding: "10px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "#1C1C1F", color: "var(--text)" },
  checkboxRow: { display: "flex", alignItems: "center", gap: 8, fontSize: 14, marginBottom: 10 },
  primaryBtn: { display: "inline-block", width: "100%", textAlign: "center", padding: "12px 16px", borderRadius: 10, border: "none", background: "var(--accent)", color: "#fff", fontWeight: 700, textDecoration: "none" }
};

import { useEffect, useMemo, useRef, useState } from "react";
import { WORKSHOP_KLEUR, RESERVEKLEUREN, CONTACT_URL, Regenboog } from "../lib/huisstijl";
import { BewerkbareFoto } from "./Foto";
import { haalHerkomst } from "../lib/website/bron";
import { tijdstipGekozen, naarBetaling, aankoop, wachtOpBetaling } from "../lib/website/meting";
import { HOUD_MINUTEN } from "../lib/houdtijd";

const MONTHS_NL = [
  "januari", "februari", "maart", "april", "mei", "juni",
  "juli", "augustus", "september", "oktober", "november", "december"
];
const WEEKDAYS_NL = ["Ma", "Di", "Wo", "Do", "Vr", "Za", "Zo"];
const WEEKDAYS_LANG = ["zondag", "maandag", "dinsdag", "woensdag", "donderdag", "vrijdag", "zaterdag"];

// Standaard-sfeerfoto per workshop, bovenaan de boekingsstap (public/images/).
// Robin kan ze vervangen via de bewerkmodus; die eigen foto wint dan.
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

// De boekingsmodule: gezamenlijke agenda van alle workshops, daarna het
// gekozen tijdstip boeken en betalen. Gebruikt in de pop-up (/widget) én op
// de websitepagina /boeken, in hetzelfde ontwerp:
//   weergave="paneel"  pop-up: één paneel, stap na stap (agenda → boeken)
//   weergave="naast"   /boeken: de agenda blijft staan, het boekingsscherm
//                      verschijnt pas na een klik op een tijdstip, ernaast
//                      (breed scherm) of eronder (gsm). Robin, nov 2026.
export default function Boeking({ weergave = "paneel" }) {
  const bovenRef = useRef(null);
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
  const [agendaFout, setAgendaFout] = useState("");
  // Hoeveel maanden de agenda bij het openen al vanzelf verder sprong (zie hieronder).
  const autoVerder = useRef(0);
  const [selectedDateISO, setSelectedDateISO] = useState(null);

  // Gekozen tijdstip: { service, dateISO, start }. Zolang dit leeg is, zie je
  // de agenda; daarna de boekingsstap voor dat ene tijdstip.
  const [gekozen, setGekozen] = useState(null);
  const [partySize, setPartySize] = useState(2);
  // Past de gekozen groepsgrootte nog op dit tijdstip? null = nog aan het controleren.
  const [pastNog, setPastNog] = useState(true);

  const [form, setForm] = useState({
    name: "", email: "", phone: "", birthDate: "", note: "",
    termsAccepted: false, marketingOptIn: false,
    invoiceRequested: false, vatNumber: "", companyName: "",
    giftCardCode: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null);
  // Aftelklok: zolang de klant nog niet naar Mollie is, ziet hij hoeveel tijd
  // hij nog heeft. Daarna geeft de server de plaats vrij (lib/store-sql.js).
  const [houdTot, setHoudTot] = useState(null);
  const [nu, setNu] = useState(() => Date.now());
  useEffect(() => {
    if (!houdTot) return;
    const t = setInterval(() => setNu(Date.now()), 1000);
    return () => clearInterval(t);
  }, [houdTot]);
  const resterend = houdTot ? Math.max(0, houdTot - nu) : 1;
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/services").then(r => r.json()).then(d => setServices(d.services || []));
  }, []);

  // Agenda van de getoonde maand ophalen.
  useEffect(() => {
    let actief = true;
    setLoadingAgenda(true);
    setAgendaFout("");
    fetch(`/api/agenda?year=${viewYear}&month=${viewMonth}`)
      .then(async r => {
        const d = await r.json().catch(() => ({}));
        if (!r.ok) throw new Error(d.error || `fout ${r.status}`);
        return d;
      })
      .then(d => {
        if (!actief) return;
        setAgenda(d.days || {});
        setAgendaServices(d.services || []);
      })
      .catch(err => {
        if (!actief) return;
        setAgenda({});
        // Niet stil leeg tonen: anders lijkt het alsof er niets vrij is.
        setAgendaFout(err.message || "onbekende fout");
      })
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
    // Is er deze maand niets meer vrij (bv. op het einde van de maand), dan
    // springt de agenda bij het openen vanzelf naar de volgende maand — maar
    // enkel bij het openen, en hoogstens tot de grens van 3 maanden. Kiest de
    // klant zelf een maand, dan blijft die staan.
    if (!eerste && !agendaFout && autoVerder.current >= 0 && autoVerder.current < 3
        && new Date(viewYear, viewMonth + 1, 1) <= maxDate) {
      autoVerder.current += 1;
      shiftMonth(1, true);
      return;
    }
    autoVerder.current = -1;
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
          giftCardCode: form.giftCardCode.trim() || null,
          herkomst: haalHerkomst()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Er ging iets mis.");
      setResult(data);
      setHoudTot(Date.now() + HOUD_MINUTEN * 60 * 1000);
      // Meting (zie lib/website/meting.js): volledig met een cadeaubon betaald
      // = meteen een aankoop; anders vertrekt de klant nu naar de betaling.
      if (data.coveredByGiftCard) {
        wachtOpBetaling(`boeking=${data.bookingId}`).then(aankoop);
      } else {
        naarBetaling({
          soort: "boeking", waarde: data.amountDue, dienst: gekozen.service,
          dienstNaam: currentService?.name, aantal: partySize
        });
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  function shiftMonth(n, automatisch = false) {
    if (!automatisch) autoVerder.current = -1;
    let m = viewMonth + n;
    let y = viewYear;
    if (m < 0) { m = 11; y -= 1; }
    if (m > 11) { m = 0; y += 1; }
    setViewMonth(m);
    setViewYear(y);
  }

  const kanTerug = viewYear > vandaag.getFullYear() || (viewYear === vandaag.getFullYear() && viewMonth > vandaag.getMonth());
  const kanVerder = new Date(viewYear, viewMonth + 1, 1) <= maxDate;

  const isNaast = weergave === "naast";
  const boekRef = useRef(null);

  // Scrollen bij het wisselen van stap.
  //  - paneel: de stap vervangt de vorige, dus terug naar boven (anders staat
  //    de klant op gsm halverwege het formulier of halverwege de agenda).
  //  - naast: de agenda blijft staan; op een smal scherm staat het
  //    boekingsscherm eronder, dus daarnaartoe scrollen. Op een breed scherm
  //    staat het ernaast en hoeft er niets te scrollen.
  useEffect(() => {
    if (isNaast) {
      if (!(gekozen || result) || !boekRef.current) return;
      const r = boekRef.current.getBoundingClientRect();
      if (r.top > window.innerHeight * 0.6 || r.top < 0) {
        boekRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
      }
      return;
    }
    if (!bovenRef.current) return;
    const top = bovenRef.current.getBoundingClientRect().top;
    if (top < 0) bovenRef.current.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [gekozen, result]); // eslint-disable-line react-hooks/exhaustive-deps

  function kiesTijdstip(s) {
    setGekozen({ service: s.service, dateISO: selectedDateISO, start: s.start });
    setError("");
    tijdstipGekozen({ dienst: s.service, dienstNaam: services.find(x => x.code === s.service)?.name });
  }

  function klok(ms) {
    const sec = Math.ceil(ms / 1000);
    return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, "0")}`;
  }

  // Tijd om: de pagina opnieuw laden, zodat de klant met de actuele vrije
  // plaatsen opnieuw begint.
  function opnieuw() {
    window.location.reload();
  }

  // ---------- de onderdelen ----------

  const klaarDeel = result && (
    <div className="abr-klaar">
      {result.coveredByGiftCard ? (
        <>
          <p className="aar-eyebrow">Art Attack Room</p>
          <h2 className="abr-titel">Boeking bevestigd</h2>
          <p>Je cadeaubon dekte het volledige bedrag, dus je reservatie is meteen bevestigd. Je ontvangt zo een bevestigingsmail.</p>
        </>
      ) : (
        <>
          <p className="aar-eyebrow">Nog één stap</p>
          <h2 className="abr-titel">Bijna klaar</h2>
          {resterend > 0 ? (
            <>
              <p>Je plaats is voor je vastgehouden. Rond de betaling af om je boeking te bevestigen.</p>
              <p className="abr-te-betalen">Te betalen <span>€{result.amountDue.toFixed(2)}</span></p>
              <p className="abr-klok" role="timer" aria-live="off">
                Nog <strong>{klok(resterend)}</strong> om te betalen
              </p>
            </>
          ) : (
            <>
              <p>De {HOUD_MINUTEN} minuten om te betalen zijn voorbij. Je plaats is weer vrijgegeven.</p>
              <button type="button" className="aar-knop" onClick={opnieuw}>Opnieuw boeken</button>
            </>
          )}
          {result.mocked && (
            <p className="abr-klein">
              (Dev-modus: er is geen echte Mollie-key ingesteld, dit is een mock-checkout-link.)
            </p>
          )}
          {resterend > 0 && <a href={result.checkoutUrl} className="aar-knop">Naar betaling →</a>}
        </>
      )}
    </div>
  );

  let boekDeel = null;
  if (gekozen) {
    const kleur = kleurVan[gekozen.service] || "var(--koraal)";
    const foto = WORKSHOP_FOTO[gekozen.service];
    const knopUit = !form.termsAccepted || submitting || pastNog !== true || price === null;
    boekDeel = (
      <>
        <button type="button" className="abr-terug" onClick={() => { setGekozen(null); setError(""); }}>
          {isNaast ? "× Sluiten" : "← Ander tijdstip of andere workshop"}
        </button>
        <div className="abr-keuze" style={{ borderTopColor: kleur }}>
          {/* Vervangbaar in de bewerkmodus (plaats "boeking.<workshop>"). Een
              workshop zonder standaardfoto toont enkel iets zodra er een
              eigen foto voor is — of, in bewerkmodus, een leeg vak om er
              een op te slepen. */}
          <BewerkbareFoto plaats={`boeking.${gekozen.service}`} standaard={foto} className="abr-foto"
            label={`Foto ${labelVan[gekozen.service] || gekozen.service} · boekingsscherm`} />
          <div className="abr-keuze-tekst">
            <h2 className="abr-keuze-titel">{labelVan[gekozen.service] || gekozen.service}</h2>
            <p className="abr-keuze-wanneer">
              {dagLabel(fromISO(gekozen.dateISO))} · {gekozen.start}
            </p>
          </div>
        </div>

        {currentService && (
          <>
            <div className="abr-personen">
              <span className="aar-eyebrow" style={{ margin: 0 }}>Aantal personen</span>
              <div className="abr-stepper">
                <button type="button" aria-label="Minder personen"
                  onClick={() => setPartySize(Math.max(currentService.minOnlinePartySize ?? 1, partySize - 1))}>−</button>
                <span>{partySize}</span>
                <button type="button" aria-label="Meer personen"
                  onClick={() => setPartySize(Math.min(currentService.maxOnlinePartySize ?? 7, partySize + 1))}>+</button>
              </div>
              {pricePerPerson !== null && <span className="abr-prijs">€{pricePerPerson}<small> pp</small></span>}
            </div>
            {currentService.maxOnlinePartySize && (
              <p className="abr-klein">
                Groepen groter dan {currentService.maxOnlinePartySize}?{" "}
                <a href={CONTACT_URL} target="_blank" rel="noopener" className="aar-link">Vraag het via ons contactformulier</a>.
              </p>
            )}
            {pastNog === false && (
              <p className="abr-waarschuwing">
                Voor {partySize} personen is er op dit tijdstip geen plaats meer. Kies minder personen
                of <button type="button" className="abr-linkknop" onClick={() => setGekozen(null)}>een ander tijdstip</button>.
              </p>
            )}

            <form onSubmit={submitBooking} className="abr-formulier">
              <input required placeholder="Naam" autoComplete="name" value={form.name} className="aar-veld"
                onChange={e => setForm({ ...form, name: e.target.value })} />
              <input required type="email" placeholder="E-mail" autoComplete="email" value={form.email} className="aar-veld"
                onChange={e => setForm({ ...form, email: e.target.value })} />
              <input required placeholder="Telefoon" type="tel" autoComplete="tel" value={form.phone} className="aar-veld"
                onChange={e => setForm({ ...form, phone: e.target.value })} />
              <label className="abr-veldlabel" htmlFor={`abr-geboortedatum-${weergave}`}>
                Geboortedatum (optioneel, voor een verjaardagsverrassing als je ook nieuws van ons wil)
              </label>
              <input id={`abr-geboortedatum-${weergave}`} type="date" value={form.birthDate} className="aar-veld"
                onChange={e => setForm({ ...form, birthDate: e.target.value })} />
              <textarea placeholder="Notitie (optioneel)" value={form.note} className="aar-veld" style={{ minHeight: 70 }}
                onChange={e => setForm({ ...form, note: e.target.value })} />

              <input placeholder="Cadeaubon-code (optioneel)" value={form.giftCardCode} className="aar-veld"
                onChange={e => setForm({ ...form, giftCardCode: e.target.value })} />

              <label className="aar-vink">
                <input type="checkbox" checked={form.invoiceRequested}
                  onChange={e => setForm({ ...form, invoiceRequested: e.target.checked })} />
                Ik wens een factuur
              </label>
              {form.invoiceRequested && (
                <>
                  {/* BTW-nummer verplicht bij een factuur (Robin, aug 2026) —
                      zie controleerFactuurgegevens() op de server. */}
                  <input required placeholder="BTW-nummer (verplicht)" value={form.vatNumber} className="aar-veld"
                    onChange={e => setForm({ ...form, vatNumber: e.target.value })} />
                  <input placeholder="Bedrijfsnaam" value={form.companyName} className="aar-veld"
                    onChange={e => setForm({ ...form, companyName: e.target.value })} />
                </>
              )}

              <label className="aar-vink">
                <input type="checkbox" checked={form.marketingOptIn}
                  onChange={e => setForm({ ...form, marketingOptIn: e.target.checked })} />
                Ik ontvang graag nieuws en promoties per e-mail
              </label>
              <label className="aar-vink">
                <input required type="checkbox" checked={form.termsAccepted}
                  onChange={e => setForm({ ...form, termsAccepted: e.target.checked })} />
                Ik ga akkoord met de algemene voorwaarden
              </label>

              {error && <p className="abr-waarschuwing">{error}</p>}

              <p className="abr-klein abr-houd">
                Na deze stap houden we je plaats {HOUD_MINUTEN} minuten voor je vast. Rond je betaling
                binnen die tijd af, anders vervalt je boeking en moet je opnieuw boeken.
              </p>
              <button type="submit" disabled={knopUit} className="aar-knop" style={{ marginTop: 18 }}>
                {submitting ? "Bezig…" : price !== null ? `Bevestig en betaal — €${price}` : "Bevestig en betaal"}
              </button>
            </form>
          </>
        )}
      </>
    );
  }

  const grid = buildMonthGrid(viewYear, viewMonth);
  const dagSessies = selectedDateISO ? (agenda[selectedDateISO] || []) : [];

  const agendaDeel = (
    <>
      <p className="aar-eyebrow">Art Attack Room</p>
      <h1 className="abr-titel">Boek je workshop</h1>
      <p className="abr-intro">
        Kies een dag en ontdek welke workshops er die dag nog vrij zijn.
      </p>
      <p className="abr-klein">
        Iemand verrassen? <a href={weergave === "naast" ? "/cadeaubon" : "/widget/cadeaubon"} className="aar-link">Koop een cadeaubon</a>
      </p>

      {/* Legende: welke kleur bij welke workshop hoort. Volzet hoeft er niet in
          (Robin, nov 2026): dat zie je in de kalender zelf — een leeg blokje als
          alles van die workshop die dag volzet is, en in de daglijst staat elk
          volzet uur grijs en doorgestreept. */}
      <ul className="abr-legende" aria-label="Legende">
        {agendaServices.map(s => (
          <li key={s.code}>
            <span className="abr-stip" style={{ background: kleurVan[s.code] }} />
            {s.label}
          </li>
        ))}
      </ul>

      <div className="abr-maandkop">
        <button type="button" className="abr-pijl" disabled={!kanTerug}
          onClick={() => shiftMonth(-1)} aria-label="Vorige maand">←</button>
        <span className="abr-maandnaam">{MONTHS_NL[viewMonth]} {viewYear}</span>
        <button type="button" className="abr-pijl" disabled={!kanVerder}
          onClick={() => shiftMonth(1)} aria-label="Volgende maand">→</button>
      </div>

      <div className="abr-kalender" style={{ opacity: loadingAgenda ? 0.5 : 1 }}>
        {WEEKDAYS_NL.map(w => <div key={w} className="abr-dow">{w}</div>)}
        {grid.map((date, i) => {
          if (!date) return <div key={i} />;
          const iso = toISO(date);
          const actief = binnenBereik(date);
          const sessies = actief ? (agenda[iso] || []) : [];
          // Eén blokje per workshop: vol als er die dag nog een tijdstip vrij
          // is, enkel een rand als alles van die workshop volzet is.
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
              aria-pressed={geselecteerd}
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

      <div className="abr-dagkolom">
        {loadingAgenda && <p className="abr-klein">Agenda laden…</p>}
        {!loadingAgenda && agendaFout && (
          <p className="abr-waarschuwing">
            De agenda kon niet geladen worden ({agendaFout}). Probeer het later opnieuw of
            neem <a href={CONTACT_URL.replace("/groepen", "")} className="aar-link">contact</a> met ons op.
          </p>
        )}
        {!loadingAgenda && !agendaFout && !selectedDateISO && (
          <p className="abr-klein">
            Deze maand is er online niets meer vrij.{kanVerder ? " Kijk eens bij de volgende maand." : ""}
          </p>
        )}
        {!loadingAgenda && selectedDateISO && (
          <>
            <p className="aar-eyebrow abr-dagtitel">{dagLabel(fromISO(selectedDateISO))}</p>
            <div className="abr-sessies">
              {dagSessies.map(s => {
                const isGekozen = gekozen && gekozen.dateISO === selectedDateISO
                  && gekozen.service === s.service && gekozen.start === s.start;
                return (
                  <button
                    key={`${s.service}-${s.start}`}
                    type="button"
                    disabled={!s.vrij}
                    onClick={() => kiesTijdstip(s)}
                    aria-pressed={isNaast ? !!isGekozen : undefined}
                    className={`abr-sessie${s.vrij ? "" : " abr-sessie-volzet"}${isGekozen ? " abr-sessie-gekozen" : ""}`}
                    style={{ borderLeftColor: kleurVan[s.service] }}
                  >
                    <span className="abr-sessie-uur">{s.start}</span>
                    <span className="abr-sessie-naam">{labelVan[s.service] || s.service}</span>
                    <span className="abr-sessie-status">{!s.vrij ? "Volzet" : isGekozen ? "Gekozen ✓" : "Boek nu →"}</span>
                  </button>
                );
              })}
            </div>
          </>
        )}
      </div>
    </>
  );

  // ---------- weergave="naast" (websitepagina /boeken) ----------
  // De agenda blijft altijd staan. Pas na een klik op een tijdstip
  // verschijnt het boekingsscherm: ernaast op een breed scherm, eronder op
  // gsm. Een ander tijdstip kiezen past het boekingsscherm meteen aan,
  // zonder dat de al ingevulde gegevens verloren gaan.
  if (isNaast) {
    const rechts = result ? klaarDeel : boekDeel;
    return (
      <div className={`aar-vars abr abr-naast${rechts ? " abr-naast-open" : ""}`} ref={bovenRef}>
        <div className="aar-paneel abr-naast-agenda">
          <Regenboog />
          <div className="aar-paneel-in">{agendaDeel}</div>
        </div>
        {rechts && (
          <div className="aar-paneel abr-naast-boek" ref={boekRef}>
            <Regenboog />
            <div className="aar-paneel-in">{rechts}</div>
          </div>
        )}
      </div>
    );
  }

  // ---------- weergave="paneel" (pop-up /widget): stap na stap ----------
  return (
    <div className={`aar-vars abr abr-${weergave}`} ref={bovenRef}>
      {result ? klaarDeel : gekozen ? boekDeel : agendaDeel}
    </div>
  );
}

// Opmaak van de module. De algemene huisstijl (letters, kleuren, knoppen,
// velden) staat in lib/huisstijl.js.
export const BOEKING_CSS = `
  .abr { color: var(--paper); scroll-margin-top: 96px; }
  .abr input, .abr textarea, .abr button, .abr select { font-family: 'Inter', Helvetica, Arial, sans-serif; }
  .abr p { margin: 0; }
  .abr-titel, .abr-keuze-titel { font-family: 'Archivo Black', Impact, sans-serif; font-weight: 400; text-transform: uppercase; letter-spacing: -.03em; line-height: .95; }
  .abr-titel { font-size: 34px; margin: 0 0 12px; }
  .abr-intro { margin: 0 0 4px; color: #ddd9d1; font-size: 15.5px; }
  .abr-klein { margin: 0; color: var(--muted); font-size: 13.5px; }

  .abr-legende { list-style: none; display: flex; flex-wrap: wrap; gap: 8px 18px; padding: 16px 0 0; margin: 18px 0 6px; border-top: 1px solid var(--rand); font-size: 13px; font-weight: 400; }
  .abr-legende:empty { display: none; }
  .abr-legende li { display: inline-flex; align-items: center; gap: 8px; }

  .abr-stip { display: inline-block; width: 11px; height: 11px; border-radius: 1px; flex: none; }
  .abr-stip-klein { width: 7px; height: 7px; }
  .abr-stip-volzet { background: transparent !important; border: 1.5px solid; }

  .abr-maandkop { display: flex; justify-content: space-between; align-items: center; margin: 18px 0 10px; }
  .abr-maandnaam { font-family: 'Archivo Black', Impact, sans-serif; text-transform: uppercase; font-size: 17px; letter-spacing: -.01em; }
  .abr-pijl { width: 36px; height: 36px; border-radius: 2px; border: 1px solid var(--rand); background: transparent; color: var(--paper); font-size: 16px; cursor: pointer; }
  .abr-pijl:hover:not(:disabled) { border-color: var(--paper); }
  .abr-pijl:disabled { opacity: .25; cursor: default; }

  .abr-kalender { display: grid; grid-template-columns: repeat(7, 1fr); gap: 4px; transition: opacity .15s; }
  .abr-dow { text-align: center; color: var(--muted); font-size: 10.5px; font-weight: 600; letter-spacing: .14em; text-transform: uppercase; padding: 4px 0 6px; }
  .abr-dag { display: flex; flex-direction: column; align-items: center; justify-content: flex-start; gap: 4px; min-height: 48px; padding: 8px 0 6px; border-radius: 2px; border: 1px solid var(--rand); background: var(--ink); color: var(--paper); font-size: 14px; font-weight: 600; cursor: pointer; transition: border-color .15s, background .15s; }
  .abr-dag:hover:not(:disabled) { border-color: rgba(255,255,255,.4); }
  .abr-dag:disabled { cursor: default; color: #6f6b64; background: transparent; font-weight: 400; }
  .abr-dag-buiten { opacity: .3; }
  .abr-dag-gekozen, .abr-dag-gekozen:hover:not(:disabled) { border-color: var(--paper); background: #1e1e22; box-shadow: inset 0 -3px 0 var(--paper); }
  .abr-dag-stippen { display: flex; gap: 3px; min-height: 7px; }

  .abr-dagkolom { margin-top: 24px; }
  .abr-dagtitel { margin: 0 0 10px; color: var(--paper); }
  .abr-sessies { display: flex; flex-direction: column; border: 1px solid var(--rand); background: var(--ink); }
  .abr-sessie { width: 100%; display: flex; align-items: center; gap: 14px; padding: 14px 16px; border: none; border-bottom: 1px solid var(--rand); border-left: 4px solid; background: transparent; color: var(--paper); text-align: left; cursor: pointer; font-size: 15px; font-weight: 300; transition: background .15s; }
  .abr-sessie:last-child { border-bottom: none; }
  .abr-sessie:hover:not(:disabled) { background: #1a1a1e; }
  .abr-sessie-uur { font-weight: 700; min-width: 48px; }
  .abr-sessie-naam { flex: 1; color: #ddd9d1; }
  .abr-sessie-status { font-size: 11.5px; font-weight: 700; letter-spacing: .1em; text-transform: uppercase; }
  .abr-sessie:hover:not(:disabled) .abr-sessie-status { color: var(--geel); }
  .abr-sessie-volzet { cursor: default; }
  .abr-sessie-volzet .abr-sessie-uur, .abr-sessie-volzet .abr-sessie-naam { color: #6f6b64; text-decoration: line-through; text-decoration-thickness: 1px; }
  .abr-sessie-volzet .abr-sessie-status { color: #6f6b64; }

  .abr-terug { border: none; background: none; color: var(--muted); font-size: 11.5px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; padding: 0; margin-bottom: 18px; cursor: pointer; }
  .abr-terug:hover { color: var(--paper); }
  .abr-keuze { border-top: 4px solid; background: var(--ink); border-left: 1px solid var(--rand); border-right: 1px solid var(--rand); border-bottom: 1px solid var(--rand); margin-bottom: 20px; }
  .abr-foto { width: 100%; height: 170px; object-fit: cover; display: block; }
  .abr-keuze-tekst { padding: 16px 18px 18px; }
  .abr-keuze-titel { font-size: 24px; margin: 0; }
  .abr-formulier { margin-top: 22px; }
  .abr-klaar { max-width: 520px; }
  .abr-klaar > p { margin-bottom: 8px; }
  .abr-keuze-wanneer { margin: 6px 0 0; color: #ddd9d1; }
  .abr-keuze-wanneer::first-letter { text-transform: uppercase; }

  .abr-personen { display: flex; align-items: center; gap: 14px; margin-bottom: 8px; flex-wrap: wrap; }
  .abr-stepper { display: flex; align-items: center; border: 1px solid var(--rand); border-radius: 2px; }
  .abr-stepper button { width: 38px; height: 38px; border: none; background: transparent; color: var(--paper); font-size: 18px; cursor: pointer; }
  .abr-stepper button:hover { background: #1e1e22; }
  .abr-stepper span { min-width: 32px; text-align: center; font-weight: 700; }
  .abr-prijs { margin-left: auto; font-family: 'Archivo Black', Impact, sans-serif; font-size: 24px; color: var(--paper); }
  .abr-prijs small { font-family: 'Inter', sans-serif; font-size: 12px; font-weight: 600; color: var(--muted); letter-spacing: .08em; text-transform: uppercase; }

  .abr-veldlabel { display: block; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; font-weight: 600; color: var(--muted); margin: 4px 0 6px; }
  .abr-waarschuwing { color: #ff8a7a; font-size: 14px; font-weight: 400; margin: 10px 0 0; }
  .abr-linkknop { border: none; background: none; padding: 0; color: inherit; text-decoration: underline; cursor: pointer; font: inherit; }
  .abr-klok { font-size: 15px; margin: 0 0 18px; }
  .abr-klok strong { font-family: 'Archivo Black', Impact, sans-serif; font-size: 22px; font-variant-numeric: tabular-nums; color: var(--paper); }
  .abr-houd { margin-top: 14px; }
  .abr-te-betalen { display: flex; justify-content: space-between; align-items: baseline; border-top: 1px solid var(--rand); border-bottom: 1px solid var(--rand); padding: 14px 0; margin: 18px 0; font-size: 11.5px; letter-spacing: .14em; text-transform: uppercase; font-weight: 600; color: var(--muted); }
  .abr-te-betalen span { font-family: 'Archivo Black', Impact, sans-serif; font-size: 26px; letter-spacing: 0; color: var(--paper); }

  @media (max-width: 420px) {
    .abr-titel { font-size: 30px; }
    .abr-dag { min-height: 44px; font-size: 13px; }
    .abr-sessie { padding: 13px 12px; gap: 10px; }
  }


  /* ---- weergave="naast" (websitepagina /boeken) ---- */
  .abr-naast { display: grid; grid-template-columns: minmax(0, 520px); justify-content: center; gap: 28px; align-items: start; }
  .abr-naast-open { grid-template-columns: minmax(0, 520px) minmax(0, 520px); }
  .abr-naast .aar-paneel { max-width: none; }
  .abr-naast-boek { position: sticky; top: 108px; animation: abr-in .22s ease-out; scroll-margin-top: 96px; }
  @keyframes abr-in { from { opacity: 0; transform: translateY(8px); } to { opacity: 1; transform: none; } }
  .abr-sessie-gekozen { background: #1e1e22; box-shadow: inset 0 0 0 1px var(--paper); }
  .abr-sessie-gekozen .abr-sessie-status { color: var(--geel); }
  @media (prefers-reduced-motion: reduce) { .abr-naast-boek { animation: none; } }
  @media (max-width: 1100px) {
    .abr-naast-open { grid-template-columns: minmax(0, 520px); }
    .abr-naast-boek { position: static; }
  }
`;

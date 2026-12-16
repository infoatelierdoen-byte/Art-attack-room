import { useEffect, useState } from "react";
import { haalHerkomst } from "../lib/website/bron";
import { naarBetaling } from "../lib/website/meting";

const PRESET_AMOUNTS = [25, 50, 75, 100];

// Het aankoopformulier voor een cadeaubon. Gebruikt op /cadeaubon (de
// websitepagina) en op /widget/cadeaubon (de oude pop-up). `Schil` is de
// omlijsting: het paneel rond het formulier.
export default function CadeaubonFormulier({ Schil, terugLink = null, kop = "h1" }) {
  const Kop = kop;
  const [amount, setAmount] = useState(50);
  const [customAmount, setCustomAmount] = useState("");
  const [form, setForm] = useState({
    name: "", email: "", note: "",
    invoiceRequested: false, vatNumber: "", companyName: ""
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);

  const effectiveAmount = customAmount ? Number(customAmount) : amount;

  // Bedrag dat op de homepagina al gekozen werd (?bedrag=60) meteen invullen.
  useEffect(() => {
    const b = Number(new URLSearchParams(window.location.search).get("bedrag"));
    if (!Number.isInteger(b) || b < 5 || b > 500) return;
    if (PRESET_AMOUNTS.includes(b)) { setAmount(b); setCustomAmount(""); }
    else setCustomAmount(String(b));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      const res = await fetch("/api/gift-cards/purchase", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: effectiveAmount,
          purchaser: { name: form.name, email: form.email, note: form.note },
          invoiceRequested: form.invoiceRequested,
          invoiceDetails: form.invoiceRequested ? { vatNumber: form.vatNumber, companyName: form.companyName } : null,
          herkomst: haalHerkomst()
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Er ging iets mis.");
      setResult(data);
      naarBetaling({ soort: "cadeaubon", waarde: effectiveAmount, dienst: "cadeaubon", dienstNaam: "Cadeaubon" });
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (result) {
    return (
      <Schil>
        <p className="aar-eyebrow">Nog één stap</p>
        <Kop style={styles.h1}>Bijna klaar</Kop>
        <p>Rond de betaling af. Je ontvangt de cadeaubon-code meteen per e-mail.</p>
        {result.mocked && (
          <p style={{ color: "var(--muted)", fontSize: 13 }}>
            (Dev-modus: er is geen echte Mollie-key ingesteld, dit is een mock-checkout-link.)
          </p>
        )}
        <a href={result.checkoutUrl} className="aar-knop" style={{ marginTop: 18 }}>Naar betaling →</a>
      </Schil>
    );
  }

  return (
    <Schil>
      <p className="aar-eyebrow">Art Attack Room</p>
      <Kop style={styles.h1}>Cadeaubon</Kop>
      <p style={styles.note}>
        Bruikbaar voor al onze workshops, 1 jaar geldig.
      </p>

      <p className="aar-eyebrow" style={{ marginTop: 22 }}>Kies een bedrag</p>
      <div style={styles.presetRow}>
        {PRESET_AMOUNTS.map(a => {
          const gekozen = !customAmount && amount === a;
          return (
            <button
              key={a}
              type="button"
              aria-pressed={gekozen}
              onClick={() => { setAmount(a); setCustomAmount(""); }}
              style={{ ...styles.presetBtn, ...(gekozen ? styles.presetBtnSelected : {}) }}
            >
              €{a}
            </button>
          );
        })}
      </div>
      <input
        placeholder="Ander bedrag (€5 – €500)"
        type="number"
        min="5"
        max="500"
        value={customAmount}
        onChange={e => setCustomAmount(e.target.value)}
        className="aar-veld"
      />

      <form onSubmit={submit} style={{ marginTop: 12 }}>
        <input required placeholder="Jouw naam" value={form.name} className="aar-veld"
          onChange={e => setForm({ ...form, name: e.target.value })} />
        <input required type="email" placeholder="Jouw e-mail" value={form.email} className="aar-veld"
          onChange={e => setForm({ ...form, email: e.target.value })} />
        <textarea placeholder="Boodschap voor de ontvanger (optioneel)" value={form.note} className="aar-veld"
          onChange={e => setForm({ ...form, note: e.target.value })} style={{ minHeight: 70 }} />

        <label className="aar-vink">
          <input type="checkbox" checked={form.invoiceRequested}
            onChange={e => setForm({ ...form, invoiceRequested: e.target.checked })} />
          Ik wens een factuur
        </label>
        {form.invoiceRequested && (
          <>
            {/* Zelfde regel als bij een boeking: BTW-nummer verplicht bij een
                factuur (controleerFactuurgegevens() op de server). */}
            <input required placeholder="BTW-nummer (verplicht)" value={form.vatNumber} className="aar-veld"
              onChange={e => setForm({ ...form, vatNumber: e.target.value })} />
            <input placeholder="Bedrijfsnaam" value={form.companyName} className="aar-veld"
              onChange={e => setForm({ ...form, companyName: e.target.value })} />
          </>
        )}

        {error && <p style={{ color: "#ff8a7a" }}>{error}</p>}

        <button type="submit" disabled={submitting || !effectiveAmount} className="aar-knop" style={{ marginTop: 8 }}>
          {submitting ? "Bezig…" : `Bevestig en betaal — €${effectiveAmount || 0}`}
        </button>
      </form>

      {terugLink && (
        <p style={{ ...styles.note, marginTop: 18 }}>
          <a href={terugLink.href} className="aar-link">{terugLink.tekst}</a>
        </p>
      )}
    </Schil>
  );
}

const styles = {
  h1: { fontSize: 34, margin: "0 0 12px" },
  note: { color: "var(--muted)", fontSize: 13.5, margin: 0 },
  presetRow: { display: "grid", gridTemplateColumns: "repeat(4, 1fr)", gap: 6, marginBottom: 10 },
  presetBtn: { padding: "13px 0", borderRadius: 2, border: "1px solid var(--rand)", background: "var(--ink)", color: "var(--paper)", fontFamily: "'Archivo Black', Impact, sans-serif", fontSize: 17, cursor: "pointer" },
  presetBtnSelected: { background: "var(--paper)", borderColor: "var(--paper)", color: "var(--ink)" }
};

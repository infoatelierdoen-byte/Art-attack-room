import { useEffect, useState } from "react";
import BeheerSchil from "../../components/BeheerSchil";

// Contactaanvragen opvolgen (Robin, nov 2026). Elke aanvraag van de drie
// contactformulieren komt hier binnen, met het kanaal waarlangs ze kwam.
// Zet de status op "Geboekt" met het bedrag zodra de groep of teambuilding
// betaald heeft: dan telt ze als betalende klant in Resultaten en wordt ze
// gemeld aan Google Ads en Meta (zie lib/aanvragen.js).
const STATUS = { nieuw: "Nieuw", offerte: "Offerte verstuurd", geboekt: "Geboekt", geen: "Niet doorgegaan" };
const SOORT = { algemeen: "Algemeen", teambuilding: "Teambuilding", groepen: "Groep / vrijgezellen" };
const KANAAL = {
  google_ads: "Google Ads", meta_ads: "Meta-advertentie", google_organisch: "Google (gratis)",
  meta_organisch: "Facebook/Instagram (gratis)", ander: "Andere website", direct: "Rechtstreeks / onbekend",
};
const VERBORGEN = new Set(["naam", "email", "telefoon", "website"]);

function datum(d) {
  return new Date(d).toLocaleString("nl-BE", { day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });
}

export default function Aanvragen() {
  const [filter, setFilter] = useState("");
  const [lijst, setLijst] = useState(null);
  const [fout, setFout] = useState("");
  const [open, setOpen] = useState(null);

  function laad() {
    setFout("");
    fetch(`/api/admin/aanvragen${filter ? `?status=${filter}` : ""}`)
      .then(r => r.json().then(d => (r.ok ? d : Promise.reject(new Error(d.error || "Laden mislukt.")))))
      .then(d => setLijst(d.aanvragen))
      .catch(e => setFout(e.message));
  }
  useEffect(laad, [filter]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <BeheerSchil titel="Aanvragen">
      <p className="bh-uitleg">
        Alle berichten uit de contactformulieren. Zet een teambuilding of groep op <b>Geboekt</b> met het bedrag
        zodra ze betaald hebben: dan telt ze mee als klant in Resultaten, en leren de advertenties welke aanvragen
        echt iets opleveren.
      </p>
      <div className="bh-filters">
        {[["", "Alle"], ...Object.entries(STATUS)].map(([k, l]) => (
          <button key={k} type="button" className={`bh-knop${filter === k ? " hoofd" : ""}`} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>
      {fout && <p className="bh-fout">{fout}</p>}
      {!lijst && !fout && <p className="bh-stil">Laden…</p>}
      {lijst && lijst.length === 0 && <p className="bh-stil">Geen aanvragen.</p>}
      {lijst && lijst.length > 0 && (
        <table className="bh-tabel">
          <thead>
            <tr><th>Wanneer</th><th>Soort</th><th>Wie</th><th className="bh-verberg-gsm">Kanaal</th><th>Status</th></tr>
          </thead>
          <tbody>
            {lijst.map(a => (
              <AanvraagRij key={a.id} a={a} open={open === a.id} onOpen={() => setOpen(open === a.id ? null : a.id)} naOpslaan={laad} />
            ))}
          </tbody>
        </table>
      )}
    </BeheerSchil>
  );
}

function AanvraagRij({ a, open, onOpen, naOpslaan }) {
  const [status, setStatus] = useState(a.status);
  const [bedrag, setBedrag] = useState(a.bedrag ?? "");
  const [notitie, setNotitie] = useState(a.notitie);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");

  async function bewaar() {
    setBezig(true); setFout("");
    try {
      const r = await fetch("/api/admin/aanvragen", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: a.id, status, bedrag, notitie }),
      });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Opslaan mislukt.");
      naOpslaan();
    } catch (e) { setFout(e.message); } finally { setBezig(false); }
  }

  const extra = Object.entries(a.gegevens || {}).filter(([k, w]) => !VERBORGEN.has(k) && w !== "" && w !== false);
  return (
    <>
      <tr onClick={onOpen} style={{ cursor: "pointer" }}>
        <td>{datum(a.aangemaakt)}</td>
        <td>{SOORT[a.soort] || a.soort}{a.gegevens?.personen ? ` · ${a.gegevens.personen} p.` : ""}</td>
        <td>{a.naam}{a.gegevens?.bedrijf ? ` (${a.gegevens.bedrijf})` : ""}</td>
        <td className="bh-verberg-gsm">{KANAAL[a.kanaal] || a.kanaal}{a.campagne ? ` · ${a.campagne}` : ""}</td>
        <td><span className={`bh-label ${a.status}`}>{STATUS[a.status]}</span>{a.status === "geboekt" && a.bedrag ? ` €${a.bedrag}` : ""}</td>
      </tr>
      {open && (
        <tr>
          <td colSpan={5} style={{ background: "#fcfbf9" }}>
            <p style={{ margin: "0 0 8px" }}>
              <a href={`mailto:${a.email}`}>{a.email}</a>{a.telefoon ? <> · <a href={`tel:${a.telefoon}`}>{a.telefoon}</a></> : null}
            </p>
            {extra.map(([k, w]) => (
              <p key={k} style={{ margin: "2px 0", whiteSpace: "pre-wrap" }}>
                <span className="bh-stil">{k.replace(/_/g, " ")}:</span> {w === true ? "ja" : String(w)}
              </p>
            ))}
            <div className="bh-filters" style={{ marginTop: 14 }}>
              <select className="bh-veld" value={status} onChange={e => setStatus(e.target.value)}>
                {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
              </select>
              {status === "geboekt" && (
                <label>Bedrag € <input className="bh-veld" style={{ width: 100 }} inputMode="decimal" value={bedrag} onChange={e => setBedrag(e.target.value)} /></label>
              )}
              <input className="bh-veld" style={{ flex: 1, minWidth: 200 }} placeholder="Notitie (enkel voor jullie)" value={notitie} onChange={e => setNotitie(e.target.value)} />
              <button type="button" className="bh-knop hoofd" disabled={bezig} onClick={bewaar}>{bezig ? "Bezig…" : "Opslaan"}</button>
            </div>
            {fout && <p className="bh-fout">{fout}</p>}
          </td>
        </tr>
      )}
    </>
  );
}

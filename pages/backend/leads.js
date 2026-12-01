import { useEffect, useMemo, useState } from "react";
import BeheerSchil from "../../components/BeheerSchil";

// Leads (Robin, 30 nov 2026): offerteaanvragen opvolgen tot ze bevestigen.
// Teambuilding- en groepsaanvragen via de website komen hier vanzelf; een
// aanvraag per telefoon of mail voeg je toe met "Nieuwe lead". Zet een lead op
// "Bevestigd" met het bedrag zodra de klant bevestigt: dan telt ze als klant
// en wordt ze gemeld aan Google Ads en Meta (zie lib/aanvragen.js).
const STATUS = { nieuw: "Nieuw", offerte: "Offerte verstuurd", geboekt: "Bevestigd", geen: "Niet doorgegaan" };
const KANAAL = {
  google_ads: "Google Ads", meta_ads: "Meta-advertentie", google_organisch: "Google (gratis)",
  meta_organisch: "Facebook/Instagram (gratis)", ander: "Andere website", direct: "Rechtstreeks / onbekend",
  manueel: "Telefoon / mail",
};
const LEEG = {
  naam: "", email: "", telefoon: "", bedrijf: "", personen: "", klanttype: "zakelijk", workshops: [],
  hoeBijOns: "", gewensteDatum: "", status: "nieuw", bedrag: "", notitie: "",
};

const euro = n => {
  const r = Math.round((n || 0) * 100) / 100;
  return `€${r.toLocaleString("nl-BE", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};
const datum = d => new Date(d).toLocaleDateString("nl-BE", { day: "numeric", month: "short", year: "2-digit" });

export default function Leads() {
  const [filter, setFilter] = useState("");
  const [data, setData] = useState(null);
  const [fout, setFout] = useState("");
  const [open, setOpen] = useState(null);
  const [nieuw, setNieuw] = useState(false);

  function laad() {
    setFout("");
    fetch("/api/admin/leads")
      .then(r => r.json().then(d => (r.ok ? d : Promise.reject(new Error(d.error || "Laden mislukt.")))))
      .then(setData)
      .catch(e => setFout(e.message));
  }
  useEffect(laad, []);

  const leads = data?.leads || [];
  const zichtbaar = filter ? leads.filter(l => l.status === filter) : leads;

  const totaal = useMemo(() => {
    const t = { open: 0, offerte: 0, bevestigd: 0, omzet: 0, afgesloten: 0 };
    for (const l of leads) {
      if (l.status === "nieuw") t.open += 1;
      if (l.status === "offerte") t.offerte += 1;
      if (l.status === "geboekt") { t.bevestigd += 1; t.omzet += l.bedrag || 0; }
      if (l.status === "geboekt" || l.status === "geen") t.afgesloten += 1;
    }
    return t;
  }, [leads]);

  const perKanaal = useMemo(() => {
    const m = new Map();
    for (const l of leads) {
      const k = m.get(l.kanaal) || { kanaal: l.kanaal, leads: 0, bevestigd: 0, omzet: 0 };
      k.leads += 1;
      if (l.status === "geboekt") { k.bevestigd += 1; k.omzet += l.bedrag || 0; }
      m.set(l.kanaal, k);
    }
    return [...m.values()].sort((a, b) => b.leads - a.leads);
  }, [leads]);

  // Een cel die met =, +, - of @ begint, voert Excel uit als formule. Een
  // aanvrager kan dat in zijn naam of bericht zetten; daarom een ' ervoor.
  function csvCel(w) {
    let t = w == null ? "" : String(w);
    if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
    return `"${t.replace(/"/g, '""')}"`;
  }

  function exporteer() {
    const kol = ["Datum", "Naam", "Bedrijf", "E-mail", "Telefoon", "Personen", "Zakelijk/particulier", "Workshops",
      "Hoe bij ons", "Kanaal", "Gewenste datum", "Status", "Bedrag", "Notitie"];
    const rij = l => [datum(l.aangemaakt), l.naam, l.bedrijf, l.email, l.telefoon, l.personen ?? "", l.klanttype,
      l.workshops.join(" + "), l.hoeBijOns, KANAAL[l.kanaal] || l.kanaal, l.gewensteDatum, STATUS[l.status],
      l.bedrag ?? "", l.notitie];
    const csv = [kol, ...zichtbaar.map(rij)]
      .map(r => r.map(csvCel).join(";")).join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob(["﻿" + csv], { type: "text/csv;charset=utf-8" }));
    a.download = `leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
  }

  return (
    <BeheerSchil titel="Leads">
      <p className="bh-uitleg">
        Offerteaanvragen voor teambuilding en groepen. Aanvragen via de website komen hier vanzelf; een aanvraag per
        telefoon of mail voeg je toe met <b>Nieuwe lead</b>. Zet een lead op <b>Bevestigd</b> met het bedrag zodra de
        klant bevestigt.
      </p>

      {data && (
        <div className="bh-tegels">
          <div className="bh-tegel"><span>Nieuw</span><b>{totaal.open}</b></div>
          <div className="bh-tegel"><span>Offerte verstuurd</span><b>{totaal.offerte}</b></div>
          <div className="bh-tegel"><span>Bevestigd</span><b>{totaal.bevestigd}</b></div>
          <div className="bh-tegel"><span>Omzet bevestigd</span><b>{euro(totaal.omzet)}</b></div>
          <div className="bh-tegel"><span>Slaagkans</span><b>{totaal.afgesloten ? `${Math.round(totaal.bevestigd / totaal.afgesloten * 100)}%` : "–"}</b>
            <small>van de afgesloten leads</small></div>
        </div>
      )}

      <div className="bh-filters">
        {[["", "Alle"], ...Object.entries(STATUS)].map(([k, l]) => (
          <button key={k} type="button" className={`bh-knop${filter === k ? " hoofd" : ""}`} onClick={() => setFilter(k)}>{l}</button>
        ))}
        <span style={{ flex: 1 }} />
        <button type="button" className="bh-knop" onClick={exporteer} disabled={!zichtbaar.length}>Exporteer (Excel)</button>
        <button type="button" className="bh-knop hoofd" onClick={() => setNieuw(!nieuw)}>{nieuw ? "Annuleren" : "+ Nieuwe lead"}</button>
      </div>

      {nieuw && data && (
        <div className="bh-kaart">
          <b>Nieuwe lead</b>
          <LeadFormulier lead={LEEG} lijsten={data} knop="Toevoegen"
            bewaar={async v => { await post({ actie: "nieuw", ...v }); setNieuw(false); laad(); }} />
        </div>
      )}

      {fout && <p className="bh-fout">{fout}</p>}
      {!data && !fout && <p className="bh-stil">Laden…</p>}
      {data && zichtbaar.length === 0 && <p className="bh-stil">Geen leads{filter ? ` met status "${STATUS[filter]}"` : ""}.</p>}
      {zichtbaar.length > 0 && (
        <table className="bh-tabel">
          <thead>
            <tr>
              <th>Datum</th><th>Wie</th><th className="getal">Pers.</th><th className="bh-verberg-gsm">Type</th>
              <th className="bh-verberg-gsm">Workshops</th><th className="bh-verberg-gsm">Hoe bij ons</th><th>Status</th>
            </tr>
          </thead>
          <tbody>
            {zichtbaar.map(l => [
              <tr key={l.id} onClick={() => setOpen(open === l.id ? null : l.id)} style={{ cursor: "pointer" }}>
                <td>{datum(l.aangemaakt)}</td>
                <td>{l.naam}{l.bedrijf ? ` (${l.bedrijf})` : ""}<br /><span className="bh-stil">{l.email}</span></td>
                <td className="getal">{l.personen ?? ""}</td>
                <td className="bh-verberg-gsm">{l.klanttype === "zakelijk" ? "Zakelijk" : l.klanttype === "particulier" ? "Particulier" : ""}</td>
                <td className="bh-verberg-gsm">{l.workshops.join(", ")}</td>
                <td className="bh-verberg-gsm">{l.hoeBijOns || ""}<br /><span className="bh-stil">{KANAAL[l.kanaal] || l.kanaal}{l.campagne ? ` · ${l.campagne}` : ""}</span></td>
                <td><span className={`bh-label ${l.status}`}>{STATUS[l.status]}</span>{l.status === "geboekt" && l.bedrag ? <><br />{euro(l.bedrag)}</> : null}</td>
              </tr>,
              open === l.id && (
                <tr key={`${l.id}-open`}>
                  <td colSpan={7} style={{ background: "#fcfbf9" }}>
                    {l.bericht && <p style={{ whiteSpace: "pre-wrap", margin: "0 0 10px" }}><span className="bh-stil">Bericht:</span> {l.bericht}</p>}
                    <LeadFormulier lead={{ ...l, personen: l.personen ?? "", bedrag: l.bedrag ?? "" }} lijsten={data} knop="Opslaan"
                      bewaar={async v => { await post({ actie: "zet", id: l.id, ...v }); setOpen(null); laad(); }} />
                  </td>
                </tr>
              ),
            ])}
          </tbody>
        </table>
      )}

      {perKanaal.length > 0 && (
        <>
          <h2 className="bh-tussenkop">Per kanaal</h2>
          <table className="bh-tabel" style={{ maxWidth: 640 }}>
            <thead><tr><th>Hoe binnengekomen</th><th className="getal">Leads</th><th className="getal">Bevestigd</th><th className="getal">Omzet</th></tr></thead>
            <tbody>
              {perKanaal.map(k => (
                <tr key={k.kanaal}><td>{KANAAL[k.kanaal] || k.kanaal}</td><td className="getal">{k.leads}</td>
                  <td className="getal">{k.bevestigd}</td><td className="getal">{euro(k.omzet)}</td></tr>
              ))}
            </tbody>
          </table>
        </>
      )}
    </BeheerSchil>
  );
}

async function post(body) {
  const r = await fetch("/api/admin/leads", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  const d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || "Opslaan mislukt.");
  return d;
}

function LeadFormulier({ lead, lijsten, knop, bewaar }) {
  const [v, setV] = useState(lead);
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");
  const zet = k => e => setV({ ...v, [k]: e.target.value });
  const wissel = w => setV({ ...v, workshops: v.workshops.includes(w) ? v.workshops.filter(x => x !== w) : [...v.workshops, w] });

  async function verstuur(e) {
    e.preventDefault();
    setBezig(true); setFout("");
    try { await bewaar(v); } catch (err) { setFout(err.message); setBezig(false); }
  }

  return (
    <form className="bh-form" onSubmit={verstuur}>
      <label>Naam<input className="bh-veld" value={v.naam} onChange={zet("naam")} required /></label>
      <label>E-mail<input className="bh-veld" type="email" value={v.email} onChange={zet("email")} /></label>
      <label>Telefoon<input className="bh-veld" value={v.telefoon} onChange={zet("telefoon")} /></label>
      <label>Zakelijk of particulier
        <select className="bh-veld" value={v.klanttype} onChange={zet("klanttype")}>
          <option value="">–</option><option value="zakelijk">Zakelijk</option><option value="particulier">Particulier</option>
        </select>
      </label>
      {v.klanttype === "zakelijk" && <label>Bedrijf<input className="bh-veld" value={v.bedrijf} onChange={zet("bedrijf")} /></label>}
      <label>Aantal personen<input className="bh-veld" inputMode="numeric" value={v.personen} onChange={zet("personen")} /></label>
      <label>Gewenste datum<input className="bh-veld" value={v.gewensteDatum} onChange={zet("gewensteDatum")} placeholder="bv. 14 maart" /></label>
      <label>Hoe bij ons terechtgekomen
        <select className="bh-veld" value={v.hoeBijOns} onChange={zet("hoeBijOns")}>
          <option value="">–</option>
          {lijsten.hoeBijOns.map(h => <option key={h} value={h}>{h}</option>)}
          {v.hoeBijOns && !lijsten.hoeBijOns.includes(v.hoeBijOns) && <option value={v.hoeBijOns}>{v.hoeBijOns}</option>}
        </select>
      </label>
      <fieldset className="bh-vol">
        <legend>Workshops</legend>
        {lijsten.workshops.map(w => (
          <label key={w} className="bh-vink"><input type="checkbox" checked={v.workshops.includes(w)} onChange={() => wissel(w)} /> {w}</label>
        ))}
      </fieldset>
      <label>Status
        <select className="bh-veld" value={v.status} onChange={zet("status")}>
          {Object.entries(STATUS).map(([k, l]) => <option key={k} value={k}>{l}</option>)}
        </select>
      </label>
      {v.status === "geboekt" && <label>Bedrag (€)<input className="bh-veld" inputMode="decimal" value={v.bedrag} onChange={zet("bedrag")} required /></label>}
      <label className="bh-vol">Notitie (enkel voor jullie)<input className="bh-veld" value={v.notitie} onChange={zet("notitie")} /></label>
      <div className="bh-vol" style={{ display: "flex", gap: 10, alignItems: "center" }}>
        <button type="submit" className="bh-knop hoofd" disabled={bezig}>{bezig ? "Bezig…" : knop}</button>
        {fout && <span className="bh-fout">{fout}</span>}
      </div>
    </form>
  );
}

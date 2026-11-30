import { useEffect, useMemo, useState } from "react";
import BeheerSchil from "../../components/BeheerSchil";

// Resultaten per kanaal en doelgroep (Robin, nov 2026): aanvragen, betalende
// klanten, nieuwe klanten en omzet, uit de eigen database — dus ook de
// boekingen die Google of Meta missen. Vul de advertentiekosten van de maand
// in om de kost per nieuwe klant (CAC) te zien; die bedragen worden niet
// bewaard.
const KANAAL = {
  google_ads: "Google Ads", meta_ads: "Meta-advertenties", google_organisch: "Google (gratis)",
  meta_organisch: "Facebook/Instagram (gratis)", ander: "Andere website", direct: "Rechtstreeks / onbekend",
  balie: "Balie / telefoon (manueel)",
};
const DOELGROEP = {
  duo: "Duo / date", kleine_groep: "Kleine groep (3–5)", blacklight: "Blacklight", fluid_art: "Fluid Art",
  spin_art: "Spin Art", teambuilding: "Teambuilding", groepen: "Groepen / vrijgezellen", algemeen: "Algemene vraag",
  cadeaubon: "Cadeaubon",
};
const BETAALD = ["google_ads", "meta_ads"];

const euro = n => {
  const r = Math.round(n * 100) / 100;
  return `€${r.toLocaleString("nl-BE", { minimumFractionDigits: r % 1 ? 2 : 0, maximumFractionDigits: 2 })}`;
};
const iso = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-01`;

export default function Resultaten() {
  const nu = new Date();
  const [maand, setMaand] = useState(new Date(nu.getFullYear(), nu.getMonth(), 1));
  const [rijen, setRijen] = useState(null);
  const [fout, setFout] = useState("");
  const [kosten, setKosten] = useState({ google_ads: "", meta_ads: "" });

  useEffect(() => {
    setRijen(null); setFout("");
    const van = iso(maand), tot = iso(new Date(maand.getFullYear(), maand.getMonth() + 1, 1));
    fetch(`/api/admin/resultaten?van=${van}&tot=${tot}`)
      .then(r => r.json().then(d => (r.ok ? d : Promise.reject(new Error(d.error || "Laden mislukt.")))))
      .then(d => setRijen(d.rijen))
      .catch(e => setFout(e.message));
  }, [maand]);

  const perKanaal = useMemo(() => {
    const m = new Map();
    for (const r of rijen || []) {
      if (!m.has(r.kanaal)) m.set(r.kanaal, { kanaal: r.kanaal, rijen: [], aanvragen: 0, klanten: 0, nieuweKlanten: 0, omzet: 0 });
      const k = m.get(r.kanaal);
      k.rijen.push(r);
      for (const v of ["aanvragen", "klanten", "nieuweKlanten", "omzet"]) k[v] += r[v];
    }
    return [...m.values()].sort((a, b) => b.omzet - a.omzet);
  }, [rijen]);

  const naam = maand.toLocaleDateString("nl-BE", { month: "long", year: "numeric" });
  const schuif = n => setMaand(new Date(maand.getFullYear(), maand.getMonth() + n, 1));

  return (
    <BeheerSchil titel="Resultaten">
      <div className="bh-filters">
        <button type="button" className="bh-knop" onClick={() => schuif(-1)}>‹</button>
        <b style={{ minWidth: 150, textAlign: "center" }}>{naam}</b>
        <button type="button" className="bh-knop" onClick={() => schuif(1)}>›</button>
      </div>

      <div className="bh-kaart">
        <b>Advertentiekosten deze maand</b>
        <div className="bh-filters" style={{ marginTop: 8, marginBottom: 0 }}>
          <label>Google Ads € <input className="bh-veld" style={{ width: 100 }} inputMode="decimal" value={kosten.google_ads} onChange={e => setKosten({ ...kosten, google_ads: e.target.value })} /></label>
          <label>Meta € <input className="bh-veld" style={{ width: 100 }} inputMode="decimal" value={kosten.meta_ads} onChange={e => setKosten({ ...kosten, meta_ads: e.target.value })} /></label>
        </div>
        <p className="bh-uitleg" style={{ margin: "8px 0 0" }}>
          CAC = advertentiekosten ÷ nieuwe klanten via dat kanaal. Een geboekte aanvraag telt als nieuwe klant.
          Telt per aanmaakdatum: een aanvraag van deze maand die later geboekt wordt, komt alsnog bij deze maand.
        </p>
      </div>

      {fout && <p className="bh-fout">{fout}</p>}
      {!rijen && !fout && <p className="bh-stil">Laden…</p>}
      {rijen && rijen.length === 0 && <p className="bh-stil">Nog geen boekingen of aanvragen in {naam}.</p>}
      {perKanaal.length > 0 && (
        <table className="bh-tabel">
          <thead>
            <tr>
              <th>Kanaal / doelgroep</th><th className="getal">Aanvragen</th><th className="getal">Klanten</th>
              <th className="getal">Nieuwe klanten</th><th className="getal">Omzet</th><th className="getal">CAC</th><th className="getal">Omzet per €</th>
            </tr>
          </thead>
          <tbody>
            {perKanaal.map(k => {
              const kost = BETAALD.includes(k.kanaal) ? Number(String(kosten[k.kanaal]).replace(",", ".")) : NaN;
              const heeftKost = Number.isFinite(kost) && kost > 0;
              return [
                <tr key={k.kanaal} className="totaal">
                  <td>{KANAAL[k.kanaal] || k.kanaal}</td>
                  <td className="getal">{k.aanvragen}</td><td className="getal">{k.klanten}</td>
                  <td className="getal">{k.nieuweKlanten}</td><td className="getal">{euro(k.omzet)}</td>
                  <td className="getal">{heeftKost ? (k.nieuweKlanten ? euro(kost / k.nieuweKlanten) : "—") : ""}</td>
                  <td className="getal">{heeftKost ? `€${(k.omzet / kost).toLocaleString("nl-BE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}` : ""}</td>
                </tr>,
                ...k.rijen.map(r => (
                  <tr key={`${k.kanaal}-${r.doelgroep}`}>
                    <td style={{ paddingLeft: 26 }}>{DOELGROEP[r.doelgroep] || r.doelgroep}</td>
                    <td className="getal">{r.aanvragen || ""}</td><td className="getal">{r.klanten || ""}</td>
                    <td className="getal">{r.nieuweKlanten || ""}</td><td className="getal">{r.omzet ? euro(r.omzet) : ""}</td>
                    <td></td><td></td>
                  </tr>
                )),
              ];
            })}
          </tbody>
        </table>
      )}
      <p className="bh-uitleg" style={{ marginTop: 16 }}>
        Het kanaal wordt bepaald bij de boeking of aanvraag, uit de link waarmee de bezoeker op de site kwam (een
        advertentieklik van Google of Meta, of campagnegegevens) en de verwijzende website. De klik-ID's zelf worden
        enkel bewaard als de bezoeker marketingcookies aanvaardde. Wie de site rechtstreeks opent, of tussendoor
        een andere sessie begint, telt als "rechtstreeks". Boekingen van vóór de nieuwe site hebben geen kanaal.
      </p>
    </BeheerSchil>
  );
}

import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Nav from "./Nav";
import Voet from "./Voet";
import { HUISSTIJL_CSS, Regenboog } from "../../lib/huisstijl";
import { ONTWERP_CSS } from "../../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../../lib/website/aanvulling";
import { FotoProvider } from "../Foto";
import { BT } from "./Teksten";
import BewerkTeksten from "./BewerkTeksten";
import { SOORTEN } from "../../lib/contact";
import { haalBron, haalHerkomst } from "../../lib/website/bron";
import { aanvraag } from "../../lib/website/meting";

// Eén contactformulier, drie varianten (lib/contact.js: algemeen,
// teambuilding, groepen). Na versturen gaat de bezoeker naar de eigen
// bedankpagina van dat formulier — die adressen zijn wat Google Ads meet.
export default function ContactFormulier({ soort = "algemeen" }) {
  const def = SOORTEN[soort];
  const router = useRouter();
  const gestart = useRef(Date.now());
  const [form, setForm] = useState(() => {
    const begin = { website: "" };
    for (const v of def.velden) begin[v.naam] = v.type === "checkbox" ? false : (v.standaard || "");
    return begin;
  });
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");

  async function verstuur(e) {
    e.preventDefault();
    setFout("");
    setBezig(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, soort, gestart: gestart.current, bron: haalBron(), herkomst: haalHerkomst() })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Er ging iets mis.");
      // De bedankpagina meldt de aanvraag aan de meting — enkel na een echt
      // verstuurd formulier, niet bij wie de pagina rechtstreeks opent of herlaadt.
      try { window.sessionStorage.setItem("aar-aanvraag", soort); } catch { /* geen opslag */ }
      router.push(`${def.pad}/bedankt`);
    } catch (err) {
      setFout(err.message);
      setBezig(false);
    }
  }

  function veld(v) {
    const id = `ct-${v.naam}`;
    const zet = e => setForm({ ...form, [v.naam]: v.type === "checkbox" ? e.target.checked : e.target.value });
    if (v.type === "checkbox") {
      return (
        <label key={v.naam} className="aar-vink ct-vol">
          <input type="checkbox" checked={form[v.naam]} onChange={zet} /> {v.label}
        </label>
      );
    }
    const label = <label className="ct-label" htmlFor={id}>{v.label}</label>;
    if (v.type === "select") {
      return (
        <div key={v.naam} className={v.volle ? "ct-vol" : ""}>
          {label}
          <select id={id} className="aar-veld ct-select" value={form[v.naam]} onChange={zet}>
            {v.plaatshouder && <option value="">{v.plaatshouder}</option>}
            {v.keuzes.map(k => <option key={k} value={k}>{k}</option>)}
          </select>
        </div>
      );
    }
    if (v.type === "textarea") {
      return (
        <div key={v.naam} className="ct-vol">
          {label}
          <textarea id={id} required={v.verplicht} className="aar-veld" style={{ minHeight: 120 }} value={form[v.naam]} onChange={zet} />
        </div>
      );
    }
    return (
      <div key={v.naam} className={v.volle ? "ct-vol" : ""}>
        {label}
        <input id={id} type={v.type} required={v.verplicht} autoComplete={v.autoComplete}
          placeholder={v.plaatshouder} className="aar-veld" value={form[v.naam]} onChange={zet}
          {...(v.type === "number" ? { min: 1, max: 9999, inputMode: "numeric" } : {})} />
      </div>
    );
  }

  return (
    <PaneelPagina titel={`${def.titel} | Art Attack Room`} beschrijving={def.intro} pad={def.pad}>
      <p className="aar-eyebrow">Art Attack Room</p>
      <h1 className="ct-titel"><BT k={`contact.${soort}.titel`}>{def.titel}</BT></h1>
      <p className="ct-intro"><BT k={`contact.${soort}.intro`}>{def.intro}</BT></p>

      {soort === "algemeen" ? (
        <div className="ct-keuze">
          <a href={SOORTEN.teambuilding.pad} className="ct-keuzeknop" style={{ "--kl": "var(--blauw)" }}>
            <b><BT k="contact.keuze.teambuilding">Teambuilding</BT></b><span><BT k="contact.keuze.teambuilding.sub">Voor bedrijven en teams →</BT></span>
          </a>
          <a href={SOORTEN.groepen.pad} className="ct-keuzeknop" style={{ "--kl": "var(--flamingo)" }}>
            <b><BT k="contact.keuze.groepen">Groep of vrijgezellen</BT></b><span><BT k="contact.keuze.groepen.sub">Grotere groepen →</BT></span>
          </a>
        </div>
      ) : (
        <p className="ct-klein" style={{ marginTop: 10 }}>
          <BT k="contact.bellen">Liever bellen?</BT> <a href="tel:+32469409761" className="aar-link">+32 469 40 97 61</a>
        </p>
      )}

      <form onSubmit={verstuur} className="ct-raster">
        {def.velden.map(veld)}

        {/* Honingpot: onzichtbaar voor mensen, bots vullen het in. */}
        <div className="ct-verborgen" aria-hidden="true">
          <label htmlFor="ct-website">Laat dit veld leeg</label>
          <input id="ct-website" tabIndex={-1} autoComplete="off" value={form.website}
            onChange={e => setForm({ ...form, website: e.target.value })} />
        </div>

        <div className="ct-vol">
          {fout && <p className="ct-fout">{fout}</p>}
          <button type="submit" className="aar-knop" disabled={bezig} style={{ marginTop: 8 }}>
            {bezig ? "Bezig…" : soort === "algemeen" ? "Verstuur bericht →" : "Verstuur aanvraag →"}
          </button>
          <p className="ct-klein" style={{ marginTop: 12 }}>
            <BT k="contact.privacy">We gebruiken je gegevens enkel om je vraag te beantwoorden.</BT>
          </p>
        </div>
      </form>

      {soort === "algemeen" && (
        <div className="ct-info">
          <div><p className="aar-eyebrow"><BT k="contact.info.bel">Bel ons</BT></p><p><a href="tel:+32469409761" className="aar-link">+32 469 40 97 61</a></p></div>
          <div><p className="aar-eyebrow"><BT k="contact.info.adres">Adres</BT></p><p>Oudenaardsesteenweg 701<br />9420 Erpe-Mere</p></div>
        </div>
      )}
    </PaneelPagina>
  );
}

// Bedankpagina na het versturen. Elk formulier heeft er een op een eigen
// adres (/contact/bedankt, /contact/teambuilding/bedankt, ...), zodat Google
// Ads per formulier een conversie kan tellen.
export function ContactBedankt({ soort = "algemeen" }) {
  const def = SOORTEN[soort];
  useEffect(() => {
    try {
      if (window.sessionStorage.getItem("aar-aanvraag") !== soort) return;
      window.sessionStorage.removeItem("aar-aanvraag");
    } catch { return; }
    aanvraag(soort);
  }, [soort]);
  return (
    <PaneelPagina titel={`Bedankt — Art Attack Room`} beschrijving={def.intro} geenIndex>
      <p className="aar-eyebrow">{def.mailLabel}</p>
      <h1 className="ct-titel"><BT k="contact.bedankt.titel">Bedankt</BT></h1>
      <p className="ct-intro">
        <BT k={`contact.${soort}.bedankt`}>{(soort === "algemeen" ? "Je bericht is goed aangekomen." : "Je aanvraag is goed aangekomen.") + " We antwoorden zo snel mogelijk."}</BT>
      </p>
      <p className="ct-klein" style={{ marginTop: 18 }}>
        <BT k="contact.bedankt.agenda" html={'Ondertussen al eens in de <a href="/boeken" class="aar-link">agenda</a> kijken?'} />
      </p>
    </PaneelPagina>
  );
}

function PaneelPagina({ titel, beschrijving, geenIndex, pad, children }) {
  return (
    <>
      <Head>
        <title>{titel}</title>
        <meta name="description" content={beschrijving} />
        {geenIndex && <meta name="robots" content="noindex" />}
        {pad && <link rel="canonical" href={`https://www.artattackroom.be${pad}`} />}
      </Head>
      <style dangerouslySetInnerHTML={{ __html: ONTWERP_CSS + HUISSTIJL_CSS + AANVULLING_CSS + CONTACT_CSS }} />
      <Nav huidig="contact" />
      <FotoProvider bewerkbaar>
        <BewerkTeksten />
        <main className="aar paneel-main">
          <div className="aar-wrap">
            <div className="aar-paneel">
              <Regenboog />
              <div className="aar-paneel-in">{children}</div>
            </div>
          </div>
        </main>
      </FotoProvider>
      <Voet />
    </>
  );
}

const CONTACT_CSS = `
  .aar p { margin: 0; }
  .aar input, .aar textarea, .aar select, .aar button { font-family: 'Inter', Helvetica, Arial, sans-serif; }
  .ct-titel { font-size: 34px; margin: 0 0 12px; }
  .ct-intro { color: #ddd9d1; font-size: 15.5px; }
  .ct-klein { color: var(--muted); font-size: 13.5px; }
  .ct-raster { display: grid; grid-template-columns: 1fr 1fr; gap: 0 10px; margin-top: 22px; }
  .ct-raster > div > .aar-veld { margin-bottom: 10px; }
  .ct-vol { grid-column: 1 / -1; }
  .ct-label { display: block; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; font-weight: 600; color: var(--muted); margin: 4px 0 6px; }
  .ct-select { appearance: none; -webkit-appearance: none; cursor: pointer;
    background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
    background-position: calc(100% - 18px) 50%, calc(100% - 13px) 50%; background-size: 5px 5px; background-repeat: no-repeat; padding-right: 36px; }
  .ct-keuze { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 18px; }
  .ct-keuzeknop { display: block; padding: 13px 14px; background: var(--ink); border: 1px solid var(--rand); border-left: 4px solid var(--kl); border-radius: 2px; transition: background .15s; }
  .ct-keuzeknop:hover { background: #1a1a1e; }
  .ct-keuzeknop b { display: block; font-weight: 600; font-size: 14.5px; }
  .ct-keuzeknop span { display: block; font-size: 12.5px; color: var(--muted); margin-top: 2px; }
  .ct-info { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin-top: 22px; padding-top: 16px; border-top: 1px solid var(--rand); font-size: 14.5px; }
  .ct-info .aar-eyebrow { margin-bottom: 4px; }
  .ct-fout { color: #ff8a7a; font-size: 14px; font-weight: 400; margin: 6px 0 4px; }
  .ct-verborgen { position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden; }
  @media (max-width: 420px) { .ct-raster, .ct-keuze, .ct-info { grid-template-columns: 1fr; } }
`;

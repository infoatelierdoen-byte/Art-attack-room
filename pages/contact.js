import Head from "next/head";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/router";
import Nav from "../components/website/Nav";
import Voet from "../components/website/Voet";
import { HUISSTIJL_CSS, Regenboog } from "../lib/huisstijl";
import { ONTWERP_CSS } from "../lib/website/ontwerpCss";
import { AANVULLING_CSS } from "../lib/website/aanvulling";
import { ONDERWERPEN } from "../lib/contact";

// Contactpagina van de nieuwe website, in hetzelfde ontwerp als /boeken.
// Berichten gaan via /api/contact als mail naar artattackroom@gmail.com.
// ?onderwerp=groep vult "Grote groep" al in (link vanuit de boekingsmodule).
const VOORINVULLING = { groep: ONDERWERPEN[0] };

export default function Contact() {
  const router = useRouter();
  const gestart = useRef(Date.now());
  const [form, setForm] = useState({
    naam: "", email: "", telefoon: "", onderwerp: "Andere vraag",
    datum: "", personen: "", bericht: "", website: ""
  });
  const [bezig, setBezig] = useState(false);
  const [fout, setFout] = useState("");
  const [verstuurd, setVerstuurd] = useState(false);

  useEffect(() => {
    const o = VOORINVULLING[router.query.onderwerp];
    if (o) setForm(f => ({ ...f, onderwerp: o }));
  }, [router.query.onderwerp]);

  const zet = veld => e => setForm({ ...form, [veld]: e.target.value });

  async function verstuur(e) {
    e.preventDefault();
    setFout("");
    setBezig(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, gestart: gestart.current })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || "Er ging iets mis.");
      setVerstuurd(true);
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (err) {
      setFout(err.message);
    } finally {
      setBezig(false);
    }
  }

  const toonGroep = form.onderwerp !== "Andere vraag" && form.onderwerp !== "Een bestaande boeking" && form.onderwerp !== "Cadeaubon";

  return (
    <>
      <Head>
        <title>Contact — Art Attack Room</title>
        <meta name="description" content="Een vraag over een workshop, een grote groep of een teambuilding? Stuur Art Attack Room een bericht of bel +32 469 40 97 61." />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: ONTWERP_CSS + HUISSTIJL_CSS + AANVULLING_CSS + PAGINA_CSS }} />

      <Nav huidig="contact" />

      <main className="aar paneel-main">
        <div className="aar-wrap">
          <div className="aar-paneel">
            <Regenboog />
            <div className="aar-paneel-in">
              <p className="aar-eyebrow">Art Attack Room</p>
              <h1 className="ct-titel">{verstuurd ? "Bedankt" : "Contact"}</h1>

              {verstuurd ? (
                <>
                  <p className="ct-intro">Je bericht is goed aangekomen. We antwoorden zo snel mogelijk.</p>
                  <p className="ct-klein" style={{ marginTop: 18 }}>
                    Ondertussen al eens in de <a href="/boeken" className="aar-link">agenda</a> kijken?
                  </p>
                </>
              ) : (
                <>
                  <p className="ct-intro">Een vraag over een workshop, een grote groep of een teambuilding? Stuur ons een bericht.</p>

                  <div className="ct-info">
                    <div>
                      <p className="aar-eyebrow">Bel ons</p>
                      <p><a href="tel:+32469409761" className="aar-link">+32 469 40 97 61</a></p>
                    </div>
                    <div>
                      <p className="aar-eyebrow">Adres</p>
                      <p>Oudenaardsesteenweg 701<br />9420 Erpe-Mere</p>
                    </div>
                  </div>

                  <form onSubmit={verstuur} noValidate={false}>
                    <input required placeholder="Naam" autoComplete="name" className="aar-veld" value={form.naam} onChange={zet("naam")} />
                    <input required type="email" placeholder="E-mail" autoComplete="email" className="aar-veld" value={form.email} onChange={zet("email")} />
                    <input type="tel" placeholder="Telefoon (optioneel)" autoComplete="tel" className="aar-veld" value={form.telefoon} onChange={zet("telefoon")} />

                    <label className="ct-label" htmlFor="ct-onderwerp">Waarover gaat het?</label>
                    <select id="ct-onderwerp" className="aar-veld ct-select" value={form.onderwerp} onChange={zet("onderwerp")}>
                      {ONDERWERPEN.map(o => <option key={o} value={o}>{o}</option>)}
                    </select>

                    {toonGroep && (
                      <div className="ct-twee">
                        <div>
                          <label className="ct-label" htmlFor="ct-datum">Gewenste datum (optioneel)</label>
                          <input id="ct-datum" type="date" className="aar-veld" value={form.datum} onChange={zet("datum")} />
                        </div>
                        <div>
                          <label className="ct-label" htmlFor="ct-personen">Aantal personen</label>
                          <input id="ct-personen" type="number" min="1" max="9999" inputMode="numeric" className="aar-veld" value={form.personen} onChange={zet("personen")} />
                        </div>
                      </div>
                    )}

                    <textarea required placeholder="Je bericht" className="aar-veld" style={{ minHeight: 140 }} value={form.bericht} onChange={zet("bericht")} />

                    {/* Honingpot: onzichtbaar voor mensen, bots vullen het in. */}
                    <div className="ct-verborgen" aria-hidden="true">
                      <label htmlFor="ct-website">Laat dit veld leeg</label>
                      <input id="ct-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={zet("website")} />
                    </div>

                    {fout && <p className="ct-fout">{fout}</p>}

                    <button type="submit" className="aar-knop" disabled={bezig} style={{ marginTop: 8 }}>
                      {bezig ? "Bezig…" : "Verstuur bericht →"}
                    </button>
                    <p className="ct-klein" style={{ marginTop: 12 }}>
                      We gebruiken je gegevens enkel om je vraag te beantwoorden.
                    </p>
                  </form>
                </>
              )}
            </div>
          </div>
        </div>
      </main>

      <Voet />
    </>
  );
}

const PAGINA_CSS = `
  .aar p { margin: 0; }
  .ct-titel { font-size: 34px; margin: 0 0 12px; }
  .ct-intro { color: #ddd9d1; font-size: 15.5px; }
  .ct-klein { color: var(--muted); font-size: 13.5px; }
  .ct-info { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; margin: 20px 0 22px; padding: 16px 0; border-top: 1px solid var(--rand); border-bottom: 1px solid var(--rand); font-size: 14.5px; }
  .ct-info .aar-eyebrow { margin-bottom: 4px; }
  .ct-label { display: block; font-size: 11px; letter-spacing: .14em; text-transform: uppercase; font-weight: 600; color: var(--muted); margin: 4px 0 6px; }
  .ct-select { appearance: none; -webkit-appearance: none; cursor: pointer;
    background-image: linear-gradient(45deg, transparent 50%, var(--muted) 50%), linear-gradient(135deg, var(--muted) 50%, transparent 50%);
    background-position: calc(100% - 18px) 50%, calc(100% - 13px) 50%; background-size: 5px 5px; background-repeat: no-repeat; padding-right: 36px; }
  .ct-twee { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
  .ct-fout { color: #ff8a7a; font-size: 14px; font-weight: 400; margin: 6px 0 4px; }
  .ct-verborgen { position: absolute; left: -10000px; width: 1px; height: 1px; overflow: hidden; }
  .aar input, .aar textarea, .aar select, .aar button { font-family: 'Inter', Helvetica, Arial, sans-serif; }
  @media (max-width: 420px) { .ct-info, .ct-twee { grid-template-columns: 1fr; } }
`;

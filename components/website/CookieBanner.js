import Head from "next/head";
import { useEffect, useState } from "react";
import { STANDAARD_SCRIPT, OPEN_EVENT, leesKeuze, bewaarKeuze } from "../../lib/website/toestemming";
import { LINKS } from "../../lib/website/links";

// Cookiebanner van de website. Eerste laag: korte uitleg met de doeleinden
// en twee even grote knoppen (accepteren / weigeren) plus "Instellingen".
// Tweede laag: per soort aan- of uitzetten. Geen cookiemuur: de site blijft
// bruikbaar, de banner staat onderaan en bedekt de inhoud niet volledig.
export default function CookieBanner() {
  const [zichtbaar, setZichtbaar] = useState(false);
  const [details, setDetails] = useState(false);
  const [statistiek, setStatistiek] = useState(false);
  const [marketing, setMarketing] = useState(false);

  useEffect(() => {
    const k = leesKeuze();
    if (!k) setZichtbaar(true);
    function heropen() {
      const huidig = leesKeuze();
      setStatistiek(!!huidig?.statistiek);
      setMarketing(!!huidig?.marketing);
      setDetails(true);
      setZichtbaar(true);
    }
    window.addEventListener(OPEN_EVENT, heropen);
    return () => window.removeEventListener(OPEN_EVENT, heropen);
  }, []);

  function kies(k) {
    bewaarKeuze(k);
    setZichtbaar(false);
    setDetails(false);
  }

  return (
    <>
      <Head>
        <script id="consent-standaard" dangerouslySetInnerHTML={{ __html: STANDAARD_SCRIPT }} />
      </Head>
      {zichtbaar && (
        <div className="aar-vars ck" role="dialog" aria-modal="false" aria-labelledby="ck-titel">
          <style dangerouslySetInnerHTML={{ __html: CSS }} />
          <div className="ck-regenboog" aria-hidden="true"><i /><i /><i /><i /><i /><i /></div>
          <div className="ck-in">
            <p id="ck-titel" className="ck-titel">Cookies</p>
            {!details ? (
              <p className="ck-tekst">
                We gebruiken noodzakelijke cookies om de site te laten werken. Met jouw toestemming
                meten we ook hoe de site gebruikt wordt (statistieken) en welke advertenties
                bezoekers naar ons brengen (marketing, via Google).{" "}
                <a href={LINKS.privacy} className="ck-link">Meer in ons privacybeleid</a>.
              </p>
            ) : (
              <div className="ck-soorten">
                <Soort titel="Noodzakelijk" uitleg="Laten de site en het boeken werken, en onthouden deze keuze. Altijd aan." aan vast />
                <Soort titel="Statistieken" uitleg="Meten hoe bezoekers de site gebruiken, zodat we ze kunnen verbeteren."
                  aan={statistiek} wissel={() => setStatistiek(!statistiek)} />
                <Soort titel="Marketing" uitleg="Meten welke Google-advertenties tot een boeking of aanvraag leiden, en advertenties afstemmen."
                  aan={marketing} wissel={() => setMarketing(!marketing)} />
              </div>
            )}

            <div className="ck-knoppen">
              <button type="button" className="ck-knop ck-ja" onClick={() => kies({ statistiek: true, marketing: true })}>
                Alles accepteren
              </button>
              <button type="button" className="ck-knop ck-nee" onClick={() => kies({ statistiek: false, marketing: false })}>
                Alles weigeren
              </button>
            </div>
            {!details ? (
              <button type="button" className="ck-instel" onClick={() => setDetails(true)}>Instellingen</button>
            ) : (
              <button type="button" className="ck-instel" onClick={() => kies({ statistiek, marketing })}>Mijn keuze bewaren</button>
            )}
          </div>
        </div>
      )}
    </>
  );
}

function Soort({ titel, uitleg, aan, wissel, vast }) {
  return (
    <label className={`ck-soort${vast ? " ck-vast" : ""}`}>
      <span className="ck-soort-tekst"><b>{titel}</b><span>{uitleg}</span></span>
      <input type="checkbox" checked={!!aan} disabled={vast} onChange={wissel} />
      <span className="ck-schakel" aria-hidden="true" />
    </label>
  );
}

const CSS = `
  .ck { position: fixed; z-index: 300; left: 16px; bottom: 16px; width: min(440px, calc(100vw - 32px));
    background: var(--ink2); color: var(--paper); border: 1px solid var(--rand); border-radius: 2px;
    box-shadow: 0 24px 60px rgba(0,0,0,.6); font-family: 'Inter', Helvetica, Arial, sans-serif; overflow: hidden; }
  .ck-regenboog { display: flex; height: 4px; }
  .ck-regenboog i { flex: 1; }
  .ck-regenboog i:nth-child(1) { background: var(--koraal); } .ck-regenboog i:nth-child(2) { background: var(--flamingo); }
  .ck-regenboog i:nth-child(3) { background: var(--violet); } .ck-regenboog i:nth-child(4) { background: var(--blauw); }
  .ck-regenboog i:nth-child(5) { background: var(--turkoois); } .ck-regenboog i:nth-child(6) { background: var(--geel); }
  .ck-in { padding: 18px 20px 16px; }
  .ck-titel { margin: 0 0 8px; font-family: 'Archivo Black', Impact, sans-serif; text-transform: uppercase; font-size: 18px; letter-spacing: -.01em; }
  .ck-tekst { margin: 0; font-size: 14px; line-height: 1.55; font-weight: 300; color: #ddd9d1; }
  .ck-link { color: var(--paper); text-decoration: underline; text-decoration-color: var(--koraal); text-underline-offset: 3px; }
  .ck-knoppen { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; margin-top: 16px; }
  .ck-knop { padding: 13px 10px; border-radius: 2px; font-family: inherit; font-weight: 700; font-size: 12.5px;
    letter-spacing: .08em; text-transform: uppercase; cursor: pointer; transition: background .15s, color .15s; }
  /* accepteren valt het meest op; weigeren is even groot en goed leesbaar */
  .ck-ja { background: var(--koraal); color: #fff; border: 1px solid var(--koraal); }
  .ck-ja:hover { background: var(--flamingo); border-color: var(--flamingo); }
  .ck-nee { background: transparent; color: var(--paper); border: 1px solid rgba(255,255,255,.55); }
  .ck-nee:hover { background: rgba(255,255,255,.08); border-color: var(--paper); }
  .ck-instel { display: block; margin: 12px auto 0; background: none; border: none; color: var(--muted); font-family: inherit;
    font-size: 12px; font-weight: 600; letter-spacing: .12em; text-transform: uppercase; cursor: pointer; text-decoration: underline; text-underline-offset: 3px; }
  .ck-instel:hover { color: var(--paper); }
  .ck button:focus-visible, .ck a:focus-visible, .ck-soort input:focus-visible + .ck-schakel { outline: 2px solid var(--geel); outline-offset: 2px; }
  .ck-soorten { display: flex; flex-direction: column; gap: 2px; }
  .ck-soort { position: relative; display: flex; align-items: center; gap: 14px; padding: 10px 0; border-bottom: 1px solid var(--rand); cursor: pointer; }
  .ck-soort:last-child { border-bottom: none; }
  .ck-vast { cursor: default; }
  .ck-soort-tekst { flex: 1; font-size: 13px; line-height: 1.45; color: var(--muted); font-weight: 300; }
  .ck-soort-tekst b { display: block; color: var(--paper); font-weight: 600; font-size: 14px; margin-bottom: 2px; }
  .ck-soort input { position: absolute; opacity: 0; width: 1px; height: 1px; }
  .ck-schakel { flex: none; width: 40px; height: 22px; border-radius: 11px; background: #3a3a40; position: relative; transition: background .15s; }
  .ck-schakel::after { content: ""; position: absolute; top: 3px; left: 3px; width: 16px; height: 16px; border-radius: 50%; background: #fff; transition: transform .15s; }
  .ck-soort input:checked + .ck-schakel { background: var(--turkoois); }
  .ck-soort input:checked + .ck-schakel::after { transform: translateX(18px); }
  .ck-vast .ck-schakel { opacity: .55; }
  @media (max-width: 480px) { .ck { left: 8px; bottom: 8px; width: calc(100vw - 16px); } .ck-knop { font-size: 11.5px; letter-spacing: .05em; padding: 13px 6px; } }
`;

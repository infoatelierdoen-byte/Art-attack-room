import Head from "next/head";
import { useEffect, useState } from "react";

// Eenvoudige schil voor de extra back-endpagina's (aanvragen, leads):
// controleert of er een Admin aangemeld is, met een kop en een terugknop.
export default function BeheerSchil({ titel, children }) {
  const [rol, setRol] = useState(null);
  useEffect(() => {
    fetch("/api/auth/me").then(r => (r.ok ? r.json() : null)).then(d => setRol(d?.role || "geen")).catch(() => setRol("geen"));
  }, []);

  return (
    <div className="bh">
      <Head>
        <title>{`${titel} — Art Attack Room`}</title>
        <meta name="robots" content="noindex, nofollow" />
      </Head>
      <style dangerouslySetInnerHTML={{ __html: BEHEER_CSS }} />
      <header className="bh-kop">
        <a href="/backend" className="bh-knop">← Agenda</a>
        <h1>{titel}</h1>
        <nav>
          <a href="/backend/aanvragen" className="bh-knop">Aanvragen</a>
          <a href="/backend/leads" className="bh-knop">Leads</a>
        </nav>
      </header>
      <main className="bh-in">
        {rol === null && <p className="bh-stil">Laden…</p>}
        {rol && rol !== "admin" && (
          <p>Deze pagina is enkel voor Admin. <a href="/backend">Meld je aan via de back-end</a>.</p>
        )}
        {rol === "admin" && children}
      </main>
    </div>
  );
}

export const BEHEER_CSS = `
  body { margin: 0; background: #f6f5f2; color: #1d1c1a; font: 15px/1.5 Inter, Helvetica, Arial, sans-serif; }
  .bh-kop { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; padding: 14px 22px; background: #fff; border-bottom: 1px solid #e4e1db; }
  .bh-kop h1 { font-size: 20px; margin: 0; flex: 1; }
  .bh-kop nav { display: flex; gap: 8px; }
  .bh-knop { padding: 7px 12px; border-radius: 8px; border: 1px solid #d9d5ce; background: #fff; color: #1d1c1a; text-decoration: none; font-size: 14px; cursor: pointer; }
  .bh-knop:hover { background: #f0eee9; }
  .bh-knop.hoofd { background: #1d1c1a; color: #fff; border-color: #1d1c1a; }
  .bh-in { max-width: 1200px; margin: 0 auto; padding: 22px; }
  .bh-stil { color: #77736c; }
  .bh-fout { color: #b3261e; }
  .bh-filters { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; margin-bottom: 16px; }
  .bh-tabel { width: 100%; border-collapse: collapse; background: #fff; border: 1px solid #e4e1db; }
  .bh-tabel th, .bh-tabel td { text-align: left; padding: 9px 11px; border-bottom: 1px solid #eeebe5; vertical-align: top; font-size: 14px; }
  .bh-tabel th { background: #faf9f6; font-weight: 600; font-size: 12.5px; text-transform: uppercase; letter-spacing: .04em; color: #5f5b55; }
  .bh-tabel td.getal, .bh-tabel th.getal { text-align: right; white-space: nowrap; }
  .bh-tabel tr.totaal td { font-weight: 700; background: #faf9f6; }
  .bh-label { display: inline-block; padding: 2px 8px; border-radius: 999px; font-size: 12px; background: #eeebe5; }
  .bh-label.nieuw { background: #fde7c2; } .bh-label.offerte { background: #dbe8ff; }
  .bh-label.geboekt { background: #d4f2dc; } .bh-label.geen { background: #eee; color: #77736c; }
  .bh-veld { padding: 6px 8px; border: 1px solid #d9d5ce; border-radius: 6px; font: inherit; }
  .bh-kaart { background: #fff; border: 1px solid #e4e1db; padding: 16px 18px; margin-bottom: 16px; }
  .bh-uitleg { color: #5f5b55; font-size: 14px; max-width: 80ch; }
  .bh-tegels { display: grid; grid-template-columns: repeat(5, 1fr); gap: 10px; margin: 0 0 18px; }
  .bh-tegel { background: #fff; border: 1px solid #e4e1db; padding: 12px 14px; }
  .bh-tegel span { display: block; font-size: 12.5px; color: #5f5b55; }
  .bh-tegel b { display: block; font-size: 22px; margin-top: 2px; }
  .bh-tegel small { color: #77736c; font-size: 11.5px; }
  .bh-form { display: grid; grid-template-columns: repeat(3, 1fr); gap: 10px 14px; margin-top: 10px; }
  .bh-form label { display: flex; flex-direction: column; gap: 4px; font-size: 13px; color: #5f5b55; }
  .bh-form .bh-veld { color: #1d1c1a; }
  .bh-vol { grid-column: 1 / -1; }
  .bh-form fieldset { border: 1px solid #e4e1db; padding: 8px 12px; display: flex; flex-wrap: wrap; gap: 6px 16px; }
  .bh-form legend { font-size: 13px; color: #5f5b55; padding: 0 4px; }
  .bh-form label.bh-vink { flex-direction: row; align-items: center; gap: 6px; color: #1d1c1a; font-size: 14px; }
  .bh-tussenkop { font-size: 17px; margin: 28px 0 10px; }
  @media (max-width: 900px) { .bh-tegels { grid-template-columns: repeat(2, 1fr); } .bh-form { grid-template-columns: 1fr 1fr; } }
  @media (max-width: 760px) { .bh-tabel { font-size: 13px; } .bh-in { padding: 12px; overflow-x: auto; } .bh-tabel th, .bh-tabel td { padding: 8px 7px; } .bh-verberg-gsm { display: none; } .bh-form { grid-template-columns: 1fr; } }
`;

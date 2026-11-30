import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { srcsetVoor, STANDAARD_SIZES } from "../lib/website/beeld";

// Foto's die Robin rechtstreeks op de site kan vervangen (Robin, nov 2026).
//
//   <FotoProvider bewerkbaar>        rond een pagina; haalt de eigen foto's op
//                                    en toont voor een aangemelde Admin de
//                                    knop "Bewerkmodus"
//   <BewerkbareFoto plaats="…" />    één foto op de site
//
// In bewerkmodus kan je bij elke foto:
//   - een foto van je computer erop slepen (of "Foto kiezen", ook op gsm)
//   - een foto naar een andere plaats slepen: de twee wisselen
//   - het belangrijkste punt aanduiden, zodat het in elke uitsnede in beeld blijft
//   - de vorige foto terugzetten
// Foto's worden in de browser verkleind (max. 2400 px, webp) vóór het opladen.

const FotoContext = createContext({ plaatsen: {}, bewerk: false, actie: null });
const SLEEP_TYPE = "application/x-aar-fotoplaats";
const MAX_ZIJDE = 2400;

// `begin`: de eigen foto's zoals de server ze al kende (bij het bouwen van de
// pagina), zodat ze meteen zichtbaar zijn en niet pas na het ophalen.
export function FotoProvider({ bewerkbaar = false, begin = null, children }) {
  const [plaatsen, setPlaatsen] = useState(begin || {});
  const [isAdmin, setIsAdmin] = useState(false);
  const [bewerk, setBewerk] = useState(false);

  useEffect(() => {
    const laad = vers => fetch(vers ? `/api/fotos?vers=${Date.now()}` : "/api/fotos", vers ? { cache: "no-store" } : undefined)
      .then(r => r.json()).then(d => setPlaatsen(d.plaatsen || {})).catch(() => {});
    laad(false);
    if (!bewerkbaar) return;
    fetch("/api/auth/me").then(r => (r.ok ? r.json() : null)).then(d => {
      if (d && d.role === "admin") {
        setIsAdmin(true);
        // Bezoekers krijgen de lijst uit de cache (tot 30 s oud); wie bewerkt,
        // wil na herladen meteen de laatste stand zien.
        laad(true);
        // De knop "Website bewerken" in de back-end opent de site met ?bewerk=1.
        const url = new URL(window.location.href);
        if (url.searchParams.get("bewerk") === "1") {
          try { window.sessionStorage.setItem("aar-bewerk", "1"); } catch { /* geen opslag */ }
          url.searchParams.delete("bewerk");
          window.history.replaceState(window.history.state, "", url.pathname + url.search + url.hash);
        }
        try { setBewerk(window.sessionStorage.getItem("aar-bewerk") === "1"); } catch { /* geen opslag */ }
      }
    }).catch(() => {});
  }, [bewerkbaar]);

  function zetBewerk(aan) {
    setBewerk(aan);
    try { window.sessionStorage.setItem("aar-bewerk", aan ? "1" : "0"); } catch { /* geen opslag */ }
  }

  const actie = useCallback(async body => {
    const res = await fetch("/api/admin/fotos", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 413) throw new Error("Deze foto is te groot om op te laden.");
      if (res.status === 401 || res.status === 403) throw new Error("Je bent niet (meer) aangemeld als Admin. Meld je opnieuw aan via /backend.");
      throw new Error(data.error || `Opladen mislukt (foutcode ${res.status}).`);
    }
    setPlaatsen(data.plaatsen || {});
  }, []);

  return (
    <FotoContext.Provider value={{ plaatsen, bewerk: isAdmin && bewerk, actie }}>
      {children}
      {isAdmin && (
        <>
          <style dangerouslySetInnerHTML={{ __html: BEWERK_CSS }} />
          <div className="bw-beheer">
            <a className="bw-terug" href="/backend">← Back-end</a>
            <button type="button" className={`bw-schakel${bewerk ? " bw-aan" : ""}`} onClick={() => zetBewerk(!bewerk)}>
              {bewerk ? "✓ Bewerkmodus aan" : "✎ Bewerkmodus"}
            </button>
          </div>
        </>
      )}
    </FotoContext.Provider>
  );
}

// Verkleint een gekozen of gesleepte foto in de browser. createImageBitmap
// leest de draaiing uit de foto (gsm-foto's staan anders soms op hun kant).
async function maakKlaar(bestand) {
  if (/\.(heic|heif)$/i.test(bestand.name || "") || /heic|heif/i.test(bestand.type)) {
    // Chrome en Firefox kunnen geen HEIC (iPhone-formaat) openen.
    try { await createImageBitmap(bestand); } catch {
      throw new Error("Dit is een HEIC-foto (iPhone-formaat), die je browser niet kan openen. Exporteer ze eerst als JPG (in Foto's: Archief › Exporteer), of open deze pagina in Safari.");
    }
  }
  if (bestand.type && !bestand.type.startsWith("image/")) throw new Error("Dit is geen foto.");
  let beeld;
  try {
    beeld = await createImageBitmap(bestand, { imageOrientation: "from-image" });
  } catch {
    throw new Error("Je browser kan dit fototype niet openen. Probeer een JPG of PNG (op een iPhone: Instellingen › Camera › Formaten › Meest compatibel).");
  }
  const schaal = Math.min(1, MAX_ZIJDE / Math.max(beeld.width, beeld.height));
  const b = Math.round(beeld.width * schaal), h = Math.round(beeld.height * schaal);
  const canvas = document.createElement("canvas");
  canvas.width = b; canvas.height = h;
  canvas.getContext("2d").drawImage(beeld, 0, 0, b, h);
  let blob = await new Promise(r => canvas.toBlob(r, "image/webp", 0.82));
  if (!blob || blob.type !== "image/webp") blob = await new Promise(r => canvas.toBlob(r, "image/jpeg", 0.85));
  const data = await new Promise((ok, fout) => {
    const lezer = new FileReader();
    lezer.onload = () => ok(String(lezer.result).split(",")[1]);
    lezer.onerror = fout;
    lezer.readAsDataURL(blob);
  });
  return { mime: blob.type, data, breedte: b, hoogte: h };
}

export function BewerkbareFoto({ plaats, standaard, className = "", label }) {
  const { plaatsen, bewerk, actie } = useContext(FotoContext);
  const eigen = plaatsen[plaats];
  const src = eigen ? eigen.url : standaard?.src;
  const alt = (eigen && eigen.alt) || standaard?.alt || "";
  const fx = eigen ? eigen.focusX : 0.5, fy = eigen ? eigen.focusY : 0.5;

  const [bezig, setBezig] = useState("");
  const [fout, setFout] = useState("");
  const [richten, setRichten] = useState(false);
  const [erboven, setErboven] = useState(false);
  const kiezer = useRef(null);
  const beeldRef = useRef(null);

  if (!bewerk) {
    if (!src) return null;
    const set = srcsetVoor(src);
    return (
      <img src={src} srcSet={set} sizes={set ? STANDAARD_SIZES : undefined} alt={alt} className={className}
        loading={plaats === "home.hero" ? undefined : "lazy"} decoding="async"
        style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }} />
    );
  }

  async function doe(tekst, fn) {
    setFout(""); setBezig(tekst);
    try { await fn(); } catch (e) { setFout(e.message); } finally { setBezig(""); }
  }

  function nieuwBestand(bestand) {
    if (!bestand) return;
    doe("Foto klaarmaken en opladen…", async () => {
      const klaar = await maakKlaar(bestand);
      await actie({ actie: "zet", plaats, ...klaar, focusX: 0.5, focusY: 0.5 });
    });
  }

  function opLos(e) {
    e.preventDefault();
    setErboven(false);
    const van = e.dataTransfer.getData(SLEEP_TYPE);
    if (van) {
      if (van !== plaats) doe("Foto's wisselen…", () => actie({ actie: "wissel", van, naar: plaats }));
      return;
    }
    const bestand = e.dataTransfer.files && e.dataTransfer.files[0];
    if (!bestand) {
      // Bv. vanuit de app Foto's op een Mac of vanuit een andere website komt
      // er soms geen echt bestand mee.
      setFout("Er kwam geen fotobestand mee. Sleep de foto vanuit een map (Finder of Verkenner), of gebruik \"Foto kiezen\".");
      return;
    }
    nieuwBestand(bestand);
  }

  function klikOpBeeld(e) {
    if (!richten || !beeldRef.current) return;
    const r = beeldRef.current.getBoundingClientRect();
    // De foto is uitgesneden (object-fit: cover); voor het belangrijkste punt
    // telt de plaats binnen het zichtbare kader — goed genoeg om "hier" aan te wijzen.
    const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
    setRichten(false);
    doe("Belangrijkste punt bewaren…", () => actie({ actie: "focus", plaats, focusX: x, focusY: y }));
  }

  return (
    <div
      className={`bw-kader${erboven ? " bw-erboven" : ""}${richten ? " bw-richten" : ""}`}
      onDragOver={e => { e.preventDefault(); setErboven(true); }}
      onDragLeave={() => setErboven(false)}
      onDrop={opLos}
    >
      {src ? (
        <img
          ref={beeldRef}
          src={src}
          alt={alt}
          className={className}
          style={{ objectPosition: `${fx * 100}% ${fy * 100}%` }}
          draggable={!!eigen}
          onDragStart={e => { e.dataTransfer.setData(SLEEP_TYPE, plaats); e.dataTransfer.effectAllowed = "move"; }}
          onClick={klikOpBeeld}
        />
      ) : (
        <div className={`${className} bw-leeg`}>Sleep hier een foto naartoe</div>
      )}
      {eigen && !richten && <span className="bw-punt" style={{ left: `${fx * 100}%`, top: `${fy * 100}%` }} aria-hidden="true" />}

      <div className="bw-label">{label || plaats}{!eigen && src ? " · standaardfoto" : ""}</div>
      {(erboven || bezig || richten) && (
        <div className="bw-melding">
          {bezig || (richten ? "Klik op het belangrijkste punt van de foto" : "Laat los om deze foto te plaatsen")}
        </div>
      )}

      <div className="bw-balk">
        <button type="button" onClick={() => kiezer.current?.click()}>Foto kiezen</button>
        {eigen && <button type="button" onClick={() => setRichten(!richten)}>{richten ? "Annuleren" : "Belangrijkste punt"}</button>}
        {eigen && (
          <button type="button" title="Korte beschrijving voor Google en voor wie slecht ziet"
            onClick={() => {
              const nieuw = window.prompt("Beschrijf kort wat er op de foto staat (voor Google en voor wie slecht ziet):", eigen.alt || standaard?.alt || "");
              if (nieuw !== null) doe("Beschrijving bewaren…", () => actie({ actie: "alt", plaats, alt: nieuw }));
            }}>Beschrijving</button>
        )}
        <button type="button" onClick={() => doe("Terugzetten…", () => actie({ actie: "terug", plaats }))}>Vorige terugzetten</button>
      </div>
      {fout && (
        <div className="bw-fout" role="alert">
          {fout}
          <button type="button" onClick={() => setFout("")} aria-label="Melding sluiten">×</button>
        </div>
      )}
      <input ref={kiezer} type="file" accept="image/*" hidden onChange={e => { nieuwBestand(e.target.files[0]); e.target.value = ""; }} />
    </div>
  );
}

// Opmaak van de bewerkmodus zelf: geel, zodat ze nooit met het ontwerp
// verward wordt. Bezoekers zien hier nooit iets van.
const BEWERK_CSS = `
  .bw-beheer { position: fixed; right: 16px; bottom: 16px; z-index: 400; display: flex; gap: 8px; align-items: stretch; }
  .bw-terug { display: flex; align-items: center; padding: 0 14px; border: 2px solid #FFC93C; background: #0b0b0d; color: #FFC93C;
    font: 700 12px/1 'Inter', Helvetica, Arial, sans-serif; letter-spacing: .1em; text-transform: uppercase; text-decoration: none;
    border-radius: 2px; box-shadow: 0 12px 30px rgba(0,0,0,.5); }
  .bw-schakel { padding: 12px 16px; border-radius: 2px;
    border: 2px solid #FFC93C; background: #0b0b0d; color: #FFC93C; font: 700 12px/1 'Inter', Helvetica, Arial, sans-serif;
    letter-spacing: .1em; text-transform: uppercase; cursor: pointer; box-shadow: 0 12px 30px rgba(0,0,0,.5); }
  .bw-schakel.bw-aan { background: #FFC93C; color: #0b0b0d; }
  .bw-kader { position: relative; outline: 2px dashed #FFC93C; outline-offset: -2px; }
  .bw-kader img { display: block; cursor: grab; }
  .bw-richten img { cursor: crosshair; }
  .bw-erboven { outline: 3px solid #FFC93C; }
  .bw-erboven img, .bw-erboven .bw-leeg { filter: brightness(.45); }
  .bw-leeg { display: flex; align-items: center; justify-content: center; min-height: 170px; background: repeating-linear-gradient(45deg, #141417 0 12px, #1a1a1e 12px 24px);
    color: #FFC93C; font: 600 13px 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; }
  .bw-label { position: absolute; top: 8px; left: 8px; max-width: calc(100% - 16px); padding: 4px 8px; background: #FFC93C; color: #0b0b0d;
    font: 700 10.5px/1.3 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; pointer-events: none; }
  .bw-melding { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: 20px;
    color: #fff; font: 700 14px/1.4 'Inter', sans-serif; pointer-events: none; text-shadow: 0 2px 10px rgba(0,0,0,.9); }
  .bw-richten .bw-melding { align-items: flex-end; padding-bottom: 54px; }
  .bw-punt { position: absolute; width: 18px; height: 18px; margin: -9px 0 0 -9px; border: 2px solid #fff; border-radius: 50%;
    background: rgba(255,201,60,.85); box-shadow: 0 0 0 2px rgba(0,0,0,.5); pointer-events: none; }
  .bw-balk { position: absolute; left: 8px; right: 8px; bottom: 8px; display: flex; flex-wrap: wrap; gap: 6px; }
  .bw-balk button { padding: 7px 10px; border: none; border-radius: 2px; background: rgba(11,11,13,.88); color: #fff; cursor: pointer;
    font: 600 11px/1 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; }
  .bw-balk button:hover { background: #FFC93C; color: #0b0b0d; }
  .bw-fout { position: absolute; left: 8px; right: 8px; top: 40px; z-index: 6; display: flex; gap: 10px; align-items: flex-start;
    padding: 10px 12px; background: #3a1410; border: 1px solid #ff8a7a; color: #ffd2cb; font: 400 13px/1.45 'Inter', sans-serif; }
  .bw-fout button { margin-left: auto; border: none; background: none; color: inherit; font-size: 18px; line-height: 1; cursor: pointer; }
`;

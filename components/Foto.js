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

const FotoContext = createContext({ plaatsen: {}, galerijen: {}, bewerk: false, actie: null, galerijActie: null });
export const useFotos = () => useContext(FotoContext);
const SLEEP_TYPE = "application/x-aar-fotoplaats";
const MAX_ZIJDE = 2400;

// `begin`: de eigen foto's zoals de server ze al kende (bij het bouwen van de
// pagina), zodat ze meteen zichtbaar zijn en niet pas na het ophalen.
export function FotoProvider({ bewerkbaar = false, begin = null, beginGalerijen = null, children }) {
  const [plaatsen, setPlaatsen] = useState(begin || {});
  const [galerijen, setGalerijen] = useState(beginGalerijen || {});
  const [isAdmin, setIsAdmin] = useState(false);
  const [bewerk, setBewerk] = useState(false);

  useEffect(() => {
    const laad = vers => fetch(vers ? `/api/fotos?vers=${Date.now()}` : "/api/fotos", vers ? { cache: "no-store" } : undefined)
      .then(r => r.json()).then(d => { setPlaatsen(d.plaatsen || {}); setGalerijen(d.galerijen || {}); }).catch(() => {});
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

  // Vrije fotoreeksen (zie VrijeGalerij hieronder en lib/galerijen.js).
  const galerijActie = useCallback(async body => {
    const res = await fetch("/api/admin/galerij", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body)
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      if (res.status === 413) throw new Error("Deze foto is te groot om op te laden.");
      if (res.status === 401 || res.status === 403) throw new Error("Je bent niet (meer) aangemeld als Admin. Meld je opnieuw aan via /backend.");
      throw new Error(data.error || `Bewaren mislukt (foutcode ${res.status}).`);
    }
    setGalerijen(data.galerijen || {});
  }, []);

  return (
    <FotoContext.Provider value={{ plaatsen, galerijen, bewerk: isAdmin && bewerk, actie, galerijActie }}>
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
export async function maakKlaar(bestand) {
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
  const videoKiezer = useRef(null);

  if (!bewerk) {
    if (!src) return null;
    if (eigen && eigen.video) {
      return <HeroVideo video={eigen.video} poster={src} alt={alt} className={className} fx={fx} fy={fy} />;
    }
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

  // Filmpje bovenaan de homepagina: rechtstreeks van de browser naar Vercel
  // Blob (zie pages/api/admin/video-upload.js), daarna het adres bewaren.
  function nieuwFilmpje(bestand) {
    if (!bestand) return;
    doe("Filmpje opladen…", async () => {
      if (!/^video\/(mp4|webm|quicktime)$/.test(bestand.type)) throw new Error("Kies een MP4-, WebM- of MOV-filmpje.");
      if (bestand.size > 60 * 1024 * 1024) throw new Error("Dit filmpje is groter dan 60 MB. Maak het korter of kleiner (bv. 15 seconden, 1080p).");
      const maat = await new Promise(ok => {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.onloadedmetadata = () => { ok({ breedte: v.videoWidth, hoogte: v.videoHeight }); URL.revokeObjectURL(v.src); };
        v.onerror = () => ok({ breedte: null, hoogte: null });
        v.src = URL.createObjectURL(bestand);
      });
      const { upload } = await import("@vercel/blob/client");
      const naam = "video/" + (bestand.name || "filmpje.mp4").toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+/, "").slice(-60);
      let blob;
      try {
        blob = await upload(naam, bestand, {
          access: "public",
          handleUploadUrl: "/api/admin/video-upload",
          multipart: bestand.size > 8 * 1024 * 1024,
          onUploadProgress: p => setBezig(`Filmpje opladen… ${Math.round(p.percentage)}%`)
        });
      } catch (e) {
        throw new Error(/opslag|Blob|token/i.test(e.message || "")
          ? "Er is nog geen opslag voor filmpjes ingesteld in Vercel (Storage › Blob). Vraag het even na."
          : `Opladen mislukt: ${e.message}`);
      }
      await actie({ actie: "video", plaats, url: blob.url, ...maat });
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

      <div className="bw-label">{label || plaats}{!eigen && src ? " · standaardfoto" : ""}{eigen && eigen.video ? " · met filmpje (de foto is het voorbeeldbeeld)" : ""}</div>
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
        {plaats === "home.hero" && eigen && (
          <button type="button" onClick={() => videoKiezer.current?.click()}>{eigen.video ? "Ander filmpje" : "Filmpje kiezen"}</button>
        )}
        {plaats === "home.hero" && eigen && eigen.video && (
          <button type="button" onClick={() => doe("Filmpje weghalen…", () => actie({ actie: "video", plaats, url: null }))}>Filmpje weghalen</button>
        )}
      </div>
      {fout && (
        <div className="bw-fout" role="alert">
          {fout}
          <button type="button" onClick={() => setFout("")} aria-label="Melding sluiten">×</button>
        </div>
      )}
      <input ref={kiezer} type="file" accept="image/*" hidden onChange={e => { nieuwBestand(e.target.files[0]); e.target.value = ""; }} />
      {plaats === "home.hero" && (
        <input ref={videoKiezer} type="file" accept="video/mp4,video/webm,video/quicktime" hidden
          onChange={e => { nieuwFilmpje(e.target.files[0]); e.target.value = ""; }} />
      )}
    </div>
  );
}

// Het filmpje bovenaan de homepagina. De foto staat er meteen (snel, en wat
// Google meet); het filmpje start pas daarna, zonder geluid en in een lus. Wie
// in zijn toestel "minder beweging" of "databesparing" aanzette, ziet enkel de foto.
function HeroVideo({ video, poster, alt, className, fx, fy }) {
  const [speel, setSpeel] = useState(false);
  useEffect(() => {
    try {
      const minder = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const zuinig = navigator.connection && navigator.connection.saveData;
      if (!minder && !zuinig) setSpeel(true);
    } catch { setSpeel(true); }
  }, []);
  const stijl = { objectPosition: `${fx * 100}% ${fy * 100}%` };
  if (!speel) return <img src={poster} alt={alt} className={className} decoding="async" style={stijl} />;
  return (
    <video className={className} style={stijl} src={video.url} poster={poster} autoPlay muted loop playsInline
      preload="auto" aria-label={alt} />
  );
}

// ---------------------------------------------------------------------------
// Vrije fotoreeks (dec 2026): zoveel foto's als je wil, in je eigen volgorde,
// elk in haar eigen formaat (geen bijsnijden). De foto's vullen rijen die
// netjes even hoog zijn ("justified"): een brede foto krijgt meer breedte.
// `vakken` zijn de oude vaste vakken: zolang de reeks nooit bewerkt werd,
// tonen we hun foto's.
// ---------------------------------------------------------------------------
const GALERIJ_SLEEP = "application/x-aar-galerij";

export function galerijItems(galerijen, plaatsen, galerij, vakken) {
  if (galerijen && galerijen[galerij]) return galerijen[galerij];
  return (vakken || []).filter(v => plaatsen && plaatsen[v]).map(v => ({
    id: null, plaats: v, url: plaatsen[v].url, breedte: plaatsen[v].breedte, hoogte: plaatsen[v].hoogte, alt: plaatsen[v].alt
  }));
}

export function verhouding(it) {
  const r = it.breedte && it.hoogte ? it.breedte / it.hoogte : 4 / 3;
  return Math.min(3, Math.max(0.4, r));
}

export function VrijeGalerij({ galerij, vakken, standaardAlt }) {
  const { plaatsen, galerijen, bewerk, galerijActie } = useContext(FotoContext);
  const items = galerijItems(galerijen, plaatsen, galerij, vakken);
  const [bezig, setBezig] = useState("");
  const [fout, setFout] = useState("");
  const [erboven, setErboven] = useState(false);
  const kiezer = useRef(null);

  const altVan = (it, i) => it.alt || `${standaardAlt} (${i + 1})`;

  // Bewerken kan pas met echte reeks-ID's. Toont de reeks nog de foto's uit
  // de oude vaste vakken, dan neemt de server die bij het openen van de
  // bewerkmodus meteen over (actie "start"), zodat elke knop werkt.
  const nogOverTeNemen = bewerk && !(galerijen && galerijen[galerij]) && items.length > 0;
  useEffect(() => {
    if (nogOverTeNemen) galerijActie({ actie: "start", galerij, vakken }).catch(e => setFout(e.message));
  }, [nogOverTeNemen]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!bewerk) {
    if (!items.length) return null;
    return (
      <div className="vrije-galerij">
        {items.map((it, i) => <GalerijFoto key={it.id || it.url} it={it} alt={altVan(it, i)} />)}
      </div>
    );
  }

  const basis = { galerij, vakken };
  async function doe(tekst, fn) {
    setFout(""); setBezig(tekst);
    try { await fn(); } catch (e) { setFout(e.message); } finally { setBezig(""); }
  }
  function bestanden(lijst) {
    const fotos = [...(lijst || [])].filter(b => !b.type || b.type.startsWith("image/") || /\.(heic|heif)$/i.test(b.name || ""));
    if (!fotos.length) { setFout("Er kwam geen foto mee. Sleep foto's vanuit een map, of gebruik \"Foto's toevoegen\"."); return; }
    doe("Foto's klaarmaken…", async () => {
      for (let i = 0; i < fotos.length; i++) {
        setBezig(`Foto ${i + 1} van ${fotos.length} opladen…`);
        const klaar = await maakKlaar(fotos[i]);
        await galerijActie({ actie: "toevoegen", ...basis, ...klaar });
      }
    });
  }
  function sleepNaar(e, doel) {
    e.preventDefault(); e.stopPropagation();
    setErboven(false);
    const id = e.dataTransfer.getData(GALERIJ_SLEEP);
    if (id) {
      if (doel !== null) doe("Volgorde bewaren…", () => galerijActie({ actie: "verplaats", ...basis, id, naar: doel }));
      return;
    }
    bestanden(e.dataTransfer.files);
  }

  return (
    <div className={`bw-galerij${erboven ? " bw-erboven" : ""}`}
      onDragOver={e => { e.preventDefault(); setErboven(true); }}
      onDragLeave={() => setErboven(false)}
      onDrop={e => sleepNaar(e, null)}>
      <div className="bw-galerij-kop">
        <span>Fotoreeks · {items.length} foto{items.length === 1 ? "" : "'s"} · sleep foto's om de volgorde te wijzigen</span>
        <button type="button" onClick={() => kiezer.current?.click()}>+ Foto's toevoegen</button>
      </div>
      <div className="vrije-galerij">
        {items.map((it, i) => (
          <div key={it.id || it.url} className="bw-galerij-item" style={stijlVoor(it)}
            draggable={!!it.id}
            onDragStart={e => { e.dataTransfer.setData(GALERIJ_SLEEP, it.id); e.dataTransfer.effectAllowed = "move"; }}
            onDragOver={e => e.preventDefault()}
            onDrop={e => sleepNaar(e, i)}>
            <img src={it.url} alt={altVan(it, i)} />
            <div className="bw-balk">
              <button type="button" disabled={!it.id || i === 0} title="Naar voren"
                onClick={() => doe("Volgorde bewaren…", () => galerijActie({ actie: "verplaats", ...basis, id: it.id, richting: -1 }))}>◀</button>
              <button type="button" disabled={!it.id || i === items.length - 1} title="Naar achteren"
                onClick={() => doe("Volgorde bewaren…", () => galerijActie({ actie: "verplaats", ...basis, id: it.id, richting: 1 }))}>▶</button>
              <button type="button" title="Korte beschrijving voor Google en voor wie slecht ziet"
                onClick={() => {
                  if (!it.id) return;
                  const nieuw = window.prompt("Beschrijf kort wat er op de foto staat (voor Google en voor wie slecht ziet):", altVan(it, i));
                  if (nieuw !== null) doe("Beschrijving bewaren…", () => galerijActie({ actie: "alt", ...basis, id: it.id, alt: nieuw }));
                }}>Beschrijving</button>
              <button type="button" title="Uit de reeks halen"
                onClick={() => {
                  if (!it.id) return;
                  if (window.confirm("Deze foto uit de reeks halen?")) doe("Weghalen…", () => galerijActie({ actie: "verwijder", ...basis, id: it.id }));
                }}>✕</button>
            </div>
          </div>
        ))}
        <button type="button" className="bw-galerij-plus" onClick={() => kiezer.current?.click()}>
          + Foto's toevoegen<small>of sleep ze hierheen</small>
        </button>
      </div>
      {bezig && <div className="bw-galerij-melding">{bezig}</div>}
      {fout && (
        <div className="bw-fout" role="alert">
          {fout}
          <button type="button" onClick={() => setFout("")} aria-label="Melding sluiten">×</button>
        </div>
      )}
      <input ref={kiezer} type="file" accept="image/*" multiple hidden
        onChange={e => { bestanden(e.target.files); e.target.value = ""; }} />
    </div>
  );
}

function stijlVoor(it) {
  const r = verhouding(it);
  return { flexGrow: r, flexBasis: `calc(var(--rij-hoogte, 240px) * ${r.toFixed(4)})`, aspectRatio: String(r.toFixed(4)) };
}

function GalerijFoto({ it, alt }) {
  const set = srcsetVoor(it.url);
  return (
    <figure style={stijlVoor(it)}>
      <img src={it.url} srcSet={set} sizes={set ? "(max-width: 720px) 100vw, 50vw" : undefined} alt={alt} loading="lazy" decoding="async" />
    </figure>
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
  .bw-galerij { position: relative; outline: 2px dashed #FFC93C; outline-offset: 4px; }
  .bw-galerij-kop { display: flex; flex-wrap: wrap; gap: 10px; align-items: center; justify-content: space-between; margin-bottom: 8px;
    color: #FFC93C; font: 700 11px/1.3 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; }
  .bw-galerij-kop button, .bw-galerij-plus { border: 2px solid #FFC93C; background: #0b0b0d; color: #FFC93C; cursor: pointer;
    font: 700 11px/1 'Inter', sans-serif; letter-spacing: .08em; text-transform: uppercase; padding: 9px 12px; }
  .bw-galerij-item { position: relative; cursor: grab; }
  .bw-galerij-item img { width: 100%; height: 100%; object-fit: cover; display: block; }
  .bw-galerij-item .bw-balk button:disabled { opacity: .35; cursor: default; }
  .bw-galerij-plus { flex: 1 1 200px; min-height: 120px; display: flex; flex-direction: column; align-items: center; justify-content: center; gap: 6px;
    background: repeating-linear-gradient(45deg, #141417 0 12px, #1a1a1e 12px 24px); }
  .bw-galerij-plus small { font-size: 10px; opacity: .8; }
  .bw-galerij-melding { position: sticky; bottom: 70px; margin-top: 8px; padding: 10px 12px; background: #FFC93C; color: #0b0b0d;
    font: 700 13px 'Inter', sans-serif; }
  .bw-galerij .bw-fout { position: relative; left: 0; right: 0; top: 0; margin-top: 8px; }
  .bw-fout button { margin-left: auto; border: none; background: none; color: inherit; font-size: 18px; line-height: 1; cursor: pointer; }
`;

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
//   - de uitsnede aanpassen: de foto verslepen in het vak en in- of uitzoomen
//   - de vorige foto terugzetten
// Foto's worden in de browser verkleind (max. 2400 px, webp) vóór het opladen.

// Hoe een foto in haar vak staat: verschoven (object-position) en ingezoomd
// (scale rond hetzelfde punt). Gebruikt op de site én in de bewerkmodus.
export function beeldStijl(fx = 0.5, fy = 0.5, zoom = 1) {
  const punt = `${(fx * 100).toFixed(1)}% ${(fy * 100).toFixed(1)}%`;
  return zoom > 1
    ? { objectPosition: punt, transform: `scale(${zoom})`, transformOrigin: punt }
    : { objectPosition: punt };
}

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
  const fx0 = eigen ? eigen.focusX : 0.5, fy0 = eigen ? eigen.focusY : 0.5, z0 = eigen && eigen.zoom ? eigen.zoom : 1;

  const [bezig, setBezig] = useState("");
  const [fout, setFout] = useState("");
  // Uitsnede aanpassen: de foto verslepen in het vak en in- of uitzoomen.
  const [uitsnede, setUitsnede] = useState(null); // { fx, fy, zoom } tijdens het aanpassen
  const sleep = useRef(null);
  const [erboven, setErboven] = useState(false);
  const kiezer = useRef(null);
  const beeldRef = useRef(null);
  const videoKiezer = useRef(null);
  const fx = uitsnede ? uitsnede.fx : fx0, fy = uitsnede ? uitsnede.fy : fy0, zoom = uitsnede ? uitsnede.zoom : z0;

  if (!bewerk) {
    if (!src) return null;
    if (eigen && eigen.video && !blobUit(eigen.video.url)) {
      // key: bij een ander filmpje begint alles opnieuw (ook na een eerdere fout).
      return <HeroVideo key={eigen.video.url} video={eigen.video} poster={src} alt={alt} className={className} stijl={beeldStijl(fx, fy, zoom)} />;
    }
    const set = srcsetVoor(src);
    return (
      <img src={src} srcSet={set} sizes={set ? STANDAARD_SIZES : undefined} alt={alt} className={className}
        loading={plaats === "home.hero" ? undefined : "lazy"} decoding="async"
        style={beeldStijl(fx, fy, zoom)} />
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

  // Filmpje rechtstreeks van de browser naar Vercel Blob (zie
  // pages/api/admin/video-upload.js), daarna het adres bewaren. Terug toegevoegd
  // naast Vimeo (Robin, 6 dec 2026) om te kunnen testen.
  function nieuwFilmpje(bestand) {
    if (!bestand) return;
    doe("Filmpje opladen…", async () => {
      if (!/^video\/(mp4|webm|quicktime)$/.test(bestand.type)) throw new Error("Kies een MP4-, WebM- of MOV-filmpje.");
      if (bestand.size > 200 * 1024 * 1024) throw new Error("Dit filmpje is groter dan 200 MB. Exporteer het eerst kleiner (bv. 1080p).");
      const maat = await new Promise(ok => {
        const v = document.createElement("video");
        v.preload = "metadata";
        v.onloadedmetadata = () => { ok({ breedte: v.videoWidth, hoogte: v.videoHeight }); URL.revokeObjectURL(v.src); };
        v.onerror = () => ok({ breedte: null, hoogte: null });
        v.src = URL.createObjectURL(bestand);
      });
      const { upload, uploadPresigned } = await import("@vercel/blob/client");
      const me = await fetch("/api/auth/me", { cache: "no-store" }).then(r => r.json()).catch(() => ({}));
      const laadOp = me.filmopslag === "oidc" ? uploadPresigned : upload;
      const naam = "video/" + (bestand.name || "filmpje.mp4").toLowerCase().replace(/[^a-z0-9.]+/g, "-").replace(/^-+/, "").slice(-60);
      let blob;
      try {
        blob = await laadOp(naam, bestand, {
          access: "public",
          handleUploadUrl: "/api/admin/video-upload",
          multipart: bestand.size > 8 * 1024 * 1024,
          onUploadProgress: p => setBezig(`Filmpje opladen… ${Math.round(p.percentage)}%`)
        });
      } catch (e) {
        console.error("[filmpje]", e);
        throw new Error(/nog geen opslag/i.test(e.message || "")
          ? "Er is nog geen opslag voor filmpjes ingesteld in Vercel (Storage › Blob). Vraag het even na."
          : `Opladen van het filmpje mislukt: ${e.message || e}`);
      }
      await actie({ actie: "video", plaats, url: blob.url, ...maat });
    });
  }

  // Filmpje via Vimeo (advies bureau, dec 2026): de link plakken volstaat.
  function vimeoLink() {
    const link = window.prompt("Plak de link van het filmpje op Vimeo (bv. https://vimeo.com/123456789):", "");
    if (!link) return;
    doe("Filmpje bewaren…", () => actie({ actie: "video", plaats, url: link.trim() }));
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
    // Een filmpje dat op het vak bovenaan de homepagina gesleept wordt, gaat
    // naar de filmopslag (net als met de knop "Filmpje kiezen").
    if (bestand.type && bestand.type.startsWith("video/")) {
      if (plaats === "home.hero" && eigen) return nieuwFilmpje(bestand);
      setFout(plaats === "home.hero"
        ? "Zet eerst een foto in dit vak (die dient als voorbeeldbeeld), en sleep daarna het filmpje erop."
        : "Een filmpje kan enkel bovenaan de homepagina. Sleep hier een foto naartoe.");
      return;
    }
    nieuwBestand(bestand);
  }

  // Slepen verschuift de foto in het vak; scrollen of de knoppen − en + zoomen.
  // Hoe verder ingezoomd, hoe fijner het verschuiven.
  function sleepStart(e) {
    if (!uitsnede || !beeldRef.current) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture && e.currentTarget.setPointerCapture(e.pointerId);
    const r = beeldRef.current.getBoundingClientRect();
    sleep.current = { x: e.clientX, y: e.clientY, fx: uitsnede.fx, fy: uitsnede.fy, b: r.width, h: r.height };
  }
  function sleepBeweeg(e) {
    const s0 = sleep.current;
    if (!s0 || !uitsnede) return;
    const dx = (e.clientX - s0.x) / s0.b, dy = (e.clientY - s0.y) / s0.h;
    const f = 1 / Math.max(1, uitsnede.zoom);
    const klem = v => Math.min(1, Math.max(0, v));
    setUitsnede(u => ({ ...u, fx: klem(s0.fx - dx * f * 1.5), fy: klem(s0.fy - dy * f * 1.5) }));
  }
  function sleepStop() { sleep.current = null; }
  function zoomMet(stap) {
    setUitsnede(u => ({ ...u, zoom: Math.round(Math.min(4, Math.max(1, u.zoom + stap)) * 100) / 100 }));
  }
  function bewaarUitsnede() {
    const u = uitsnede;
    doe("Uitsnede bewaren…", async () => {
      await actie({ actie: "focus", plaats, focusX: u.fx, focusY: u.fy, zoom: u.zoom });
      setUitsnede(null);
    });
  }

  return (
    <div
      className={`bw-kader${erboven ? " bw-erboven" : ""}${uitsnede ? " bw-uitsnede" : ""}`}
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
          style={beeldStijl(fx, fy, zoom)}
          draggable={!!eigen && !uitsnede}
          onDragStart={e => { e.dataTransfer.setData(SLEEP_TYPE, plaats); e.dataTransfer.effectAllowed = "move"; }}
        />
      ) : (
        <div className={`${className} bw-leeg`}>Sleep hier een foto naartoe</div>
      )}
      {uitsnede && (
        <div className="bw-sleepvlak" onPointerDown={sleepStart} onPointerMove={sleepBeweeg} onPointerUp={sleepStop}
          onPointerCancel={sleepStop} />
      )}

      <div className="bw-label">{label || plaats}{!eigen && src ? " · standaardfoto" : ""}{eigen && eigen.video ? ` · met filmpje ${/vimeo/.test(eigen.video.url) ? "van Vimeo" : decodeURIComponent(eigen.video.url.split("/").pop()).slice(-40)} (de foto is het voorbeeldbeeld)` : ""}</div>
      {(erboven || bezig || uitsnede) && (
        <div className="bw-melding">
          {bezig || (uitsnede ? "Sleep de foto op de juiste plaats · zoom in of uit met + en −" : "Laat los om deze foto te plaatsen")}
        </div>
      )}

      <div className="bw-balk">
        {uitsnede ? (
          <>
            <button type="button" title="Uitzoomen" onClick={() => zoomMet(-0.2)} disabled={uitsnede.zoom <= 1}>−</button>
            <button type="button" title="Inzoomen" onClick={() => zoomMet(0.2)} disabled={uitsnede.zoom >= 4}>+</button>
            <button type="button" className="bw-hoofd" onClick={bewaarUitsnede}>Bewaren</button>
            <button type="button" onClick={() => setUitsnede(null)}>Annuleren</button>
          </>
        ) : (
          <>
        <button type="button" onClick={() => kiezer.current?.click()}>Foto kiezen</button>
        {eigen && <button type="button" onClick={() => setUitsnede({ fx: fx0, fy: fy0, zoom: z0 })}>Uitsnede aanpassen</button>}
        {eigen && (
          <button type="button" title="Korte beschrijving voor Google en voor wie slecht ziet"
            onClick={() => {
              const nieuw = window.prompt("Beschrijf kort wat er op de foto staat (voor Google en voor wie slecht ziet):", eigen.alt || standaard?.alt || "");
              if (nieuw !== null) doe("Beschrijving bewaren…", () => actie({ actie: "alt", plaats, alt: nieuw }));
            }}>Beschrijving</button>
        )}
        <button type="button" onClick={() => doe("Terugzetten…", () => actie({ actie: "terug", plaats }))}>Vorige terugzetten</button>
        {plaats === "home.hero" && eigen && (
          <button type="button" onClick={() => videoKiezer.current?.click()}>{eigen.video ? "Ander filmpje opladen" : "Filmpje opladen"}</button>
        )}
        {plaats === "home.hero" && eigen && (
          <button type="button" onClick={vimeoLink}>{eigen.video ? "Andere Vimeo-link" : "Vimeo-link"}</button>
        )}
        {plaats === "home.hero" && eigen && eigen.video && (
          <button type="button" onClick={() => doe("Filmpje weghalen…", () => actie({ actie: "video", plaats, url: null }))}>Filmpje weghalen</button>
        )}
          </>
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

// Filmpjes uit Vercel Blob tijdelijk uit (Robin, 23 dec 2026: melding over veel
// Blob-verbruik). Bezoekers zien dan de foto. Het filmpje zelf blijft bewaard in
// Vercel Blob en in de database; zet dit terug op false om het weer te tonen.
// Een Vimeo-link telt niet mee: die gebruikt geen Blob.
const BLOB_FILMPJES_UIT = true;
function blobUit(url) {
  return BLOB_FILMPJES_UIT && /\.blob\.vercel-storage\.com\//.test(String(url || ""));
}

// Het filmpje bovenaan de homepagina. De foto staat er meteen (snel, en wat
// Google meet); het filmpje start pas daarna, zonder geluid en in een lus. Wie
// in zijn toestel "minder beweging" of "databesparing" aanzette, ziet enkel de foto.
function HeroVideo({ video, poster, alt, className, stijl }) {
  const [speel, setSpeel] = useState(false);
  useEffect(() => {
    try {
      const minder = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      const zuinig = navigator.connection && navigator.connection.saveData;
      if (!minder && !zuinig) setSpeel(true);
    } catch { setSpeel(true); }
  }, []);
  if (!speel) return <img src={poster} alt={alt} className={className} decoding="async" style={stijl} />;
  // Vimeo (advies bureau, dec 2026): achtergrondspeler zonder knoppen, zonder
  // geluid, in een lus en zonder volgcookies (dnt=1). De foto staat eronder tot
  // het filmpje speelt.
  if (/^https:\/\/player\.vimeo\.com\//.test(video.url)) {
    const sep = video.url.includes("?") ? "&" : "?";
    return (
      <span className={`hero-vimeo ${className || ""}`} style={{ position: "absolute", inset: 0, display: "block", overflow: "hidden" }}>
        <img src={poster} alt={alt} decoding="async" style={{ ...stijl, position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
        <iframe title={alt} src={`${video.url}${sep}background=1&autoplay=1&loop=1&muted=1&dnt=1&autopause=0`}
          allow="autoplay; fullscreen; picture-in-picture" loading="eager"
          style={{ position: "absolute", top: "50%", left: "50%", width: "100%", height: "100%", transform: "translate(-50%,-50%)", border: 0, pointerEvents: "none" }} />
      </span>
    );
  }
  // Kan het filmpje niet geladen of afgespeeld worden (verwijderd, of een
  // formaat dat deze browser niet kent), dan gewoon de foto.
  return (
    <video className={className} style={stijl} src={video.url} poster={poster} autoPlay muted loop playsInline
      preload="auto" aria-label={alt} onError={() => setSpeel(false)} />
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

// De diavoorstelling bovenaan een formulepagina (sleutel "<reeks>.kop-dia")
// toont de foto's van de gewone reeks van die pagina zolang ze zelf leeg is.
// De Blacklight-teambuilding- en groepenpagina (23 dec 2026) lenen de foto's
// van Blacklight zolang ze zelf nog niets hebben.
// Sinds 24 dec 2026 wijzen die pagina's rechtstreeks naar de reeks van hun
// hoofdformule (fotos_van in formules_data.py); de lijst blijft voor later.
const DIA_LEEN = {};
export function diaReserve(galerij, galerijen) {
  if (!/\.kop-dia$/.test(galerij || "")) return null;
  const eigen = galerij.replace(/\.kop-dia$/, "");
  const geleend = DIA_LEEN[galerij];
  if (geleend && galerijen && !(galerijen[eigen] || []).length) {
    if ((galerijen[geleend + ".kop-dia"] || []).length) return geleend + ".kop-dia";
    return geleend;
  }
  return eigen;
}

// Keramiek en houtbranden kregen elk een eigen pagina (Robin, 26 dec 2026). Zolang
// hun eigen galerij leeg is, tonen ze hun foto's uit de oude gezamenlijke galerij.
const LEEN_SELECTIE = {
  "formule.keramiek": { van: "formule.keramiek-houtbrand", ids: [
    "fc1785b3-fad1-4e32-9092-9d8af2f8373a", "4e69fb1a-174e-46a5-9410-345e2cae7284",
    "6244ad00-8c66-42c0-9078-50b5b14ef6c7", "440356d1-3a34-4c61-aa9b-13608642b8ab",
    "60189ef1-3b30-4ff4-bcb3-58d5eca91723"] },
  "formule.houtbranden": { van: "formule.keramiek-houtbrand", ids: [
    "3a07b8d7-4138-4598-95b7-a58d0e4eaf5a", "2646ef48-f520-4ecd-9b7d-7eb700b75dc4",
    "2189bd53-c09a-415d-8e4e-d6cca4602359", "f4ce992d-9ef0-4f75-9301-ba2ea6de3f54"] },
};
// Wat bezoekers zien als een galerij zelf leeg is.
export function reserveVoor(galerij, galerijen) {
  if (!galerijen) return [];
  const basis = diaReserve(galerij, galerijen) || galerij;
  if (basis !== galerij && (galerijen[basis] || []).length) return galerijen[basis];
  const sel = LEEN_SELECTIE[basis];
  if (!sel) return [];
  const bron = galerijen[sel.van] || [];
  return sel.ids.map(id => bron.find(it => it.id === id)).filter(Boolean);
}

export function verhouding(it) {
  const r = it.breedte && it.hoogte ? it.breedte / it.hoogte : 4 / 3;
  return Math.min(3, Math.max(0.4, r));
}

export function VrijeGalerij({ galerij, vakken, standaardAlt, dia = false }) {
  const { plaatsen, galerijen, bewerk, galerijActie } = useContext(FotoContext);
  const items = galerijItems(galerijen, plaatsen, galerij, vakken);
  const reserve = diaReserve(galerij, galerijen);
  const reserveItems = items.length ? [] : reserveVoor(galerij, galerijen);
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
    if (dia && !items.length && reserveItems.length) return <DiaReeks items={reserveItems} altVan={altVan} />;
    if (!items.length && reserveItems.length) return (
      <div className="vrije-galerij">
        {reserveItems.map((it, i) => <GalerijFoto key={it.id || it.url} it={it} alt={altVan(it, i)} />)}
      </div>
    );
    if (!items.length) return null;
    if (dia) return <DiaReeks items={items} altVan={altVan} />;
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
        <span>{dia ? "Diavoorstelling" : "Fotoreeks"} · {items.length} foto{items.length === 1 ? "" : "'s"} · sleep foto's om de volgorde te wijzigen
          {dia && !items.length && reserveItems.length
            ? (reserve && reserve.startsWith(galerij.replace(/\.kop-dia$/, ""))
              ? " · nu leeg: bezoekers zien de foto's van \"Sfeerbeelden\""
              : " · nu leeg: bezoekers zien de foto's van Blacklight")
            : ""}</span>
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

// Diavoorstelling (Robin, 22 dec 2026): om de 3 seconden de volgende foto.
// Met de pijlen of de bolletjes rechtsonder kies je zelf; dan begint de
// teller opnieuw. Stil zolang je met de muis op de foto staat.
// Staande foto's (portret) worden in de diavoorstelling niet bijgesneden, zodat
// hoofden niet wegvallen; erachter komt een wazige kopie (Robin, 24 dec 2026).
export function staand(it) {
  return !!(it && it.breedte && it.hoogte && it.breedte / it.hoogte < 1.2);
}

function DiaReeks({ items, altVan }) {
  const n = items.length;
  const [i, setI] = useState(0);
  const [pauze, setPauze] = useState(false);
  const veeg = useRef(null);
  const k = n ? i % n : 0;
  useEffect(() => {
    if (n < 2 || pauze) return undefined;
    const t = setTimeout(() => setI(x => (x + 1) % n), 3000);
    return () => clearTimeout(t);
  }, [i, n, pauze]);
  const naar = j => setI(((j % n) + n) % n);
  const pijl = d => (
    <svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round">
      <path d={d} />
    </svg>
  );
  return (
    <div className={"dia-reeks" + (n && items.every(staand) ? " alles-staand" : "")} role="region" aria-roledescription="diavoorstelling" aria-label="Foto's"
      onMouseEnter={() => setPauze(true)} onMouseLeave={() => setPauze(false)}
      onTouchStart={e => { veeg.current = e.touches[0].clientX; }}
      onTouchEnd={e => {
        if (veeg.current == null) return;
        const dx = e.changedTouches[0].clientX - veeg.current;
        veeg.current = null;
        if (Math.abs(dx) > 40) naar(k + (dx < 0 ? 1 : -1));
      }}>
      {n > 0 && staand(items[k]) && <div className="dia-achter" aria-hidden="true" style={{ backgroundImage: `url("${items[k].url}")` }} />}
      {items.map((it, j) => {
        const set = srcsetVoor(it.url);
        return (
          <img key={it.id || it.url} className={(j === k ? "aan" : "") + (staand(it) ? " staand" : "")} src={it.url} srcSet={set}
            sizes={set ? "(max-width: 720px) 100vw, 50vw" : undefined} alt={altVan(it, j)} aria-hidden={j !== k}
            loading="lazy" decoding="async" />
        );
      })}
      {n > 1 && (
        <>
          <button type="button" className="dia-pijl vorige" aria-label="Vorige foto" onClick={() => naar(k - 1)}>{pijl("M15 5l-7 7 7 7")}</button>
          <button type="button" className="dia-pijl volgende" aria-label="Volgende foto" onClick={() => naar(k + 1)}>{pijl("M9 5l7 7-7 7")}</button>
          <div className="dia-bolletjes">
            {items.map((it, j) => (
              <button key={it.id || it.url} type="button" className={j === k ? "aan" : ""} aria-label={`Foto ${j + 1} van ${n}`}
                aria-current={j === k ? "true" : undefined} onClick={() => naar(j)} />
            ))}
          </div>
        </>
      )}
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
  .bw-kader { overflow: hidden; }
  .bw-kader .bw-balk, .bw-kader .bw-label { z-index: 5; }
  .bw-sleepvlak { position: absolute; inset: 0; z-index: 3; cursor: move; touch-action: none; }
  .bw-uitsnede .bw-melding { align-items: flex-start; padding-top: 40px; }
  .bw-balk button.bw-hoofd { background: #FFC93C; color: #0b0b0d; }
  .bw-balk button:disabled { opacity: .35; cursor: default; }
  .bw-erboven { outline: 3px solid #FFC93C; }
  .bw-erboven img, .bw-erboven .bw-leeg { filter: brightness(.45); }
  .bw-leeg { display: flex; align-items: center; justify-content: center; min-height: 170px; background: repeating-linear-gradient(45deg, #141417 0 12px, #1a1a1e 12px 24px);
    color: #FFC93C; font: 600 13px 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; }
  .bw-label { position: absolute; top: 8px; left: 8px; max-width: calc(100% - 16px); padding: 4px 8px; background: #FFC93C; color: #0b0b0d;
    font: 700 10.5px/1.3 'Inter', sans-serif; letter-spacing: .06em; text-transform: uppercase; pointer-events: none; }
  .bw-melding { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: 20px;
    color: #fff; font: 700 14px/1.4 'Inter', sans-serif; pointer-events: none; text-shadow: 0 2px 10px rgba(0,0,0,.9); }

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

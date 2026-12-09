import { useEffect, useRef, useState } from "react";
import { LINKS } from "../../lib/website/links";
import { vangBron } from "../../lib/website/bron";

// Navigatiebalk van de website, overgenomen uit het ontwerp (zelfde
// opbouw en klassen, zodat de ontwerpstijl hem opmaakt). Het submenu
// "Meer" gedraagt zich zoals in het ontwerp: openen bij aanwijzen of
// klikken, sluiten met Escape of door ernaast te klikken.
export default function Nav({ huidig }) {
  const [open, setOpen] = useState(false);
  const meerRef = useRef(null);
  const knopRef = useRef(null);
  const sluitTimer = useRef(null);
  const geopendOp = useRef(0);

  // De navigatie staat op elke websitepagina: dus hier onthouden we waar de
  // bezoeker vandaan kwam (campagne, advertentie), voor de contactformulieren.
  useEffect(() => { vangBron(); }, []);

  useEffect(() => {
    function klik(e) { if (meerRef.current && !meerRef.current.contains(e.target)) setOpen(false); }
    function toets(e) { if (e.key === "Escape" && open) { setOpen(false); knopRef.current?.focus(); } }
    document.addEventListener("click", klik);
    document.addEventListener("keydown", toets);
    return () => { document.removeEventListener("click", klik); document.removeEventListener("keydown", toets); };
  }, [open]);

  // Enkel de titels worden getoond (Robin, dec 2026: de uitleg per item maakte
  // het menu te druk); `sub` blijft hier als beschrijving voor later.
  // Op gsm zijn Formules, Contact en Cadeaubonnen uit de balk verdwenen; ze
  // staan dan bovenaan in dit menu (klasse "gsm").
  const meer = [
    { href: LINKS.formules, kl: "koraal", titel: "Formules", sub: "Alle workshops op een rij", gsm: true },
    { href: LINKS.contact, kl: "blauw", titel: "Contact", sub: "Stel je vraag of vraag een offerte", gsm: true },
    { href: LINKS.cadeaubon, kl: "geel", titel: "Cadeaubonnen", sub: "Geef een workshop cadeau", gsm: true },
    { href: "/faq", kl: "violet", titel: "Veelgestelde vragen", sub: "Alles wat je wil weten voor je komt" },
    { href: LINKS.team, kl: "turkoois", titel: "Team", sub: "Wie je voor je krijgt" },
    { href: LINKS.fotos, kl: "flamingo", titel: "Foto's", sub: "Sfeerbeelden uit het atelier" },
    { href: LINKS.atelierDoen, kl: "violet", titel: "Workshops by Atelier Doen", sub: "Keramiek, houtbrand en meer" },
    { href: LINKS.collectie, kl: "geel", titel: "Collectie", sub: "Onze werken op groot formaat" },
    { href: LINKS.vacatures, kl: "koraal", titel: "Vacatures", sub: "Kom ons team versterken" },
  ];

  return (
    <nav className="nav"><div className="nav-in">
      <div className="nav-links">
      <a className="lnk" style={{ "--kl": "var(--koraal)" }} href={LINKS.formules} aria-current={huidig === "formules" ? "page" : undefined}>Formules</a>
      <a className="lnk" style={{ "--kl": "var(--turkoois)" }} href={LINKS.contact} aria-current={huidig === "contact" ? "page" : undefined}>Contact</a>
      <a className="lnk" style={{ "--kl": "var(--geel)" }} href={LINKS.cadeaubon} aria-current={huidig === "cadeaubon" ? "page" : undefined}>Cadeaubonnen</a>
      <div
        className={`meer${open ? " open" : ""}`}
        ref={meerRef}
        onMouseEnter={() => { clearTimeout(sluitTimer.current); if (!open) geopendOp.current = Date.now(); setOpen(true); }}
        onMouseLeave={() => { sluitTimer.current = setTimeout(() => setOpen(false), 140); }}
        onFocus={() => { clearTimeout(sluitTimer.current); if (!open) geopendOp.current = Date.now(); setOpen(true); }}
        onBlur={e => { if (!meerRef.current.contains(e.relatedTarget)) setOpen(false); }}
      >
        <button className="lnk mbtn" style={{ "--kl": "var(--violet)" }} ref={knopRef} aria-expanded={open} aria-controls="meermenu"
          onClick={e => {
            e.preventDefault();
            // Op gsm komt een tik binnen als "muis erop" + klik: het menu is dan net
            // geopend en mag door dezelfde tik niet meteen weer dichtgaan.
            if (Date.now() - geopendOp.current < 500) return setOpen(true);
            setOpen(!open);
          }}>
          Meer<span className="car" aria-hidden="true" />
        </button>
        <div className="mpanel" id="meermenu" role="menu">
          {meer.map(m => (
            <a key={m.titel} role="menuitem" href={m.href} className={m.gsm ? "gsm" : undefined} style={{ "--kl": `var(--${m.kl})` }}>
              <b>{m.titel}</b>
            </a>
          ))}
        </div>
      </div>
      </div>
      {/* Logo in het midden, menu links, Reserveer rechts (Robin, 9 dec 2026). */}
      <a className="brand" href={LINKS.home}><img src="/ontwerp/logo.png" alt="Art Attack Room" /></a>
      <a className="cta" href={LINKS.boeken} aria-current={huidig === "boeken" ? "page" : undefined}>Reserveer →</a>
    </div></nav>
  );
}

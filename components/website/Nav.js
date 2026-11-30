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

  const meer = [
    { href: LINKS.team, kl: "turkoois", titel: "Team", sub: "Wie je voor je krijgt" },
    { href: LINKS.fotos, kl: "flamingo", titel: "Foto's", sub: "Sfeerbeelden uit het atelier" },
    { href: LINKS.atelierDoen, kl: "violet", titel: "Workshops by Atelier Doen", sub: "Keramiek, houtbrand en meer" },
    { href: LINKS.collectie, kl: "geel", titel: "Collectie", sub: "Onze werken op groot formaat" },
  ];

  return (
    <nav className="nav"><div className="nav-in">
      <a className="brand" href={LINKS.home}><img src="/ontwerp/logo.png" alt="Art Attack Room" /></a>
      <a className="lnk" href={LINKS.formules} aria-current={huidig === "formules" ? "page" : undefined}>Formules</a>
      <a className="lnk" href={LINKS.contact} aria-current={huidig === "contact" ? "page" : undefined}>Contact</a>
      <a className="lnk" href={LINKS.cadeaubon}>Cadeaubonnen</a>
      <div
        className={`meer${open ? " open" : ""}`}
        ref={meerRef}
        onMouseEnter={() => { clearTimeout(sluitTimer.current); setOpen(true); }}
        onMouseLeave={() => { sluitTimer.current = setTimeout(() => setOpen(false), 140); }}
        onFocus={() => { clearTimeout(sluitTimer.current); setOpen(true); }}
        onBlur={e => { if (!meerRef.current.contains(e.relatedTarget)) setOpen(false); }}
      >
        <button className="lnk mbtn" ref={knopRef} aria-expanded={open} aria-controls="meermenu"
          onClick={e => { e.preventDefault(); setOpen(!open); }}>
          Meer<span className="car" aria-hidden="true" />
        </button>
        <div className="mpanel" id="meermenu" role="menu">
          {meer.map(m => (
            <a key={m.titel} role="menuitem" href={m.href} style={{ "--kl": `var(--${m.kl})` }}>
              <b>{m.titel}</b><span>{m.sub}</span>
            </a>
          ))}
        </div>
      </div>
      <a className="cta" href={LINKS.boeken} aria-current={huidig === "boeken" ? "page" : undefined}>Book now →</a>
    </div></nav>
  );
}

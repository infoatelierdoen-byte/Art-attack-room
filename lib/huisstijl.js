// Huisstijl van de nieuwe Art Attack Room-website (ontwerp "Design A",
// kleurversie), voor de klantpagina's van het boekingssysteem: /widget,
// /widget/cadeaubon en de bevestigingspagina's. De backoffice (/backend)
// blijft bewust in zijn eigen, rustige stijl.
//
// Overgenomen uit de gepubliceerde homepagina (nov 2026):
//   - Archivo Black (koppen, altijd in hoofdletters) + Inter (tekst, licht)
//   - zwart als basis, felle kleuren enkel als accent
//   - rechte hoeken (2px) in plaats van afgeronde kaarten
//   - de regenboogstreep in zes kleuren als terugkerend merkelement
//   - kaarten met een gekleurde bovenrand, rijen met een gekleurde linkerrand
//
// De lettertypes staan zelf in public/fonts/ (latin-subset uit de homepagina),
// zodat er niets bij Google opgehaald hoeft te worden. Beide zijn open source
// (SIL Open Font License).
//
// De kleurvariabelen gelden binnen .aar én .aar-vars; die laatste is voor
// gebruik binnen een websitepagina, waar .aar (achtergrond, volle hoogte)
// niet gewenst is.
//
// Alles hangt onder de klasse .aar: zet die op het buitenste element van een
// pagina en voeg <style>{HUISSTIJL_CSS}</style> toe. De bestaande variabelen
// (--panel, --accent, --text, --muted, --line) worden binnen .aar opnieuw
// gedefinieerd, zodat oudere inline stijlen vanzelf meekleuren.

export const KLEUR = {
  ink: "#0b0b0d",
  ink2: "#131316",
  paper: "#F0EAD6" /* eierschaal (Robin, 15 dec 2026) */,
  muted: "#a5a19a",
  koraal: "#FF4526",
  flamingo: "#FF3D8B",
  violet: "#9B5DE5",
  blauw: "#3D7BFF",
  turkoois: "#17C3B2",
  geel: "#FFC93C",
};

// Kleur per workshop — dezelfde toewijzing als op de homepagina:
// Action Painting = koraal, Fluid Art = turkoois, BLACKLIGHT = paars (violet),
// Spin Art = geel.
// De sleutel is de workshopnaam in kleine letters met _ (zie codeFromName()
// in lib/store-sql.js); voor BLACKLIGHT staan beide schrijfwijzen erin.
export const WORKSHOP_KLEUR = {
  action_painting: KLEUR.koraal,
  fluid_art: KLEUR.turkoois,
  blacklight: KLEUR.violet,
  blacklight_edition: KLEUR.violet,
  spin_art: KLEUR.geel,
};
// Reservekleuren voor een workshop die hierboven nog niet staat. Zonder
// violet en geel: paars blijft voor BLACKLIGHT, geel voor Spin Art.
export const RESERVEKLEUREN = [KLEUR.blauw, KLEUR.flamingo];

// Contactformulier van de website (/contact, in deze app), voor vragen die
// niet online geboekt kunnen worden. Vanuit de boekingsmodule gaat het om een
// grotere groep, dus naar het groepsformulier. Een relatief adres werkt
// ook in de pop-up op de Wix-site, want die pop-up draait in deze app.
export const CONTACT_URL = "/contact/groepen";

export function Regenboog() {
  return (
    <div className="aar-regenboog" aria-hidden="true">
      <i /><i /><i /><i /><i /><i />
    </div>
  );
}

export const LETTERTYPEN_CSS = `
  @font-face { font-family: 'Archivo Black'; font-weight: 400; font-style: normal; font-display: swap; src: url(/fonts/ArchivoBlack-400.woff2) format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 300; font-style: normal; font-display: swap; src: url(/fonts/Inter-300.woff2) format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 400; font-style: normal; font-display: swap; src: url(/fonts/Inter-400.woff2) format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 600; font-style: normal; font-display: swap; src: url(/fonts/Inter-600.woff2) format('woff2'); }
  @font-face { font-family: 'Inter'; font-weight: 700; font-style: normal; font-display: swap; src: url(/fonts/Inter-700.woff2) format('woff2'); }
`;

export const HUISSTIJL_CSS = `
${LETTERTYPEN_CSS}

  body:has(.aar) { background: ${KLEUR.ink}; }

  .aar, .aar-vars {
    --ink: ${KLEUR.ink}; --ink2: ${KLEUR.ink2}; --paper: ${KLEUR.paper}; --muted: ${KLEUR.muted};
    --koraal: ${KLEUR.koraal}; --flamingo: ${KLEUR.flamingo}; --violet: ${KLEUR.violet};
    --blauw: ${KLEUR.blauw}; --turkoois: ${KLEUR.turkoois}; --geel: ${KLEUR.geel};
    --rand: rgba(255,255,255,.11);
    /* oude namen, zodat bestaande inline stijlen meekleuren */
    --panel: var(--ink2); --accent: var(--koraal); --text: var(--paper); --line: var(--rand);
  }
  .aar {
    position: relative; min-height: 100vh; background: var(--ink); color: var(--paper);
    font-family: 'Inter', "Trebuchet MS", Helvetica, Arial, sans-serif; font-weight: 300;
    font-size: 15px; line-height: 1.55; -webkit-font-smoothing: antialiased; overflow-x: hidden;
  }
  /* zachte kleurgloed achter het paneel, zoals de hero van de homepagina */
  .aar::before {
    content: ""; position: fixed; inset: 0; pointer-events: none; z-index: 0;
    background:
      radial-gradient(40% 40% at 88% 6%, rgba(255,69,38,.30), transparent 70%),
      radial-gradient(34% 36% at 6% 30%, rgba(155,93,229,.22), transparent 70%),
      radial-gradient(38% 40% at 92% 70%, rgba(23,195,178,.18), transparent 70%),
      radial-gradient(32% 34% at 14% 96%, rgba(255,201,60,.16), transparent 72%);
  }
  .aar > * { position: relative; z-index: 1; }
  .aar button, .aar input, .aar textarea, .aar select { font-family: inherit; }
  .aar p { font-weight: 300; }
  .aar strong, .aar b { font-weight: 600; }

  .aar h1, .aar h2, .aar h3, .aar .aar-disp {
    font-family: 'Archivo Black', Impact, sans-serif; font-weight: 400; text-transform: uppercase;
  }
  .aar h1 { letter-spacing: -.03em; line-height: .92; }
  .aar h2, .aar h3 { letter-spacing: -.02em; line-height: 1; }

  .aar-eyebrow { font-size: 11px; letter-spacing: .17em; text-transform: uppercase; font-weight: 600; color: var(--muted); margin: 0 0 10px; }

  .aar-regenboog { display: flex; height: 4px; overflow: hidden; }
  .aar-regenboog i { flex: 1; }
  .aar-regenboog i:nth-child(1) { background: var(--koraal); }
  .aar-regenboog i:nth-child(2) { background: var(--flamingo); }
  .aar-regenboog i:nth-child(3) { background: var(--violet); }
  .aar-regenboog i:nth-child(4) { background: var(--blauw); }
  .aar-regenboog i:nth-child(5) { background: var(--turkoois); }
  .aar-regenboog i:nth-child(6) { background: var(--geel); }

  .aar-wrap { min-height: 100vh; display: flex; justify-content: center; align-items: flex-start; padding: 28px 12px; }
  .aar-paneel { width: 100%; max-width: 520px; background: var(--ink2); border: 1px solid var(--rand); border-radius: 2px; overflow: hidden; }
  .aar-paneel-in { padding: 26px 24px 28px; }

  /* knoppen: hoofdletters, rechte hoeken, koraal als actiekleur */
  .aar-knop {
    display: block; width: 100%; text-align: center; padding: 16px 22px; border: none; border-radius: 2px;
    background: var(--koraal); color: #fff; font-weight: 700; font-size: 12.5px; letter-spacing: .08em;
    text-transform: uppercase; text-decoration: none; cursor: pointer; transition: background .15s ease;
  }
  .aar-knop:hover:not(:disabled) { background: var(--flamingo); }
  .aar-knop:disabled { opacity: .45; cursor: default; }
  .aar-knop:focus-visible, .aar button:focus-visible, .aar a:focus-visible { outline: 2px solid var(--geel); outline-offset: 2px; }

  .aar-link { color: var(--paper); text-decoration: underline; text-decoration-color: var(--koraal); text-underline-offset: 3px; }
  .aar-link:hover { color: var(--geel); }

  .aar-veld {
    display: block; width: 100%; margin-bottom: 10px; padding: 12px 13px; border-radius: 2px;
    border: 1px solid var(--rand); background: var(--ink); color: var(--paper); font-size: 15px; font-weight: 400;
  }
  .aar-veld::placeholder { color: #6f6b64; }
  .aar-veld:focus { outline: none; border-color: var(--paper); }
  .aar-vink { display: flex; align-items: flex-start; gap: 10px; font-size: 14px; margin-bottom: 10px; font-weight: 300; }
  .aar-vink input { margin-top: 3px; accent-color: var(--koraal); }

  @media (max-width: 420px) {
    .aar-wrap { padding: 0; }
    .aar-paneel { border: none; min-height: 100vh; }
    .aar-paneel-in { padding: 22px 16px 28px; }
  }
`;

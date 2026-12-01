// Aanvullingen op de gegenereerde ontwerpstijl (ontwerpCss.js) voor de
// websitepagina's in deze app.
export const AANVULLING_CSS = `
  /* Formulekaarten (homepagina en /formules): de hele kaart is klikbaar, niet
     enkel de link onderaan (Robin, dec 2026). In de bewerkmodus niet, zodat de
     foto in de kaart bewerkbaar blijft. */
  .site article.f { position: relative; cursor: pointer; }
  .site article.f:not(:has(.bw-kader)) a.st::after { content: ""; position: absolute; inset: 0; z-index: 6 !important; }
  .site article.f:has(.bw-kader) { cursor: default; }
  .site article.f:hover a.st { text-decoration: underline; text-underline-offset: 4px; }

  /* het ontwerp heeft bovenaan een balkje om fotovlakken te tonen; de echte
     site niet, dus de navigatie zit tegen de bovenrand */
  body { padding-top: 0; }
  .nav { top: 0; }
  a { color: inherit; text-decoration: none; }
  .nav .cta[aria-current="page"] { box-shadow: inset 0 0 0 2px rgba(255,255,255,.35); }

  /* paginakop van de onderliggende pagina's (zoals /teambuilding in het ontwerp) */
  .pkop { position: relative; overflow: hidden; border-bottom: 1px solid var(--line); }
  .pkop .pkop-bg { position: absolute; inset: 0; background:
    radial-gradient(46% 62% at 78% 20%, rgba(255,69,38,.34), transparent 66%),
    radial-gradient(38% 52% at 20% 34%, rgba(23,195,178,.22), transparent 68%),
    radial-gradient(30% 44% at 52% 0%, rgba(155,93,229,.22), transparent 70%),
    var(--ink);
    -webkit-mask: linear-gradient(0deg, transparent 4%, #000 64%);
    mask: linear-gradient(0deg, transparent 4%, #000 64%); }
  .pkop-in { position: relative; z-index: 2; max-width: 1240px; margin: 0 auto; padding: 54px 28px 46px; }
  .pkop h1 { font-size: clamp(36px, 5.2vw, 72px); max-width: 16ch; margin-top: 12px; }
  .pkop .hlead { margin-top: 18px; max-width: 58ch; }
  .pkop .hlead a { border-bottom: 1px solid var(--koraal); }
  .pkop .hlead a:hover { color: var(--geel); }
  .nav .cta { white-space: nowrap; }
  @media (max-width: 620px) {
    .pkop-in { padding: 36px 18px 34px; }
    .wrap { padding: 0 16px; }
    .nav-in { padding: 10px 16px; gap: 16px; }
    .nav .cta { padding: 10px 14px; font-size: 12px; }
    .shead { flex-direction: column; align-items: flex-start; gap: 8px; }
  }

  /* een paneel in de stijl van de boekingsmodule, als inhoud van een
     websitepagina (/boeken, /contact): geen volle schermhoogte, en de
     kleurgloed blijft achter de inhoud in plaats van vast over het scherm */
  .paneel-main.aar { min-height: 0; }
  .paneel-main.aar::before { position: absolute; }
  .paneel-main .aar-wrap { min-height: 0; padding: 56px 16px 72px; }
  @media (max-width: 420px) {
    .paneel-main .aar-wrap { padding: 0; }
    .paneel-main .aar-paneel { min-height: 0; }
  }
  .nav .mpanel a.gsm { display: none; }
  /* Op gsm staat "Meer" links (Formules en Contact zijn verborgen): het menu
     opent dan over de volle breedte onder de navigatiebalk. Zelfde grens als
     waar het ontwerp de gewone menulinks verbergt (820px). */
  @media (max-width: 820px) {
    .nav-in { position: relative; }
    .nav .meer { position: static; }
    .nav .mpanel { left: 12px; right: 12px; top: calc(100% + 2px); min-width: 0; }
    .nav .mpanel:before { display: none; }
    .nav .mpanel a.gsm { display: block; }
    .nav .mpanel a { text-align: center; }
    .nav .mpanel a b { white-space: normal; }
    .nav .mpanel a.gsm + a:not(.gsm) { margin-top: 6px; border-top: 1px solid var(--line); }
  }
  /* Koppen in de juiste volgorde (h1 > h2 > h3) zonder dat het uitzicht
     verandert: deze klassen nemen de stijl over van wat er vroeger stond. */
  footer .fkop { font-size: 11.5px; letter-spacing: .16em; text-transform: uppercase; color: #736F68;
    margin-bottom: 13px; font-weight: 700; }
  body .ic h3.ic-kop { font-family: var(--body), sans-serif; font-size: 11.5px; letter-spacing: .16em;
    text-transform: uppercase; color: #736F68; margin-bottom: 11px; font-weight: 700; line-height: 1.4; }
  body .f h2.f-kop { font-size: 21px; line-height: 1.06; letter-spacing: -.022em; }
  body .lst h2.lst-kop { font-size: 25px; margin-bottom: 14px; letter-spacing: -.022em; line-height: 1.04; }
  .sr-only { position: absolute; width: 1px; height: 1px; padding: 0; margin: -1px; overflow: hidden;
    clip: rect(0, 0, 0, 0); white-space: nowrap; border: 0; }
  /* Menu "Meer" zonder uitleg per item: iets compacter. */
  .nav .mpanel { min-width: 240px; }
  .nav .mpanel a { padding: 9px 13px; }
  .nav .mpanel a b { white-space: nowrap; }
`;

// Aanvullingen op de gegenereerde ontwerpstijl (ontwerpCss.js) voor de
// websitepagina's in deze app.
export const AANVULLING_CSS = `
  /* geen lijntje onder de menubalk */
  body .nav{border-bottom:0}

  /* Navigatie: menu links, logo in het midden, Reserveer rechts (Robin, 9 dec 2026). */
  .nav .nav-in{display:grid;grid-template-columns:1fr auto 1fr;align-items:center;gap:24px}
  .nav .nav-links{display:flex;align-items:center;gap:32px;justify-self:start}
  .nav .brand{justify-self:center}
  .nav .cta{justify-self:end;margin-left:0}
  @media (max-width:760px){.nav .nav-in{gap:8px;padding-left:16px;padding-right:16px}.nav .nav-links{gap:16px}.nav .brand img{height:48px}.nav .cta{padding:10px 12px!important;font-size:12px;letter-spacing:.03em}}
  /* Reserveerknoppen zien er altijd uit zoals bij het erover gaan met de muis. */
  .nav .cta,body .hero .btn,.site .btn.boeknu{background:#17171b!important;color:#fff!important;
    box-shadow:0 0 0 1px rgba(255,106,24,.25),0 6px 26px rgba(214,24,92,.30)}
  .nav .cta:before,.hero .btn:before,.site .btn.boeknu:before{opacity:1!important}
  .nav .cta,body .hero .btn,.site .btn.boeknu{transition:box-shadow .3s,transform .3s!important}
  .nav .cta:hover,.nav .cta:focus-visible,body .hero .btn:hover,body .hero .btn:focus-visible,.site .btn.boeknu:hover,.site .btn.boeknu:focus-visible{
    transform:translateY(-2px);
    box-shadow:0 0 0 1px rgba(255,201,60,.45),-20px 0 44px -2px rgba(255,106,24,.85),0 -6px 40px -2px rgba(214,24,92,.75),22px 0 46px 0 rgba(63,208,198,.85),0 14px 44px -2px rgba(255,201,60,.6)!important}
  /* Menulinks: oplichten in een eigen kleur bij erover gaan (9 dec 2026). */
  .nav .nav-links .lnk{position:relative;transition:color .25s,text-shadow .25s}
  .nav .nav-links .lnk:hover,.nav .nav-links .lnk:focus-visible,.nav .meer.open .mbtn{color:#fff;text-shadow:0 0 14px var(--kl),0 0 28px var(--kl)}
  /* Meer-menu, voorstel A (Robin, 9 dec 2026): gekleurde streepjes; het item waarover
     je gaat krijgt een breder streepje en een zachte kleurveeg in zijn eigen kleur. */
  .nav .mpanel{border-radius:6px;padding:8px}
  .nav .mpanel a{border-left:3px solid var(--kl);border-radius:0 4px 4px 0;margin:2px 0;color:#D6D2CB;
    transition:border-left-width .18s ease,background .25s ease,color .2s ease}
  .nav .mpanel a:hover,.nav .mpanel a:focus-visible{border-left-width:6px;color:#fff;outline:none;
    background:linear-gradient(90deg,color-mix(in srgb,var(--kl) 24%,transparent),transparent 75%)}
  @media (prefers-reduced-motion:reduce){.nav .cta:hover,body .hero .btn:hover,.site .btn.boeknu:hover{transform:none}}
  .site .pkop-knoppen .btn.boeknu{margin-top:0}

  /* Startscherm homepagina, voorstel B (Robin, 6 dec 2026): vult het scherm, zwart
     loopt zacht over in het grijs van de formules. */
  .site:has(#formules) > .hero{min-height:calc(100svh - 88px);display:flex;align-items:center;border-bottom:0;
    background:linear-gradient(180deg,#0b0b0d 0%,#0b0b0d 62%,#19191d 100%)}
  .site:has(#formules) > .hero > .hero-in{width:100%;padding-bottom:clamp(120px,14vw,190px)}
  .site:has(#formules) > .hero:after{height:clamp(160px,20vw,280px);
    -webkit-mask:linear-gradient(0deg,transparent 0%,#000 32%,#000 50%,rgba(0,0,0,.55) 72%,transparent 100%);
    mask:linear-gradient(0deg,transparent 0%,#000 32%,#000 50%,rgba(0,0,0,.55) 72%,transparent 100%)}
  .site:has(#formules) > .hero .donker{background:linear-gradient(0deg,#19191d 0%,#0b0b0d 46%,rgba(11,11,13,0) 100%)}
  /* ── Zachte overloop (proef, Robin 15 dec 2026): het filmpje heeft geen rand
     meer en vervaagt naar alle kanten in het donker. Dit blok weghalen = weer
     het gewone vak. In de bewerkmodus (met de gele knoppen) is het vak
     gewoon zichtbaar, zodat alle knoppen bereikbaar blijven. ── */
  .site:has(#formules) > .hero .hero-in > .hero-art{border:0;border-radius:0;box-shadow:none;background:transparent;
    /* iets groter (Robin, 15 dec 2026): het filmpje loopt links tot in de
       tussenruimte en rechts tot tegen de rand; de zachte randen houden het
       los van de tekst */
    /* Tekst en filmpje iets verder uit elkaar (Robin, 15 dec 2026): zelfde
       grootte (124%), maar 6% minder naar links en op brede schermen nog een
       stukje naar rechts geschoven. Rechts dooft het filmpje iets vroeger uit,
       zodat er op smallere schermen nergens een afgeknipte rand te zien is. */
    width:124%;margin:0 -12% 0 -12%;
    translate:clamp(0px, calc((100vw - 1240px) / 2 - 8px), 56px) 0;
    -webkit-mask:linear-gradient(90deg,transparent 0,#000 26%,#000 78%,transparent 95%,transparent 100%),
      linear-gradient(180deg,transparent 0,#000 18%,#000 80%,transparent 100%);
    -webkit-mask-composite:source-in;
    mask:linear-gradient(90deg,transparent 0,#000 26%,#000 78%,transparent 95%,transparent 100%),
      linear-gradient(180deg,transparent 0,#000 18%,#000 80%,transparent 100%);
    mask-composite:intersect}
  .site:has(#formules) > .hero .hero-in > .hero-art:has(.bw-balk){-webkit-mask:none;mask:none}
  html body .site:has(#formules) > .hero .hero-in > .hero-art:not(:has(.bw-balk)){outline:0}
  @media (max-width:820px){
    .site:has(#formules) > .hero .hero-in > .hero-art{width:auto;margin:0 -24px;translate:none;
      -webkit-mask:linear-gradient(180deg,transparent 0,#000 22%,#000 72%,transparent 100%);
      mask:linear-gradient(180deg,transparent 0,#000 22%,#000 72%,transparent 100%)}
  }
  /* ── einde zachte overloop ── */
  /* Balans boven de vouw (Robin, 15 dec 2026):
     - tekst en filmpje op dezelfde middenlijn, even veel ruimte boven de titel
       als tussen de knop en de strook;
     - titel iets kleiner, de zin eronder iets groter: één blok;
     - de rode gloed loopt door tot achter het filmpje (geen naad meer). */
  .site:has(#formules) > .hero .hero-in{align-items:center}
  .site:has(#formules) > .hero .hero-in > :first-child{position:relative;z-index:2}
  .site:has(#formules) > .hero h1{font-size:clamp(48px,6.2vw,92px)}
  .site:has(#formules) > .hero .hlead{font-size:clamp(17px,1.5vw,21px);max-width:32ch;margin-top:20px}
  .site:has(#formules) > .hero .hero-bg{background:
    radial-gradient(60% 70% at 30% 40%, rgba(214,24,92,.22), transparent 72%),
    radial-gradient(46% 56% at 76% 22%, rgba(255,106,24,.28), transparent 66%),
    radial-gradient(44% 54% at 52% 92%, rgba(17,150,148,.26), transparent 70%),
    var(--ink)}
  /* Google-score naast de knop Reserveer (Robin, 15 dec 2026): één regel zonder
     kader, verticaal gecentreerd naast de knop. */
  .site .hero .hero-row{align-items:center;margin-top:62px;column-gap:28px;row-gap:16px}
  .site .hero .hero-row > .boeknu{margin-top:0}
  .site .hero .hero-reviews{display:inline-grid;grid-template-columns:auto auto;align-items:center;
    column-gap:10px;row-gap:1px;color:var(--paper);text-decoration:none;font:400 15px/1.3 Inter,system-ui,sans-serif}
  .site .hero .hero-reviews:hover .hr-aantal,.site .hero .hero-reviews:focus-visible .hr-aantal{text-decoration:underline;text-underline-offset:3px}
  .site .hero .hero-reviews .hr-g{width:26px;height:26px;grid-row:1 / 3;margin-right:2px}
  .site .hero .hero-reviews .hr-score{font-weight:500;white-space:nowrap}
  .site .hero .hero-reviews .hr-sterren{color:#F6C445;letter-spacing:3px;font-size:16px;white-space:nowrap}
  .site .hero .hero-reviews .hr-boven{display:flex;align-items:center;gap:10px}
  .site .hero .hero-reviews .hr-aantal{grid-column:2;color:#D6D2CB;font-size:14px;white-space:nowrap}
  @media (max-width:760px){ .site .hero .hero-reviews{font-size:14px} }
  /* Formules volgen meteen op het startscherm, dat onderaan al eigen ruimte heeft. */
  .site:has(#formules) > section#formules{padding-top:48px!important}
  /* De kleurrijke strook zakt half onder de vouw: zonder te scrollen zie je
     enkel de bovenste helft (Robin, 14 dec 2026). Het startscherm wordt een
     halve strook hoger; de titel en het filmpje blijven op dezelfde plek. */
  @media (min-width:761px){
    .site:has(#formules) > .hero{min-height:calc(100svh - 88px + clamp(80px,10vw,140px))}
    .site:has(#formules) > .hero > .hero-in{padding-top:40px;padding-bottom:calc(clamp(80px,10vw,140px) + 80px)}
  }
  @media (max-width:760px){
    .site:has(#formules) > .hero{min-height:calc(100svh - 72px)}
    .site:has(#formules) > section#formules{padding-top:32px!important}
  }
  /* "Waar staan we voor?": foto links, tekst rechts (Robin, 9 dec 2026). */
  /* Foto en tekst samen gecentreerd binnen de gewone paginabreedte (Robin, 11 dec 2026). */
  .site .waarvoor .wv-in{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,6fr);align-items:center;
    gap:clamp(36px,5vw,80px);max-width:1140px;margin:0 auto;padding:0 28px}
  .site .waarvoor .wv-foto{height:clamp(280px,28vw,420px);border-radius:4px;overflow:hidden}
  .site .waarvoor .wv-tekst{display:flex;flex-direction:column;justify-content:center}
  /* Tint A (Robin, 11 dec 2026): zwart met een zachte koraal- en roze gloed achter de foto. */
  .site:has(#formules) > section.waarvoor{background:
    radial-gradient(30% 62% at 30% 50%,rgba(255,69,38,.20),transparent 70%),
    radial-gradient(26% 52% at 40% 78%,rgba(255,61,139,.17),transparent 70%),#0b0b0d}
  @media (max-width:820px){
    .site:has(#formules) > section.waarvoor{background:
      radial-gradient(70% 30% at 40% 22%,rgba(255,69,38,.20),transparent 70%),
      radial-gradient(60% 26% at 60% 34%,rgba(255,61,139,.16),transparent 70%),#0b0b0d}
  }
  /* Kleurrijke strook tussen "Waar staan we voor?" (zwart) en de reviews (grijs) (Robin, 11 dec 2026). */
  .site:has(#formules) > section.waarvoor + .bstrook{display:block;margin:0;
    background:url("/ontwerp/dff9afc78c.webp") center/cover no-repeat,linear-gradient(180deg,#0b0b0d,#19191d)}
  .site:has(#formules) > section.nastrook:before{display:none}
  .site .waarvoor h2{font-size:clamp(32px,3.8vw,50px);max-width:12ch}
  .site .waarvoor p{margin-top:18px;max-width:46ch;font-size:clamp(16px,1.35vw,18px);line-height:1.7;color:#DDD9D1}
  @media (max-width:820px){
    .site .waarvoor .wv-in{grid-template-columns:1fr;gap:0;padding:0 24px}
    .site .waarvoor .wv-foto{aspect-ratio:auto;height:240px}
    .site .waarvoor .wv-tekst{padding:36px 0 0}
  }



  /* Paginatitels: regels evenwichtig verdelen, geen los woord op de laatste regel (dec 2026). */
  .site .pkop h1{text-wrap:balance}
  /* Rage-roompagina's: tekst links, filmpje van de homepagina rechts (3 dec 2026). */
  .site .pkop-duo .pkop-in{display:grid;grid-template-columns:minmax(0,1.05fr) minmax(0,1fr);gap:56px;align-items:center;max-width:var(--max,1240px)}
  .site .pkop-duo h1{font-size:clamp(34px,4.2vw,58px)}
  .site .pkop-duo .hlead{max-width:none;font-size:clamp(16px,1.35vw,18px);line-height:1.6;margin:16px 0 0}
  .site .pkop-duo .pkop-knoppen{margin-top:26px}
  .site .pkop-duo .pkop-knoppen .btn.boeknu{margin-top:0}
  .site .pkop.pkop-duo{border-bottom:0}
  /* Reviews om door te bladeren (rage-roompagina's, 3 dec 2026). */
  .site .rc-blok{background:#19191d;padding-top:72px!important;padding-bottom:72px!important}
  .site .rc-blok + .rule + section{padding-top:80px!important}
  /* Formule-overzicht homepagina: vijf hoofdformules, varianten klappen open (5 dec 2026). */
  .site .fk{margin-top:8px}
  .site .fk-rij{display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:16px}
  .site .fk-hoofd{position:relative;display:flex;flex-direction:column;text-align:left;border:1px solid var(--line);border-radius:14px;overflow:hidden;background:#19191d;cursor:pointer;transition:transform .25s,border-color .25s,box-shadow .25s;outline:none}
  .site .fk-hoofd .shot{border-radius:0;margin:0}
  .site .fk-hoofd:hover,.site .fk-hoofd:focus-visible{transform:translateY(-4px);border-color:var(--kl);box-shadow:0 0 0 1px var(--kl),0 0 26px -4px var(--kl),0 18px 40px rgba(0,0,0,.45)}
  .site .fk-hoofd.actief{border-color:var(--kl);box-shadow:0 0 0 2px var(--kl),0 0 34px -2px var(--kl)}
  .site .fk-naam{display:block;font-family:var(--kop,inherit);font-weight:800;text-transform:uppercase;font-size:18px;line-height:1.05;color:#F4F1EA;padding:16px 16px 0}
  .site .fk-sub{display:block;font-size:14px;line-height:1.5;color:#B9B5AE;padding:8px 16px 0}
  .site .fk-pijl{display:block;padding:8px 16px 14px;color:var(--kl);font-size:20px;line-height:1;transition:transform .25s}
  .site .fk-hoofd.actief .fk-pijl{transform:rotate(180deg)}
  .site .fk-paneel{margin-top:22px;border:1px solid var(--kl);border-radius:16px;padding:22px;background:#0b0b0d;box-shadow:0 0 40px -12px var(--kl)}
  .site .fk-paneel.fk-in{animation:fk-in .35s ease}
  @keyframes fk-in{from{opacity:0;transform:translateY(-8px)}to{opacity:1;transform:none}}
  .site .fk-varianten{display:grid;gap:16px;grid-template-columns:repeat(3,minmax(0,1fr))}
  .site .fk-varianten.n2{grid-template-columns:repeat(2,minmax(0,1fr))}
  .site .fk-varianten.n1{grid-template-columns:minmax(0,520px);justify-content:center}
  .site .fk-variant{display:flex;flex-direction:column;border:1px solid var(--line);border-radius:12px;padding:20px;background:#19191d;transition:border-color .25s,box-shadow .25s,transform .25s}
  .site .fk-variant:hover{border-color:var(--kl);box-shadow:0 0 24px -6px var(--kl);transform:translateY(-2px)}
  .site .fk-variant h3{font-size:19px;margin:0;color:#F4F1EA}
  .site .fk-variant p{font-size:15px;line-height:1.6;color:#C9C5BD;margin:10px 0 0;flex:1}
  .site .fk-knoppen{display:flex;flex-wrap:wrap;gap:10px;margin-top:18px}
  .site .fk-knop{display:inline-block;padding:10px 16px;border-radius:10px;font-size:13px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;text-decoration:none;background:var(--kl);color:#0b0b0d;transition:filter .2s,box-shadow .2s}
  .site .fk-knop:hover{filter:brightness(1.1);box-shadow:0 0 18px -2px var(--kl)}
  .site .fk-knop.fk-zacht{background:transparent;color:#F4F1EA;border:1px solid var(--line)}
  .site .fk-knop.fk-zacht:hover{border-color:var(--kl);box-shadow:none}
  @media (max-width:1100px){.site .fk-rij{grid-template-columns:repeat(3,minmax(0,1fr))}}
  @media (max-width:760px){.site .fk-rij{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.site .fk-varianten,.site .fk-varianten.n2{grid-template-columns:1fr}.site .fk-naam{font-size:15px}.site .fk-sub{font-size:13px}}
  @media (prefers-reduced-motion:reduce){.site .fk-hoofd,.site .fk-variant{transition:none}.site .fk-paneel.fk-in{animation:none}}
  /* Prijstabel in de veelgestelde vragen (4 dec 2026). */
  .site .vragen .prijstabel{width:100%;max-width:420px;margin-top:14px;border-collapse:collapse;font-size:15.5px;color:#DDD9D1}
  .site .vragen .prijstabel th{text-align:left;font-size:12px;letter-spacing:.08em;text-transform:uppercase;color:#8D8880;font-weight:500;padding:0 0 8px}
  .site .vragen .prijstabel td{padding:9px 0;border-top:1px solid var(--line)}
  .site .vragen .prijstabel td:last-child,.site .vragen .prijstabel th:last-child{text-align:right;color:#F4F1EA;font-weight:500}
  /* Rage-roompagina's: 120px tussen elk segment, zoals op de homepagina; gsm 72px (4 dec 2026). */
  .site .pkop-duo .pkop-in{padding-bottom:74px!important} /* + 46px marge van de strook = 120px */
  .site:has(.pkop-duo) .rc-blok{padding-top:120px!important;padding-bottom:120px!important}
  .site:has(.pkop-duo) .rc-blok + .rule + section{padding-top:120px!important;padding-bottom:120px!important}
  @media (max-width:760px){
    .site .pkop-duo .pkop-in{padding-bottom:26px!important}
    .site:has(.pkop-duo) .rc-blok{padding-top:72px!important;padding-bottom:72px!important}
    .site:has(.pkop-duo) .rc-blok + .rule + section{padding-top:72px!important;padding-bottom:72px!important}
  }
  /* Kleurlijnen: lichten op als ze in beeld scrollen of als je er met de muis over gaat (3 dec 2026). */
  .site .rule.rule-vol{display:flex;height:4px;margin:0}
  .site .rule{position:relative;overflow:visible}
  .site .rule::before{content:"";position:absolute;left:0;right:0;top:-12px;bottom:-12px}
  .site .rule i:nth-child(1){--c:var(--koraal)} .site .rule i:nth-child(2){--c:var(--flamingo)}
  .site .rule i:nth-child(3){--c:var(--violet)} .site .rule i:nth-child(4){--c:var(--blauw)}
  .site .rule i:nth-child(5){--c:var(--turkoois)} .site .rule i:nth-child(6){--c:var(--geel)}
  .site .rule i{transition:filter .35s,box-shadow .35s,transform .35s}
  .site .rule:hover i{filter:brightness(1.35) saturate(1.2);box-shadow:0 0 14px 1px var(--c),0 0 32px var(--c);transform:scaleY(1.6)}
  .site .rule.licht i{animation:rule-licht 1.3s ease backwards}
  .site .rule.licht i:nth-child(2){animation-delay:.09s} .site .rule.licht i:nth-child(3){animation-delay:.18s}
  .site .rule.licht i:nth-child(4){animation-delay:.27s} .site .rule.licht i:nth-child(5){animation-delay:.36s}
  .site .rule.licht i:nth-child(6){animation-delay:.45s}
  @keyframes rule-licht{0%{filter:brightness(.55)}35%{filter:brightness(1.5) saturate(1.25);box-shadow:0 0 16px 2px var(--c),0 0 36px var(--c)}100%{filter:none;box-shadow:none}}
  @media (prefers-reduced-motion:reduce){.site .rule.licht i{animation:none}.site .rule i{transition:none}}
  .site .rc{position:relative;display:flex;align-items:center;gap:14px;margin-top:8px}
  .site .rc-spoor{display:flex;gap:16px;overflow-x:auto;scroll-snap-type:x mandatory;scroll-behavior:smooth;scrollbar-width:none;flex:1;padding:4px 2px}
  .site .rc-spoor::-webkit-scrollbar{display:none}
  .site .rc-kaart{flex:0 0 calc((100% - 32px)/3);scroll-snap-align:start;margin:0;background:#0b0b0d;border:1px solid var(--line);border-radius:10px;text-align:center;align-items:center}
  .site .rc-kaart blockquote{margin:14px 0 0;font-size:15px;line-height:1.6;color:#DDD9D1;flex:1}
  .site .rc-kaart figcaption{margin-top:14px;font-size:13px;font-weight:500;color:#F4F1EA}
  .site .rc-sterren{color:#F2C14E!important}
  .site .rc-kaart .ph{width:100%}
  .site .rc-knop{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid var(--line);background:#0b0b0d;color:#F4F1EA;font-size:24px;line-height:1;cursor:pointer;transition:border-color .2s}
  .site .rc-knop:hover{border-color:var(--koraal)}
  .site .rc-knop[disabled]{opacity:.3;cursor:default}
  @media (max-width:900px){.site .rc-kaart{flex-basis:calc((100% - 16px)/2)}}
  @media (max-width:600px){.site .rc-kaart{flex-basis:86%}.site .rc-knop{display:none}}
  .site .pkop-duo .hero-art{width:100%}
  @media (max-width:900px){.site .pkop-duo .pkop-in{grid-template-columns:1fr;gap:28px}}
  .site .pkop h1 .h1-sub{display:block;margin-top:.35em;font-size:.5em;color:var(--koraal);letter-spacing:0}

  /* Knop in de stijl van "Book now": zwart met een kleurverloop als rand
     (o.a. de cadeaubonknop op de homepagina, advies bureau dec 2026). */
  .site .btn.boeknu { background: var(--ink); color: #fff; border: 0; padding: 15px 28px; position: relative;
    border-radius: 10px; overflow: hidden; margin-top: 34px; transition: box-shadow .25s; }
  .site .btn.boeknu:before { content: ""; position: absolute; inset: 0; padding: 2px; border-radius: inherit;
    background: linear-gradient(95deg, #FF6A18, #D6185C, #119694, #FFC93C);
    -webkit-mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); -webkit-mask-composite: xor;
    mask: linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0); mask-composite: exclude;
    pointer-events: none; opacity: .62; transition: opacity .25s; }
  .site .btn.boeknu:hover, .site .btn.boeknu:focus-visible { background: #17171b; color: #fff;
    box-shadow: 0 0 0 1px rgba(255,106,24,.25), 0 6px 26px rgba(214,24,92,.30); }
  .site .btn.boeknu:hover:before, .site .btn.boeknu:focus-visible:before { opacity: 1; }

  /* Formulekaarten: meer witruimte tussen de kaarten (advies bureau, dec 2026). */
  .site .grid { gap: 28px; background: transparent; }
  .site .grid .f { border: 1px solid var(--line); }
  @media (max-width: 820px) { .site .grid { gap: 20px; } }

  /* Homepagina (advies bureau, dec 2026): elk segment krijgt 120px ruimte
     boven en onder, en de achtergrond wisselt af: zwart, donkergrijs, zwart…
     (op gsm 72px). Het teambuildingblok houdt zijn eigen kleurrijke achtergrond. */
  .site:has(#formules) > section { padding-top: 120px !important; padding-bottom: 120px !important; margin: 0; }
  .site:has(#formules) > section { background: #0b0b0d; }
  .site:has(#formules) > section.team { background: #0b0b0d; }
  .site:has(#formules) > section.seg-grijs { background: #19191d; }
  .site:has(#formules) > .bstrook { display: none; }
  @media (max-width: 720px) {
    .site:has(#formules) > section { padding-top: 72px !important; padding-bottom: 72px !important; }
  }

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

  /* Reviewknop bovenaan springt naar 'Wat bezoekers zeggen': zacht scrollen en net onder het menu stoppen */
  html:has(.site #ervaringen){scroll-behavior:smooth}
  @media (prefers-reduced-motion:reduce){html:has(.site #ervaringen){scroll-behavior:auto}}
  .site #ervaringen{scroll-margin-top:96px}

  /* ── Zonder kleurrijke stroken op de homepagina (Robin, 15 dec 2026). Dit blok
     weghalen = de stroken komen terug, met het startscherm half over de vouw. ── */
  .site:has(#formules) > .hero:after,
  .site:has(#formules) > .hero:before,
  .site:has(#formules) > section.waarvoor + .bstrook{display:none!important}
  .site:has(#formules) > .hero{min-height:calc(100svh - 88px)}
  .site:has(#formules) > .hero > .hero-in{padding-top:40px;padding-bottom:56px}
  @media (max-width:760px){
    .site:has(#formules) > .hero{min-height:calc(100svh - 72px)}
    .site:has(#formules) > .hero > .hero-in{padding-top:28px;padding-bottom:40px}
  }
  /* ── einde zonder stroken ── */

  /* Formulekop op de homepagina zonder witte lijn eronder (Robin, 15 dec 2026). */
  .site:has(#formules) #formules .shead{border-bottom:0;padding-bottom:0}

  /* ── Eierschaal in plaats van wit (Robin, 15 dec 2026). Alle tekst die wit
     was, is nu gebroken wit. ── */
  html body{--paper:#F0EAD6;--eierschaal:#F0EAD6}
  html body .nav .cta,html body .nav .lnk:hover,html body .nav .lnk:focus-visible,
  html body .wie-r a:hover,html body .wie-r a:focus-visible,html body .meer.open .mbtn,
  html body .hero li b,html body .btn.koraal,html body .btn.ghost,html body .team,html body .team .btn,
  html body .bk-tx,html body .brand-tx,html body .mpanel a:hover,html body .mpanel a:focus-visible,
  html body .nav .nav-links .lnk:hover,html body .nav .nav-links .lnk:focus-visible{color:var(--eierschaal)}
  html body .nav .cta,html body .hero .btn,html body .site .btn.boeknu,
  html body .nav .cta:hover,html body .hero .btn:hover,html body .site .btn.boeknu:hover,
  html body .site .btn.boeknu:focus-visible{color:var(--eierschaal)!important}

  /* ── Meer gloed in de themakleuren achter de segmenten van de homepagina
     (Robin, 15 dec 2026). Elk segment krijgt zijn eigen paar kleuren aan de
     randen, zodat de tekst in het midden rustig leesbaar blijft. ── */
  .site:has(#formules) > .hero .hero-bg{background:
    radial-gradient(60% 70% at 28% 40%, rgba(214,24,92,.32), transparent 72%),
    radial-gradient(46% 56% at 78% 20%, rgba(255,106,24,.17), transparent 66%),
    radial-gradient(40% 50% at 96% 70%, rgba(155,93,229,.26), transparent 70%),
    radial-gradient(44% 54% at 50% 94%, rgba(17,150,148,.32), transparent 70%),
    var(--ink)}
  /* De kernen liggen tussen 35% en 65% van de hoogte en doven uit vóór de
     boven- en onderrand, zodat er nergens een harde naad tussen twee segmenten komt. */
  .site:has(#formules) > section#formules{background:
    radial-gradient(38% 30% at 4% 38%, rgba(255,69,38,.17), transparent 100%),
    radial-gradient(36% 30% at 96% 64%, rgba(23,195,178,.15), transparent 100%),#19191d}
  .site:has(#formules) > section#cadeaubon{background:
    radial-gradient(60% 34% at 40% 46%, rgba(255,69,38,.22), transparent 100%),
    radial-gradient(50% 30% at 62% 52%, rgba(255,61,139,.18), transparent 100%),
    radial-gradient(34% 32% at 96% 62%, rgba(155,93,229,.18), transparent 100%),#0b0b0d}
  .site:has(#formules) > section#ervaringen{background:
    radial-gradient(36% 36% at 4% 40%, rgba(155,93,229,.18), transparent 100%),
    radial-gradient(36% 36% at 96% 60%, rgba(255,61,139,.15), transparent 100%),#19191d}
  .site:has(#formules) > section#waar-staan-we-voor{background:
    radial-gradient(46% 34% at 50% 40%, rgba(255,201,60,.12), transparent 100%),
    radial-gradient(34% 34% at 6% 60%, rgba(255,69,38,.15), transparent 100%),
    radial-gradient(34% 34% at 94% 60%, rgba(23,195,178,.12), transparent 100%),#19191d}
  .site:has(#formules) > section#goededoelen{background:
    radial-gradient(36% 36% at 4% 42%, rgba(23,195,178,.16), transparent 100%),
    radial-gradient(36% 36% at 96% 60%, rgba(61,123,255,.15), transparent 100%),#19191d}
  .site:has(#formules) > section#goededoelen + section.seg-grijs{background:
    radial-gradient(36% 36% at 96% 40%, rgba(155,93,229,.16), transparent 100%),
    radial-gradient(36% 36% at 4% 60%, rgba(61,123,255,.14), transparent 100%),#19191d}
  .site:has(#formules) > section#veelgestelde-vragen{background:
    radial-gradient(34% 30% at 96% 36%, rgba(255,61,139,.15), transparent 100%),
    radial-gradient(34% 30% at 4% 64%, rgba(255,201,60,.10), transparent 100%),#0b0b0d}
  .site:has(#formules) > section#contact{background:
    radial-gradient(36% 38% at 4% 44%, rgba(255,69,38,.15), transparent 100%),
    radial-gradient(36% 38% at 96% 58%, rgba(155,93,229,.15), transparent 100%),#19191d}
  /* Turkooise gloed rechtsonder in het startscherm, bij de flamingo (Robin, 15 dec 2026).
     Het zit in de donkere overgang onderaan, want de gewone gloed vervaagt daar. */
  .site:has(#formules) > .hero .donker{background:
    radial-gradient(34% 48% at 88% 52%, rgba(23,195,178,.26), transparent 100%),
    linear-gradient(0deg,#19191d 0%,#0b0b0d 46%,rgba(11,11,13,0) 100%)}
  
  /* Geen flamingo onderaan het startscherm (Robin, 15 dec 2026). */
  .site:has(#formules) > .hero > .perch{display:none}
  /* ── einde gloed ── */

  /* ── Formules geschakeerd met uitklapper (optie A, Robin 15 dec 2026).
     Op een breed scherm: bovenaan 1, 3 en 5 verspreid over de breedte, eronder
     2 en 4 precies in de openingen. Klik je een formule aan, dan schuift er
     onder haar rij een brede strook open met de keuzes naast elkaar; een
     puntje wijst naar de aangeklikte formule. Op tablet en gsm blijft het
     zoals het was (keuzes onder de kaarten). ── */
  @media (min-width:1101px){
    .site .fk{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));row-gap:clamp(36px,3.6vw,60px);
      --kw:clamp(230px,18.5vw,290px);max-width:1400px;margin-left:auto;margin-right:auto}
    .site .fk-rij{display:contents}
    .site .fk-hoofd{width:var(--kw);max-width:100%;justify-self:center}
    /* Volgorde zoals je leest (Robin, 21 dec 2026): boven 1, 2, 3, onder 4 en 5. */
    .site .fk-rij > :nth-child(1){grid-area:1/1/2/3}
    .site .fk-rij > :nth-child(2){grid-area:1/3/2/5}
    .site .fk-rij > :nth-child(3){grid-area:1/5/2/7}
    .site .fk-rij > :nth-child(4){grid-area:3/2/4/4}
    .site .fk-rij > :nth-child(5){grid-area:3/4/4/6}
    .site .fk-paneel{grid-column:1/-1;margin-top:0;position:relative}
    /* De strook opent altijd op dezelfde plek, tussen de twee rijen (Robin,
       15 dec 2026). Bij Fluid Art en Blacklight wijst het puntje omlaag. */
    .site .fk-paneel{grid-row:2}
    /* Alle stroken liggen in hetzelfde vak; de verborgen houden hun plaats
       (onzichtbaar), zodat de strook altijd even hoog is en de onderste rij
       nooit verspringt. */
    .site .fk-paneel,.site .fk-paneel[hidden]{display:flex;flex-direction:column}
    .site .fk-paneel[hidden]{visibility:hidden;pointer-events:none}
    .site .fk-paneel > .fk-varianten{flex:1}
    .site .fk-paneel[data-fk="op-verplaatsing"]:before,.site .fk-paneel[data-fk="spin-art"]:before{
      top:auto;bottom:-9px;border-left:0;border-top:0;
      border-right:1px solid var(--kl);border-bottom:1px solid var(--kl)}
    .site .fk-paneel:before{content:"";position:absolute;top:-9px;width:16px;height:16px;
      left:calc(var(--pijl) * 100% - 9px);background:#0b0b0d;border-left:1px solid var(--kl);
      border-top:1px solid var(--kl);transform:rotate(45deg)}
    .site .fk-paneel[data-fk="art-attack"]{--pijl:.1667}
    .site .fk-paneel[data-fk="blacklight"]{--pijl:.5}
    .site .fk-paneel[data-fk="fluid-art"]{--pijl:.8333}
    .site .fk-paneel[data-fk="op-verplaatsing"]{--pijl:.3333}
    .site .fk-paneel[data-fk="spin-art"]{--pijl:.6667}
  }
  /* ── einde geschakeerd ── */



  /* ── Cadeaubon: bedrag kiezen op de regenbooglijn (Robin, 16 dec 2026).
     Het bolletje en een gloed op de lijn krijgen de kleur van hun plek. ── */
  .site .bon-schuif{width:min(100%,560px);margin-top:30px;display:flex;flex-direction:column;align-items:center;
    --kl:#FF3D8B;--p:.1}
  .site .bs-bedrag{font-family:'Archivo Black',sans-serif;font-size:clamp(52px,5.6vw,76px);line-height:1;color:var(--paper);
    text-shadow:0 0 30px color-mix(in srgb,var(--kl) 60%,transparent)}
  .site .bs-euro{font-size:.5em;margin-right:6px;vertical-align:.55em}
  .site .bs-lijn{position:relative;width:100%;height:44px;margin-top:20px}
  /* Zelfde lijn als onder de titels: dun, vol van kleur (Robin, 16 dec 2026). */
  .site .bs-lijn:before{content:"";position:absolute;left:0;right:0;top:50%;height:3px;margin-top:-1.5px;
    background:linear-gradient(90deg,var(--koraal),var(--flamingo) 20%,var(--violet) 40%,var(--blauw) 60%,var(--turkoois) 80%,var(--geel))}
  .site .bs-gloed,.site .bs-licht{position:absolute;top:50%;left:calc(var(--p) * (100% - 28px) + 14px);
    transform:translate(-50%,-50%);pointer-events:none}
  .site .bs-gloed{width:190px;height:56px;background:radial-gradient(closest-side,var(--kl),transparent);opacity:.45;filter:blur(8px)}
  .site .bs-licht{width:120px;height:4px;border-radius:2px;background:var(--kl);
    box-shadow:0 0 12px 2px var(--kl);-webkit-mask:linear-gradient(90deg,transparent,#000 35%,#000 65%,transparent);
    mask:linear-gradient(90deg,transparent,#000 35%,#000 65%,transparent)}
  .site .bs-lijn input{position:absolute;inset:0;width:100%;height:100%;margin:0;background:transparent;
    -webkit-appearance:none;appearance:none;cursor:pointer;touch-action:none}
  .site .bs-lijn input::-webkit-slider-runnable-track{height:44px;background:transparent}
  .site .bs-lijn input::-moz-range-track{height:44px;background:transparent}
  .site .bs-lijn input::-webkit-slider-thumb{-webkit-appearance:none;width:28px;height:28px;margin-top:8px;border-radius:50%;
    background:var(--kl);border:4px solid #0b0b0d;box-shadow:0 0 0 2px var(--kl),0 0 24px 6px var(--kl)}
  .site .bs-lijn input::-moz-range-thumb{width:20px;height:20px;border-radius:50%;background:var(--kl);
    border:4px solid #0b0b0d;box-shadow:0 0 0 2px var(--kl),0 0 24px 6px var(--kl)}
  .site .bs-lijn input:focus-visible{outline:none}
  .site .bs-lijn input:focus-visible::-webkit-slider-thumb{box-shadow:0 0 0 2px var(--kl),0 0 0 6px rgba(240,234,214,.5),0 0 24px 6px var(--kl)}
  .site .bs-schaal{width:100%;display:flex;justify-content:space-between;margin-top:2px;font-size:13px;color:#9a958d}
  .site .bon-in .bs-knop{margin-top:30px}
  /* De flamingo als schuifknop (Robin, 16 dec 2026): hij staat met zijn poot
     op de lijn, gloeit in de kleur van zijn plek en kijkt in de richting
     waarin je schuift. De gewone knop van de regelaar is onzichtbaar maar
     blijft grijpbaar. */
  /* Hij groeit mee met het bedrag: van 54px bij €25 tot 108px bij €500
     (anderhalf keer zijn eerste maat). Je pakt hem zelf vast om te slepen. */
  .site .bs-lijn{margin-top:92px}
  .site .bs-flamingo{position:absolute;z-index:3;bottom:50%;left:calc(var(--p) * (100% - 28px) + 14px);
    height:calc(54px + var(--p) * 54px);width:auto;transform:translateX(-55%);
    cursor:grab;touch-action:none;user-select:none;-webkit-user-select:none;-webkit-user-drag:none;
    filter:drop-shadow(0 0 2px var(--kl)) drop-shadow(0 0 10px var(--kl))}
  .site .bs-lijn.sleept .bs-flamingo{cursor:grabbing}
  .site .bs-lijn.rechts .bs-flamingo{transform:translateX(-45%) scaleX(-1)}
  .site .bs-gloed{width:150px;height:48px}
  .site .bs-lijn input::-webkit-slider-thumb{width:28px;height:44px;margin-top:0;border-radius:0;background:transparent;border:0;box-shadow:none}
  .site .bs-lijn input::-moz-range-thumb{width:28px;height:44px;border-radius:0;background:transparent;border:0;box-shadow:none}
  .site .bs-lijn input:focus-visible::-webkit-slider-thumb{box-shadow:none}
  .site .bs-lijn:has(input:focus-visible) .bs-flamingo{filter:drop-shadow(0 0 2px #F0EAD6) drop-shadow(0 0 14px var(--kl))}
  /* ── einde bedrag kiezen ── */

  /* ── Bevestigknoppen op de websitepagina's (cadeaubon, contact, agenda) in de
     neonstijl van de Reserveer-knoppen (Robin, 16 dec 2026). De pop-up op Wix
     (/widget) houdt zijn eigen knop. ── */
  .paneel-main .aar-knop{position:relative;overflow:hidden;background:#17171b;color:var(--paper);border-radius:10px;
    box-shadow:0 0 0 1px rgba(255,106,24,.25),0 6px 26px rgba(214,24,92,.30);transition:box-shadow .3s,transform .3s}
  .paneel-main .aar-knop:before{content:"";position:absolute;inset:0;padding:2px;border-radius:inherit;pointer-events:none;
    background:linear-gradient(95deg,#FF6A18,#D6185C,#119694,#FFC93C);
    -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
    mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude}
  .paneel-main .aar-knop:hover:not(:disabled),.paneel-main .aar-knop:focus-visible{background:#17171b;transform:translateY(-2px);
    box-shadow:0 0 0 1px rgba(255,201,60,.45),-20px 0 44px -2px rgba(255,106,24,.85),0 -6px 40px -2px rgba(214,24,92,.75),
      22px 0 46px 0 rgba(63,208,198,.85),0 14px 44px -2px rgba(255,201,60,.6)}
  @media (prefers-reduced-motion:reduce){.paneel-main .aar-knop:hover:not(:disabled){transform:none}}

  /* ── Geen fijne lijntjes en geen onderstreepte links meer (Robin, 16 dec 2026).
     Weg: de lijn onder elke segmentkop, boven de voettekst en zijn onderste
     rij, tussen de vragen, in de prijstabellen en feitenlijsten, onder de
     paginakop en in de sitemap. Kaders rond kaarten en knoppen blijven.
     Links in de tekst zie je aan hun kleur; erover gaan doet ze oplichten. ── */
  html body .site .shead,html body .site header.pkop{border-bottom:0!important}
  html body .site details,html body .site .e-tekst.vragen details{border-top:0!important;border-bottom:0!important}
  html body .site td,html body .site th,html body .site tr{border-top:0!important;border-bottom:0!important}
  html body .site dl.feitlijst,html body .site dl.feitlijst > div,html body .site .prijzen .pr{border-top:0!important;border-bottom:0!important}
  html body .sm-raster,html body .sm-raster .lst{border-top:0!important;border-bottom:0!important}
  html body .ct-info{border-top:0!important}
  html body footer,html body footer .fbot{border-top:0!important}
  html body .site a,html body footer a,html body .paneel-main a,html body .aar-link{text-decoration:none!important}
  html body footer .flnk,html body .site details p a,html body .site .e-tekst a{border-bottom:0!important}
  html body .aar-link,html body .site details p a,html body .site .e-tekst p a,html body .site .e-tekst li a{color:#FF8A5C}
  html body .aar-link:hover,html body .aar-link:focus-visible,html body .site details p a:hover,html body .site .e-tekst a:hover,
  html body footer a:hover,html body footer a:focus-visible{color:var(--paper);text-shadow:0 0 12px rgba(255,106,24,.65)}
  html body .site :not(u),html body footer :not(u),html body .paneel-main :not(u){text-decoration:none!important}
  /* Rasters met een haarlijn tussen de vakjes (reviews, teambuilding, contact):
     gewone ruimte ertussen in plaats van een lijntje. */
  html body .site .revs,html body .site .over,html body .site .info{gap:14px!important;background:transparent!important}
  /* ── einde lijntjes ── */

  /* ── Tablet en gsm: de keuzestrook opent telkens onder de rij van de
     aangeklikte formule, met een puntje naar die formule (Robin, 16 dec 2026). ── */
  @media (max-width:1100px){
    .site .fk{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:16px}
    .site .fk-rij{display:contents}
    .site .fk-paneel{grid-column:1/-1;margin-top:4px;position:relative}
    .site .fk-paneel:before{content:"";position:absolute;top:-9px;width:16px;height:16px;
      left:calc(var(--pijl) * 100% - 9px);background:#0b0b0d;border-left:1px solid var(--kl);
      border-top:1px solid var(--kl);transform:rotate(45deg)}
  }
  @media (min-width:761px) and (max-width:1100px){
    .site .fk-rij > :nth-child(1){order:1}.site .fk-rij > :nth-child(2){order:2}.site .fk-rij > :nth-child(3){order:3}
    .site .fk-paneel[data-fk="art-attack"],.site .fk-paneel[data-fk="blacklight"],.site .fk-paneel[data-fk="fluid-art"]{order:4}
    .site .fk-rij > :nth-child(4){order:5}.site .fk-rij > :nth-child(5){order:6}
    .site .fk-paneel[data-fk="op-verplaatsing"],.site .fk-paneel[data-fk="spin-art"]{order:7}
    .site .fk-paneel[data-fk="art-attack"],.site .fk-paneel[data-fk="op-verplaatsing"]{--pijl:.1667}
    .site .fk-paneel[data-fk="blacklight"],.site .fk-paneel[data-fk="spin-art"]{--pijl:.5}
    .site .fk-paneel[data-fk="fluid-art"]{--pijl:.8333}
  }
  @media (max-width:760px){
    .site .fk{grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}
    .site .fk-rij > :nth-child(1){order:1}.site .fk-rij > :nth-child(2){order:2}
    .site .fk-paneel[data-fk="art-attack"],.site .fk-paneel[data-fk="blacklight"]{order:3}
    .site .fk-rij > :nth-child(3){order:4}.site .fk-rij > :nth-child(4){order:5}
    .site .fk-paneel[data-fk="fluid-art"],.site .fk-paneel[data-fk="op-verplaatsing"]{order:6}
    .site .fk-rij > :nth-child(5){order:7}
    .site .fk-paneel[data-fk="spin-art"]{order:8}
    .site .fk-paneel[data-fk="art-attack"],.site .fk-paneel[data-fk="fluid-art"],.site .fk-paneel[data-fk="spin-art"]{--pijl:.25}
    .site .fk-paneel[data-fk="blacklight"],.site .fk-paneel[data-fk="op-verplaatsing"]{--pijl:.75}
  }
  /* ── einde keuzestrook tablet en gsm ── */

  /* Alle keuzes dicht (nog eens op dezelfde formule geklikt): dan ook geen
     lege ruimte tussen de rijen op de computer. */
  .site .fk.niets-open .fk-paneel[hidden]{display:none!important}
  .site .fk-pijl{display:none}

  /* ── VOORSTEL fotostijl formulekaarten (Robin, 21 dec 2026). Bekijken via
     /?fotostijl=a, b of c; zonder dat blijft alles zoals het is. Na de keuze
     wordt de gekozen stijl gewoon de standaard en gaat de rest weg. ── */
  html .site .fk-hoofd .shot{padding:0;isolation:isolate;z-index:0}
  html .site .fk-hoofd .shot .vak-foto{width:100%;height:100%;object-fit:cover;transition:transform .6s ease}
  html .site .fk-hoofd:hover .shot .vak-foto,html .site .fk-hoofd.actief .shot .vak-foto{transform:scale(1.06)}
  @media (prefers-reduced-motion:reduce){html .site .fk-hoofd .shot .vak-foto{transition:none;transform:none!important}}

  /* A · Doek: de foto vult de hele kaart, naam en zin staan erop. */
  /* Optie A (Doek) is de standaard (Robin, 23 dec 2026); D (Wiel) enkel via ?fotostijl=d. */
  html:not([data-fotostijl="d"]) .site .fk-hoofd{display:grid;grid-template:1fr auto auto/1fr;background:#0b0b0d}
  html:not([data-fotostijl="d"]) .site .fk-hoofd .shot{grid-area:1/1/4/2;aspect-ratio:4/5!important}
  html:not([data-fotostijl="d"]) .site .fk-hoofd:after{content:"";position:absolute;inset:0;z-index:1;pointer-events:none;
    background:linear-gradient(180deg,transparent 42%,rgba(11,11,13,.5) 64%,rgba(11,11,13,.94) 100%)}
  html:not([data-fotostijl="d"]) .site .fk-naam{grid-area:2/1/3/2;position:relative;z-index:2;font-size:19px;padding:0 18px}
  html:not([data-fotostijl="d"]) .site .fk-sub{grid-area:3/1/4/2;position:relative;z-index:2;color:#E6E1D6;padding:6px 18px 18px}
  html:not([data-fotostijl="d"]) .site .fk-hoofd:hover:after,html:not([data-fotostijl="d"]) .site .fk-hoofd.actief:after{
    background:linear-gradient(180deg,transparent 40%,color-mix(in srgb,var(--kl) 22%,rgba(11,11,13,.5)) 66%,rgba(11,11,13,.95) 100%)}

  /* D · Wiel: de formules als wiel rond het logo. Klik je een stuk aan, dan
     draait het wiel tot dat stuk rechts staat en schuiven de keuzes er rechts uit. */
  html[data-fotostijl="d"] .site .fk-hoofd{display:none!important}
  html[data-fotostijl="d"] .site .fk-paneel:before{display:none}
  .site .wk-podium{display:flex;align-items:center;justify-content:center;gap:0;margin:0 auto 10px;max-width:1360px}
  .site .wk-podium .fk-wiel{flex:0 0 auto;width:min(860px,100%);margin:0;transition:width .7s cubic-bezier(.2,.8,.2,1)}
  .site .wk-podium.iets .fk-wiel{width:min(800px,58%)}
  .site .wk-podium .fk{display:block!important;flex:0 0 0;max-width:0;overflow:hidden;opacity:0;margin:0!important;
    transform:translateX(-40px);transition:flex-basis .7s cubic-bezier(.2,.8,.2,1),max-width .7s,margin .7s cubic-bezier(.2,.8,.2,1),opacity .4s .25s,transform .5s .2s}
  .site .wk-podium.iets .fk{flex-basis:min(460px,36%);max-width:460px;opacity:1;transform:none;overflow:visible;margin:0 0 0 56px!important}
  .site .wk-podium .fk-paneel[hidden]{display:none!important}
  .site .wk-podium .fk-paneel{margin:0;border-radius:18px;padding:18px;position:relative}
  .site .wk-podium .fk-varianten{display:grid!important;grid-template-columns:1fr!important;gap:12px}
  .site .wk-podium .fk-variant{padding:16px 18px}
  /* Een lichtstraal van het gekozen stuk naar de keuzes. */
  .site .wk-podium .fk-paneel:after{content:"";position:absolute;left:-56px;top:50%;width:56px;height:3px;margin-top:-1.5px;
    background:linear-gradient(90deg,transparent,var(--kl));box-shadow:0 0 12px var(--kl)}
  .site .fk-wiel svg{display:block;width:100%;height:auto;overflow:visible}
  @media (prefers-reduced-motion:reduce){.site .wk-podium .fk,.site .wk-podium .fk-wiel{transition:none}}
  .site .fk-wiel .wd{cursor:pointer;outline:none;transform-box:view-box;transform-origin:400px 400px;
    transition:transform .55s cubic-bezier(.2,.8,.2,1)}
  .site .fk-wiel .wd.actief{transform:scale(1.2)}
  @media (prefers-reduced-motion:reduce){.site .fk-wiel .wd{transition:none}}
  /* De foto's mogen goed te zien zijn: maar een lichte waas, die wegvalt als je erover gaat. */
  .site .fk-wiel .wd-sluier{fill:rgba(11,11,13,.18);transition:fill .3s}
  .site .fk-wiel.iets .wd:not(.actief) .wd-sluier{fill:rgba(11,11,13,.45)}
  .site .fk-wiel .wd:hover .wd-sluier,.site .fk-wiel .wd:focus-visible .wd-sluier{fill:rgba(11,11,13,0)}
  .site .fk-wiel .wd.actief .wd-sluier{fill:rgba(11,11,13,0)}
  .site .fk-wiel .wd-tekst{filter:drop-shadow(0 1px 3px rgba(0,0,0,.9)) drop-shadow(0 0 14px rgba(0,0,0,.75))}
  .site .fk-wiel .wd-rand{fill:none;stroke:rgba(240,234,214,.08);stroke-width:1;transition:stroke .3s}
  .site .fk-wiel .wd:hover .wd-rand,.site .fk-wiel .wd:focus-visible .wd-rand,.site .fk-wiel .wd.actief .wd-rand{
    stroke:var(--kl);stroke-width:2.5;filter:drop-shadow(0 0 10px var(--kl))}
  .site .fk-wiel .wd-boog{fill:none;stroke:var(--kl);stroke-width:5;stroke-linecap:round;opacity:.5;
    filter:drop-shadow(0 0 6px var(--kl));transition:opacity .3s,stroke-width .3s}
  .site .fk-wiel .wd:hover .wd-boog,.site .fk-wiel .wd.actief .wd-boog{opacity:1;stroke-width:8}
  .site .fk-wiel .wd-naam{font-family:'Archivo Black',sans-serif;font-size:22px;fill:#F0EAD6;text-anchor:middle;
    paint-order:stroke;stroke:#0b0b0d;stroke-width:5px;stroke-linejoin:round}
  .site .fk-wiel .wd-sub{font-family:Inter,system-ui,sans-serif;font-size:15px;fill:#E6E1D6;text-anchor:middle;
    paint-order:stroke;stroke:#0b0b0d;stroke-width:4px;stroke-linejoin:round}
  .site .fk-wiel .wk-hart{fill:#0b0b0d}
  .site .fk-wiel .wk-ring{fill:none;stroke-width:3;filter:drop-shadow(0 0 8px rgba(255,61,139,.6))}
  .site .fk-wiel .wk-hint{margin:6px 0 0;text-align:center;font-size:14px;color:#9a958d}
  /* Op de gsm is het wiel te klein om te lezen: daar blijven de gewone kaarten. */
  @media (max-width:760px){
    .site .fk-wiel{display:none}
    .site .wk-podium{display:block}
    .site .wk-podium .fk{display:grid!important;max-width:none;opacity:1;transform:none;overflow:visible;margin:0}
    html[data-fotostijl="d"] .site .fk-hoofd{display:flex!important}
    html[data-fotostijl="d"] .site .fk-paneel:before{display:block}
    .site .wk-podium .fk-paneel:after{display:none}
  }
  /* ── einde voorstel fotostijl ── */

  /* Wiel (D): geen kader rond het menu, geen lichtstraal; drie losse zwarte vakken (Robin, 21 dec 2026). */
  .site .wk-podium .fk-paneel{background:none!important;border:0!important;box-shadow:none!important;outline:0!important;padding:0!important;backdrop-filter:none!important}
  .site .wk-podium .fk-paneel:after,.site .wk-podium .fk-paneel:before{display:none!important}
  .site .wk-podium .fk-varianten{gap:16px}
  .site .wk-podium .fk-variant{background:#000!important;border:0!important;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.45)!important}

  /* Formulemenu (ook optie A en gsm): geen kader, geen pijltje; drie losse zwarte vakken zoals bij het wiel (Robin, 21 dec 2026). */
  .site .fk .fk-paneel{background:none!important;border:0!important;box-shadow:none!important;outline:0!important;backdrop-filter:none!important;padding-left:0!important;padding-right:0!important}
  .site .fk .fk-paneel:after{display:none!important}
  /* Het pijltje naar de gekozen workshop blijft (Robin, 21 dec 2026): zwart zoals de vakken, op de rand van het vak eronder. */
  .site .fk .fk-paneel{padding-top:0!important;padding-bottom:0!important}
  .site .fk .fk-paneel:before{background:#000!important;border:0!important;z-index:1}
  .site .fk .fk-varianten{gap:16px}
  .site .fk .fk-variant{background:#000!important;border:0!important;border-radius:16px;box-shadow:0 10px 30px rgba(0,0,0,.45)!important}

  /* Echte Google-reviews (Robin, 23 dec 2026). */
  .site .rev-echt{margin:0;background:#000;border:0;border-radius:16px;padding:26px 26px 22px;min-height:0}
  .site .rev-echt .stars,.site .rc-kaart .rc-sterren{color:#FFC93C;letter-spacing:3px;font-size:15px}
  .site .rev-echt blockquote{margin:14px 0 0;font-size:15px;line-height:1.65;color:#DDD9D1;flex:1}
  .site .rev-echt figcaption{margin-top:18px;font-size:13px;font-weight:600;color:#F0EAD6}
  .site .rev-echt figcaption a,.site .rc-kaart figcaption a{color:#FF8A5C;text-decoration:none;font-weight:500}
  .site .rev-echt figcaption a:hover,.site .rc-kaart figcaption a:hover{color:#FFB08F}
  .site .revs:has(.rev-echt){align-items:stretch}
  .site .rev-meer{margin-top:28px;display:flex;justify-content:center}

  /* ── Verfspatten (Robin, 23 dec 2026): een spat langs de rand van de cadeaubon
     en een achter het filmpje bovenaan. ── */
  .site img.vs{pointer-events:none;user-select:none}
  .site .vs-sectie{position:relative;overflow:clip}
  .site .vs-sectie > :is(.wrap,.hero-in,.wv-in){position:relative;z-index:2}
  .site .vs-rand{position:absolute;z-index:0;top:-4%;height:108%;width:auto;aspect-ratio:946/3824;opacity:.9}
  .site .vs-links{left:-70px;transform:scaleX(-1)}
  .site .vs-rechts{right:-70px}
  .site .vs-rand.vs-klein{top:auto;bottom:-8%;height:62%;right:-40px;transform:rotate(-14deg);opacity:.85}
  @media (max-width:760px){.site .vs-rand{height:70%;top:auto;bottom:-6%;opacity:.45}
    .site .vs-links{left:-110px}.site .vs-rechts{right:-110px}.site .vs-rand.vs-klein{height:42%;right:-80px}}
  .site .vs-houder{position:relative}
  .site .vs-voor{position:relative;z-index:1}
  .site .vs-achter{position:absolute;z-index:0;width:auto;max-width:none;filter:drop-shadow(0 0 18px rgba(0,0,0,.4))}
  @media (max-width:760px){.site .vs-achter{display:none}}

  /* ── Formules als tegels (Robin, 23 dec 2026): op de computer bovenaan drie
     staande kaarten over de volle breedte, eronder twee brede. ── */
  @media (min-width:1101px){
    html .site .fk{column-gap:18px;row-gap:18px;max-width:1240px}
    html .site .fk-hoofd{width:100%}
    html .site .fk-rij > :nth-child(4){grid-area:3/1/4/4}
    html .site .fk-rij > :nth-child(5){grid-area:3/4/4/7}
    html .site .fk-rij > :nth-child(4) .shot,html .site .fk-rij > :nth-child(5) .shot{aspect-ratio:16/9!important}
    html .site .fk-paneel[data-fk="op-verplaatsing"]{--pijl:.25}
    html .site .fk-paneel[data-fk="spin-art"]{--pijl:.75}
  }

  /* De kleurrijke verfstroken tussen de segmenten overal weg (Robin, 23 dec 2026;
     op de homepagina al sinds 15 dec). */
  .site .bstrook{display:none!important}
  /* Zonder strook schuift het volgende segment er niet meer in: gewone ruimte
     (de homepagina had dat al geregeld). */
  .site:not(:has(#formules)) .nastrook{margin-top:0;padding-top:clamp(52px,6vw,86px)}
  .site:not(:has(#formules)) .nastrook:before{display:none}

  /* Formulepagina's (Robin, 23 dec 2026): titel links, diavoorstelling rechts,
     zoals het startscherm van de homepagina; de feiten onder de knoppen. */
  .site .kop3{grid-template-columns:minmax(0,1.1fr) minmax(0,1fr);gap:clamp(32px,4vw,64px);align-items:center}
  .site .kop3 .feitlijst.feit-onder{margin-top:30px;display:grid;grid-template-columns:1fr 1fr;column-gap:28px;max-width:520px}
  .site .kop3 .feitlijst.feit-onder > div{padding:10px 0}
  .site .kop3 .feitlijst.feit-onder dd{text-align:left}
  .site .kop3 .dia-reeks{aspect-ratio:4/3;border-radius:6px}
  /* De titel past in zijn helft, zoals op de homepagina. */
  .site .kop3 h1{font-size:clamp(34px,4.4vw,72px);max-width:none}
  .site section#top:has(.galerij-vak:empty){display:block}
  @media (max-width:860px){.site .kop3{grid-template-columns:1fr}}
  /* Wat kost het? zonder kader (Robin, 23 dec 2026). */
  .site .prijzen{border:0!important}
  /* 120 pixels ruimte tussen de kop en de tekst van een formulepagina (Robin, 23 dec 2026). */
  .site section.f-intro{padding-top:120px!important}
  @media (max-width:860px){.site section.f-intro{padding-top:56px!important}}
  /* Gloed zoals op de homepagina, in de kleur van de formule (Robin, 23 dec 2026).
     De gloed loopt zacht uit boven en onder het segment: geen naden. */
  .site .f-gloed{position:relative;isolation:isolate;background:transparent}
  .site .f-gloed:after{content:"";position:absolute;left:0;right:0;top:-90px;bottom:-90px;z-index:-1;pointer-events:none;
    background:
      radial-gradient(40% 50% at 10% 50%, color-mix(in srgb,var(--gl) 24%,transparent), transparent 100%),
      radial-gradient(36% 46% at 92% 56%, rgba(155,93,229,.15), transparent 100%);
    -webkit-mask:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent);
    mask:linear-gradient(180deg,transparent,#000 22%,#000 78%,transparent)}
  .site .f-gloed-top:after{top:-40px;background:
      radial-gradient(42% 52% at 18% 40%, color-mix(in srgb,var(--gl) 26%,transparent), transparent 100%),
      radial-gradient(34% 44% at 72% 82%, rgba(255,61,139,.14), transparent 100%),
      radial-gradient(30% 40% at 96% 20%, rgba(23,195,178,.12), transparent 100%);
    -webkit-mask:linear-gradient(180deg,#000 70%,transparent);mask:linear-gradient(180deg,#000 70%,transparent)}
  .site .f-prijs{padding-top:72px;padding-bottom:72px}
  .site .f-prijs .shead{border-bottom:0}

/* Ruimte tussen de knoppen en "Zo ziet het eruit" (Robin, 23 dec 2026) */
.site section.f-beeld{padding-top:120px!important}
@media (max-width:860px){.site section.f-beeld{padding-top:56px!important}}

/* Onderaan de formulepagina: het woord FAQ als link (Robin, 23 dec 2026) */
.site .f-faq{text-align:center;margin:0;font-family:"Archivo Black",Impact,sans-serif;font-size:clamp(20px,2vw,26px);letter-spacing:.04em}
.site .f-faq a{color:#F0EAD6!important;text-decoration:underline!important;text-decoration-color:var(--flamingo)!important;text-decoration-thickness:3px!important;text-underline-offset:7px}
.site .f-faq a:hover{color:#fff!important;text-decoration-color:var(--turkoois)!important}

/* Slottekst op de formulepagina's even licht en groot als de rest (Robin, 24 dec 2026) */
.site .f-slot p{color:rgb(221,217,209)!important;font-size:16.5px!important}

/* Blacklight-regiopagina's: diavoorstelling rechts in de kop (Robin, 24 dec 2026) */
.site .pkop-duo .pkop-in > .dia-vak{align-self:center;width:100%}
.site .pkop-duo .pkop-in > .dia-vak .dia-reeks{aspect-ratio:3/4;width:min(100%,440px);margin:0 auto}
/* Enkel staande foto's: ook op de formulepagina een staand vak, zodat niets wegvalt */
.site .kop3 .dia-reeks.alles-staand{aspect-ratio:3/4;width:min(100%,420px);margin:0 auto}

/* Tweede knop naast "Reserveer", zelfde stijl als "Grotere groepen" op de
   formulepagina's: zwart met een grijze verlooprand (Robin, 26 dec 2026). */
.site .kies-knoppen .btn.boeknu{margin-top:0}
.site .btn.knop-tweede{position:relative;background:var(--ink);color:#fff;border:0;border-radius:10px;
  padding:15px 28px;overflow:hidden;box-shadow:none;transition:box-shadow .25s}
.site .btn.knop-tweede:before{content:"";position:absolute;inset:0;padding:2px;border-radius:inherit;
  background:linear-gradient(95deg,#8E8A84,#6F6B66,#8E8A84);opacity:.5;pointer-events:none;
  -webkit-mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);-webkit-mask-composite:xor;
  mask:linear-gradient(#000 0 0) content-box,linear-gradient(#000 0 0);mask-composite:exclude;transition:opacity .25s}
.site .btn.knop-tweede:hover,.site .btn.knop-tweede:focus-visible{background:#17171b;color:#fff;
  box-shadow:0 0 0 1px rgba(255,106,24,.25),0 6px 26px rgba(214,24,92,.30)}
.site .btn.knop-tweede:hover:before,.site .btn.knop-tweede:focus-visible:before{
  background:linear-gradient(95deg,#FF6A18,#D6185C,#119694,#FFC93C);opacity:1}
`;

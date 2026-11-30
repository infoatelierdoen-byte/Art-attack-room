// Doorverwijzingen van de oude Wix-adressen naar de nieuwe site (dec 2026).
//
// Wat Google kent van de Wix-site moet na de verhuis ergens zinvols uitkomen,
// anders verdwijnen die pagina's uit de zoekresultaten en gaan bestaande links
// (Google Bedrijfsprofiel, Instagram, advertenties, mails) naar een foutpagina.
// "permanent" = 308: Google neemt de positie mee naar het nieuwe adres.
//
// Adressen die op de nieuwe site gewoon blijven bestaan (/, /formules,
// /teambuilding, /team, /fotos, /collectie, /contact, /andereworkshops,
// /splashpainting, /vacatures, /privacybeleid, /algemene-voorwaarden en de
// rage-roompagina's) staan hier bewust niet in.
//
// Bron: de sitemaps van de Wix-site (pages, booking-services, event-pages),
// gelezen op 30 november 2026, plus de oude adressen uit Search Console.

module.exports = [
  // Dienstpagina's van Wix Bookings → de formulepagina's
  { source: "/service-page/art-attack-room-2", destination: "/formules/action-painting" },
  { source: "/service-page/art-attack-room-l-blacklight-edition-1", destination: "/formules/blacklight-edition" },
  { source: "/service-page/art-attack-room-teambuilding", destination: "/formules/teambuilding-formule" },
  { source: "/service-page/art-attack-room-groepen-vrijgezellen", destination: "/formules/groepen-vrijgezellen" },
  { source: "/service-page/fluid-art", destination: "/formules/fluid-art" },
  { source: "/service-page/fluid-art-%C3%A9%C3%A9n-initiatieles", destination: "/formules/fluid-art" },
  { source: "/service-page/fluid-art-een-initiatieles", destination: "/formules/fluid-art" },
  { source: "/service-page/fluid-art-3-lessenreeks-december", destination: "/formules/fluid-art" },
  { source: "/service-page/abstracte-schilderworkshop-op-locatie", destination: "/formules/op-locatie" },
  { source: "/service-page/keramiek-of-houtbrand-workshops", destination: "/formules/keramiek-houtbrand" },
  { source: "/service-page/spin-art", destination: "/formules/spin-art" },
  { source: "/service-page/special-rooms", destination: "/formules/spin-art" },
  { source: "/service-page/:rest*", destination: "/formules" },

  // Boeken en cadeaubon
  { source: "/booking-calendar/:rest*", destination: "/boeken" },
  { source: "/book-online", destination: "/boeken" },
  { source: "/cadeaubon", destination: "/widget/cadeaubon" },
  { source: "/payment-request-page", destination: "/boeken" },

  // Gewone pagina's met een ander adres
  { source: "/foto-s", destination: "/fotos" },
  { source: "/over-ons", destination: "/team" },
  { source: "/fluo-gravity", destination: "/collectie" },
  { source: "/sunset-sky", destination: "/collectie" },
  { source: "/loyalty", destination: "/" },
  { source: "/faq", destination: "/rage-room-gent" },
  { source: "/sitemap", destination: "/sitemap.xml" },

  // Formulieren en bedankpagina's van Wix
  { source: "/bedankingspagina-contactformulier", destination: "/contact" },
  { source: "/bedankingspagina-teambuildings", destination: "/contact/teambuilding" },
  { source: "/inschrijvingsformulier-teambuildings", destination: "/contact/teambuilding" },

  // Evenementen en ledenpagina's van Wix
  { source: "/details-en-registratie/:rest*", destination: "/formules" },
  { source: "/event-details/:rest*", destination: "/formules" },
  { source: "/profile/:rest*", destination: "/" },
  { source: "/account/:rest*", destination: "/" },
].map(d => ({ ...d, permanent: true }));

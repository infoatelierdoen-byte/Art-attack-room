// Waar de navigatie en de voettekst van de websitepagina's naartoe wijzen.
//
// Home, formules, teambuilding, boeken, contact en cadeaubonnen draaien hier in
// de app (nov 2026). Team en foto's staan nog op de Wix-site
// (www.artattackroom.be); zodra die pagina's hier staan, volstaat het deze
// lijst aan te passen.
const WIX = "https://www.artattackroom.be";

export const LINKS = {
  home: "/",
  formules: "/formules",
  teambuilding: "/teambuilding",
  contact: "/contact",
  team: `${WIX}/team`,
  fotos: `${WIX}/foto-s`,
  atelierDoen: WIX, // nog geen eigen pagina
  nieuws: WIX,      // nog geen eigen pagina
  boeken: "/boeken",
  cadeaubon: "/widget/cadeaubon",
  privacy: "/privacybeleid",                  // nog te maken
  voorwaarden: "/algemene-voorwaarden",       // nog te maken
};

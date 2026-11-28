// Waar de navigatie en de voettekst van de websitepagina's naartoe wijzen.
//
// Zolang de nieuwe website niet in deze app draait, staan de meeste pagina's
// nog op de Wix-site (www.artattackroom.be). Na de verhuis worden dit gewone
// interne adressen (/formules, /#contact, ...): dan volstaat het deze lijst
// aan te passen. Boeken, contact en cadeaubonnen draaien al hier in de app.
const WIX = "https://www.artattackroom.be";

export const LINKS = {
  home: WIX,
  formules: `${WIX}/formules`,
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

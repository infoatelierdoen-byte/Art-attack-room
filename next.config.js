const doorverwijzingen = require("./doorverwijzingen");

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Versienummer van deze build, zichtbaar in de kop van /backend. Bewust
  // hier en op één plek: zo kan je in één oogopslag zien welke versie er
  // effectief op Vercel draait. Zonder dat is "het werkt niet" niet te
  // onderscheiden van "de nieuwe versie staat er nog niet op" (aug 2026).
  // BIJ ELKE NIEUWE VERSIE HIER OPHOGEN.
  env: { APP_VERSIE: "258" },
  // De widget wordt via een Wix HTML-embed (iframe) getoond — X-Frame-Options
  // moet dus NIET op DENY/SAMEORIGIN staan voor de /widget route.
  // Oude Wix-adressen → nieuwe pagina's, zie doorverwijzingen.js.
  async redirects() {
    return [
      // Tot de verhuis van Wix opent art-attack-room.vercel.app meteen de
      // back-end, zoals sinds versie 64.2 (Robin, 30 nov 2026). Enkel op dat
      // adres: op artattackroom.be en op de testversie is "/" de homepagina.
      {
        source: "/",
        has: [{ type: "host", value: "art-attack-room.vercel.app" }],
        destination: "/backend",
        permanent: false
      },
      ...doorverwijzingen
    ];
  },
  async headers() {
    return [
      {
        // Basisbeveiliging voor alles (veiligheidscheck dec 2026).
        source: "/:pad*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" }
        ]
      },
      {
        // De back-end en de inlog mogen niet in een kader op een andere site
        // getoond worden (clickjacking). De widget en de cadeaubon wél: die
        // staan ingesloten op Wix, dus daar blijft dit weg.
        source: "/backend/:pad*",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }]
      },
      {
        source: "/backend",
        headers: [{ key: "X-Frame-Options", value: "SAMEORIGIN" }, { key: "Content-Security-Policy", value: "frame-ancestors 'self'" }]
      },
      {
        source: "/widget",
        headers: [
          { key: "X-Frame-Options", value: "ALLOWALL" },
          // De widget is bedoeld om ingesloten te worden, niet om zelf in
          // Google te staan. Zonder dit verschijnt hij als losse pagina in
          // de zoekresultaten, naast de echte website (nov 2026).
          { key: "X-Robots-Tag", value: "noindex, follow" }
        ]
      },
      {
        // De back-end hoort nergens in een zoekmachine thuis.
        source: "/backend/:pad*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, nofollow" }]
      },
      {
        source: "/widget/:pad*",
        headers: [{ key: "X-Robots-Tag", value: "noindex, follow" }]
      }
    ];
  }
};

module.exports = nextConfig;

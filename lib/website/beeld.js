// Foto's in het juiste formaat (dec 2026). Een eigen foto wordt bewaard tot
// 2400 px breed; een gsm heeft genoeg aan een kleinere versie. De
// beeldoptimalisatie van Next.js (op Vercel) maakt die versies en bewaart ze
// in de cache: /_next/image?url=/api/foto/<id>&w=828&q=75. De browser kiest
// zelf de kleinste die volstaat (srcset + sizes).
//
// Breedtes moeten in de standaardlijst van Next.js staan (deviceSizes).
const BREEDTES = [640, 828, 1200, 1920];

export const STANDAARD_SIZES = "(max-width: 820px) 100vw, 50vw";

export function beeldUrl(url, breedte) {
  return `/_next/image?url=${encodeURIComponent(url)}&w=${breedte}&q=75`;
}

export function srcsetVoor(url) {
  if (!url || !url.startsWith("/api/foto/")) return undefined;
  return BREEDTES.map(b => `${beeldUrl(url, b)} ${b}w`).join(", ");
}

import { useEffect } from "react";
import { useRouter } from "next/router";
import { meetIets, laadGoogle, laadMeta, paginaWeergave } from "../lib/website/meting";
import { leesKeuze, KEUZE_EVENT } from "../lib/website/toestemming";

// Laadt de meetcode (Google Analytics, Google Ads, Meta-pixel) en meldt elke
// paginaweergave. Staat in pages/_app.js, dus op elke pagina; lib/website/
// meting.js beslist of er iets gebeurt (enkel op artattackroom.be, nooit in
// de back-end).
export default function Meting() {
  const router = useRouter();

  useEffect(() => {
    if (!meetIets()) return;
    laadGoogle();
    laadMeta(!!leesKeuze()?.marketing);
    paginaWeergave(window.location.pathname);

    const naRoute = url => paginaWeergave(url.split("?")[0]);
    const naKeuze = e => laadMeta(!!e.detail?.marketing);
    router.events.on("routeChangeComplete", naRoute);
    window.addEventListener(KEUZE_EVENT, naKeuze);
    return () => {
      router.events.off("routeChangeComplete", naRoute);
      window.removeEventListener(KEUZE_EVENT, naKeuze);
    };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  return null;
}

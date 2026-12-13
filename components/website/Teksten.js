import { createContext, useContext, useEffect, useState } from "react";
import { useRouter } from "next/router";
import { esc, tekstHtml } from "../../lib/website/tekstHtml";

// Aangepaste teksten uit de bewerkmodus (Robin, dec 2026), voor de hele site:
// de websitepagina's (OntwerpPagina) én het menu en de voettekst (Nav, Voet),
// die op elke pagina staan. De teksten komen mee uit getStaticProps
// (pageProps.teksten); een pagina zonder haalt ze één keer op via /api/teksten.

const TekstContext = createContext({ teksten: {}, setTeksten: () => {} });

export function TekstProvider({ begin, children }) {
  const [teksten, setTeksten] = useState(begin || {});
  const { pathname } = useRouter();
  const website = !/^\/(backend|widget|api)(\/|$)/.test(pathname || "");
  useEffect(() => {
    if (begin) { setTeksten(begin); return; }
    if (!website) return;
    let weg = false;
    fetch("/api/teksten").then(r => (r.ok ? r.json() : null))
      .then(d => { if (!weg && d && d.teksten) setTeksten(d.teksten); })
      .catch(() => {});
    return () => { weg = true; };
  }, [begin, website]);
  return <TekstContext.Provider value={{ teksten, setTeksten }}>{children}</TekstContext.Provider>;
}

export function useTeksten() {
  return useContext(TekstContext);
}

// Een aanpasbaar stukje tekst in het menu of de voettekst:
//   <BT k="nav.formules">Formules</BT>
// `html` in plaats van children voor een standaardtekst met opmaak (bv. <br>).
export function BT({ k, children, html, className }) {
  const { teksten } = useTeksten();
  const standaard = html != null ? html : esc(children == null ? "" : children);
  const eigen = tekstHtml(teksten && teksten[k]);
  return <span className={className} data-tekst={k} dangerouslySetInnerHTML={{ __html: eigen || standaard }} />;
}

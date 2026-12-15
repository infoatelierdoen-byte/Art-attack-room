import { HUISSTIJL_CSS, Regenboog } from "../../lib/huisstijl";
import CadeaubonFormulier from "../../components/CadeaubonFormulier";

// De cadeaubon in de oude pop-up (ingesloten op de Wix-site). De websitepagina
// is /cadeaubon; beide gebruiken hetzelfde formulier.
export default function CadeaubonKopen() {
  return <CadeaubonFormulier Schil={Schil} terugLink={{ href: "/widget", tekst: "← Terug naar de agenda" }} />;
}

function Schil({ children }) {
  return (
    <div className="aar">
      <style dangerouslySetInnerHTML={{ __html: HUISSTIJL_CSS }} />
      <div className="aar-wrap">
        <div className="aar-paneel">
          <Regenboog />
          <div className="aar-paneel-in">{children}</div>
        </div>
      </div>
    </div>
  );
}

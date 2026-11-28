import Boeking, { BOEKING_CSS } from "../components/Boeking";
import { FotoProvider } from "../components/Foto";
import { HUISSTIJL_CSS, Regenboog } from "../lib/huisstijl";

// De pop-up (geopend via public/embed.js): de boekingsmodule in een smal
// paneel. Dezelfde module staat breed op de websitepagina /boeken.
export default function Widget() {
  return (
    <div className="aar">
      <style dangerouslySetInnerHTML={{ __html: HUISSTIJL_CSS + BOEKING_CSS }} />
      <div className="aar-wrap">
        <div className="aar-paneel">
          <Regenboog />
          <div className="aar-paneel-in">
            {/* Toont de eigen foto's; bewerken gebeurt op /boeken. */}
            <FotoProvider>
              <Boeking weergave="paneel" />
            </FotoProvider>
          </div>
        </div>
      </div>
    </div>
  );
}

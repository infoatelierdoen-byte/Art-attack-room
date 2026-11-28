import Boeking, { BOEKING_CSS } from "../components/Boeking";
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
            <Boeking weergave="paneel" />
          </div>
        </div>
      </div>
    </div>
  );
}

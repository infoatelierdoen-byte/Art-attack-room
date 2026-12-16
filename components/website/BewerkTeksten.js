import { useRef } from "react";
import { useRouter } from "next/router";
import { useFotos } from "../Foto";
import { useTeksten } from "./Teksten";
import { useTekstBewerking, TEKST_BEWERK_CSS } from "./OntwerpPagina";

// Teksten aanpassen op pagina's die geen ontwerppagina zijn (cadeaubon,
// contact, agenda, sitemap; Robin, 16 dec 2026). Zelfde werking als op de
// andere pagina's: in de bewerkmodus klik je in een tekst met een gele
// stippellijn, typ je en klik je op "Bewaren". Moet binnen een
// <FotoProvider bewerkbaar> staan, die de knop "Bewerkmodus" toont.
export default function BewerkTeksten() {
  const ref = useRef(null);
  const { bewerk } = useFotos();
  const { teksten, setTeksten } = useTeksten();
  const { asPath } = useRouter();
  const balk = useTekstBewerking(ref, `${asPath}|${Object.keys(teksten || {}).length}`, bewerk, setTeksten);
  return (
    <>
      <style dangerouslySetInnerHTML={{ __html: TEKST_BEWERK_CSS }} />
      {balk}
    </>
  );
}

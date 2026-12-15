// getStaticProps voor de websitepagina's (dec 2026): de pagina zelf plus de
// eigen foto's uit de database, zodat die meteen in de html staan. Opnieuw
// opgebouwd hoogstens elke minuut (ISR): een foto die in de bewerkmodus
// verandert, staat dus binnen een minuut ook in de html voor bezoekers.
// Lukt de database niet (bv. lokaal bouwen zonder DATABASE_URL), dan bouwt de
// pagina gewoon zonder foto's; de browser haalt ze daarna zelf op.
export async function paginaProps(pagina, extra = {}) {
  let fotos = null;
  let galerijen = null;
  let teksten = null;
  let plaatsingen = null;
  try {
    // Verschoven foto's uit de bewerkmodus (dec 2026); zonder tabel gewoon {}.
    plaatsingen = await require("../plaatsingen").lijstPlaatsingen();
  } catch { plaatsingen = null; }
  try {
    // Eigen teksten uit de bewerkmodus (dec 2026); zonder tabel gewoon {}.
    teksten = await require("../teksten").lijstTeksten();
  } catch { teksten = null; }
  try {
    const { lijstPlaatsen } = require("../fotos");
    fotos = await lijstPlaatsen();
    const { lijstGalerijen } = require("../galerijen");
    galerijen = await lijstGalerijen();
  } catch {
    fotos = fotos || null;
  }
  return { props: { pagina, fotos, galerijen, teksten, plaatsingen, ...extra }, revalidate: 60 };
}

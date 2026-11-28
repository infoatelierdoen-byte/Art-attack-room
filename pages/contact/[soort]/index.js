import ContactFormulier from "../../../components/website/ContactFormulier";

// /contact/teambuilding en /contact/groepen — aparte formulieren, zodat
// Google Ads-campagnes er rechtstreeks naartoe kunnen en elk een eigen
// conversie hebben.
export const SOORTEN_MET_PAGINA = ["teambuilding", "groepen"];

export function getStaticPaths() {
  return { paths: SOORTEN_MET_PAGINA.map(soort => ({ params: { soort } })), fallback: false };
}
export function getStaticProps({ params }) {
  return { props: { soort: params.soort } };
}

export default function ContactSoort({ soort }) {
  return <ContactFormulier soort={soort} />;
}

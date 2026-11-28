import { ContactBedankt } from "../../../components/website/ContactFormulier";
export { getStaticPaths, getStaticProps } from "./index";

export default function BedanktSoort({ soort }) {
  return <ContactBedankt soort={soort} />;
}

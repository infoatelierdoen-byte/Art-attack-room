import ContactFormulier from "../../components/website/ContactFormulier";

// Algemeen contactformulier. Teambuilding en groepen hebben een eigen
// formulier (/contact/teambuilding, /contact/groepen).
export default function Contact() {
  return <ContactFormulier soort="algemeen" />;
}

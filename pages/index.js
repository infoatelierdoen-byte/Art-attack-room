// De startpagina van art-attack-room.vercel.app opent meteen de back-end
// (Robin, 30 nov 2026). De klantwidget (/widget) en de cadeaubon
// (/widget/cadeaubon) blijven gewoon bestaan: de Wix-site gebruikt ze nog.
// Na de verhuis wordt deze startpagina de nieuwe website.
export function getServerSideProps() {
  return { redirect: { destination: "/backend", permanent: false } };
}

export default function Home() {
  return null;
}

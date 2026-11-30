import "../styles/globals.css";
import Meting from "../components/Meting";

export default function App({ Component, pageProps }) {
  return (
    <>
      <Meting />
      <Component {...pageProps} />
    </>
  );
}

import "../styles/globals.css";
import Meting from "../components/Meting";
import { TekstProvider } from "../components/website/Teksten";

export default function App({ Component, pageProps }) {
  return (
    <>
      <Meting />
      <TekstProvider begin={pageProps.teksten}>
        <Component {...pageProps} />
      </TekstProvider>
    </>
  );
}

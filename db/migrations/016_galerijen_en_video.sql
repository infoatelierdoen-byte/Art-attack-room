-- Migratie: vrije fotoreeksen en een filmpje bovenaan de homepagina (dec 2026)
--
-- Op de formulepagina's ("Zo ziet het eruit"), de rage-roompagina's, de
-- pagina Foto's en de Collectie kiest Robin zelf hoeveel foto's er staan, in
-- welke volgorde, en elke foto behoudt haar eigen formaat (geen bijsnijden).
--
--   site_galerijen       welke reeksen al eens bewerkt zijn. Een reeks die
--                        nog nooit bewerkt werd, toont de foto's uit de oude
--                        vaste vakken (site_foto_plaatsen); bij de eerste
--                        bewerking worden die hierheen overgenomen.
--   site_galerij_items   de foto's van een reeks, in volgorde
--
-- Bovenaan de homepagina kan naast de foto ook een filmpje staan. Het
-- filmpje zelf staat in Vercel Blob (te groot voor de database); hier enkel
-- het adres en het formaat. De foto blijft als voorbeeldbeeld (en voor wie
-- geen filmpjes wil laden).
--
-- Elke vaste foto kan ook ingezoomd worden (zoom, 1 = het hele vak gevuld),
-- samen met de plaats in het vak (focus_x/focus_y) door de foto te verslepen.
--
-- Veilig om meermaals te draaien.

CREATE TABLE IF NOT EXISTS site_galerijen (
    galerij     TEXT PRIMARY KEY,
    bewerkt_op  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_galerij_items (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    galerij     TEXT NOT NULL,
    positie     INT NOT NULL,
    bestand_id  UUID NOT NULL REFERENCES site_foto_bestanden(id),
    alt         TEXT,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_site_galerij_items ON site_galerij_items (galerij, positie);

ALTER TABLE site_foto_plaatsen ADD COLUMN IF NOT EXISTS video_url TEXT;
ALTER TABLE site_foto_plaatsen ADD COLUMN IF NOT EXISTS video_breedte INT;
ALTER TABLE site_foto_plaatsen ADD COLUMN IF NOT EXISTS video_hoogte INT;
ALTER TABLE site_foto_plaatsen ADD COLUMN IF NOT EXISTS zoom NUMERIC(4,2) NOT NULL DEFAULT 1;
ALTER TABLE site_foto_historiek ADD COLUMN IF NOT EXISTS zoom NUMERIC(4,2);

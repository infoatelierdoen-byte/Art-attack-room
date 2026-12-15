-- Migratie: teksten van de website aanpassen in de bewerkmodus (Robin, dec 2026)
--
-- Net zoals de foto's (migratie 012) heeft elke aanpasbare tekst een vaste
-- sleutel (bv. 'home.waarvoor.tekst') en een standaardtekst in de code. Staat
-- er hier een eigen tekst voor die sleutel, dan wint die.
--
--   site_teksten           de eigen teksten (gewone tekst, alinea's met een
--                          lege regel ertussen; geen html)
--   site_tekst_historiek   vorige versies, om terug te zetten
--
-- Veilig om meermaals te draaien. De app maakt deze tabellen ook zelf aan
-- bij de eerste bewaarde tekst (lib/teksten.js), dus dit hoeft niet apart.

CREATE TABLE IF NOT EXISTS site_teksten (
    sleutel     TEXT PRIMARY KEY,
    tekst       TEXT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_tekst_historiek (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sleutel     TEXT NOT NULL,
    tekst       TEXT,                 -- NULL = er stond de standaardtekst
    vervangen_op TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_site_tekst_historiek ON site_tekst_historiek(sleutel, vervangen_op DESC);

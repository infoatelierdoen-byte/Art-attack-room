-- Migratie: foto's van de website zelf beheren (Robin, nov 2026)
--
-- In de bewerkmodus sleept Robin een foto rechtstreeks op zijn plaats op de
-- site. De foto wordt in de browser al verkleind (webp, max. 2400 px) en hier
-- bewaard — bewust in de eigen database en niet in een aparte opslagdienst:
-- het gaat om enkele tientallen foto's van een paar honderd kB, en zo is er
-- niets extra in te stellen. De afbeelding wordt via /api/foto/<id> geserveerd
-- met lange cache, zodat Vercel ze maar één keer uit de database leest.
--
--   site_foto_bestanden  de beelden zelf (nooit overschreven: een nieuwe foto
--                        is een nieuw bestand, dus caching is altijd juist)
--   site_foto_plaatsen   welke foto op welke plaats staat, met het
--                        belangrijkste punt (focus) voor de uitsnede
--   site_foto_historiek  vorige foto's per plaats, om terug te zetten
--
-- Veilig om opnieuw te draaien.
--
--   psql "$DATABASE_URL" -f db/migrations/012_site_fotos.sql

CREATE TABLE IF NOT EXISTS site_foto_bestanden (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    mime        TEXT NOT NULL,
    inhoud      BYTEA NOT NULL,
    breedte     INT,
    hoogte      INT,
    grootte     INT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_foto_plaatsen (
    plaats      TEXT PRIMARY KEY,              -- bv. 'boeking.action_painting'
    bestand_id  UUID NOT NULL REFERENCES site_foto_bestanden(id),
    focus_x     NUMERIC(4,3) NOT NULL DEFAULT 0.5 CHECK (focus_x BETWEEN 0 AND 1),
    focus_y     NUMERIC(4,3) NOT NULL DEFAULT 0.5 CHECK (focus_y BETWEEN 0 AND 1),
    alt         TEXT,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS site_foto_historiek (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    plaats      TEXT NOT NULL,
    bestand_id  UUID REFERENCES site_foto_bestanden(id),  -- NULL = er stond de standaardfoto
    focus_x     NUMERIC(4,3),
    focus_y     NUMERIC(4,3),
    alt         TEXT,
    vervangen_op TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_site_foto_historiek_plaats ON site_foto_historiek(plaats, vervangen_op DESC);

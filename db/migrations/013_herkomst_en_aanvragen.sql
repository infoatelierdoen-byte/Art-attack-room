-- Migratie: herkomst van klanten en opvolging van aanvragen (Robin, nov 2026)
--
-- Doel: per kanaal (Google Ads, Meta, ...) en per doelgroep kunnen zien
-- hoeveel mensen effectief betalen en hoeveel er een aanvraag doen, om de
-- kost per klant (CAC) te berekenen — ook als een advertentieplatform een
-- deel mist door adblockers of geweigerde cookies.
--
--   bookings.herkomst      waar de klant vandaan kwam (campagne, eerste
--                          pagina, verwijzer; klik-ID's enkel met toestemming
--                          voor marketing), zie lib/herkomst.js
--   bookings.doelgroep     duo, kleine_groep, blacklight, fluid_art, ...
--   bookings.nieuwe_klant  eerste betaalde boeking van dit e-mailadres
--   gift_cards.herkomst    idem voor een gekochte cadeaubon
--   aanvragen              elke contactaanvraag (algemeen, teambuilding,
--                          groepen) met een status die het team opvolgt:
--                          nieuw → offerte → geboekt (met bedrag) / geen
--   gift_cards.bevestig_ref  referentie in de terugkeer-URL na betaling
--   *.meta_verstuurd_op    wanneer de conversie naar Meta gemeld is, zodat
--                          een herhaalde webhook ze niet opnieuw meldt
--
-- Veilig om opnieuw te draaien.
--
--   psql "$DATABASE_URL" -f db/migrations/013_herkomst_en_aanvragen.sql

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS herkomst JSONB;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS doelgroep TEXT;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS nieuwe_klant BOOLEAN;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS meta_verstuurd_op TIMESTAMPTZ;

ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS herkomst JSONB;
ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS meta_verstuurd_op TIMESTAMPTZ;
-- Willekeurige referentie in de terugkeer-URL na betaling, zodat de
-- bevestigingspagina kan nagaan of de bon betaald is (en voor welk bedrag)
-- zonder de code of het Mollie-ID in de URL te zetten.
ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS bevestig_ref TEXT;

CREATE TABLE IF NOT EXISTS aanvragen (
    id                UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    soort             TEXT NOT NULL,                  -- algemeen, teambuilding, groepen
    doelgroep         TEXT NOT NULL,
    naam              TEXT,
    email             TEXT,
    telefoon          TEXT,
    gegevens          JSONB NOT NULL DEFAULT '{}',    -- alle ingevulde velden
    herkomst          JSONB,
    status            TEXT NOT NULL DEFAULT 'nieuw'
                      CHECK (status IN ('nieuw', 'offerte', 'geboekt', 'geen')),
    bedrag            NUMERIC(8,2),                   -- bij 'geboekt': de omzet (excl. niets, zoals gefactureerd)
    notitie           TEXT,
    geboekt_op        TIMESTAMPTZ,
    meta_verstuurd_op TIMESTAMPTZ,
    created_at        TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at        TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_aanvragen_created ON aanvragen(created_at);
CREATE INDEX IF NOT EXISTS idx_bookings_created ON bookings(created_at);

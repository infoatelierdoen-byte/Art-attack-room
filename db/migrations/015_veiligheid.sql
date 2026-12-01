-- Migratie: veiligheid na de externe audit (dec 2026)
--
-- 1. Bevestigingsmail en Billit-factuur maar één keer per boeking, ook als
--    Mollie dezelfde betaling meermaals meldt (bv. na een terugbetaling, of
--    een nieuwe poging na een tijdelijke fout).
-- 2. Marketingtoestemming staat niet langer standaard aan (AVG): enkel wie het
--    vakje zelf aanvinkt, en het moment daarvan wordt bewaard.
-- 3. Een gedeelde teller voor de rem op inloggen, boeken en formulieren, zodat
--    die werkt over alle servers van Vercel heen.
--
-- Veilig om meermaals te draaien.

ALTER TABLE bookings ADD COLUMN IF NOT EXISTS bevestiging_verstuurd_op TIMESTAMPTZ;
ALTER TABLE bookings ADD COLUMN IF NOT EXISTS billit_bezig_op TIMESTAMPTZ;

-- Bestaande betaalde boekingen hebben hun bevestiging al gekregen.
UPDATE bookings SET bevestiging_verstuurd_op = created_at
WHERE bevestiging_verstuurd_op IS NULL AND payment_status IN ('paid', 'refunded');

ALTER TABLE customers ALTER COLUMN marketing_opt_in SET DEFAULT FALSE;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS marketing_opt_in_op TIMESTAMPTZ;

CREATE TABLE IF NOT EXISTS rem_pogingen (
    soort   TEXT NOT NULL,
    sleutel TEXT NOT NULL,
    tijd    TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS idx_rem_pogingen ON rem_pogingen (soort, sleutel, tijd);

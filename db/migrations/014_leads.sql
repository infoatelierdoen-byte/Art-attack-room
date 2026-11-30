-- Migratie: leads opvolgen (Robin, 30 nov 2026)
--
-- De pagina Leads in de back-end houdt offerteaanvragen bij: hoeveel personen,
-- zakelijk of particulier, hoe ze bij ons terechtkwamen, voor welke workshops
-- en hun e-mailadres. Zodra een lead bevestigt, vult het team dat in (status
-- "geboekt" met het bedrag).
--
-- Leads zijn rijen in de bestaande tabel aanvragen (migratie 013):
--   - automatisch: elke aanvraag via het formulier teambuilding of groepen;
--   - manueel: een aanvraag die per telefoon of mail binnenkwam.
--
--   is_lead         staat op de pagina Leads
--   invoer          'formulier' of 'manueel'
--   personen        aantal deelnemers
--   klanttype       'zakelijk' of 'particulier'
--   bedrijf         bedrijfsnaam (zakelijk)
--   workshops       welke workshops (een of meer)
--   hoe_bij_ons     hoe ze ons leerden kennen (uit het formulier of ingevuld)
--   gewenste_datum  vrije tekst, zoals in het formulier
--
-- Veilig om opnieuw te draaien.
--
--   psql "$DATABASE_URL" -f db/migrations/014_leads.sql

ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS is_lead BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS invoer TEXT NOT NULL DEFAULT 'formulier';
ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS personen INT;
ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS klanttype TEXT;
ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS bedrijf TEXT;
ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS workshops TEXT[] NOT NULL DEFAULT '{}';
ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS hoe_bij_ons TEXT;
ALTER TABLE aanvragen ADD COLUMN IF NOT EXISTS gewenste_datum TEXT;

-- Bestaande aanvragen (sinds migratie 013) meteen goed zetten. Enkel rijen
-- die nog niet als lead gemarkeerd zijn, zodat opnieuw draaien niets
-- overschrijft wat het team al aanpaste.
UPDATE aanvragen SET
  is_lead = TRUE,
  personen = CASE WHEN gegevens->>'personen' ~ '^[0-9]{1,4}$' THEN (gegevens->>'personen')::int ELSE NULL END,
  klanttype = CASE WHEN soort = 'teambuilding' THEN 'zakelijk' ELSE 'particulier' END,
  bedrijf = NULLIF(gegevens->>'bedrijf', ''),
  hoe_bij_ons = NULLIF(gegevens->>'leren_kennen', ''),
  gewenste_datum = NULLIF(gegevens->>'datum', '')
WHERE soort IN ('teambuilding', 'groepen') AND is_lead = FALSE;

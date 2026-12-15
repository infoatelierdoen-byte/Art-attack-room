-- Migratie: factuur bij de aankoop van een cadeaubon (Robin, nov 2026)
--
-- Wie online een cadeaubon koopt, kan nu net als bij een boeking "Ik wens
-- een factuur" aanvinken, met BTW-nummer en bedrijfsnaam. Na de betaling
-- maakt het systeem de factuur aan in Billit (aanmaken, niet verzenden), aan
-- 21% btw (BILLIT_VAT_PERCENTAGE).
--
--   gift_cards.invoice_requested    vroeg de koper een factuur?
--   gift_cards.invoice_vat_number   BTW-nummer van de koper (verplicht bij factuur)
--   gift_cards.invoice_company_name bedrijfsnaam (optioneel)
--   gift_cards.billit_invoice_id    ID van de factuur in Billit (NULL = nog niet aangemaakt)
--
-- Veilig om opnieuw te draaien.
--
--   psql "$DATABASE_URL" -f db/migrations/011_cadeaubon_factuur.sql

ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS invoice_requested    BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS invoice_vat_number   TEXT;
ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS invoice_company_name TEXT;
ALTER TABLE gift_cards ADD COLUMN IF NOT EXISTS billit_invoice_id    TEXT;

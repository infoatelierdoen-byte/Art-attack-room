-- Migratie: alle teksten van de website aanpasbaar in de bewerkmodus (dec 2026)
--
-- Naast gewone tekst (soort 'tekst', zie migratie 017) kan een aangepaste tekst
-- nu ook een beetje opmaak bevatten (soort 'html'): vet, schuin, links en
-- regeleinden die er al stonden. Die html wordt altijd opgekuist bij het
-- bewaren én bij het tonen (lib/website/veiligeHtml.js).
--
-- Veilig om meermaals te draaien. De app voegt deze kolommen ook zelf toe bij
-- de eerste bewaarde tekst (lib/teksten.js), dus dit hoeft niet apart.

CREATE TABLE IF NOT EXISTS site_teksten (
    sleutel     TEXT PRIMARY KEY,
    tekst       TEXT NOT NULL,
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE TABLE IF NOT EXISTS site_tekst_historiek (
    id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    sleutel     TEXT NOT NULL,
    tekst       TEXT,
    vervangen_op TIMESTAMPTZ NOT NULL DEFAULT now()
);
ALTER TABLE site_teksten ADD COLUMN IF NOT EXISTS soort TEXT NOT NULL DEFAULT 'tekst';
ALTER TABLE site_tekst_historiek ADD COLUMN IF NOT EXISTS soort TEXT NOT NULL DEFAULT 'tekst';

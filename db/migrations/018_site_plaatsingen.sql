-- Migratie: foto's vrij verschuiven in de bewerkmodus (Robin, dec 2026)
--
-- Een verschuifbaar element staat in de html als <… data-verplaats="sleutel">
-- (bv. 'home.waarvoor.foto'). De verschuiving wordt bewaard in verhouding tot
-- de breedte van het blok waarin het staat (dx, dy: 0,1 = een tiende van die
-- breedte), zodat het op elk computerscherm ongeveer even ver verschoven
-- staat. Op een gsm wordt niets verschoven. Geen rij = de standaardplek.
--
-- Veilig om meermaals te draaien. De app maakt deze tabel ook zelf aan bij de
-- eerste bewaarde verschuiving (lib/plaatsingen.js), dus dit hoeft niet apart.

CREATE TABLE IF NOT EXISTS site_plaatsingen (
    sleutel     TEXT PRIMARY KEY,
    dx          NUMERIC(6,4) NOT NULL DEFAULT 0 CHECK (dx BETWEEN -1 AND 1),
    dy          NUMERIC(6,4) NOT NULL DEFAULT 0 CHECK (dy BETWEEN -1 AND 1),
    updated_at  TIMESTAMPTZ NOT NULL DEFAULT now()
);

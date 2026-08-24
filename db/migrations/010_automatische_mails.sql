-- Migratie: herinneringsmail en verjaardagsmail (Robin, aug 2026)
--
-- Beide mails vertrekken uit een dagelijkse taak. Die moet weten wat er al
-- verstuurd is, anders krijgt dezelfde klant elke dag opnieuw dezelfde mail —
-- de taak draait immers elke dag en ziet elke dag opnieuw dezelfde boeking.
--
--   bookings.reminder_sent_at    wanneer de herinnering vertrokken is (NULL = nog niet)
--   customers.birthday_mail_year het JAAR waarin de verjaardagsmail laatst vertrok
--
-- Bewust een jaartal en geen tijdstip bij de verjaardag: de mail hoort één keer
-- per kalenderjaar te vertrekken, en zo is dat in één vergelijking te zien.
--
-- Veilig om opnieuw te draaien.
--
--   psql "$DATABASE_URL" -f db/migrations/010_automatische_mails.sql

SET TIME ZONE 'Europe/Brussels';

ALTER TABLE bookings  ADD COLUMN IF NOT EXISTS reminder_sent_at    TIMESTAMPTZ;
ALTER TABLE customers ADD COLUMN IF NOT EXISTS birthday_mail_year  INT;

-- De dagelijkse taak zoekt op geboortedatum (dag+maand) en op sessiedatum.
CREATE INDEX IF NOT EXISTS idx_customers_birth_date ON customers(birth_date)
  WHERE birth_date IS NOT NULL;

-- Bestaande boekingen in het VERLEDEN niet alsnog een herinnering sturen: die
-- markeren we als "al verstuurd". Zonder deze regel zou de eerste run van de
-- taak niets doen (ze kijkt enkel vooruit), maar dit maakt het expliciet en
-- beschermt tegen een latere wijziging in dat venster.
UPDATE bookings b
   SET reminder_sent_at = now()
  FROM sessions s
 WHERE s.id = b.session_id
   AND b.reminder_sent_at IS NULL
   AND s.start_datetime < now();

-- Controle achteraf — beide regels moeten 'OK' teruggeven.
SELECT CASE WHEN EXISTS (
         SELECT 1 FROM information_schema.columns
          WHERE table_name = 'bookings' AND column_name = 'reminder_sent_at')
       THEN 'OK — herinneringen worden bijgehouden'
       ELSE 'FOUT — kolom reminder_sent_at ontbreekt' END AS controle_herinnering;

SELECT CASE WHEN EXISTS (
         SELECT 1 FROM information_schema.columns
          WHERE table_name = 'customers' AND column_name = 'birthday_mail_year')
       THEN 'OK — verjaardagsmails worden bijgehouden'
       ELSE 'FOUT — kolom birthday_mail_year ontbreekt' END AS controle_verjaardag;

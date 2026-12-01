// Hoe lang een online boeking haar plaats vasthoudt terwijl de klant betaalt
// (Robin, dec 2026: 30 minuten). Gedeeld door de server (lib/store-sql.js,
// opruimen van onbetaalde boekingen) en de pagina's (melding en aftelklok).
const HOUD_MINUTEN = 30;
module.exports = { HOUD_MINUTEN };

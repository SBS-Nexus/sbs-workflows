# Betriebsprotokoll

Jeder Eingriff in den Betrieb und jede Störung bekommt hier eine Zeile:
Ausrollen, Zurücknehmen, Variablen, Wiederherstellung, getauschte Geheimnisse,
Prüfungen des Sicherungsstands. Neueste Zeile oben.

**Das Repository ist öffentlich.** Hier stehen keine personenbezogenen Daten,
keine Geheimnisse und keine Einzelheiten zu offenen Sicherheitslücken. Solche
Einzelheiten gehören in eine nicht öffentliche Notiz; hier steht nur, dass es
sie gibt.

Arten: `Ausrollen`, `Rücknahme`, `Variable`, `Störung`, `Wiederherstellung`,
`Geheimnis`, `Prüfung`.

| Datum      | Art       | Dienst           | Was                                                                                                  | Ergebnis                                                                                                                                                                                                                                                           |
| ---------- | --------- | ---------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| 10.12.2026 | Ausrollen | `lernpfade-hub`  | Übung R2, vorwärts: Railway-Rollback auf die Bereitstellung von `eef9e32` (20:52:35 UTC)             | neue Version antwortete nach rund 20 s; kein Bau, Pre-Deploy ohne Befund, Variablen wie vor der Übung                                                                                                                                                              |
| 10.12.2026 | Rücknahme | `lernpfade-hub`  | Übung R2: Railway-Rollback von `eef9e32` auf `f968935` (09.12.), ausgelöst 20:51:46 UTC              | ältere Version antwortete nach rund 20 s, 49 s in Betrieb; 39 Messungen und alle HTTP-Logs im Fenster ohne Fehlantwort; Migration `protokollfrist` blieb (Klasse `ADDITIV`), Prüfprotokoll-Frist und Stand der Datenschutzerklärung so lange auf dem älteren Stand |
| 10.12.2026 | Prüfung   | alle Datenbanken | Sicherungsstand über die Railway-API geprüft                                                         | keine Sicherung, kein Zeitplan, kein Point-in-Time Recovery (Hobby-Tarif); siehe `SICHERUNG.md`                                                                                                                                                                    |
| 10.12.2026 | Ausrollen | `lernpfade-hub`  | `eef9e32` (Frist des Prüfprotokolls, Migration `protokollfrist`)                                     | Migration eingespielt, erster Aufräumlauf ohne Befund                                                                                                                                                                                                              |
| 22.11.2026 | Störung   | `konto-login`    | Neue Anmeldeseiten brachen beim Rendern ab, rund acht Minuten keine Anmeldung möglich (nachgetragen) | per Railway-Rollback behoben; seither neue Anmeldeseiten zuerst auf `konto-login-probe` und im Browser prüfen                                                                                                                                                      |
| 18.11.2026 | Ausrollen | `aipfad`         | erste Bereitstellung auf Railway (nachgetragen)                                                      | Start brach mit „DEPLOYMENT_ID fehlt" ab; fester Wert statt Referenz, danach in Betrieb                                                                                                                                                                            |

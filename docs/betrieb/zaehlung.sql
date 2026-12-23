-- E10: Zeilen und Prüfsumme je Tabelle, genau (kein Schätzwert), über alle
-- Schemata außer den Systemschemata. Bei ZITADEL (konto-db) liegen die Daten
-- nicht in public, sondern unter anderem in eventstore und projections.
-- Vor und nach einer Wiederherstellung ausführen; beide Ergebnisse müssen
-- gleich sein. Aufruf: psql "$DATABASE_URL" -f docs/betrieb/zaehlung.sql
SELECT t.table_schema AS schema,
       t.table_name AS tabelle,
       (xpath('/row/n/text()', query_to_xml(
          format('SELECT count(*) AS n FROM %I.%I', t.table_schema, t.table_name),
          false, true, '')))[1]::text::bigint AS zeilen,
       (xpath('/row/s/text()', query_to_xml(
          format('SELECT md5(coalesce(string_agg(x::text, E''\n'' ORDER BY x::text), '''')) AS s FROM %I.%I x',
                 t.table_schema, t.table_name),
          false, true, '')))[1]::text AS pruefsumme
  FROM information_schema.tables t
 WHERE t.table_type = 'BASE TABLE'
   AND t.table_schema NOT IN ('pg_catalog', 'information_schema')
   AND t.table_schema NOT LIKE 'pg_toast%'
 ORDER BY t.table_schema, t.table_name;

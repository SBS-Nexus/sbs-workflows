import { MODUL_1 } from './module/modul-1-tabellen';
import { MODUL_2 } from './module/modul-2-abfragen';
import { MODUL_3 } from './module/modul-3-verbinden';
import { MODUL_4 } from './module/modul-4-aendern';
import { MODUL_5 } from './module/modul-5-ausdruecke';
import { MODUL_6 } from './module/modul-6-unterabfragen';
import { MODUL_7 } from './module/modul-7-fenster';
import { MODUL_8 } from './module/modul-8-datenmodell';
import type { Projekt } from './typen';

/**
 * Die Projekte: je Modul ein Auftrag aus dem Betrieb (docs/LERNERLEBNIS.md,
 * Etappe 4).
 *
 * Jeder Auftrag kommt von einer Person, die in den Übungsdaten vorkommt, und
 * braucht nur, was bis zum Ende seines Moduls gelehrt wurde. Der Maßstab sind
 * die Abnahmekriterien. Eine Musterlösung steht bewusst nicht hier: Diese
 * Datei geht an den Server der App, die Lösungen liegen bei den Tests
 * (`tests/sql/projekt-loesungen.ts`) und laufen dort gegen SQL Server.
 */
export const PROJEKTE: readonly Projekt[] = [
  {
    slug: 'projekt-kundenliste',
    titel: 'Eine Kundenliste für den Aushang',
    modul: MODUL_1.slug,
    von: 'hoff',
    kurz: 'Die Liste im Büro stimmt schon lange nicht mehr. Mach eine, die stimmt.',
    auftrag: `
Im Büro hängt eine Liste, die niemand mehr pflegt. Ich hätte gern eine, die
stimmt: alle Kundinnen und Kunden mit Ort, alphabetisch und gut lesbar
beschriftet. Wo kein Ort hinterlegt ist, soll man das erkennen. Sonst denkt
wieder jemand, dort sei versehentlich etwas gelöscht worden.
`.trim(),
    abnahme: [
      'Die Liste enthält alle Kundinnen und Kunden, auch die ohne Ort.',
      'Die Spaltenüberschriften sind auf Deutsch und ohne Abkürzungen.',
      'Ein fehlender Ort ist als solcher erkennbar und nicht als leere Zelle.',
      'Die Abfrage nennt die Spalten einzeln und benutzt kein *.',
    ],
    startSql: '-- Deine Abfrage für den Aushang:\n',
  },
  {
    slug: 'projekt-offene-auftraege',
    titel: 'Die Liste der offenen Aufträge',
    modul: MODUL_2.slug,
    von: 'chefin',
    kurz: 'Montagmorgen, zehn Sekunden Zeit: Was liegt offen, und seit wann?',
    auftrag: `
Montagmorgen ist Besprechung. Ich will wissen, was gerade offen ist, und zwar
so, dass ich es in zehn Sekunden überblicke: was es ist, seit wann es liegt,
und das Älteste zuoberst. Sag mir auch, wo noch niemand zugeteilt ist. Genau
diese Aufträge bleiben sonst liegen.
`.trim(),
    abnahme: [
      'Nur offene Aufträge, keine abgeschlossenen.',
      'Die Liste ist nach dem Eingangsdatum sortiert, das älteste zuerst.',
      'Man sieht, welchem Auftrag noch niemand zugeteilt ist.',
      'Die Spaltenüberschriften sind lesbar und auf Deutsch.',
      'Du kannst erklären, warum du für „offen“ IS NULL statt = NULL benutzt hast.',
    ],
    startSql: '-- Was liegt gerade offen?\n',
  },
  {
    slug: 'projekt-umsatz-je-kunde',
    titel: 'Wer bringt wie viel?',
    modul: MODUL_3.slug,
    von: 'chefin',
    kurz: 'Eine Aufstellung für das Steuerbüro, in der auch die Null etwas sagt.',
    auftrag: `
Das Steuerbüro fragt nach einer Aufstellung: Was hat uns jede Kundin und jeder
Kunde bisher eingebracht? Gemeint ist die Summe aller Positionen ihrer
Aufträge. Wer noch keinen Auftrag hatte, soll mit auftauchen. Gerade dort
könnten wir einmal anrufen.
`.trim(),
    abnahme: [
      'Alle Kundinnen und Kunden erscheinen, auch die ohne Auftrag.',
      'Bei ihnen steht eine erkennbare Null oder ein gekennzeichnetes NULL, keine leere Zelle.',
      'Die Summe stimmt: Menge mal Einzelpreis, über alle Positionen aller Aufträge.',
      'Die Liste ist nach Summe absteigend sortiert.',
      'Du kannst erklären, warum hier ein LEFT JOIN nötig ist und ein INNER JOIN das Falsche täte.',
    ],
    startSql: '-- Umsatz je Kundin und Kunde:\n',
  },
  {
    slug: 'projekt-terminbuch',
    titel: 'Ein Terminbuch für den Betrieb',
    modul: MODUL_4.slug,
    von: 'renner',
    kurz: 'Vom Zettel am Kühlschrank in die Datenbank, mit Regeln, die halten.',
    auftrag: `
Unsere Termine stehen auf einem Zettel am Kühlschrank. Ich hätte sie gern in
der Datenbank: zu welchem Auftrag, wann und wie lange. Letzte Woche stand ich
vor einer Tür, zu der es gar keinen Auftrag gab. Das darf nicht mehr gehen,
und ein Termin von null Minuten auch nicht. Leg die Tabelle an, trag zwei
Termine ein und probier aus, ob deine Regeln wirklich greifen.
`.trim(),
    abnahme: [
      'Die Tabelle hat einen Primärschlüssel und einen Fremdschlüssel auf Auftraege.',
      'Die Datentypen passen: Ein Beginn ist kein Text, eine Dauer keine Zeichenfolge.',
      'Eine Dauer von null oder weniger wird von der Datenbank abgelehnt, nicht von dir.',
      'Jede Einschränkung hat einen selbst vergebenen Namen.',
      'Du hast einen Termin zu einem nicht vorhandenen Auftrag versucht und kannst die ' +
        'Fehlermeldung erklären.',
    ],
    startSql: '-- Die Tabelle Termine:\nCREATE TABLE Termine (\n',
  },
  {
    slug: 'projekt-rechnungen-faellig',
    titel: 'Welche Rechnung ist wann fällig?',
    modul: MODUL_5.slug,
    von: 'storz',
    kurz: 'Acht fertige Aufträge, acht Rechnungen. Wann muss welche bezahlt sein?',
    auftrag: `
Ich schreibe heute die Rechnungen für alles, was abgeschlossen ist. Jede ist
14 Tage nach dem Abschluss fällig. Schreib mir Auftrag, Name und Telefonnummer
dazu, falls ich nachfragen muss. Und sag mir, wie lange wir jeweils gebraucht
haben: bis zu einem Tag ist „schnell“, bis zu 14 Tagen „normal“, alles darüber
„lang“. Bei den langen rufe ich an, bevor die Rechnung kommt.
`.trim(),
    abnahme: [
      'Es erscheinen genau die acht abgeschlossenen Aufträge.',
      'Die Fälligkeit liegt 14 Tage nach dem Abschluss, die früheste steht oben.',
      'Wo keine Telefonnummer hinterlegt ist, steht das in Worten da.',
      'Dauer in Tagen und Einstufung passen zusammen, auch bei 0, 1 und 14 Tagen.',
      'Du kannst erklären, warum bei CASE die Reihenfolge der Zweige zählt.',
    ],
    startSql: '-- Fälligkeit, Dauer und Einstufung je Rechnung:\n',
  },
  {
    slug: 'projekt-wieder-anrufen',
    titel: 'Wen sollten wir wieder anrufen?',
    modul: MODUL_6.slug,
    von: 'denk',
    kurz: 'Wer hat gerade nichts offen, und wer hat uns schon viel anvertraut?',
    auftrag: `
Im April wird es bei der Heizung ruhig, da habe ich Zeit zum Telefonieren.
Gib mir alle, die gerade keinen offenen Auftrag bei uns haben. Wer uns bisher
am meisten eingebracht hat, steht oben. Lass bitte niemanden weg, der noch nie
etwas beauftragt hat. Dort kommt einfach eine Null hin.
`.trim(),
    abnahme: [
      'Niemand mit einem offenen Auftrag steht auf der Liste.',
      'Wer noch nie etwas beauftragt hat, ist dabei und hat den Umsatz 0.',
      'Der Umsatz je Kundin und Kunde entsteht in einem eigenen Schritt mit WITH.',
      'Der höchste Umsatz steht oben.',
      'Du kannst erklären, was NOT IN mit einem NULL in der Liste täte und warum dir das bei ' +
        'NOT EXISTS nicht passiert.',
    ],
    startSql: '-- Erst der Umsatz je Kundin und Kunde, dann die Auswahl:\n',
  },
  {
    slug: 'projekt-monatsumsatz',
    titel: 'Geht es bergauf?',
    modul: MODUL_7.slug,
    von: 'chefin',
    kurz: 'Umsatz je Monat, die Summe bis dahin und der Unterschied zum Monat davor.',
    auftrag: `
Die Bank möchte sehen, wie sich unser Umsatz entwickelt. Ich brauche je Monat
eine Zeile: Was haben wir mit abgeschlossenen Aufträgen verdient, was macht
das bis dahin zusammen, und wie groß ist der Unterschied zum Monat davor?
Schau dir das Ergebnis genau an, bevor du es mir gibst. Ich muss erklären
können, was da steht.
`.trim(),
    abnahme: [
      'Es zählt der Monat des Abschlusses, und offene Aufträge fehlen.',
      'November 2025 steht vor Januar 2026.',
      'Die laufende Summe der letzten Zeile ist der Umsatz aller abgeschlossenen Aufträge.',
      'Beim ersten Monat gibt es keinen Unterschied, und das ist erkennbar.',
      'Du kannst erklären, warum der Dezember fehlt und womit der Januar deshalb verglichen wird.',
    ],
    startSql: '-- Erst eine Zeile je Monat, dann der Blick auf die Zeilen davor:\n',
  },
  {
    slug: 'projekt-lager',
    titel: 'Ein Lager, das nichts vergisst',
    modul: MODUL_8.slug,
    von: 'hoff',
    kurz: 'Eine Tabelle für das Material und eine Sicht, die sagt, was fehlt.',
    auftrag: `
Gestern stand ich ohne Notleuchten da, obwohl im Regal angeblich noch welche
lagen. Bau uns ein kleines Lager: Bezeichnung, Bestand und wie viel immer da
sein soll. Jedes Material darf nur einmal vorkommen, und weniger als null geht
nicht. Dazu möchte ich eine Sicht, die mir jeden Morgen sagt, was
nachzubestellen ist und wie viel davon. Trag vier Posten ein und versuch
danach, deine eigenen Regeln zu brechen.
`.trim(),
    abnahme: [
      'Dieselbe Bezeichnung lässt sich nicht zweimal eintragen.',
      'Ohne Angabe ist der Bestand 0, und ein negativer Bestand wird abgelehnt.',
      'Jede Einschränkung hat einen selbst vergebenen Namen.',
      'Die Sicht zeigt nur, was unter seinem Sollbestand liegt, und die Menge, die fehlt.',
      'Du hast beide Regeln absichtlich verletzt und kannst die Fehlermeldungen erklären.',
    ],
    startSql:
      '-- Die Tabelle Material:\nCREATE TABLE Material (\n\n);\n\n' +
      '-- Danach, in einem eigenen Lauf, die Sicht:\n',
  },
];

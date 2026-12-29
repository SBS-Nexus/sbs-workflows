import type { Modul } from '../typen';

/**
 * Modul 8 – Datenmodell und Leistung.
 *
 * Der Abschluss des Einstiegs wechselt die Perspektive: von „wie frage ich
 * die Daten ab?“ zu „wie lege ich sie so ab, dass sie stimmen und schnell zu
 * finden sind?“. Bewusst ohne Theorie-Kaskade der Normalformen – gezeigt wird
 * die eine Regel, die im Alltag zählt: jede Angabe genau einmal.
 *
 * Aufgaben, die die Struktur ändern (UNIQUE, DEFAULT, Index, Sicht), bewertet
 * der Übungsserver nicht automatisch (docs/SQL-RUNNER.md, Abschnitt 12). Jede
 * Lektion hat deshalb daneben Aufgaben, die sich ohne Ausführung beurteilen
 * lassen.
 */
export const MODUL_8: Modul = {
  slug: 'modul-datenmodell-und-leistung',
  titel: 'Datenmodell und Leistung',
  beschreibung:
    'Daten ohne Widersprüche ablegen, Regeln in der Tabelle verankern, Suchen mit Indizes ' +
    'beschleunigen und Abfragen als Sichten bereitstellen.',

  lektionen: [
    // -----------------------------------------------------------------
    {
      slug: 'lektion-jede-angabe-einmal',
      titel: 'Jede Angabe genau einmal',
      leitfrage: 'Warum stehen Kundinnen und Aufträge in getrennten Tabellen?',
      dauerMinuten: 15,
      datensatz: 'handwerk',
      konzepte: ['normalisierung', 'fremdschluessel'],
      lernziele: [
        'Erkennen, welche Widersprüche entstehen, wenn dieselbe Angabe mehrfach gespeichert ist',
        'Wiederholgruppen und mehrere Werte in einer Zelle als Entwurfsfehler erkennen',
        'Getrennt abgelegte Daten mit einem JOIN wieder zu einer Liste zusammensetzen',
      ],
      text: `
Stell dir eine einzige Tabelle vor, in der jeder Auftrag gleich mit Namen und
Stadt der Kundin steht:

| AuftragId | KundeName | KundeStadt | Bezeichnung |
| --- | --- | --- | --- |
| 1 | Anna Brandt | Mannheim | Steckdosen im Wohnzimmer erneuern |
| 2 | Anna Brandt | Mannheim | Tropfenden Wasserhahn abdichten |

Bequem zum Lesen – aber zieht Anna Brandt um, muss die Stadt in **jeder**
ihrer Zeilen geändert werden. Wird eine vergessen, widerspricht sich die
Tabelle, und niemand weiß mehr, welche Angabe stimmt. Dazu kommt: Eine neue
Kundin ohne Auftrag ließe sich gar nicht eintragen.

Die Regel dahinter heißt **Normalisierung**, und ihr Kern passt in einen Satz:
**Jede Angabe steht genau einmal.** Deshalb gibt es Kunden und Auftraege als
getrennte Tabellen, verbunden über die KundeId. Zwei weitere Warnzeichen:

- **Mehrere Werte in einer Zelle**, etwa „0621 1234, 0171 5678“. Danach lässt
  sich weder sauber suchen noch zählen.
- **Durchnummerierte Spalten** wie Telefon1, Telefon2, Telefon3. Spätestens
  bei der vierten Nummer muss die Tabelle umgebaut werden.

Beides löst eine eigene Tabelle mit einem Fremdschlüssel. Die bequeme Liste
von oben entsteht trotzdem – mit einem JOIN, beim Abfragen statt beim
Speichern.
`.trim(),
      aufgaben: [
        {
          slug: 'a-umzug-anomalie',
          art: 'EINFACHAUSWAHL',
          titel: 'Anna Brandt zieht um',
          aufgabenstellung:
            'In einer einzigen Tabelle steht bei jedem Auftrag auch die Stadt der Kundin. Anna ' +
            'Brandt zieht nach Heidelberg. Was ist das eigentliche Problem?',
          nutzlast: {
            optionen: [
              'Die Stadt muss in jeder ihrer Auftragszeilen geändert werden – wird eine vergessen, widerspricht sich die Tabelle.',
              'Die Tabelle wird zu breit, um sie anzuzeigen.',
              'SQL Server erlaubt keine Änderungen an Städten.',
              'Abfragen auf diese Tabelle sind grundsätzlich langsamer.',
            ],
            richtig: 0,
            aufloesung:
              'Dieselbe Angabe steht mehrfach. Jede Änderung muss alle Kopien treffen, sonst gibt ' +
              'es zwei Wahrheiten. Steht die Stadt nur einmal in Kunden, genügt eine Änderung.',
          },
          hinweise: [
            'In wie vielen Zeilen steht die Stadt von Anna Brandt?',
            'Was passiert, wenn nur eine davon geändert wird?',
          ],
          schwierigkeit: 2,
          konzepte: ['normalisierung'],
        },
        {
          slug: 'a-entwurf-pruefen',
          art: 'MEHRFACHAUSWAHL',
          titel: 'Wo hakt der Entwurf?',
          aufgabenstellung:
            'Eine Kundin kann mehrere Telefonnummern haben. Welche Entwürfe verletzen die Regel ' +
            '„jede Angabe genau einmal, ein Wert je Zelle“?',
          nutzlast: {
            optionen: [
              'Eine Spalte Telefonnummern mit „0621 1234, 0171 5678“',
              'Die Spalten Telefon1, Telefon2 und Telefon3 in Kunden',
              'Eine eigene Tabelle Telefonnummern mit KundeId und Nummer',
              'Eine Spalte Stadt in der Tabelle Kunden',
            ],
            richtig: [0, 1],
            aufloesung:
              'Mehrere Werte in einer Zelle lassen sich weder sauber suchen noch zählen. ' +
              'Durchnummerierte Spalten begrenzen die Anzahl und lassen Lücken. Eine eigene ' +
              'Tabelle mit Fremdschlüssel nimmt beliebig viele Nummern auf. Die Stadt ist eine ' +
              'einzelne Angabe zur Kundin und gehört nach Kunden.',
          },
          hinweise: [
            'Was passiert bei der vierten Telefonnummer?',
            'Wie würdest du nach einer bestimmten Nummer suchen, wenn zwei in derselben Zelle stehen?',
          ],
          schwierigkeit: 3,
          konzepte: ['normalisierung'],
        },
        {
          slug: 'a-getrennt-warum',
          art: 'FREITEXT',
          titel: 'Warum zwei Tabellen?',
          aufgabenstellung:
            'In den Übungsdaten stehen Name und Stadt nur in Kunden, Aufträge verweisen über die ' +
            'KundeId darauf. Erkläre in zwei, drei Sätzen, was das gegenüber einer einzigen ' +
            'großen Tabelle gewinnt.',
          nutzlast: {
            erwarteteStichworte: ['einmal', 'ändern'],
            musterantwort:
              'Name und Stadt stehen nur einmal. Zieht eine Kundin um, muss man die Angabe an einer ' +
              'Stelle ändern, und es kann keine widersprüchlichen Kopien geben. Außerdem lässt sich ' +
              'eine Kundin anlegen, bevor sie den ersten Auftrag erteilt.',
          },
          hinweise: [
            'Wie oft steht die Stadt von Anna Brandt in den Übungsdaten?',
            'Was müsste man bei einem Umzug ändern – hier und in einer großen Tabelle?',
          ],
          schwierigkeit: 2,
          konzepte: ['normalisierung'],
        },
        {
          slug: 'a-liste-zusammensetzen',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Die bequeme Liste beim Abfragen',
          aufgabenstellung:
            'Setze die Liste vom Anfang der Lektion aus den getrennten Tabellen zusammen: ' +
            'AuftragId, Name, Stadt und Bezeichnung aller Aufträge von Anna Brandt.',
          startSql: 'SELECT a.AuftragId, k.Name, k.Stadt, a.Bezeichnung\nFROM Auftraege AS a\n',
          loesungSql:
            "SELECT a.AuftragId, k.Name, k.Stadt, a.Bezeichnung FROM Auftraege AS a JOIN Kunden AS k ON k.KundeId = a.KundeId WHERE k.Name = N'Anna Brandt';",
          loesungsErklaerung:
            'Die Wiederholung von Name und Stadt entsteht erst im Ergebnis – gespeichert sind sie ' +
            'einmal. So bekommt man beides: eine Ablage ohne Widersprüche und eine bequeme Liste.',
          erwartetesErgebnis: {
            spalten: ['AuftragId', 'Name', 'Stadt', 'Bezeichnung'],
            zeilen: [
              [1, 'Anna Brandt', 'Mannheim', 'Steckdosen im Wohnzimmer erneuern'],
              [2, 'Anna Brandt', 'Mannheim', 'Tropfenden Wasserhahn abdichten'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          hinweise: [
            'Name und Stadt stehen in Kunden, die Bezeichnung in Auftraege.',
            'Verbunden werden die Tabellen über die KundeId.',
            'Gefiltert wird nach dem Namen.',
          ],
          schwierigkeit: 3,
          konzepte: ['normalisierung', 'inner-join'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-unique-und-default',
      titel: 'Eindeutig und vorbelegt',
      leitfrage: 'Wie verhindert die Tabelle selbst doppelte Namen und leere Pflichtangaben?',
      dauerMinuten: 16,
      datensatz: 'handwerk',
      konzepte: ['unique-und-default', 'einschraenkung'],
      lernziele: [
        'Mit UNIQUE festlegen, dass ein Wert in einer Spalte nur einmal vorkommen darf',
        'Mit DEFAULT einen Vorgabewert festlegen, auch für bereits vorhandene Zeilen',
        'Begründen, warum eine Regel in der Tabelle verlässlicher ist als in der Anwendung',
      ],
      text: `
Modul 4 hat NOT NULL, PRIMARY KEY, FOREIGN KEY und CHECK eingeführt. Zwei
weitere Regeln kommen im Alltag ständig vor:

**UNIQUE** – ein Wert darf in der Spalte nur einmal vorkommen, ohne dass die
Spalte der Primärschlüssel ist:

\`\`\`sql
ALTER TABLE Mitarbeitende
  ADD CONSTRAINT UQ_Mitarbeitende_Name UNIQUE (Name);
\`\`\`

Ein zweiter Eintrag mit demselben Namen scheitert danach mit Fehler 2627. In
SQL Server ist in einer UNIQUE-Spalte **genau ein** NULL erlaubt – ein zweites
gilt als Doppelung.

**DEFAULT** – ein Vorgabewert, wenn beim Einfügen nichts angegeben wird:

\`\`\`sql
ALTER TABLE Auftraege
  ADD Prioritaet nvarchar(10) NOT NULL
      CONSTRAINT DF_Auftraege_Prioritaet DEFAULT N'normal';
\`\`\`

Das löst auch die Frage aus Modul 4, wie eine Spalte NOT NULL sein kann, obwohl
es schon Zeilen gibt: SQL Server trägt den Vorgabewert in alle vorhandenen
Zeilen ein.

**Warum in der Tabelle?** Eine Prüfung im Formular schützt nur dieses Formular.
Ein Import, ein zweites Programm oder ein schnelles UPDATE von Hand gehen daran
vorbei. Eine Regel in der Tabelle gilt für jeden Weg, auf dem Daten
hineinkommen.
`.trim(),
      aufgaben: [
        {
          slug: 'a-unique-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Keine zwei gleichen Namen',
          aufgabenstellung:
            'Im Dienstplan werden Mitarbeitende über den Namen gefunden. Lege fest, dass kein ' +
            'Name in Mitarbeitende doppelt vorkommen darf. Gib der Einschränkung den Namen ' +
            'UQ_Mitarbeitende_Name.',
          erlaubteKlassen: ['DDL'],
          startSql: 'ALTER TABLE Mitarbeitende\n',
          loesungSql:
            'ALTER TABLE Mitarbeitende ADD CONSTRAINT UQ_Mitarbeitende_Name UNIQUE (Name);',
          loesungsErklaerung:
            'Die Einschränkung kommt mit ALTER TABLE … ADD CONSTRAINT an eine vorhandene ' +
            'Tabelle. Weil die vier Namen schon verschieden sind, läuft sie durch. Gäbe es bereits ' +
            'eine Doppelung, würde SQL Server die Einschränkung ablehnen.',
          hinweise: [
            'Eine Regel an eine vorhandene Tabelle hängt man mit ALTER TABLE an.',
            'Benannte Regeln beginnen mit CONSTRAINT und ihrem Namen.',
            'Die Regel für „nur einmal“ heißt UNIQUE und nennt die Spalte in Klammern.',
          ],
          schwierigkeit: 3,
          konzepte: ['unique-und-default', 'einschraenkung'],
        },
        {
          slug: 'a-default-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Priorität mit Vorgabe',
          aufgabenstellung:
            'Aufträge sollen eine Spalte Prioritaet bekommen: Text mit höchstens 10 Zeichen, nie ' +
            'leer, und ohne Angabe „normal“. In Auftraege stehen schon zwölf Zeilen. Nenne den ' +
            'Vorgabewert DF_Auftraege_Prioritaet.',
          erlaubteKlassen: ['DDL'],
          startSql: 'ALTER TABLE Auftraege\n',
          loesungSql:
            "ALTER TABLE Auftraege ADD Prioritaet nvarchar(10) NOT NULL CONSTRAINT DF_Auftraege_Prioritaet DEFAULT N'normal';",
          loesungsErklaerung:
            'NOT NULL allein würde an den zwölf vorhandenen Zeilen scheitern. Zusammen mit dem ' +
            'DEFAULT trägt SQL Server „normal“ in jede vorhandene Zeile ein – und in jede neue, ' +
            'bei der keine Priorität angegeben ist.',
          hinweise: [
            'Die neue Spalte braucht Namen, Typ und NOT NULL.',
            'Was soll in den zwölf vorhandenen Zeilen stehen?',
            'Der Vorgabewert folgt mit CONSTRAINT, Namen und DEFAULT.',
          ],
          schwierigkeit: 4,
          konzepte: ['unique-und-default', 'tabelle-anlegen'],
        },
        {
          slug: 'a-unique-null',
          art: 'EINFACHAUSWAHL',
          titel: 'Wie oft darf NULL?',
          aufgabenstellung:
            'Die Spalte Telefon in Kunden bekommt eine UNIQUE-Einschränkung. Wie viele Zeilen ' +
            'ohne Telefonnummer (NULL) lässt SQL Server danach zu?',
          nutzlast: {
            optionen: ['Genau eine', 'Beliebig viele', 'Keine', 'Zwei'],
            richtig: 0,
            aufloesung:
              'SQL Server behandelt NULL in einer UNIQUE-Spalte wie einen Wert: Ein zweites NULL ' +
              'gilt als Doppelung. In den Übungsdaten fehlt die Nummer bei Mehmet Kaya und Jonas ' +
              'Brandt – die Einschränkung ließe sich deshalb gar nicht anlegen. Andere Datenbanken ' +
              'erlauben hier beliebig viele NULL.',
          },
          hinweise: [
            'Wie viele Kundinnen haben in den Übungsdaten keine Nummer?',
            'Zählt SQL Server ein zweites NULL als Doppelung?',
          ],
          schwierigkeit: 4,
          konzepte: ['unique-und-default', 'null-bedeutung'],
        },
        {
          slug: 'a-regel-in-der-tabelle',
          art: 'MEHRFACHAUSWAHL',
          titel: 'Warum in der Tabelle?',
          aufgabenstellung:
            'Das Formular prüft bereits, dass kein Name doppelt eingegeben wird. Welche Gründe ' +
            'sprechen trotzdem für eine UNIQUE-Einschränkung in der Tabelle?',
          nutzlast: {
            optionen: [
              'Sie gilt auch für Importe, andere Programme und Änderungen von Hand.',
              'Die Datenbank prüft sie bei jedem einzelnen Schreibvorgang.',
              'Sie macht jede Abfrage auf die Tabelle schneller.',
              'Sie ersetzt die Datensicherung.',
            ],
            richtig: [0, 1],
            aufloesung:
              'Eine Regel in der Tabelle gilt für jeden Weg, auf dem Daten hineinkommen. Schneller ' +
              'werden höchstens Suchen über genau diese Spalte, weil SQL Server für UNIQUE einen ' +
              'Index anlegt – nicht jede Abfrage. Mit Datensicherung hat sie nichts zu tun.',
          },
          hinweise: [
            'Auf welchen Wegen können Daten in eine Tabelle kommen, ohne das Formular zu benutzen?',
            'Wer prüft die Regel, wenn sie in der Tabelle steht?',
          ],
          schwierigkeit: 3,
          konzepte: ['unique-und-default', 'einschraenkung'],
        },
        {
          slug: 'a-unique-verletzt',
          art: 'FEHLER_ERKLAEREN',
          titel: 'Fehler 2627',
          aufgabenstellung:
            'Nach dem Anlegen von UQ_Mitarbeitende_Name bricht `INSERT INTO Mitarbeitende ' +
            "(MitarbeiterId, Name, Gewerk, Stundensatz) VALUES (5, N'Paul Denk', N'Elektro', 66)` " +
            'mit Fehler 2627 ab. Erkläre, was passiert, und was man stattdessen tun könnte.',
          nutzlast: {
            erwarteteStichworte: ['Paul Denk', 'eindeutig'],
            musterantwort:
              'Paul Denk steht schon in der Tabelle. Die UNIQUE-Einschränkung verlangt, dass jeder ' +
              'Name eindeutig ist, deshalb lehnt SQL Server die zweite Zeile ab. Ist es wirklich ' +
              'eine andere Person, braucht sie einen unterscheidbaren Namen – oder die Regel war zu ' +
              'streng und gehört geändert. Ist es dieselbe Person, ist ein UPDATE richtig.',
          },
          hinweise: [
            'Wer heißt in Mitarbeitende schon Paul Denk?',
            'Was verlangt die Einschränkung von jedem neuen Namen?',
          ],
          schwierigkeit: 3,
          konzepte: ['unique-und-default'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-indizes',
      titel: 'Schneller finden mit Indizes',
      leitfrage:
        'Warum dauert eine Suche in einer großen Tabelle manchmal Sekunden – und wie geht es schneller?',
      dauerMinuten: 15,
      datensatz: 'handwerk',
      konzepte: ['index'],
      lernziele: [
        'Erklären, wie ein Index eine Suche abkürzt und was er beim Schreiben kostet',
        'Mit CREATE INDEX einen Index auf eine Spalte anlegen',
        'Am Ausführungsplan einen Scan von einem Seek unterscheiden',
      ],
      text: `
Ohne Index muss SQL Server für \`WHERE KundeId = 8\` jede Zeile von Auftraege
ansehen – einen **Scan**. Bei zwölf Zeilen merkt das niemand, bei zwölf
Millionen schon.

Ein **Index** ist wie das Register am Ende eines Fachbuchs: sortierte
Suchbegriffe mit Verweis auf die Fundstelle. Mit ihm springt SQL Server direkt
zu den passenden Zeilen – ein **Seek**:

\`\`\`sql
CREATE INDEX IX_Auftraege_KundeId ON Auftraege (KundeId);
\`\`\`

Welchen Weg SQL Server nimmt, zeigt der **Ausführungsplan**. Dort steht „Index
Scan“ oder „Table Scan“, wenn alles gelesen wird, und „Index Seek“, wenn
gezielt gesprungen wird.

Ein Index hat seinen Preis. Bei jedem INSERT, UPDATE und DELETE muss SQL
Server auch den Index nachführen, und er belegt Speicher. Faustregeln:

- Indizes auf Spalten, nach denen oft **gesucht oder verbunden** wird –
  Fremdschlüssel sind fast immer gute Kandidaten.
- Ein Index ändert **nie das Ergebnis**, nur den Weg dorthin.
- Ein Index auf jeder Spalte ist kein Gewinn: Das Schreiben wird langsamer,
  ohne dass jede Suche profitiert.
`.trim(),
      aufgaben: [
        {
          slug: 'a-index-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Aufträge je Kunde schneller finden',
          aufgabenstellung:
            'Die Übersicht „Aufträge einer Kundin“ sucht immer über die KundeId. Lege einen ' +
            'Index auf diese Spalte in Auftraege an und nenne ihn IX_Auftraege_KundeId.',
          erlaubteKlassen: ['DDL'],
          startSql: 'CREATE INDEX\n',
          loesungSql: 'CREATE INDEX IX_Auftraege_KundeId ON Auftraege (KundeId);',
          loesungsErklaerung:
            'Der Name folgt dem Muster IX_Tabelle_Spalte, damit man ihn im Ausführungsplan sofort ' +
            'zuordnen kann. KundeId ist ein Fremdschlüssel – genau die Art Spalte, über die ' +
            'gesucht und verbunden wird.',
          hinweise: [
            'Ein Index bekommt einen Namen und wird auf eine Tabelle gelegt.',
            'Nach ON folgen die Tabelle und in Klammern die Spalte.',
          ],
          schwierigkeit: 2,
          konzepte: ['index'],
        },
        {
          slug: 'a-index-wofuer',
          art: 'EINFACHAUSWAHL',
          titel: 'Wofür ein Index?',
          aufgabenstellung:
            'Auf welche Spalte lohnt sich ein Index in einer großen Tabelle Auftraege am ehesten?',
          nutzlast: {
            optionen: [
              'KundeId, weil oft nach Kunde gesucht und mit Kunden verbunden wird',
              'Bezeichnung, weil sie am längsten ist',
              'Jede Spalte, damit alle Abfragen schneller werden',
              'Keine, weil Indizes das Ergebnis verändern könnten',
            ],
            richtig: 0,
            aufloesung:
              'Ein Index lohnt sich dort, wo gesucht oder verbunden wird. Die Länge einer Spalte ' +
              'ist kein Grund. Ein Index auf jeder Spalte verlangsamt das Schreiben, und das ' +
              'Ergebnis ändert ein Index nie – nur den Weg dorthin.',
          },
          hinweise: [
            'Wonach wird in Abfragen auf Auftraege am häufigsten gefiltert oder verbunden?',
            'Ändert ein Index, was eine Abfrage liefert?',
          ],
          schwierigkeit: 2,
          konzepte: ['index'],
        },
        {
          slug: 'a-index-kosten',
          art: 'MEHRFACHAUSWAHL',
          titel: 'Was ein Index bewirkt',
          aufgabenstellung: 'Welche Aussagen über Indizes treffen zu?',
          nutzlast: {
            optionen: [
              'Ein Index beschleunigt Suchen über die indizierte Spalte.',
              'Bei jedem INSERT, UPDATE und DELETE muss auch der Index nachgeführt werden.',
              'Ein Index kann das Ergebnis einer Abfrage verändern.',
              'Im Ausführungsplan zeigt ein Index Seek, dass gezielt gesprungen wurde.',
            ],
            richtig: [0, 1, 3],
            aufloesung:
              'Ein Index ist ein zusätzliches, sortiertes Verzeichnis. Er kürzt Suchen ab, kostet ' +
              'beim Schreiben und belegt Speicher. Das Ergebnis bleibt immer dasselbe.',
          },
          hinweise: [
            'Was muss passieren, wenn eine neue Zeile in eine Tabelle mit Index kommt?',
            'Woran erkennt man im Ausführungsplan, ob alles gelesen wurde?',
          ],
          schwierigkeit: 3,
          konzepte: ['index'],
        },
        {
          slug: 'a-scan-oder-seek',
          art: 'FREITEXT',
          titel: 'Scan oder Seek?',
          aufgabenstellung:
            'Im Ausführungsplan von `SELECT Bezeichnung FROM Auftraege WHERE KundeId = 8` steht ' +
            'vor dem Anlegen des Index „Table Scan“, danach „Index Seek“. Erkläre den Unterschied ' +
            'und warum er bei zwölf Zeilen kaum auffällt.',
          nutzlast: {
            erwarteteStichworte: ['jede Zeile', 'direkt'],
            musterantwort:
              'Beim Table Scan liest SQL Server jede Zeile der Tabelle und prüft die Bedingung. ' +
              'Beim Index Seek springt er über den sortierten Index direkt zu den Zeilen mit ' +
              'KundeId 8. Bei zwölf Zeilen ist beides in einem Augenblick erledigt; der Unterschied ' +
              'wächst mit der Größe der Tabelle.',
          },
          hinweise: [
            'Wie viele Zeilen sieht SQL Server bei einem Scan an?',
            'Wie findet man einen Begriff im Register eines Buches?',
          ],
          schwierigkeit: 3,
          konzepte: ['index'],
        },
      ],
    },

    // -----------------------------------------------------------------
    {
      slug: 'lektion-sichten',
      titel: 'Sichten: gespeicherte Abfragen',
      leitfrage:
        'Wie bekommt das Büro jeden Morgen die Liste der offenen Aufträge, ohne SQL zu schreiben?',
      dauerMinuten: 15,
      datensatz: 'handwerk',
      konzepte: ['sicht'],
      lernziele: [
        'Mit CREATE VIEW eine Abfrage unter einem Namen speichern',
        'Vorhersagen, was eine Abfrage auf eine Sicht liefert',
        'Erklären, dass eine Sicht keine Daten speichert und deshalb immer aktuell ist',
      ],
      text: `
Eine **Sicht** (View) ist eine gespeicherte Abfrage mit einem Namen:

\`\`\`sql
CREATE VIEW OffeneAuftraege AS
SELECT AuftragId, Bezeichnung, Eingegangen
FROM Auftraege
WHERE Abgeschlossen IS NULL;
\`\`\`

Danach lässt sie sich abfragen wie eine Tabelle:

\`\`\`sql
SELECT Bezeichnung FROM OffeneAuftraege;
\`\`\`

**Gespeichert wird die Abfrage, nicht ihr Ergebnis.** Jedes Mal, wenn jemand
die Sicht liest, läuft die Abfrage neu. Ein Auftrag, der heute hereinkommt,
steht deshalb sofort in der Sicht – und verschwindet von selbst, sobald er
abgeschlossen wird.

Wofür Sichten gut sind:

- **Wiederverwendung:** Eine bewährte Abfrage steht an einer Stelle statt in
  fünf Berichten.
- **Einfache Zugänge:** Wer nur die offenen Aufträge braucht, muss weder JOINs
  noch Bedingungen kennen.
- **Berechtigungen:** Über eine Sicht lassen sich genau die Spalten freigeben,
  die jemand sehen darf.

Eine Sicht hat keine eigene Reihenfolge – genau wie eine Tabelle. Ein ORDER
BY gehört in die Abfrage auf die Sicht; in der Sicht selbst lehnt SQL Server
es ab.
`.trim(),
      aufgaben: [
        {
          slug: 'a-view-schreiben',
          art: 'ABFRAGE_SCHREIBEN',
          titel: 'Die Morgenliste',
          aufgabenstellung:
            'Lege eine Sicht OffeneAuftraege an, die AuftragId, Bezeichnung und Eingangsdatum ' +
            'aller Aufträge ohne Abschlussdatum zeigt.',
          erlaubteKlassen: ['DDL'],
          startSql: 'CREATE VIEW OffeneAuftraege AS\n',
          loesungSql:
            'CREATE VIEW OffeneAuftraege AS SELECT AuftragId, Bezeichnung, Eingegangen FROM Auftraege WHERE Abgeschlossen IS NULL;',
          loesungsErklaerung:
            'Hinter AS steht eine gewöhnliche Abfrage. Die Sicht speichert sie unter dem Namen ' +
            'OffeneAuftraege; jede Abfrage auf die Sicht führt sie neu aus.',
          hinweise: [
            'Eine Sicht beginnt mit CREATE VIEW, ihrem Namen und AS.',
            'Danach folgt die Abfrage, die du sonst jeden Morgen schreiben würdest.',
            'Offen heißt: kein Abschlussdatum.',
          ],
          schwierigkeit: 3,
          konzepte: ['sicht'],
        },
        {
          slug: 'a-view-vorhersagen',
          art: 'ERGEBNIS_VORHERSAGEN',
          titel: 'Was zeigt die Sicht?',
          aufgabenstellung:
            'Die Sicht OffeneAuftraege ist wie in der Lektion angelegt. Sag voraus, was `SELECT ' +
            'Bezeichnung FROM OffeneAuftraege` liefert. Die Auflösung zeigt die Abfrage, die die ' +
            'Sicht dabei ausführt.',
          erwartetesErgebnis: {
            spalten: ['Bezeichnung'],
            zeilen: [
              ['Heizung macht Geräusche'],
              ['Neues Waschbecken einbauen'],
              ['Thermostate tauschen'],
              ['Angebot für Elektroprüfung'],
            ],
          },
          vergleich: { reihenfolgeZaehlt: false },
          loesungSql: 'SELECT Bezeichnung FROM Auftraege WHERE Abgeschlossen IS NULL;',
          loesungsErklaerung:
            'Die Abfrage auf die Sicht führt deren gespeicherte Abfrage aus: Aufträge ohne ' +
            'Abschlussdatum. Das sind die Aufträge 4, 7, 9 und 12.',
          hinweise: [
            'Welche Aufträge haben kein Abschlussdatum?',
            'Die Sicht wählt drei Spalten aus; gefragt ist hier nur eine.',
          ],
          schwierigkeit: 2,
          konzepte: ['sicht', 'null-bedeutung'],
        },
        {
          slug: 'a-view-aussagen',
          art: 'MEHRFACHAUSWAHL',
          titel: 'Was eine Sicht ist',
          aufgabenstellung: 'Welche Aussagen über Sichten treffen zu?',
          nutzlast: {
            optionen: [
              'Eine Sicht speichert die Abfrage, nicht die Daten.',
              'Ein neuer offener Auftrag erscheint ohne weiteres Zutun in der Sicht.',
              'Eine Sicht verdoppelt den Speicherbedarf der Tabelle.',
              'Über eine Sicht lassen sich gezielt nur bestimmte Spalten freigeben.',
            ],
            richtig: [0, 1, 3],
            aufloesung:
              'Weil nur die Abfrage gespeichert ist, kostet eine Sicht fast keinen Platz und ist ' +
              'immer auf dem Stand der Tabelle. Sie eignet sich deshalb auch, um nur ausgewählte ' +
              'Spalten zugänglich zu machen.',
          },
          hinweise: [
            'Was passiert beim Lesen einer Sicht – werden Daten kopiert oder wird eine Abfrage ausgeführt?',
            'Wann wird die gespeicherte Abfrage ausgeführt?',
          ],
          schwierigkeit: 3,
          konzepte: ['sicht'],
        },
        {
          slug: 'a-view-order-by',
          art: 'EINFACHAUSWAHL',
          titel: 'Sortierte Sicht?',
          aufgabenstellung:
            'Warum lehnt SQL Server ein ORDER BY innerhalb einer Sicht ab (sofern dort kein TOP ' +
            'steht)?',
          nutzlast: {
            optionen: [
              'Eine Sicht hat wie eine Tabelle keine eigene Reihenfolge; sortiert wird in der Abfrage auf die Sicht.',
              'Sortieren ist in Sichten zu langsam.',
              'In Sichten sind nur WHERE-Bedingungen erlaubt.',
              'ORDER BY würde die Daten in der Tabelle umsortieren.',
            ],
            richtig: 0,
            aufloesung:
              'Eine Sicht verhält sich wie eine Tabelle – und Tabellen haben keine Reihenfolge. Wer ' +
              'eine bestimmte Reihenfolge braucht, schreibt ORDER BY in die Abfrage, die die Sicht ' +
              'liest.',
          },
          hinweise: [
            'Hat eine Tabelle eine feste Reihenfolge?',
            'Wo entsteht in SQL eine Reihenfolge überhaupt?',
          ],
          schwierigkeit: 3,
          konzepte: ['sicht', 'sortierung'],
        },
      ],
    },
  ],
};

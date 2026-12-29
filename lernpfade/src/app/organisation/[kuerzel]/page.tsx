import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  AboBestellenFormular,
  AboVerwaltenKnopf,
  AnfrageZurueckziehenKnopf,
  AngebotAnfordernFormular,
  DnsEintrag,
  DomainBeitrittSchalter,
  DomainEntfernenKnopf,
  DomainHinzufuegenFormular,
  EinladenFormular,
  FreigabeSchalter,
  MitgliedVerwalten,
  TeamAnlegenFormular,
  UmbenennenFormular,
  VerlassenKnopf,
  WiderrufenKnopf,
} from '@/components/organisation/formulare';
import { AnmeldenHinweis, ZweiterFaktorHinweis } from '@/components/organisation/hinweise';
import { Rahmen } from '@/components/organisation/rahmen';
import { ProgressBar } from '@/components/ui/primitives';
import { brauchtZweitenFaktor, darf, darfEinladenAls, ROLLEN, ROLLEN_NAME } from '@/domain/organisation/regeln';
import {
  aktualisiereAnzeigename,
  kontext,
  lageDerOrganisation,
  protokoll,
  uebersicht,
  type OrgKontext,
} from '@/server/organisation/dienst';
import { restTageText, SPERR_TEXT, type Vertragslage } from '@/domain/abrechnung/testphase';
import { eigeneTeams, teamsVon } from '@/server/organisation/teams';
import { eigeneLernplaene } from '@/server/organisation/lernplan';
import { domainsVon } from '@/server/organisation/domains';
import { DOMAINS_MAX } from '@/domain/organisation/domain';
import { aboUebersicht } from '@/server/abrechnung/abos';
import { offeneAnfrage } from '@/server/abrechnung/angebote';
import { MAX_PLAETZE_ANGEBOT } from '@/domain/abrechnung/angebot';
import { abrechnungFuer, abrechnungKonfigAus } from '@/server/abrechnung/konfig';
import { euro, TEAM, UNTERNEHMEN } from '@/domain/preise/preise';
import { EigenerLernplan } from '@/components/organisation/eigener-lernplan';
import { normalizeSourceBaseUrl } from '@/domain/review/fetch-source';
import { REVIEW_SOURCE_APP_URLS } from '@/lib/catalog';
import { anmeldeAdresse, orgZugang, zweiterFaktorAdresse } from '@/server/organisation/zugang';

/**
 * E5.1 — eine Organisation. Lernende sehen ihre Rolle und können austreten.
 * Admin und Lehrkraft sehen Plätze, Mitglieder und Einladungen (mit zweitem
 * Faktor); Admins zusätzlich Rollen, Name und Prüfprotokoll.
 */
export const dynamic = 'force-dynamic';

export const metadata: Metadata = { title: 'Organisation' };

const datum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone: 'Europe/Berlin' });
const langesDatum = new Intl.DateTimeFormat('de-DE', { dateStyle: 'long', timeZone: 'Europe/Berlin' });
const zeitpunkt = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Berlin' });

export default async function OrganisationSeite({
  params,
  searchParams,
}: {
  params: Promise<{ kuerzel: string }>;
  searchParams: Promise<{ abo?: string | string[] }>;
}): Promise<React.ReactElement> {
  const { kuerzel } = await params;
  const { abo: aboHinweis } = await searchParams;
  const zugang = await orgZugang();
  if (!zugang) notFound();
  const { db, konto, person } = zugang;
  const hier = `/organisation/${kuerzel}`;

  if (!person) {
    return (
      <Rahmen titel="Organisation">
        <AnmeldenHinweis adresse={anmeldeAdresse(hier)} text="Melde dich an, um diese Organisation zu öffnen." />
      </Rahmen>
    );
  }

  await aktualisiereAnzeigename(db, person);
  const k = await kontext(db, person.sub, kuerzel);
  // Wer nicht Mitglied ist, erfährt nicht, ob es die Organisation gibt.
  if (!k) notFound();

  const leitung = brauchtZweitenFaktor(k.rolle);
  if (leitung && !person.zweiFaktoren) {
    return (
      <Rahmen titel={k.name} rolle={ROLLEN_NAME[k.rolle]}>
        <ZweiterFaktorHinweis einrichten={zweiterFaktorAdresse(konto, person.email)} erneutAnmelden={anmeldeAdresse(hier, true)} />
        <section className="los-section" aria-labelledby="org-austreten">
          <h2 id="org-austreten">Mitgliedschaft</h2>
          <VerlassenKnopf kuerzel={k.kuerzel} name={k.name} laedtEin />
        </section>
      </Rahmen>
    );
  }

  const [meineTeams, meinePlaene] = await Promise.all([eigeneTeams(db, k, person), eigeneLernplaene(db, k, person)]);
  const lernplan =
    meinePlaene.length > 0 ? (
      <EigenerLernplan
        plaene={meinePlaene}
        anmelden={anmeldeAdresse(hier)}
        appAdressen={{
          python: normalizeSourceBaseUrl(REVIEW_SOURCE_APP_URLS.python),
          sql: normalizeSourceBaseUrl(REVIEW_SOURCE_APP_URLS.sql),
          ai: normalizeSourceBaseUrl(REVIEW_SOURCE_APP_URLS.ai),
        }}
      />
    ) : null;

  if (!leitung) {
    return (
      <Rahmen titel={k.name} rolle={ROLLEN_NAME[k.rolle]}>
        <section className="los-section" aria-labelledby="org-lernend">
          <h2 id="org-lernend">Du lernst hier mit</h2>
          <p className="org-text">
            Deine Organisation sieht von dir ohne deine Einwilligung keine Einzelwerte – nur Summen über Teams ab
            drei Personen. Dein Lernstand bleibt in deinen Pfaden und bei dir, auch wenn du austrittst.
          </p>
        </section>
        {lernplan}
        <EigeneTeams kuerzel={k.kuerzel} teams={meineTeams} />
        <section className="los-section" aria-labelledby="org-austreten">
          <h2 id="org-austreten">Mitgliedschaft</h2>
          <VerlassenKnopf kuerzel={k.kuerzel} name={k.name} />
        </section>
      </Rahmen>
    );
  }

  const abrechnung = abrechnungKonfigAus(process.env);
  const mitAbo = darf(k.rolle, 'abrechnung.verwalten') && abrechnungFuer(abrechnung, k.kuerzel);
  const [u, eintraege, teams, domains, abo, lage, anfrage] = await Promise.all([
    uebersicht(db, k, person),
    darf(k.rolle, 'protokoll.lesen') ? protokoll(db, k, person) : Promise.resolve(null),
    teamsVon(db, k, person),
    darf(k.rolle, 'domains.verwalten') ? domainsVon(db, k, person) : Promise.resolve(null),
    mitAbo ? aboUebersicht(db, k, person) : Promise.resolve(null),
    lageDerOrganisation(db, k),
    mitAbo ? offeneAnfrage(db, k, person) : Promise.resolve(null),
  ]);
  // Hinweise zur Testphase sehen, wer einlädt und verwaltet; Lernende betrifft das Ende nicht.
  const siehtLage = darf(k.rolle, 'einladen.lernende');
  const weiter = mitAbo ? { href: '#org-abo', text: 'Abo abschließen' } : { href: '/preise', text: 'Preise ansehen' };
  const offeneTeams = teams.filter((t) => !t.archiviert).map((t) => ({ id: t.id, name: t.name }));
  const verwaltet = darf(k.rolle, 'mitglieder.verwalten');
  const einladbar = ROLLEN.filter((r) => darfEinladenAls(k.rolle, r)).map((r) => ({ wert: r, name: ROLLEN_NAME[r] }));

  return (
    <Rahmen titel={k.name} rolle={ROLLEN_NAME[k.rolle]}>
      {siehtLage ? <LageHinweis lage={lage} weiter={weiter} /> : null}
      <section className="los-section" aria-labelledby="org-plaetze">
        <h2 id="org-plaetze">Plätze</h2>
        <ProgressBar
          value={u.plaetze.belegt}
          max={Math.max(u.plaetze.gesamt, u.plaetze.belegt)}
          label={`${u.plaetze.belegt} von ${u.plaetze.gesamt} Plätzen für Lernende belegt`}
        />
        <p className="org-text">
          {u.plaetze.frei > 0
            ? `${u.plaetze.frei} ${u.plaetze.frei === 1 ? 'Platz ist' : 'Plätze sind'} frei. Admins und Lehrkräfte belegen keinen Platz.`
            : 'Alle Plätze sind belegt. Weitere Lernende können erst beitreten, wenn ein Platz frei wird.'}
        </p>
        {siehtLage && lage.art === 'testphase' && lage.endetAm && !lage.bald ? (
          <p className="org-gedaempft">
            Kostenlose Testphase bis {langesDatum.format(lage.endetAm)} (noch {lage.restTage} Tage).
          </p>
        ) : null}
      </section>

      {mitAbo ? (
        <section className="los-section" aria-labelledby="org-abo">
          <h2 id="org-abo">Abo</h2>
          {abrechnung?.testmodus ? (
            <p className="org-testmodus">Testmodus: Bestellungen laufen gegen die Testumgebung von Stripe, es fließt kein Geld.</p>
          ) : null}
          {aboHinweis === 'danke' ? (
            <p className="org-erfolg" role="status">
              Danke! Sobald die Zahlung bestätigt ist, steht euer Abo hier – meist nach wenigen Sekunden.
            </p>
          ) : aboHinweis === 'abgebrochen' ? (
            <p className="org-gedaempft" role="status">
              Die Bestellung wurde abgebrochen. Es wurde nichts berechnet.
            </p>
          ) : null}
          {abo ? (
            <>
              <ul className="org-tabelle" aria-label="Abo">
                <li>
                  <span>
                    <strong>{abo.plan}</strong> · {abo.zahlweise}
                  </span>
                  <span className={`org-gedaempft${abo.status === 'past_due' ? ' org-warnung' : ''}`}>{abo.statusText}</span>
                </li>
                <li>
                  <span>Plätze für Lernende</span>
                  <span className="org-gedaempft">{abo.plaetze}</span>
                </li>
                {abo.perRechnung ? (
                  <li>
                    <span>Zahlung</span>
                    <span className="org-gedaempft">per Rechnung, 30 Tage Zahlungsziel</span>
                  </li>
                ) : null}
                {abo.laufzeitEnde ? (
                  <li>
                    <span>{abo.kuendigungZumEnde ? 'Endet am' : 'Verlängert sich am'}</span>
                    <span className="org-gedaempft">{datum.format(abo.laufzeitEnde)}</span>
                  </li>
                ) : null}
              </ul>
              <p className="org-text">
                {abo.perRechnung
                  ? 'Rechnungen und Zahlungsstand seht ihr bei Stripe. Mehr Plätze oder eine andere Laufzeit vereinbaren wir mit euch per E-Mail.'
                  : 'Zahlart, Rechnungen, Plätze und Kündigung verwaltet ihr bei Stripe.'}{' '}
                Änderungen erscheinen hier und im Prüfprotokoll.
              </p>
              <AboVerwaltenKnopf kuerzel={k.kuerzel} />
            </>
          ) : anfrage ? (
            <>
              <p className="org-text" role="status">
                Angebot angefragt: {anfrage.plaetze} Plätze, am {langesDatum.format(anfrage.angefragtAm)}
                {anfrage.von ? ` von ${anfrage.von}` : ''}
                {anfrage.bestellnummer ? ` (Bestellnummer ${anfrage.bestellnummer})` : ''}. Das Angebot kommt per E-Mail.
                Nehmt ihr es an, steht das Abo hier.
              </p>
              <AnfrageZurueckziehenKnopf kuerzel={k.kuerzel} />
            </>
          ) : (
            <>
              <p className="org-text">
                Mit dem Team-Abo ladet ihr so viele Lernende ein, wie ihr Plätze bucht. Admins und Lehrkräfte sind frei.
                Preise und Fragen stehen auf der <a href="/preise">Preisseite</a>.
              </p>
              {/* E7.5a: Mit mehr als 49 Lernenden passt das Team-Abo nicht mehr; dann nur das Angebot. */}
              {u.plaetze.belegt <= TEAM.maxLernende ? (
                <AboBestellenFormular
                  kuerzel={k.kuerzel}
                  minPlaetze={Math.max(TEAM.minLernende, u.plaetze.belegt)}
                  maxPlaetze={TEAM.maxLernende}
                  preise={{ jaehrlich: euro(TEAM.jaehrlichJeMonatCent), monatlich: euro(TEAM.monatlichCent) }}
                  testmodus={abrechnung?.testmodus ?? false}
                  agbAdresse={abrechnung?.agbAdresse ?? null}
                />
              ) : null}
              <details className="org-angebot" open={u.plaetze.belegt > TEAM.maxLernende}>
                <summary>Ab {UNTERNEHMEN.abLernende} Lernenden: Angebot für Unternehmen anfordern</summary>
                <p className="org-text">
                  Jahresvertrag mit Mengenpreis, Kauf auf Rechnung und auf Wunsch eurer Bestellnummer. Wir schicken euch das
                  Angebot per E-Mail.
                </p>
                <AngebotAnfordernFormular
                  kuerzel={k.kuerzel}
                  minPlaetze={Math.max(UNTERNEHMEN.abLernende, u.plaetze.belegt)}
                  maxPlaetze={MAX_PLAETZE_ANGEBOT}
                  abPreis={euro(UNTERNEHMEN.abJeMonatCent)}
                  testmodus={abrechnung?.testmodus ?? false}
                  agbAdresse={abrechnung?.agbAdresse ?? null}
                />
              </details>
            </>
          )}
        </section>
      ) : null}

      <section className="los-section" aria-labelledby="org-einladen">
        <h2 id="org-einladen">Einladen</h2>
        {k.gesperrt && einladbar.length > 0 ? (
          <p className="org-text">
            {SPERR_TEXT[k.sperrgrund ?? 'testphase']} <a href={weiter.href}>{weiter.text}</a>
          </p>
        ) : (
          <EinladenFormular kuerzel={k.kuerzel} rollen={einladbar} freiePlaetze={u.plaetze.frei} teams={offeneTeams} />
        )}
        {u.einladungen.length > 0 ? (
          <>
            <h3 className="org-unterkopf">Offene Einladungen</h3>
            <ul className="org-tabelle" aria-label="Offene Einladungen">
              {u.einladungen.map((e) => (
                <li key={e.id}>
                  <span>
                    <strong>{ROLLEN_NAME[e.rolle]}</strong>
                    {e.email ? ` · für ${e.email}` : ` · ${e.nutzungen} von ${e.maxNutzungen} genutzt`}
                    {e.team ? ` · Team ${e.team}` : ''}
                  </span>
                  <span className="org-gedaempft">gilt bis {datum.format(e.gueltigBis)}</span>
                  {darfEinladenAls(k.rolle, e.rolle) ? <WiderrufenKnopf kuerzel={k.kuerzel} einladung={e.id} /> : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>

      {domains ? (
        <section className="los-section" aria-labelledby="org-domains">
          <h2 id="org-domains">Beitritt per Domain</h2>
          <p className="org-text">
            Bestätigt ihr die Domain eurer Firma, treten Personen mit einer bestätigten Adresse dieser Domain selbst bei:
            als Lernende und nur, solange Plätze frei sind. Subdomains zählen nicht mit. Bestätigt wird über einen
            TXT-Eintrag im DNS, so wie bei Microsoft 365 oder Google Workspace.
          </p>
          {domains.length > 0 ? (
            <ul className="org-tabelle" aria-label="Domains">
              {domains.map((d) => (
                <li key={d.id}>
                  <span>
                    <strong>{d.domain}</strong>
                  </span>
                  <span className="org-gedaempft">
                    {d.bestaetigtAm
                      ? `bestätigt am ${datum.format(d.bestaetigtAm)} · Beitritt ${d.beitrittAn ? 'an' : 'aus'}`
                      : 'wartet auf den DNS-Eintrag'}
                  </span>
                  {d.bestaetigtAm ? (
                    <DomainBeitrittSchalter kuerzel={k.kuerzel} domain={d.id} name={d.domain} an={d.beitrittAn} />
                  ) : null}
                  <DomainEntfernenKnopf kuerzel={k.kuerzel} domain={d.id} name={d.domain} />
                  {d.bestaetigtAm ? null : (
                    <DnsEintrag kuerzel={k.kuerzel} domain={{ id: d.id, name: d.domain }} name={d.txtName} wert={d.txtWert} />
                  )}
                </li>
              ))}
            </ul>
          ) : null}
          {domains.length < DOMAINS_MAX ? (
            // Neu aufbauen, sobald sich die Liste ändert: Sonst stünde nach dem Bestätigen noch „Domain hinzugefügt …“ da.
            <DomainHinzufuegenFormular
              key={domains.map((d) => `${d.id}:${d.bestaetigtAm ? 1 : 0}:${d.beitrittAn ? 1 : 0}`).join(',')}
              kuerzel={k.kuerzel}
            />
          ) : null}
        </section>
      ) : null}

      <section className="los-section" aria-labelledby="org-teams">
        <h2 id="org-teams">Teams</h2>
        <p className="org-text">
          Teams bündeln Personen, etwa eine Abteilung oder einen Kurs. Den Stand eines Teams gibt es nur als Summe ab
          drei Personen; namentlich nur von denen, die es selbst erlauben.
        </p>
        {teams.length > 0 ? (
          <ul className="org-tabelle" aria-label="Teams">
            {teams.map((t) => (
              <li key={t.id}>
                <span>
                  <a href={`/organisation/${k.kuerzel}/teams/${t.kuerzel}`}>
                    <strong>{t.name}</strong>
                  </a>
                  {t.archiviert ? ' · archiviert' : ''}
                </span>
                <span className="org-gedaempft">
                  {t.mitglieder} {t.mitglieder === 1 ? 'Person' : 'Personen'} · {t.freigaben} namentlich sichtbar
                </span>
              </li>
            ))}
          </ul>
        ) : null}
        <TeamAnlegenFormular kuerzel={k.kuerzel} />
      </section>

      <section className="los-section" aria-labelledby="org-mitglieder">
        <h2 id="org-mitglieder">Mitglieder ({u.mitglieder.length})</h2>
        <ul className="org-tabelle" aria-label="Mitglieder">
          {u.mitglieder.map((m) => (
            <li key={m.id}>
              <span>
                <strong>{m.name}</strong>
                {m.selbst ? ' (du)' : ''}
              </span>
              <span className="org-gedaempft">
                {ROLLEN_NAME[m.rolle]} · seit {datum.format(m.seit)}
              </span>
              {verwaltet && !m.selbst ? (
                <MitgliedVerwalten kuerzel={k.kuerzel} mitglied={m.id} name={m.name} rolle={m.rolle} />
              ) : null}
            </li>
          ))}
        </ul>
      </section>

      {darf(k.rolle, 'organisation.umbenennen') ? (
        <section className="los-section" aria-labelledby="org-einstellungen">
          <h2 id="org-einstellungen">Einstellungen</h2>
          <UmbenennenFormular kuerzel={k.kuerzel} name={k.name} />
        </section>
      ) : null}

      {eintraege ? (
        <section className="los-section" aria-labelledby="org-protokoll">
          <h2 id="org-protokoll">Prüfprotokoll</h2>
          <p className="org-text">
            Wer wann was verwaltet hat, jeweils 365 Tage lang. Was jemand gelernt hat, steht hier nie.
          </p>
          <ol className="org-protokoll">
            {eintraege.map((e, i) => (
              <li key={i}>
                <time dateTime={e.wann.toISOString()}>{zeitpunkt.format(e.wann)}</time>
                <span>{e.satz}</span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {lernplan}
      {meineTeams.length > 0 ? <EigeneTeams kuerzel={k.kuerzel} teams={meineTeams} /> : null}

      <section className="los-section" aria-labelledby="org-austreten">
        <h2 id="org-austreten">Mitgliedschaft</h2>
        <VerlassenKnopf kuerzel={k.kuerzel} name={k.name} laedtEin />
      </section>
    </Rahmen>
  );
}

/** Eigene Teams mit der Einwilligung, die nur die Person selbst ändert. */
function EigeneTeams({
  kuerzel,
  teams,
}: {
  kuerzel: OrgKontext['kuerzel'];
  teams: Awaited<ReturnType<typeof eigeneTeams>>;
}): React.ReactElement {
  return (
    <section className="los-section" aria-labelledby="org-eigene-teams">
      <h2 id="org-eigene-teams">Deine Teams</h2>
      {teams.length === 0 ? (
        <p className="org-leer">Du bist noch in keinem Team.</p>
      ) : (
        <>
          <p className="org-text">
            Du entscheidest je Team, ob Admins und Lehrkräfte deinen Stand namentlich sehen: abgeschlossene Lektionen,
            fällige Wiederholungen und den Tag deiner letzten Aktivität – nie Versuche, Zeiten oder Code. Ohne deine
            Einwilligung zählst du nur in Summen ab drei Personen. Du kannst sie jederzeit zurücknehmen.
          </p>
          <ul className="org-tabelle" aria-label="Deine Teams">
            {teams.map((t) => (
              <li key={t.teamMitgliedId}>
                <span>
                  <strong>{t.team}</strong>
                  {t.archiviert ? ' · archiviert' : ''}
                </span>
                <span className="org-gedaempft">
                  {t.freigabe
                    ? `namentlich sichtbar${t.seit ? ` seit ${datum.format(t.seit)}` : ''}`
                    : 'nur in Summen'}
                </span>
                <FreigabeSchalter kuerzel={kuerzel} teamMitglied={t.teamMitgliedId} team={t.team} freigabe={t.freigabe} />
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/**
 * E7.3 — Hinweis zur Testphase. Ab sieben Tagen vor dem Ende deutlich, nach
 * dem Ende mit dem, was weiter geht und was nicht. Ohne Wertung: Niemand hat
 * etwas falsch gemacht, und nichts ist verloren.
 */
function LageHinweis({
  lage,
  weiter,
}: {
  lage: Vertragslage;
  weiter: { href: string; text: string };
}): React.ReactElement | null {
  if (lage.art === 'testphase' && lage.bald && lage.endetAm && lage.restTage !== null) {
    return (
      <section className="org-lage" role="status" aria-label="Testphase">
        <p className="org-lage-titel">Die Testphase endet {restTageText(lage.restTage)}.</p>
        <p>
          Am {langesDatum.format(lage.endetAm)} endet die kostenlose Testphase. Danach lernen alle weiter, und alle
          Daten bleiben erhalten – neue Einladungen und Beitritte gibt es dann mit einem Abo.
        </p>
        <p>
          <a href={weiter.href}>{weiter.text}</a>
        </p>
      </section>
    );
  }
  if (lage.art === 'testphase-beendet' || lage.art === 'abo-beendet') {
    const titel = lage.art === 'testphase-beendet' ? 'Die Testphase ist beendet.' : 'Das Abo ist beendet.';
    const seit = lage.art === 'testphase-beendet' && lage.endeteAm ? `Seit dem ${langesDatum.format(lage.endeteAm)}` : 'Derzeit';
    return (
      <section className="org-lage org-lage-beendet" role="status" aria-label="Testphase">
        <p className="org-lage-titel">{titel}</p>
        <p>
          {seit} nimmt eure Organisation niemanden mehr auf. Mitglieder lernen weiter; Teams, Lernpläne und das
          Prüfprotokoll bleiben erhalten. Mit einem Abo geht es sofort weiter.
        </p>
        <p>
          <a href={weiter.href}>{weiter.text}</a>
        </p>
      </section>
    );
  }
  return null;
}

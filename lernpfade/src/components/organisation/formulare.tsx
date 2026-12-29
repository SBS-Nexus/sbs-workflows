'use client';

import { useActionState, useId, useState } from 'react';
import {
  aendereRolleAktion,
  archiviereTeamAktion,
  benenneUmAktion,
  entferneAusTeamAktion,
  entferneEintragAktion,
  fuegeEintragHinzuAktion,
  legePlanAnAktion,
  loeschePlanAktion,
  verschiebeEintragAktion,
  fuegeHinzuAktion,
  legeTeamAnAktion,
  setzeFreigabeAktion,
  entferneAktion,
  ladeEinAktion,
  legeAnAktion,
  loeseEinAktion,
  verlasseAktion,
  widerrufeAktion,
  entferneDomainAktion,
  fuegeDomainHinzuAktion,
  pruefeDomainAktion,
  schalteDomainBeitrittAktion,
  treteUeberDomainBeiAktion,
  bestelleAboAktion,
  oeffnePortalAktion,
  fordereAngebotAnAktion,
  zieheAnfrageZurueckAktion,
  type Antwort,
} from '@/app/organisation/aktionen';
import { Button } from '@/components/ui/primitives';
import { EU_LAENDER, LAENDER_AUSWAHL, istEuLand } from '@/domain/abrechnung/steuer';

/**
 * Formulare der Organisationen (E5.1). Jede Aktion meldet Erfolg höflich
 * (`role="status"`) und Fehler sofort (`role="alert"`); während sie läuft,
 * ist der Knopf gesperrt und sagt, was passiert.
 */

const LEER: Antwort = {};

function Rueckmeldung({ antwort }: { antwort: Antwort }): React.ReactElement | null {
  if (antwort.meldung) {
    return (
      <p className="field-error" role="alert">
        {antwort.meldung}
      </p>
    );
  }
  if (antwort.erfolg) {
    return (
      <p className="org-erfolg" role="status">
        {antwort.erfolg}
      </p>
    );
  }
  return null;
}

export function AnlegenFormular(): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(legeAnAktion, LEER);
  const id = useId();
  return (
    <form action={aktion} className="vocab-form vocab-form-inline org-form">
      <div className="vocab-field">
        <label htmlFor={`${id}-name`}>Name der Organisation</label>
        <input
          id={`${id}-name`}
          name="name"
          required
          minLength={2}
          maxLength={80}
          autoComplete="organization"
          aria-invalid={antwort.meldung ? true : undefined}
          aria-describedby={antwort.meldung ? `${id}-fehler` : undefined}
        />
      </div>
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird angelegt …' : 'Organisation anlegen'}
      </Button>
      <div id={`${id}-fehler`}>
        <Rueckmeldung antwort={antwort} />
      </div>
    </form>
  );
}

export function EinladenFormular({
  kuerzel,
  rollen,
  freiePlaetze,
  teams = [],
}: {
  kuerzel: string;
  /** Rollen, mit denen diese Person einladen darf. */
  rollen: ReadonlyArray<{ wert: string; name: string }>;
  freiePlaetze: number;
  /** Offene Teams; wer einlöst, kommt direkt hinein. */
  teams?: ReadonlyArray<{ id: string; name: string }>;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(ladeEinAktion.bind(null, kuerzel), LEER);
  const [kopiert, setKopiert] = useState(false);
  const id = useId();
  return (
    <form action={aktion} className="vocab-form org-form" onSubmit={() => setKopiert(false)}>
      <div className="vocab-form-inline org-felder">
        <div className="vocab-field">
          <label htmlFor={`${id}-rolle`}>Rolle</label>
          <select id={`${id}-rolle`} name="rolle" defaultValue={rollen[rollen.length - 1]?.wert}>
            {rollen.map((r) => (
              <option key={r.wert} value={r.wert}>
                {r.name}
              </option>
            ))}
          </select>
        </div>
        <div className="vocab-field">
          <label htmlFor={`${id}-email`}>E-Mail-Adresse (optional)</label>
          <input id={`${id}-email`} name="email" type="email" autoComplete="off" aria-describedby={`${id}-email-hinweis`} />
        </div>
        {teams.length > 0 ? (
          <div className="vocab-field">
            <label htmlFor={`${id}-team`}>Direkt ins Team (optional)</label>
            <select id={`${id}-team`} name="team" defaultValue="">
              <option value="">Kein Team</option>
              {teams.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>
        ) : null}
        <div className="vocab-field">
          <label htmlFor={`${id}-anzahl`}>Für wie viele Personen?</label>
          <input
            id={`${id}-anzahl`}
            name="maxNutzungen"
            type="number"
            inputMode="numeric"
            min={1}
            max={500}
            defaultValue={Math.max(1, Math.min(freiePlaetze, 10))}
            aria-describedby={`${id}-anzahl-hinweis`}
          />
        </div>
      </div>
      <p id={`${id}-email-hinweis`} className="vocab-hint">
        Mit Adresse gilt der Link genau einmal und nur für dieses Konto. Ohne Adresse kann ihn jede Person
        nutzen, die ihn hat – bis zur gewählten Anzahl.
      </p>
      <p id={`${id}-anzahl-hinweis`} className="vocab-hint">
        Der Link gilt 14 Tage. Lernende belegen je einen Platz; frei sind noch {freiePlaetze}.
      </p>
      <div>
        <Button type="submit" disabled={laeuft}>
          {laeuft ? 'Wird erstellt …' : 'Einladungslink erstellen'}
        </Button>
      </div>
      <Rueckmeldung antwort={antwort} />
      {antwort.link ? (
        <div className="org-link">
          <label htmlFor={`${id}-link`}>Einladungslink</label>
          <div className="org-link-zeile">
            <input id={`${id}-link`} readOnly value={antwort.link} onFocus={(e) => e.currentTarget.select()} />
            <Button
              type="button"
              variant="secondary"
              onClick={() => {
                void navigator.clipboard?.writeText(antwort.link ?? '').then(() => setKopiert(true));
              }}
            >
              {kopiert ? 'Kopiert' : 'Kopieren'}
            </Button>
          </div>
        </div>
      ) : null}
    </form>
  );
}

export function WiderrufenKnopf({ kuerzel, einladung }: { kuerzel: string; einladung: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(widerrufeAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <input type="hidden" name="einladung" value={einladung} />
      <Button type="submit" variant="secondary" size="sm" disabled={laeuft}>
        {laeuft ? 'Wird zurückgezogen …' : 'Zurückziehen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function MitgliedVerwalten({
  kuerzel,
  mitglied,
  name,
  rolle,
}: {
  kuerzel: string;
  mitglied: string;
  name: string;
  rolle: string;
}): React.ReactElement {
  const [rollenAntwort, rollenAktion, rolleLaeuft] = useActionState(aendereRolleAktion.bind(null, kuerzel), LEER);
  const [entfernenAntwort, entfernenAktion, entferntLaeuft] = useActionState(entferneAktion.bind(null, kuerzel), LEER);
  const id = useId();
  return (
    <div className="org-verwalten">
      <form action={rollenAktion} className="org-inline">
        <input type="hidden" name="mitglied" value={mitglied} />
        <label htmlFor={`${id}-rolle`} className="visually-hidden">
          Rolle von {name}
        </label>
        <select id={`${id}-rolle`} name="rolle" defaultValue={rolle}>
          <option value="ADMIN">Admin</option>
          <option value="TEACHER">Lehrkraft</option>
          <option value="LEARNER">Lernend</option>
        </select>
        <Button type="submit" variant="secondary" size="sm" disabled={rolleLaeuft}>
          {rolleLaeuft ? 'Wird gespeichert …' : 'Rolle speichern'}
        </Button>
      </form>
      <form
        action={entfernenAktion}
        className="org-inline"
        onSubmit={(e) => {
          const einladungen = rolle === 'LEARNER' ? '' : ' Offene Einladungen, die sie erstellt hat, gelten dann nicht mehr.';
          if (!window.confirm(`${name} aus der Organisation entfernen? Der Lernstand bleibt bei der Person.${einladungen}`)) {
            e.preventDefault();
          }
        }}
      >
        <input type="hidden" name="mitglied" value={mitglied} />
        <Button type="submit" variant="secondary" size="sm" disabled={entferntLaeuft}>
          {entferntLaeuft ? 'Wird entfernt …' : 'Entfernen'}
        </Button>
      </form>
      <Rueckmeldung antwort={rollenAntwort.meldung || rollenAntwort.erfolg ? rollenAntwort : entfernenAntwort} />
    </div>
  );
}

export function UmbenennenFormular({ kuerzel, name }: { kuerzel: string; name: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(benenneUmAktion.bind(null, kuerzel), LEER);
  const id = useId();
  return (
    <form action={aktion} className="vocab-form vocab-form-inline org-form">
      <div className="vocab-field">
        <label htmlFor={`${id}-name`}>Name der Organisation</label>
        <input id={`${id}-name`} name="name" defaultValue={name} required minLength={2} maxLength={80} />
      </div>
      <Button type="submit" variant="secondary" disabled={laeuft}>
        {laeuft ? 'Wird gespeichert …' : 'Name speichern'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function VerlassenKnopf({
  kuerzel,
  name,
  laedtEin = false,
}: {
  kuerzel: string;
  name: string;
  /** Wer einladen darf, erfährt, dass seine offenen Einladungen mit dem Austritt enden. */
  laedtEin?: boolean;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(verlasseAktion.bind(null, kuerzel), LEER);
  return (
    <form
      action={aktion}
      className="org-inline"
      onSubmit={(e) => {
        const einladungen = laedtEin ? ' Offene Einladungen, die du erstellt hast, gelten dann nicht mehr.' : '';
        if (!window.confirm(`„${name}“ verlassen? Dein Lernstand bleibt bei dir.${einladungen}`)) e.preventDefault();
      }}
    >
      <Button type="submit" variant="secondary" disabled={laeuft}>
        {laeuft ? 'Wird verlassen …' : 'Organisation verlassen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function BeitretenKnopf({ token, organisation }: { token: string; organisation: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(loeseEinAktion.bind(null, token), LEER);
  return (
    <form action={aktion} className="org-form">
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird beigetreten …' : `${organisation} beitreten`}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

// ---------------------------------------------------------------------------
// E5.2 — Teams und Einwilligung
// ---------------------------------------------------------------------------

export function TeamAnlegenFormular({ kuerzel }: { kuerzel: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(legeTeamAnAktion.bind(null, kuerzel), LEER);
  const id = useId();
  return (
    <form action={aktion} className="vocab-form vocab-form-inline org-form">
      <div className="vocab-field">
        <label htmlFor={`${id}-name`}>Name des Teams</label>
        <input id={`${id}-name`} name="name" required minLength={2} maxLength={80} />
      </div>
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird angelegt …' : 'Team anlegen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function TeamAufnehmenFormular({
  kuerzel,
  team,
  kandidaten,
}: {
  kuerzel: string;
  team: string;
  kandidaten: ReadonlyArray<{ mitgliedId: string; name: string; rolle: string }>;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(fuegeHinzuAktion.bind(null, kuerzel), LEER);
  const id = useId();
  return (
    <form action={aktion} className="vocab-form vocab-form-inline org-form">
      <input type="hidden" name="team" value={team} />
      <div className="vocab-field">
        <label htmlFor={`${id}-mitglied`}>Mitglied der Organisation</label>
        <select id={`${id}-mitglied`} name="mitglied" required defaultValue="">
          <option value="" disabled>
            Person wählen
          </option>
          {kandidaten.map((k) => (
            <option key={k.mitgliedId} value={k.mitgliedId}>
              {k.name} · {k.rolle}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird aufgenommen …' : 'Ins Team aufnehmen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function AusTeamNehmenKnopf({
  kuerzel,
  teamMitglied,
  name,
}: {
  kuerzel: string;
  teamMitglied: string;
  name: string;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(entferneAusTeamAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <input type="hidden" name="teamMitglied" value={teamMitglied} />
      <Button type="submit" variant="secondary" size="sm" disabled={laeuft} aria-label={`${name} aus dem Team nehmen`}>
        {laeuft ? 'Wird entfernt …' : 'Aus dem Team nehmen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function TeamArchivierenKnopf({
  kuerzel,
  team,
  archiviert,
}: {
  kuerzel: string;
  team: string;
  archiviert: boolean;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(archiviereTeamAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <input type="hidden" name="team" value={team} />
      <input type="hidden" name="archivieren" value={archiviert ? '0' : '1'} />
      <Button type="submit" variant="secondary" disabled={laeuft}>
        {laeuft ? 'Einen Moment …' : archiviert ? 'Team wieder öffnen' : 'Team archivieren'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

/** Einwilligung der Person selbst: ein Knopf, der sagt, was danach gilt. */
export function FreigabeSchalter({
  kuerzel,
  teamMitglied,
  team,
  freigabe,
}: {
  kuerzel: string;
  teamMitglied: string;
  team: string;
  freigabe: boolean;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(setzeFreigabeAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <input type="hidden" name="teamMitglied" value={teamMitglied} />
      <input type="hidden" name="freigabe" value={freigabe ? '0' : '1'} />
      <Button type="submit" variant={freigabe ? 'secondary' : 'primary'} size="sm" disabled={laeuft}>
        {laeuft
          ? 'Wird gespeichert …'
          : freigabe
            ? `In „${team}“ nur noch in Summen zeigen`
            : `In „${team}“ namentlich zeigen`}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

// ---------------------------------------------------------------------------
// E5.3 — Lernpläne
// ---------------------------------------------------------------------------

export function PlanAnlegenFormular({ kuerzel, team }: { kuerzel: string; team: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(legePlanAnAktion.bind(null, kuerzel), LEER);
  const id = useId();
  return (
    <form action={aktion} className="vocab-form vocab-form-inline org-form">
      <input type="hidden" name="team" value={team} />
      <div className="vocab-field">
        <label htmlFor={`${id}-name`}>Name des Lernplans</label>
        <input id={`${id}-name`} name="name" required minLength={2} maxLength={80} placeholder="etwa: Einstieg Q1" />
      </div>
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird angelegt …' : 'Lernplan anlegen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

/** E5.7: Module je Pfad aus der Team-Quelle; `null`, wenn der Pfad gerade nicht antwortet. */
export type ModulKataloge = Readonly<Record<'python' | 'sql' | 'ai', ReadonlyArray<{ slug: string; titel: string; lektionen: number }> | null>>;

export function EintragFormular({
  kuerzel,
  plan,
  kataloge,
}: {
  kuerzel: string;
  plan: string;
  kataloge: ModulKataloge;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(fuegeEintragHinzuAktion.bind(null, kuerzel), LEER);
  const [alle, setAlle] = useState(false);
  const [pfad, setPfad] = useState<'python' | 'sql' | 'ai'>('python');
  const [modul, setModul] = useState('');
  const id = useId();
  const module = kataloge[pfad];
  const mitModul = modul !== '';
  return (
    <form
      action={aktion}
      className="vocab-form org-form"
      // Nach jeder Aktion setzt React das Formular im Browser zurück; Pfad und
      // Modul springen dort auf die erste Auswahl. Der Zustand muss mit, sonst
      // passen Pfad und Modulliste nicht mehr zusammen (Rundgang 02.12.2026).
      onReset={() => {
        setPfad('python');
        setModul('');
        setAlle(false);
      }}
    >
      <input type="hidden" name="plan" value={plan} />
      <div className="vocab-form-inline org-felder">
        <div className="vocab-field">
          <label htmlFor={`${id}-pfad`}>Pfad</label>
          <select
            id={`${id}-pfad`}
            name="pfad"
            value={pfad}
            onChange={(e) => {
              setPfad(e.currentTarget.value as 'python' | 'sql' | 'ai');
              setModul('');
            }}
          >
            <option value="python">PythonPfad</option>
            <option value="sql">SQLPfad</option>
            <option value="ai">AIPfad</option>
          </select>
        </div>
        <div className="vocab-field">
          <label htmlFor={`${id}-modul`}>Modul (optional)</label>
          <select
            id={`${id}-modul`}
            name="modul"
            value={modul}
            onChange={(e) => setModul(e.currentTarget.value)}
            disabled={!module || module.length === 0}
          >
            <option value="">{module ? 'Ganzer Pfad' : 'Module gerade nicht abrufbar'}</option>
            {(module ?? []).map((m) => (
              <option key={m.slug} value={m.slug}>
                {m.titel} ({m.lektionen === 1 ? '1 Lektion' : `${m.lektionen} Lektionen`})
              </option>
            ))}
          </select>
        </div>
        <div className="vocab-field">
          <label htmlFor={`${id}-ziel`}>Ziel: abgeschlossene Lektionen</label>
          <input
            id={`${id}-ziel`}
            name="ziel"
            type="number"
            inputMode="numeric"
            min={1}
            max={1000}
            defaultValue={5}
            disabled={alle || mitModul}
            required={!alle && !mitModul}
          />
        </div>
        <div className="vocab-field">
          <label htmlFor={`${id}-faellig`}>Fällig bis (optional)</label>
          <input id={`${id}-faellig`} name="faellig" type="date" />
        </div>
      </div>
      {mitModul ? (
        <p className="org-gedaempft">Ziel: alle Lektionen des Moduls.</p>
      ) : (
        <label className="org-check">
          <input type="checkbox" name="alle" checked={alle} onChange={(e) => setAlle(e.currentTarget.checked)} /> Ziel:
          alle Lektionen des Pfads
        </label>
      )}
      <div>
        <Button type="submit" disabled={laeuft}>
          {laeuft ? 'Wird hinzugefügt …' : 'Eintrag hinzufügen'}
        </Button>
      </div>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function EintragSteuerung({
  kuerzel,
  eintrag,
  erster,
  letzter,
  beschreibung,
}: {
  kuerzel: string;
  eintrag: string;
  erster: boolean;
  letzter: boolean;
  beschreibung: string;
}): React.ReactElement {
  const [verschiebeAntwort, verschiebe, verschiebtLaeuft] = useActionState(verschiebeEintragAktion.bind(null, kuerzel), LEER);
  const [entferneAntwort, entferne, entferntLaeuft] = useActionState(entferneEintragAktion.bind(null, kuerzel), LEER);
  return (
    <div className="org-verwalten">
      <form action={verschiebe} className="org-inline">
        <input type="hidden" name="eintrag" value={eintrag} />
        <Button type="submit" name="richtung" value="hoch" variant="secondary" size="sm" disabled={erster || verschiebtLaeuft} aria-label={`${beschreibung} nach oben`}>
          ↑
        </Button>
        <Button type="submit" name="richtung" value="runter" variant="secondary" size="sm" disabled={letzter || verschiebtLaeuft} aria-label={`${beschreibung} nach unten`}>
          ↓
        </Button>
      </form>
      <form action={entferne} className="org-inline">
        <input type="hidden" name="eintrag" value={eintrag} />
        <Button type="submit" variant="secondary" size="sm" disabled={entferntLaeuft} aria-label={`${beschreibung} entfernen`}>
          {entferntLaeuft ? 'Wird entfernt …' : 'Entfernen'}
        </Button>
      </form>
      <Rueckmeldung antwort={verschiebeAntwort.meldung ? verschiebeAntwort : entferneAntwort} />
    </div>
  );
}

export function PlanLoeschenKnopf({ kuerzel, plan, name }: { kuerzel: string; plan: string; name: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(loeschePlanAktion.bind(null, kuerzel), LEER);
  return (
    <form
      action={aktion}
      className="org-inline"
      onSubmit={(e) => {
        if (!window.confirm(`Lernplan „${name}“ löschen? Der Lernstand der Personen bleibt unberührt.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="plan" value={plan} />
      <Button type="submit" variant="secondary" disabled={laeuft}>
        {laeuft ? 'Wird gelöscht …' : 'Lernplan löschen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

/* E5.4 — Beitritt per Domain */

export function DomainHinzufuegenFormular({ kuerzel }: { kuerzel: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(fuegeDomainHinzuAktion.bind(null, kuerzel), LEER);
  const id = useId();
  return (
    <form action={aktion} className="vocab-form vocab-form-inline org-form">
      <div className="vocab-field">
        <label htmlFor={`${id}-domain`}>Domain eurer Firma</label>
        <input
          id={`${id}-domain`}
          name="domain"
          placeholder="firma.de"
          autoComplete="off"
          autoCapitalize="none"
          spellCheck={false}
          inputMode="url"
          required
          maxLength={253}
        />
      </div>
      <Button type="submit" variant="secondary" disabled={laeuft}>
        {laeuft ? 'Wird hinzugefügt …' : 'Domain hinzufügen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

/** Ein Feld des DNS-Eintrags zum Abschreiben oder Kopieren. */
function KopierFeld({ beschriftung, wert }: { beschriftung: string; wert: string }): React.ReactElement {
  const [kopiert, setKopiert] = useState(false);
  const id = useId();
  return (
    <div className="org-link">
      <label htmlFor={id}>{beschriftung}</label>
      <div className="org-link-zeile">
        <input id={id} readOnly value={wert} onFocus={(e) => e.currentTarget.select()} />
        <Button
          type="button"
          variant="secondary"
          size="sm"
          onClick={() => {
            void navigator.clipboard?.writeText(wert).then(() => setKopiert(true));
          }}
        >
          {kopiert ? 'Kopiert' : 'Kopieren'}
        </Button>
      </div>
    </div>
  );
}

/** Anleitung für den TXT-Eintrag einer noch nicht bestätigten Domain. */
export function DnsEintrag({
  kuerzel,
  domain,
  name,
  wert,
}: {
  kuerzel: string;
  domain: { id: string; name: string };
  name: string;
  wert: string;
}): React.ReactElement {
  return (
    <div className="org-dns" aria-label={`DNS-Eintrag für ${domain.name}`} role="group">
      <p className="org-text">
        Lege bei eurem DNS-Anbieter einen Eintrag vom Typ <strong>TXT</strong> an. Manche Anbieter wollen als Name nur{' '}
        <code>_lernpfade-verifizierung</code>, ohne die Domain dahinter.
      </p>
      <KopierFeld beschriftung="Name des TXT-Eintrags" wert={name} />
      <KopierFeld beschriftung="Wert des TXT-Eintrags" wert={wert} />
      <DomainPruefenKnopf kuerzel={kuerzel} domain={domain.id} />
    </div>
  );
}

export function DomainPruefenKnopf({ kuerzel, domain }: { kuerzel: string; domain: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(pruefeDomainAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <input type="hidden" name="domain" value={domain} />
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird im DNS geprüft …' : 'Eintrag prüfen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function DomainBeitrittSchalter({
  kuerzel,
  domain,
  name,
  an,
}: {
  kuerzel: string;
  domain: string;
  name: string;
  an: boolean;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(schalteDomainBeitrittAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <input type="hidden" name="domain" value={domain} />
      <input type="hidden" name="an" value={an ? '0' : '1'} />
      <Button type="submit" variant="secondary" size="sm" disabled={laeuft} aria-label={`Beitritt über ${name} ${an ? 'ausschalten' : 'einschalten'}`}>
        {laeuft ? 'Wird gespeichert …' : an ? 'Beitritt ausschalten' : 'Beitritt einschalten'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function DomainEntfernenKnopf({ kuerzel, domain, name }: { kuerzel: string; domain: string; name: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(entferneDomainAktion.bind(null, kuerzel), LEER);
  return (
    <form
      action={aktion}
      className="org-inline"
      onSubmit={(e) => {
        if (!window.confirm(`${name} entfernen? Wer schon beigetreten ist, bleibt Mitglied.`)) e.preventDefault();
      }}
    >
      <input type="hidden" name="domain" value={domain} />
      <Button type="submit" variant="secondary" size="sm" disabled={laeuft} aria-label={`${name} entfernen`}>
        {laeuft ? 'Wird entfernt …' : 'Entfernen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function DomainBeitretenKnopf({ domain, organisation }: { domain: string; organisation: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(treteUeberDomainBeiAktion.bind(null, domain), LEER);
  return (
    <form action={aktion} className="org-inline">
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird beigetreten …' : `${organisation} beitreten`}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

/* E7.2 — Abo */

/**
 * Nach jeder Aktion setzt React das Formular im Browser zurück: Auswahlfelder
 * springen auf den ersten Eintrag, Häkchen verschwinden, der Zustand bleibt
 * aber stehen. Bei den Bestellformularen soll nach einer Rückfrage alles
 * stehen bleiben (Erfolg führt ohnehin auf eine andere Seite oder Ansicht).
 */
const eingabeBehalten = (e: React.FormEvent<HTMLFormElement>): void => e.preventDefault();

/** Rechnungsdaten für Team-Abo und Angebot, als gesteuerte Felder. */
function RechnungsFelder({ id }: { id: string }): React.ReactElement {
  const [firma, setFirma] = useState('');
  const [strasse, setStrasse] = useState('');
  const [plz, setPlz] = useState('');
  const [ort, setOrt] = useState('');
  const [land, setLand] = useState('DE');
  const [ustId, setUstId] = useState('');
  // E7.4a: In Deutschland ist die USt-IdNr. freiwillig, in anderen EU-Ländern Pflicht (Reverse Charge).
  const inland = land === 'DE';
  const vorsatz = istEuLand(land) ? EU_LAENDER[land].vorsatz : 'DE';
  return (
    <>
      <div className="vocab-field">
        <label htmlFor={`${id}-firma`}>Unternehmen (für die Rechnung)</label>
        <input
          id={`${id}-firma`}
          name="firma"
          autoComplete="organization"
          required
          minLength={2}
          maxLength={120}
          value={firma}
          onChange={(e) => setFirma(e.target.value)}
        />
      </div>
      <div className="vocab-field">
        <label htmlFor={`${id}-strasse`}>Straße und Hausnummer</label>
        <input
          id={`${id}-strasse`}
          name="strasse"
          autoComplete="address-line1"
          required
          minLength={3}
          maxLength={120}
          value={strasse}
          onChange={(e) => setStrasse(e.target.value)}
        />
      </div>
      <div className="vocab-field">
        <label htmlFor={`${id}-plz`}>Postleitzahl</label>
        <input
          id={`${id}-plz`}
          name="plz"
          autoComplete="postal-code"
          required
          maxLength={10}
          value={plz}
          onChange={(e) => setPlz(e.target.value)}
        />
      </div>
      <div className="vocab-field">
        <label htmlFor={`${id}-ort`}>Ort</label>
        <input
          id={`${id}-ort`}
          name="ort"
          autoComplete="address-level2"
          required
          minLength={2}
          maxLength={80}
          value={ort}
          onChange={(e) => setOrt(e.target.value)}
        />
      </div>
      <div className="vocab-field">
        <label htmlFor={`${id}-land`}>Land</label>
        <select id={`${id}-land`} name="land" autoComplete="country" value={land} onChange={(e) => setLand(e.target.value)}>
          {LAENDER_AUSWAHL.map((l) => (
            <option key={l.code} value={l.code}>
              {l.name}
            </option>
          ))}
        </select>
      </div>
      <div className="vocab-field">
        <label htmlFor={`${id}-ust`}>{inland ? 'USt-IdNr. (freiwillig)' : 'USt-IdNr.'}</label>
        <input
          id={`${id}-ust`}
          name="ustId"
          placeholder={`${vorsatz}…`}
          autoCapitalize="characters"
          maxLength={20}
          required={!inland}
          aria-describedby={`${id}-ust-hinweis`}
          value={ustId}
          onChange={(e) => setUstId(e.target.value)}
        />
        <p id={`${id}-ust-hinweis`} className="org-gedaempft">
          {inland
            ? 'Mit Sitz in Deutschland berechnen wir 19 % Umsatzsteuer.'
            : 'Wir prüfen die Nummer bei der EU (VIES). Ist sie gültig, geht die Rechnung ohne Umsatzsteuer (Reverse Charge).'}
        </p>
      </div>
    </>
  );
}

export function AboBestellenFormular({
  kuerzel,
  minPlaetze,
  maxPlaetze,
  preise,
  testmodus,
  agbAdresse,
}: {
  kuerzel: string;
  minPlaetze: number;
  maxPlaetze: number;
  preise: { jaehrlich: string; monatlich: string };
  testmodus: boolean;
  agbAdresse: string | null;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(bestelleAboAktion.bind(null, kuerzel), LEER);
  const id = useId();
  const [zahlweise, setZahlweise] = useState<'jaehrlich' | 'monatlich'>('jaehrlich');
  const [plaetze, setPlaetze] = useState(String(minPlaetze));
  const [alsUnternehmen, setAlsUnternehmen] = useState(false);
  return (
    <form action={aktion} onReset={eingabeBehalten} className="vocab-form org-form" aria-label="Team-Abo bestellen">
      <fieldset className="org-zahlweise">
        <legend>Zahlweise</legend>
        <label>
          <input
            type="radio"
            name="zahlweise"
            value="jaehrlich"
            checked={zahlweise === 'jaehrlich'}
            onChange={() => setZahlweise('jaehrlich')}
          />{' '}
          Jährlich – {preise.jaehrlich} je Lernende und Monat
        </label>
        <label>
          <input
            type="radio"
            name="zahlweise"
            value="monatlich"
            checked={zahlweise === 'monatlich'}
            onChange={() => setZahlweise('monatlich')}
          />{' '}
          Monatlich – {preise.monatlich} je Lernende und Monat
        </label>
      </fieldset>
      <div className="org-felder">
        <div className="vocab-field">
          <label htmlFor={`${id}-plaetze`}>Plätze für Lernende</label>
          <input
            id={`${id}-plaetze`}
            name="plaetze"
            type="number"
            inputMode="numeric"
            min={minPlaetze}
            max={maxPlaetze}
            value={plaetze}
            onChange={(e) => setPlaetze(e.target.value)}
            required
          />
        </div>
        <RechnungsFelder id={id} />
      </div>
      <label className="org-bestaetigung">
        <input
          type="checkbox"
          name="alsUnternehmen"
          required
          checked={alsUnternehmen}
          onChange={(e) => setAlsUnternehmen(e.target.checked)}
        />{' '}
        Wir bestellen als Unternehmen oder Organisation, nicht als Verbraucher.
        {testmodus ? ' (Testmodus: Es fließt kein Geld.)' : ''}
      </label>
      {agbAdresse ? (
        <p className="org-gedaempft">
          Es gelten unsere{' '}
          <a href={agbAdresse} target="_blank" rel="noopener">
            AGB für Unternehmen
          </a>
          .
        </p>
      ) : null}
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird vorbereitet …' : 'Weiter zur Zahlung'}
      </Button>
      <p className="org-gedaempft">
        Preise netto: mit Sitz in Deutschland zuzüglich 19 % Umsatzsteuer, für Unternehmen in anderen EU-Ländern mit gültiger
        USt-IdNr. ohne Umsatzsteuer (Reverse Charge). Bezahlt wird sicher bei Stripe per Karte oder SEPA-Lastschrift.
      </p>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function AboVerwaltenKnopf({ kuerzel }: { kuerzel: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(oeffnePortalAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <Button type="submit" variant="secondary" disabled={laeuft}>
        {laeuft ? 'Wird geöffnet …' : 'Abo verwalten'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

/* E7.5a — Angebot für Unternehmen */

export function AngebotAnfordernFormular({
  kuerzel,
  minPlaetze,
  maxPlaetze,
  abPreis,
  testmodus,
  agbAdresse,
}: {
  kuerzel: string;
  minPlaetze: number;
  maxPlaetze: number;
  abPreis: string;
  testmodus: boolean;
  agbAdresse: string | null;
}): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(fordereAngebotAnAktion.bind(null, kuerzel), LEER);
  const id = useId();
  const [plaetze, setPlaetze] = useState(String(minPlaetze));
  const [bestellnummer, setBestellnummer] = useState('');
  const [nachricht, setNachricht] = useState('');
  const [alsUnternehmen, setAlsUnternehmen] = useState(false);
  return (
    <form action={aktion} onReset={eingabeBehalten} className="vocab-form org-form" aria-label="Angebot anfordern">
      <div className="org-felder">
        <div className="vocab-field">
          <label htmlFor={`${id}-plaetze`}>Plätze für Lernende</label>
          <input
            id={`${id}-plaetze`}
            name="plaetze"
            type="number"
            inputMode="numeric"
            min={minPlaetze}
            max={maxPlaetze}
            value={plaetze}
            onChange={(e) => setPlaetze(e.target.value)}
            required
          />
        </div>
        <RechnungsFelder id={id} />
        <div className="vocab-field">
          <label htmlFor={`${id}-bestellnummer`}>Bestellnummer (freiwillig)</label>
          <input
            id={`${id}-bestellnummer`}
            name="bestellnummer"
            maxLength={40}
            aria-describedby={`${id}-bestellnummer-hinweis`}
            value={bestellnummer}
            onChange={(e) => setBestellnummer(e.target.value)}
          />
          <p id={`${id}-bestellnummer-hinweis`} className="org-gedaempft">
            Steht auf jeder Rechnung, wenn euer Einkauf sie braucht.
          </p>
        </div>
      </div>
      <div className="vocab-field">
        <label htmlFor={`${id}-nachricht`}>Nachricht (freiwillig)</label>
        <textarea
          id={`${id}-nachricht`}
          name="nachricht"
          rows={3}
          maxLength={1000}
          value={nachricht}
          onChange={(e) => setNachricht(e.target.value)}
        />
      </div>
      <label className="org-bestaetigung">
        <input
          type="checkbox"
          name="alsUnternehmen"
          required
          checked={alsUnternehmen}
          onChange={(e) => setAlsUnternehmen(e.target.checked)}
        />{' '}
        Wir fragen als Unternehmen oder Organisation an, nicht als Verbraucher.
        {testmodus ? ' (Testmodus: Es fließt kein Geld.)' : ''}
      </label>
      {agbAdresse ? (
        <p className="org-gedaempft">
          Für das Angebot gelten unsere{' '}
          <a href={agbAdresse} target="_blank" rel="noopener">
            AGB für Unternehmen
          </a>
          .
        </p>
      ) : null}
      <Button type="submit" disabled={laeuft}>
        {laeuft ? 'Wird gesendet …' : 'Angebot anfordern'}
      </Button>
      <p className="org-gedaempft">
        Jahresvertrag ab {abPreis} je Lernende und Monat (netto), Zahlung per Rechnung mit 30 Tagen Zahlungsziel. Die Anfrage
        ist unverbindlich: Das Angebot kommt per E-Mail, ein Vertrag entsteht erst, wenn ihr es annehmt.
      </p>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

export function AnfrageZurueckziehenKnopf({ kuerzel }: { kuerzel: string }): React.ReactElement {
  const [antwort, aktion, laeuft] = useActionState(zieheAnfrageZurueckAktion.bind(null, kuerzel), LEER);
  return (
    <form action={aktion} className="org-inline">
      <Button type="submit" variant="secondary" size="sm" disabled={laeuft}>
        {laeuft ? 'Wird zurückgezogen …' : 'Anfrage zurückziehen'}
      </Button>
      <Rueckmeldung antwort={antwort} />
    </form>
  );
}

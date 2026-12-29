import {
  EintragFormular,
  EintragSteuerung,
  PlanAnlegenFormular,
  PlanLoeschenKnopf,
  type ModulKataloge,
} from '@/components/organisation/formulare';
import { eintragsStatus, eintragsZielText, PFAD_NAME, PFADE, standFuerEintrag, STATUS_TEXT, type Pfad } from '@/domain/lernplan/regeln';
import type { Plan, PlanEintrag } from '@/server/organisation/lernplan';
import type { TeamStand } from '@/server/organisation/teamstand';
import type { TeamQuelle } from '@/domain/team/contract';

/**
 * E5.3 — Lernplan auf der Teamseite: bearbeiten und sehen, wie weit das Team
 * ist. Summen nur, wo die Team-Quelle sie liefert (ab drei Personen);
 * namentlich nur Personen mit Einwilligung.
 */

const zahl = new Intl.NumberFormat('de-DE', { maximumFractionDigits: 1 });
const tag = new Intl.DateTimeFormat('de-DE', { dateStyle: 'medium', timeZone: 'UTC' });

export function faelligText(faellig: string | null): string {
  return faellig ? `fällig ${tag.format(new Date(`${faellig}T00:00:00Z`))}` : 'ohne Fälligkeit';
}

/** E5.7: Module je Pfad aus dem Teamstand – für die Auswahl im Formular. */
export function katalogeAus(stand: TeamStand | null): ModulKataloge {
  const je = (pfad: Pfad) => {
    const q = stand?.quellen[pfad];
    return q?.status === 'ok' ? (q.quelle.katalog ?? null) : null;
  };
  return Object.fromEntries(PFADE.map((p) => [p, je(p)])) as unknown as ModulKataloge;
}

function teamText(eintrag: PlanEintrag, quelle: TeamQuelle, modulLektionen: number | null): string {
  const summen = quelle.summen;
  if (!summen) return 'Team: Summen erscheinen ab drei Personen, die den Pfad nutzen.';
  if (eintrag.modul) {
    const s = summen.module?.find((m) => m.slug === eintrag.modul!.slug);
    if (!s || modulLektionen === null) return 'Team: Stand je Modul gerade nicht verfügbar.';
    return `Team: Ø ${zahl.format(s.abgeschlossen / summen.personen)} von ${modulLektionen} Lektionen im Modul (${summen.personen} Personen)`;
  }
  return `Team: Ø ${zahl.format(summen.lektionen.abgeschlossen / summen.personen)} von ${
    eintrag.ziel ?? summen.lektionen.jePerson
  } Lektionen (${summen.personen} Personen)`;
}

function Erfuellung({ eintrag, stand, heute }: { eintrag: PlanEintrag; stand: TeamStand | null; heute: string }): React.ReactElement | null {
  if (!stand) return null;
  const q = stand.quellen[eintrag.pfad as Pfad];
  if (q.status !== 'ok') {
    return <p className="org-gedaempft">Stand aus {PFAD_NAME[eintrag.pfad]} gerade nicht verfügbar.</p>;
  }
  const katalog = q.quelle.katalog;
  if (eintrag.modul && !katalog) {
    // Quelle in Version 1: kein Stand je Modul – lieber das sagen als „noch nicht begonnen“ zeigen.
    return <p className="org-gedaempft">Stand je Modul aus {PFAD_NAME[eintrag.pfad]} gerade nicht verfügbar.</p>;
  }
  const modul = eintrag.modul ? (katalog?.find((m) => m.slug === eintrag.modul!.slug) ?? null) : null;
  if (eintrag.modul && !modul) {
    return (
      <p className="org-gedaempft">
        Das Modul „{eintrag.modul.titel}“ gibt es in {PFAD_NAME[eintrag.pfad]} nicht mehr; der Stand lässt sich nicht
        bestimmen.
      </p>
    );
  }
  const lektionenJeModul = new Map((katalog ?? []).map((m) => [m.slug, m.lektionen]));
  const benannt = stand.personen.filter((p) => p.freigabe);
  return (
    <div className="org-erfuellung">
      <p className="org-gedaempft">{teamText(eintrag, q.quelle, modul?.lektionen ?? null)}</p>
      {benannt.length > 0 ? (
        <ul className="org-person-pfade" aria-label={`Namentlich: ${PFAD_NAME[eintrag.pfad]}`}>
          {benannt.map((p) => {
            const b = q.quelle.benannt.find((x) => x.sub === p.sub);
            const s = standFuerEintrag(
              eintrag,
              b
                ? {
                    lektionen: { abgeschlossen: b.lektionen.completed, gesamt: b.lektionen.total },
                    module: b.module?.map((m) => ({
                      slug: m.slug,
                      abgeschlossen: m.completed,
                      gesamt: lektionenJeModul.get(m.slug) ?? 0,
                    })),
                  }
                : null,
            );
            const status = eintragsStatus(eintrag, s, heute);
            return (
              <li key={p.sub}>
                {p.name}: <span className={`org-status org-status-${status}`}>{STATUS_TEXT[status]}</span>
                {s ? ` · ${s.abgeschlossen} von ${eintrag.ziel ?? s.gesamt}` : ''}
              </li>
            );
          })}
        </ul>
      ) : null}
    </div>
  );
}

export function LernplanTeam({
  kuerzel,
  teamId,
  plan,
  stand,
  kataloge,
  heute,
  archiviert,
}: {
  kuerzel: string;
  teamId: string;
  plan: Plan | null;
  stand: TeamStand | null;
  kataloge: ModulKataloge;
  heute: string;
  archiviert: boolean;
}): React.ReactElement {
  if (!plan) {
    return archiviert ? (
      <p className="org-leer">Dieses Team ist archiviert und hat keinen Lernplan.</p>
    ) : (
      <>
        <p className="org-text">
          Ein Lernplan gibt dem Team Pfade, Reihenfolge und Ziele vor – etwa „PythonPfad, 10 Lektionen, bis 31. März“
          oder „AIPfad, Modul KI verantwortungsvoll einsetzen, bis 31. Januar“.
          Jede Person sieht ihn unter „Dein Lernplan“ mit ihrem eigenen Stand.
        </p>
        <PlanAnlegenFormular kuerzel={kuerzel} team={teamId} />
      </>
    );
  }
  return (
    <>
      <h3 className="org-unterkopf">{plan.name}</h3>
      {plan.eintraege.length === 0 ? (
        <p className="org-leer">Noch keine Einträge. Füge den ersten Pfad mit Ziel hinzu.</p>
      ) : (
        <ol className="org-tabelle org-plan" aria-label="Einträge des Lernplans">
          {plan.eintraege.map((e, i) => {
            const beschreibung = `${PFAD_NAME[e.pfad]} (${eintragsZielText(e)})`;
            return (
              <li key={e.id}>
                <span>
                  <strong>
                    {i + 1}. {PFAD_NAME[e.pfad]}
                  </strong>{' '}
                  · {eintragsZielText(e)} · {faelligText(e.faellig)}
                </span>
                <EintragSteuerung
                  kuerzel={kuerzel}
                  eintrag={e.id}
                  erster={i === 0}
                  letzter={i === plan.eintraege.length - 1}
                  beschreibung={beschreibung}
                />
                <Erfuellung eintrag={e} stand={stand} heute={heute} />
              </li>
            );
          })}
        </ol>
      )}
      {!archiviert ? <EintragFormular kuerzel={kuerzel} plan={plan.id} kataloge={kataloge} /> : null}
      {/* Kein <p>: Der Knopf ist ein <form>, und der Browser schließt einen Absatz
          vor einem Formular. Dann passt das HTML nicht mehr zu React (Fehler #418). */}
      <div className="org-aktionen">
        <PlanLoeschenKnopf kuerzel={kuerzel} plan={plan.id} name={plan.name} />
      </div>
    </>
  );
}

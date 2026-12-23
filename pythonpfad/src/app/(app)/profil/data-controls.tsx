'use client';

import { useActionState, useState } from 'react';
import { useFormStatus } from 'react-dom';
import {
  deleteAccountAction,
  exportAccountDataAction,
  type SettingsState,
} from '@/server/actions/account-actions';
import { Button, Callout, Card, Field, inputClass } from '@/components/ui/primitives';
import { buttonAttributes } from '@/lib/learning-components';

const initialState: SettingsState = { ok: false };

function DeleteButton(): React.ReactElement {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" variant="danger" disabled={pending}>
      {pending ? 'Konto wird gelöscht …' : 'Konto endgültig löschen'}
    </Button>
  );
}

/**
 * Daten herunterladen und Konto löschen.
 *
 * Löschen kostet neben dem getippten Wort das Passwort. Mit dem gemeinsamen
 * Konto (`zentral`) tritt an dessen Stelle eine frische Anmeldung beim
 * Lernpfade-Konto, höchstens zehn Minuten alt (`zentral.bestaetigt`). So
 * reicht eine offene Sitzung an einem fremden Gerät nicht zum Löschen.
 */
export function DataControls({
  zentral,
}: {
  zentral: { bestaetigt: boolean } | null;
}): React.ReactElement {
  const [state, formAction] = useActionState(deleteAccountAction, initialState);
  const bestaetigenKnopf = buttonAttributes('danger-secondary');
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);

  const handleExport = async (): Promise<void> => {
    setExporting(true);
    setExportError(null);
    try {
      const result = await exportAccountDataAction();
      if (!result.ok) {
        setExportError(result.error);
        return;
      }
      // Der Download entsteht vollständig im Browser – die Datei wird nirgends
      // zwischengespeichert.
      const blob = new Blob([result.data], { type: 'application/json;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = result.filename;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <Card>
        <h3 className="font-semibold">Daten herunterladen</h3>
        <p className="mt-1 text-[0.95rem] text-[var(--text-muted)]">
          Du bekommst eine JSON-Datei mit deinem Profil, allen Abgaben samt eingereichtem Code,
          deinem Kompetenzstand, deinen Projekten und deinem Wiederholungsplan.
        </p>
        <div className="mt-3">
          <Button
            type="button"
            variant="secondary"
            onClick={() => void handleExport()}
            disabled={exporting}
          >
            {exporting ? 'Wird zusammengestellt …' : 'Daten als JSON herunterladen'}
          </Button>
        </div>
        {exportError ? (
          <div className="mt-3">
            <Callout tone="alert" live>
              {exportError}
            </Callout>
          </div>
        ) : null}
      </Card>

      <Card emphasis="danger" id="loeschen">
        <h3 className="font-semibold">Konto löschen</h3>
        <p className="mt-1 text-[0.95rem] text-[var(--text-muted)]">
          Damit werden dein Konto und sämtliche Lerndaten sofort und vollständig entfernt. Das lässt
          sich nicht rückgängig machen. Lade dir vorher deine Daten herunter, wenn du sie behalten
          möchtest.
        </p>

        {state.error ? (
          <div className="mt-3">
            <Callout tone="alert" live>
              {state.error}
            </Callout>
          </div>
        ) : null}

        {zentral && !zentral.bestaetigt ? (
          <div className="mt-3 space-y-3">
            <p className="text-sm text-[var(--text-muted)]">
              Zum Schutz vor einem Fehlgriff an einem fremden oder unbeaufsichtigten Gerät meldest
              du dich vorher einmal neu bei deinem Lernpfade-Konto an. Danach hast du zehn Minuten
              Zeit.
            </p>
            {/* Absichtlich <a>: Das Ziel leitet zu einem anderen Host weiter. */}
            <a
              href="/auth/anmelden?bestaetigen=1&ziel=%2Fprofil%23loeschen"
              className={bestaetigenKnopf.className}
              data-lp-variant={bestaetigenKnopf['data-lp-variant']}
              data-lp-size={bestaetigenKnopf['data-lp-size']}
            >
              Mit Lernpfade-Konto bestätigen
            </a>
          </div>
        ) : !confirmOpen ? (
          <div className="mt-3">
            <Button type="button" variant="danger-secondary" onClick={() => setConfirmOpen(true)}>
              Löschung vorbereiten
            </Button>
          </div>
        ) : (
          <form action={formAction} className="mt-4 space-y-3">
            {zentral ? null : (
              <Field label="Dein Passwort" htmlFor="loesch-passwort">
                <input
                  id="loesch-passwort"
                  name="passwort"
                  type="password"
                  required
                  autoComplete="current-password"
                  className={inputClass}
                />
              </Field>
            )}
            <Field
              label="Bestätigung"
              htmlFor="confirmation"
              hint="Tippe LÖSCHEN in Großbuchstaben, um die Löschung zu bestätigen."
            >
              <input
                id="confirmation"
                name="confirmation"
                type="text"
                required
                autoComplete="off"
                className={inputClass}
              />
            </Field>
            <div className="flex flex-wrap gap-2">
              <DeleteButton />
              <Button type="button" variant="secondary" onClick={() => setConfirmOpen(false)}>
                Abbrechen
              </Button>
            </div>
          </form>
        )}
      </Card>
    </div>
  );
}

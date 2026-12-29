'use client';

import { useActionState, useState } from 'react';
import { loescheKontoAction, type LoeschState } from '@/server/actions/konto-actions';
import { Button, Callout, Field, inputClass } from '@/components/ui/primitives';
import { buttonAttributes } from '@/lib/learning-components';

/**
 * Formular zum Löschen des Kontos. Es klappt erst auf Wunsch auf und verlangt
 * das getippte Wort und eine erneute Anmeldung: mit dem gemeinsamen Konto
 * vorab dort (`zentral.bestaetigt`), sonst über das Passwort.
 */
export function KontoLoeschen({
  zentral,
}: {
  zentral: { bestaetigt: boolean } | null;
}): React.ReactElement {
  const [offen, setOffen] = useState(false);
  const [zustand, aktion, laeuft] = useActionState<LoeschState, FormData>(loescheKontoAction, {});

  if (zentral && !zentral.bestaetigt) {
    const knopf = buttonAttributes('danger-secondary');
    return (
      <div className="space-y-4">
        <p>
          Melde dich zur Bestätigung noch einmal mit deinem Lernpfade-Konto an. Danach hast du zehn
          Minuten Zeit.
        </p>
        {/* Absichtlich <a>: Das Ziel leitet zu einem anderen Host weiter. */}
        <a
          href="/auth/anmelden?bestaetigen=1&ziel=%2Fprofil%23loeschen"
          className={knopf.className}
          data-lp-variant={knopf['data-lp-variant']}
          data-lp-size={knopf['data-lp-size']}
        >
          Mit Lernpfade-Konto bestätigen
        </a>
      </div>
    );
  }

  if (!offen) {
    return (
      <Button type="button" variant="danger-secondary" onClick={() => setOffen(true)}>
        Konto löschen
      </Button>
    );
  }

  return (
    <form action={aktion} className="space-y-4">
      {zentral ? null : (
        <Field label="Dein Passwort" htmlFor="loesch-passwort">
          <input
            id="loesch-passwort"
            name="passwort"
            type="password"
            autoComplete="current-password"
            required
            className={inputClass}
          />
        </Field>
      )}
      <Field label="Tippe zur Bestätigung: löschen" htmlFor="loesch-bestaetigung">
        <input
          id="loesch-bestaetigung"
          name="bestaetigung"
          type="text"
          autoComplete="off"
          required
          className={inputClass}
        />
      </Field>
      <div className="flex flex-wrap gap-3">
        <Button type="submit" variant="danger" disabled={laeuft}>
          {laeuft ? 'Wird gelöscht …' : 'Konto endgültig löschen'}
        </Button>
        <Button type="button" variant="secondary" onClick={() => setOffen(false)}>
          Abbrechen
        </Button>
      </div>
      {zustand.meldung ? (
        <Callout tone="alert" live>
          {zustand.meldung}
        </Callout>
      ) : null}
    </form>
  );
}

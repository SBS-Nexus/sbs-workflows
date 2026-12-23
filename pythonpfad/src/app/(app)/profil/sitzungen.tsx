import { ueberallAbmeldenAction } from '@/server/actions/auth-actions';
import type { AktiveSitzung } from '@/server/auth/session';
import { beschreibeGeraet } from '@/lib/geraet';
import { Button } from '@/components/ui/primitives';

const ZEIT = new Intl.DateTimeFormat('de-DE', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Berlin',
});

/**
 * Wo die Person in PythonPfad angemeldet ist. Wer darin ein Gerät nicht
 * kennt, meldet überall ab; das beendet jede Sitzung, auch diese.
 */
export function Sitzungen({
  sitzungen,
  ruhetage,
}: {
  sitzungen: AktiveSitzung[];
  ruhetage: number;
}): React.ReactElement {
  return (
    <div className="space-y-4">
      <ul className="divide-y divide-[var(--border)]" aria-label="Angemeldete Geräte">
        {sitzungen.map((sitzung) => (
          <li key={sitzung.id} className="flex flex-wrap items-baseline justify-between gap-2 py-3">
            <span className="font-medium">
              {beschreibeGeraet(sitzung.userAgent)}
              {sitzung.aktuell ? (
                <span className="ml-2 text-sm font-normal text-[var(--text-muted)]">
                  (dieses Gerät)
                </span>
              ) : null}
            </span>
            <span className="text-sm text-[var(--text-muted)]">
              zuletzt aktiv {ZEIT.format(sitzung.zuletztAktiv)}
            </span>
          </li>
        ))}
      </ul>
      <p className="text-sm text-[var(--text-muted)]">
        Nach {ruhetage} Tagen ohne Nutzung endet eine Anmeldung von selbst. „Überall abmelden“
        beendet sofort alle, auch auf diesem Gerät.
      </p>
      <form action={ueberallAbmeldenAction}>
        <Button type="submit" variant="secondary">
          Überall abmelden
        </Button>
      </form>
    </div>
  );
}

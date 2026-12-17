'use client';

import { useState } from 'react';
import { datenauskunftAction } from '@/server/actions/konto-actions';
import { Button, Callout } from '@/components/ui/primitives';

/** Lädt die Datenauskunft. Die Datei entsteht im Browser und liegt nirgends zwischen. */
export function DatenHerunterladen(): React.ReactElement {
  const [laeuft, setLaeuft] = useState(false);
  const [meldung, setMeldung] = useState<string | null>(null);

  const herunterladen = async (): Promise<void> => {
    setLaeuft(true);
    setMeldung(null);
    try {
      const ergebnis = await datenauskunftAction();
      if (!ergebnis.ok) {
        setMeldung(ergebnis.meldung);
        return;
      }
      const adresse = URL.createObjectURL(
        new Blob([ergebnis.inhalt], { type: 'application/json;charset=utf-8' }),
      );
      const link = document.createElement('a');
      link.href = adresse;
      link.download = ergebnis.dateiname;
      document.body.append(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(adresse);
    } catch {
      setMeldung('Die Datei konnte nicht erstellt werden. Bitte versuche es noch einmal.');
    } finally {
      setLaeuft(false);
    }
  };

  return (
    <div className="space-y-4">
      <Button
        type="button"
        variant="secondary"
        onClick={() => void herunterladen()}
        disabled={laeuft}
      >
        {laeuft ? 'Wird zusammengestellt …' : 'Daten herunterladen'}
      </Button>
      {meldung ? (
        <Callout tone="alert" live>
          {meldung}
        </Callout>
      ) : null}
    </div>
  );
}

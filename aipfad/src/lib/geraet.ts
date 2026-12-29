/**
 * Eine lesbare Beschreibung des Geräts aus der Browserkennung, etwa
 * „Firefox auf macOS“. Nur für die Sitzungsübersicht im Profil: Sie soll
 * helfen, ein fremdes Gerät zu erkennen, nicht Geräte sicher bestimmen.
 * Die Kennung kann jeder Browser frei setzen.
 *
 * Reihenfolge zählt: Edge und Opera nennen auch „Chrome“, Chrome nennt auch
 * „Safari“, iOS nennt auch „Mac OS X“.
 */

const BROWSER: ReadonlyArray<readonly [RegExp, string]> = [
  [/Edg(?:e|A|iOS)?\//, 'Edge'],
  [/OPR\/|Opera/, 'Opera'],
  [/Firefox\/|FxiOS\//, 'Firefox'],
  [/Chrome\/|CriOS\//, 'Chrome'],
  [/Safari\//, 'Safari'],
];

const SYSTEM: ReadonlyArray<readonly [RegExp, string]> = [
  [/iPhone|iPad|iPod/, 'iOS'],
  [/Android/, 'Android'],
  [/Windows/, 'Windows'],
  [/Mac OS X|Macintosh/, 'macOS'],
  [/CrOS/, 'ChromeOS'],
  [/Linux/, 'Linux'],
];

function erstesPassendes(
  kennung: string,
  liste: ReadonlyArray<readonly [RegExp, string]>,
): string | null {
  for (const [muster, name] of liste) if (muster.test(kennung)) return name;
  return null;
}

export function beschreibeGeraet(userAgent: string | null | undefined): string {
  if (!userAgent) return 'Unbekanntes Gerät';
  const browser = erstesPassendes(userAgent, BROWSER);
  const system = erstesPassendes(userAgent, SYSTEM);
  if (browser && system) return `${browser} auf ${system}`;
  return browser ?? system ?? 'Unbekanntes Gerät';
}

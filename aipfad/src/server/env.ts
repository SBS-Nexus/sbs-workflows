import 'server-only';
import { z } from 'zod';
import { isAllowedHubOriginSetting } from '@/server/platform/review-source-http';
import { parseRetentionConfirmations } from '@/server/retention/limit';
import {
  pruefeZentraleAnmeldung,
  zentraleAnmeldungFelder,
} from '@/server/auth/zentral-konfiguration';

/**
 * Zentrale, validierte Konfiguration. Fehlt eine notwendige Variable oder ist
 * sie unplausibel, wirft `getEnv()` mit einer verständlichen Meldung – statt
 * später mit einem schwer zuzuordnenden Laufzeitfehler.
 *
 * `src/instrumentation.ts` ruft `getEnv()` beim Start jeder Node.js-
 * Serverinstanz auf. Ungültige oder fehlende Pflichtvariablen verhindern
 * damit, dass der Prozess Anfragen entgegennimmt.
 *
 * Diese Datei ist mit `server-only` markiert und kann dadurch nicht
 * versehentlich in ein Client-Bundle geraten. Secrets bleiben auf dem Server.
 *
 * Anders als PythonPfad enthält diese Ausbaustufe keine KI-Anbieter-Variablen:
 * Es findet kein Live-Aufruf an einen externen Dienst statt (siehe
 * docs/CONTENT-POLICY.md). Ein AI-Gateway ist als nächster Ausbauschritt in
 * docs/LEHRPLAN.md vorgesehen.
 */

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string({ error: 'DATABASE_URL fehlt.' }).min(1, 'DATABASE_URL fehlt.'),
  APP_URL: z.url().default('http://localhost:3000'),
  DEPLOYMENT_ID: z
    .string({
      error: 'DEPLOYMENT_ID fehlt. Nutze eine unveränderliche Build- oder Commit-Kennung.',
    })
    .trim()
    .min(1, 'DEPLOYMENT_ID fehlt. Nutze eine unveränderliche Build- oder Commit-Kennung.')
    .max(200, 'DEPLOYMENT_ID darf höchstens 200 Zeichen lang sein.'),
  ATTEMPT_RETENTION_DAYS: z.coerce.number().int().min(0).max(3650).default(365),
  /**
   * Aufbewahrungsfrist für Auditzeilen (E07/ENT-B06).
   *
   * Anders als `ATTEMPT_RETENTION_DAYS` ist diese Frist PFLICHT, ohne
   * Vorgabewert und strikt größer als 0. Der Grund liegt in der Datenart:
   * Für `AuditEvent` ist die altersbasierte Aufbewahrung der EINZIGE
   * Löschweg — es gibt keinen fachlichen Pfad, der eine Zeile entfernt.
   * Ein stiller Vorgabewert oder eine 0 (im Rahmen: „abgeschaltet") hieße
   * deshalb: Auditzeilen bleiben für immer. Das wäre eine
   * Aufbewahrungsentscheidung, die niemand getroffen hat.
   *
   * Hier steht ausdrücklich KEINE gesetzliche Frist. Welche Dauer richtig
   * ist, entscheidet die Bereitstellung; `.env.example` zeigt nur einen
   * technischen Beispielwert.
   */
  AUDIT_RETENTION_DAYS: z.coerce
    .number({
      // Gilt für „fehlt" UND für „steht da, ist aber keine Zahl": `z.coerce`
      // macht aus beidem `NaN`. Deshalb nennt die Meldung beide Fälle — eine
      // Meldung „fehlt" wäre für `AUDIT_RETENTION_DAYS=abc` schlicht falsch
      // und schickte den Betrieb an die falsche Stelle.
      error: 'AUDIT_RETENTION_DAYS fehlt oder ist keine Zahl. Vorlage: .env.example',
    })
    .int('AUDIT_RETENTION_DAYS muss eine ganze Zahl sein.')
    .min(1, 'AUDIT_RETENTION_DAYS muss größer als 0 sein; 0 wäre "nie löschen".')
    .max(3650, 'AUDIT_RETENTION_DAYS darf höchstens 3650 betragen.'),
  /**
   * Geheimnis für den geplanten Aufbewahrungslauf (E04A).
   *
   * Bewusst PFLICHT und ohne Vorgabewert: Die Anwendung hat seit E04A einen
   * Zeitplan, der eine Route mit Löschwirkung aufruft. Startete sie ohne
   * Geheimnis, wäre entweder die Route offen oder der Zeitplan dauerhaft
   * wirkungslos — beides still. E02 hat dafür die Richtung vorgegeben: Was
   * der Betrieb braucht, wird beim Start geprüft, nicht beim ersten Aufruf.
   *
   * Mindestens 16 Zeichen. Die Grenze stammt aus der Vercel-Empfehlung und
   * gilt für den Railway-Cron unverändert.
   */
  CRON_SECRET: z
    .string({ error: 'CRON_SECRET fehlt. Vorlage: .env.example' })
    .min(16, 'CRON_SECRET muss mindestens 16 Zeichen lang sein.'),
  /**
   * Trockenlauf oder Ernstfall für die Aufbewahrung (E04A).
   *
   * Vorgabe ist `dry-run`. Eine Bereitstellung, die versehentlich nichts
   * setzt, zählt dann nur — sie löscht nicht. Für eine unwiderrufliche
   * Operation ist das die einzig vertretbare Vorgabe; `execute` muss jemand
   * ausdrücklich wählen.
   */
  RETENTION_MODE: z.enum(['dry-run', 'execute']).default('dry-run'),
  /**
   * Bestätigung für eine große Löschmenge (Sicherheitsbremse, E6.5).
   *
   * Leer (Vorgabe) heißt: Ein Ernstlauf, der mehr als ein Zehntel einer
   * Datenart löschen würde, hält an. `REGEL:TAGE:HÖCHSTZAHL` gibt genau diese
   * Menge bei genau dieser Frist frei, mehrere durch Komma. Nach dem Lauf
   * wieder leeren. Siehe docs/DEPLOYMENT.md.
   */
  RETENTION_CONFIRM: z
    .string()
    .trim()
    .default('')
    .refine((wert) => parseRetentionConfirmations(wert) !== null, {
      message:
        'RETENTION_CONFIRM muss leer sein oder REGEL:TAGE:HÖCHSTZAHL enthalten, z. B. ATTEMPT_RETENTION:365:1200.',
    }),
  /**
   * Origin des Lernpfade-Hubs, der die schreibgeschützte Wiederholungsquelle
   * (LP-05B, `/api/platform/review-source`) aus dem Browser lesen darf.
   *
   * Leer (Vorgabe) heißt: keine CORS-Freigabe, der Hub kann nichts lesen.
   * Genau EINE Origin, ohne Pfad und ohne Platzhalter; `http` nur für
   * `localhost`. Ein ungültiger Wert verhindert den Start, statt still eine
   * falsche Herkunft freizugeben. Siehe docs/SECURITY.md.
   */
  PLATFORM_HUB_ORIGIN: z.string().trim().default('').refine(isAllowedHubOriginSetting, {
    message:
      'PLATFORM_HUB_ORIGIN muss eine einzelne Origin sein (https://host[:port], ohne Pfad) oder leer bleiben.',
  }),
  /**
   * Kontolöschung im Profil (E04C). Vorgabe `aus`: Gelöschtes lässt sich nur
   * aus einer Sicherung zurückholen. Erst einschalten, wenn Sicherungen laufen
   * und eine Wiederherstellung erprobt ist. Siehe docs/DEPLOYMENT.md.
   */
  FEATURE_KONTO_LOESCHEN: z.enum(['aus', 'an']).default('aus'),
  /** Anmeldung über das gemeinsame Konto (E4.2, Vertrag docs/learning-auth/). */
  ...zentraleAnmeldungFelder,
});

const geprueftesSchema = envSchema.superRefine(pruefeZentraleAnmeldung);

export type Env = z.infer<typeof envSchema>;

let cached: Env | null = null;

export function getEnv(): Env {
  if (cached) return cached;

  const parsed = geprueftesSchema.safeParse(process.env);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `  - ${issue.path.join('.')}: ${issue.message}`)
      .join('\n');
    throw new Error(
      `Die Umgebungskonfiguration ist unvollständig:\n${details}\n\nVorlage: .env.example`,
    );
  }

  cached = parsed.data;
  return cached;
}

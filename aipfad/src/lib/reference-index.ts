import { concepts } from '@/content/concepts';
import { SETUP_SECTIONS } from '@/content/setup-commands';

/**
 * Flacher Suchindex für /nachschlagen. Fasst Terminalbefehle und
 * AI-Begriffe zu einer gemeinsamen, durchsuchbaren Liste zusammen. Die
 * Schnellsuche im Kopf springt zu einem Ziel, diese Seite steht auch ohne
 * Anmeldung offen und zeigt Befehle und Erklärungen gleich mit an.
 */

export interface ReferenceEntry {
  id: string;
  kind: 'befehl' | 'begriff';
  title: string;
  summary: string;
  href: string;
}

export function buildReferenceIndex(): ReferenceEntry[] {
  const commandEntries: ReferenceEntry[] = SETUP_SECTIONS.flatMap((section) =>
    section.commands.map((command) => ({
      id: `befehl-${command.command}`,
      kind: 'befehl' as const,
      title: command.command,
      summary: command.description,
      href: `/setup#abschnitt-${section.slug}`,
    })),
  );

  const conceptEntries: ReferenceEntry[] = concepts.map((concept) => ({
    id: `begriff-${concept.slug}`,
    kind: 'begriff' as const,
    title: concept.name,
    summary: concept.description,
    href: `/glossar#${concept.slug}`,
  }));

  return [...commandEntries, ...conceptEntries];
}

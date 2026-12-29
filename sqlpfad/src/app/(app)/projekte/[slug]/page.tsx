import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { requirePageUser } from '@/server/auth/session';
import { prisma } from '@/server/db/prisma';
import { Lektionstext } from '@/components/inhalt/lektionstext';
import { SchemaExplorer } from '@/components/sql/schema-explorer';
import { ProjektWerkbank } from '@/components/projekt/projekt-werkbank';
import { ProjektZettel } from '@/components/projekt/projekt-zettel';
import { UEBUNGSDATEN } from '@/content';
import { Icon } from '@/components/ui/icon';
import { moduleTheme, themeStyle } from '@/domain/design/module-theme';
import { absenderVon, naechstesProjekt } from '@/server/lernen/projekte';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const projekt = await prisma.project.findUnique({ where: { slug }, select: { title: true } });
  return { title: projekt?.title ?? 'Projekt' };
}

/**
 * Ein Projekt.
 *
 * Links der Zettel und die Arbeitsfläche, rechts die Tabellen – dieselbe
 * Aufteilung wie in der Lektion und auf der Werkbank. Auf dem Zettel steht erst
 * die Frage, dann die Bedingungen, unter denen sie beantwortet ist.
 */
export default async function ProjektSeite({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<React.ReactElement> {
  const user = await requirePageUser();
  const { slug } = await params;

  const projekt = await prisma.project.findUnique({
    where: { slug },
    include: {
      module: {
        select: {
          title: true,
          order: true,
          lessons: { select: { practiceSchemaId: true }, take: 1 },
        },
      },
      submissions: { where: { userId: user.id }, take: 1 },
    },
  });

  if (!projekt || projekt.status !== 'PUBLISHED') notFound();

  /*
   * Der Übungsdatensatz kommt über die erste Lektion des Moduls.
   *
   * Ein Projekt hat keinen eigenen; es arbeitet mit denselben Tabellen wie das
   * Modul, zu dem es gehört. Ohne den Schema-Explorer daneben müsste man die
   * Spaltennamen aus dem Kopf holen - und das ist nicht die Fähigkeit, um die
   * es hier geht.
   */
  const schemaId = projekt.module?.lessons[0]?.practiceSchemaId ?? null;
  const schemaSlug = schemaId
    ? ((await prisma.practiceSchema.findUnique({ where: { id: schemaId }, select: { slug: true } }))
        ?.slug ?? null)
    : null;
  const datensatz = UEBUNGSDATEN.find((eintrag) => eintrag.slug === schemaSlug);

  const abnahme = Array.isArray(projekt.acceptance)
    ? projekt.acceptance.filter((eintrag): eintrag is string => typeof eintrag === 'string')
    : [];
  const stand = projekt.submissions[0];
  const naechstes = await naechstesProjekt(user.id, slug);

  return (
    <div className="space-y-8" style={themeStyle(moduleTheme(projekt.module?.order ?? 0))}>
      <div>
        <Link
          href="/projekte"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--text-muted)] hover:text-[var(--text)]"
        >
          <Icon name="zurueck" size={16} />
          Projekte
        </Link>

        <h1 className="mt-3 text-display-sm font-black leading-tight tracking-[-0.02em]">
          {projekt.title}
        </h1>

        {projekt.module ? (
          <p className="mt-2 text-sm text-[var(--text-muted)]">Gehört zu {projekt.module.title}</p>
        ) : null}
      </div>

      <div className="grid gap-8 lg:grid-cols-[minmax(0,1.7fr)_minmax(0,1fr)]">
        <div className="min-w-0 space-y-8">
          <ProjektZettel
            key={`zettel-${projekt.slug}`}
            von={absenderVon(projekt.slug)}
            nachricht={<Lektionstext text={projekt.brief} />}
            abnahme={abnahme}
            abgegeben={stand?.status === 'SUBMITTED'}
          />

          {/* Mit Schlüssel: Beim Wechsel zum nächsten Projekt fängt der Editor neu an. */}
          <ProjektWerkbank
            key={projekt.slug}
            projektSlug={projekt.slug}
            naechstes={naechstes}
            startSql={projekt.starterSql ?? ''}
            gespeichertesSql={stand?.sql ?? null}
            gespeicherteNotizen={stand?.notes ?? null}
            abgegebenAm={
              stand?.status === 'SUBMITTED' ? (stand.submittedAt?.toISOString() ?? null) : null
            }
            datensatz={datensatz}
          />
        </div>

        <div className="min-w-0">
          {datensatz ? (
            <SchemaExplorer datensatz={datensatz} />
          ) : (
            <p className="text-sm text-[var(--text-muted)]">
              Zu diesem Projekt gehört kein Übungsdatensatz.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}

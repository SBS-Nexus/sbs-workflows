import type { Metadata } from 'next';
import Link from 'next/link';
import { requirePageUser } from '@/server/auth/session';
import { listBetriebsProjekte } from '@/server/services/betrieb-service';
import { listProjects } from '@/server/services/project-service';
import { BetriebAnderswo, BetriebsKarte } from '@/components/projekte/betrieb';
import { BETRIEB_SATZ } from '@/lib/betrieb';
import { Badge, Card, ProgressBar } from '@/components/ui/primitives';
import { PageHero, HeroStat } from '@/components/ui/page-hero';
import { Icon } from '@/components/ui/icon';
import { AnimatedNumber } from '@/components/ui/animated-number';
import { IllustrationBuild } from '@/components/ui/illustration';
import { PROJECT_THEME, themeStyle } from '@/domain/design/module-theme';

export const metadata: Metadata = { title: 'Projekte' };

const STATUS_LABELS: Record<
  string,
  { label: string; tone: 'neutral' | 'in-progress' | 'success' | 'caution' }
> = {
  NOT_STARTED: { label: 'noch nicht begonnen', tone: 'neutral' },
  IN_PROGRESS: { label: 'in Arbeit', tone: 'in-progress' },
  SUBMITTED: { label: 'Reflexion fehlt', tone: 'caution' },
  NEEDS_REVISION: { label: 'teilweise erfüllt', tone: 'caution' },
  ACCEPTED: { label: 'abgenommen', tone: 'success' },
};

export default async function ProjectsPage(): Promise<React.ReactElement> {
  const user = await requirePageUser();
  const [projects, betrieb] = await Promise.all([
    listProjects(user.id),
    listBetriebsProjekte(user.id),
  ]);
  const ausDemBetrieb = new Set(betrieb.map((projekt) => projekt.slug));
  const freie = projects.filter((project) => !ausDemBetrieb.has(project.slug));

  /*
   * Die Bereichsfarbe gilt für die ganze Seite, nicht nur für den Kopf. Ohne
   * sie erbt alles darunter die allgemeine Akzentfarbe – der Kopf wäre in der
   * Bereichsfarbe und die Überschrift zwei Zentimeter darunter blau. Von hier
   * aus greifen Abschnittsüberschriften, Symbolkacheln und Hervorhebungen auf
   * `--akzent` zu.
   */
  return (
    <div
      style={themeStyle(PROJECT_THEME)}
      className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6"
    >
      <PageHero
        theme={PROJECT_THEME}
        icon="projekte"
        title="Projektwerkstatt"
        description="In einem Projekt gibt es keine Lösungsschritte, sondern nur Anforderungen. Du entscheidest, wie du sie erfüllst. Die Meilensteine werden automatisch geprüft; abgenommen ist ein Projekt erst, wenn außerdem deine Reflexion vorliegt."
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
          <HeroStat value={<AnimatedNumber value={projects.length} />} label="Projekte" index={0} />
          <HeroStat
            value={
              <AnimatedNumber
                value={projects.filter((project) => project.status === 'ACCEPTED').length}
              />
            }
            label="abgenommen"
            index={1}
          />
          <HeroStat
            value={
              <AnimatedNumber
                value={projects.filter((project) => project.status === 'IN_PROGRESS').length}
              />
            }
            label="in Arbeit"
            index={2}
          />
        </div>
      </PageHero>

      <section aria-labelledby="erste-programme">
        <h2 id="erste-programme" className="text-xl font-bold tracking-tight">
          Deine ersten Programme
        </h2>
        <p className="mt-1 text-[var(--text-muted)]">Zu den Modulen 1 bis 4.</p>
        <ul className="mt-4 space-y-4">
          {freie.map((project, index) => {
            const status = STATUS_LABELS[project.status] ?? STATUS_LABELS.NOT_STARTED;
            return (
              <Card
                as="li"
                key={project.slug}
                style={{ ...themeStyle(PROJECT_THEME), animationDelay: `${index * 70}ms` }}
                /*
                 * Karopapier als Grundstruktur: das Blatt, auf dem man einen
                 * Entwurf skizziert, bevor man ihn tippt. Es füllt außerdem die
                 * rechte Hälfte der Karte, die sonst als leere Fläche neben dem
                 * Text stehen bleibt.
                 */
                className="card-accent muster-raster muster-verlauf-ecke hover-lift hover-glow animate-in group"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <span aria-hidden="true" className="icon-tile hidden size-16 p-2 sm:flex">
                    <IllustrationBuild tone="var(--akzent)" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <h3 className="text-lg font-bold tracking-tight">
                      <Link href={`/projekte/${project.slug}`} className="hover:underline">
                        {project.title}
                      </Link>
                    </h3>
                    <p className="mt-2 text-[0.95rem] text-[var(--text-muted)]">
                      {project.description}
                    </p>
                  </div>
                  <Badge tone={status?.tone ?? 'neutral'}>{status?.label}</Badge>
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-[var(--text-muted)]">
                  <span>Schwierigkeit {project.difficulty} von 5</span>
                  <span aria-hidden="true">·</span>
                  <span>etwa {project.estimatedMinutes} Minuten</span>
                  <span aria-hidden="true">·</span>
                  <span>{project.milestoneCount} Meilensteine</span>
                </div>

                {project.milestonesDone > 0 ? (
                  <div className="mt-3 max-w-sm space-y-1">
                    <p className="text-sm">
                      {project.milestonesDone} von {project.milestoneCount} Meilensteinen erfüllt
                    </p>
                    <ProgressBar
                      value={project.milestonesDone}
                      max={project.milestoneCount}
                      label={`${project.milestonesDone} von ${project.milestoneCount} Meilensteinen erfüllt`}
                      tone={
                        project.milestonesDone === project.milestoneCount ? 'success' : 'module'
                      }
                    />
                  </div>
                ) : null}

                <Link
                  href={`/projekte/${project.slug}`}
                  className="mt-4 inline-flex items-center gap-1.5 font-bold text-[var(--akzent)] underline"
                >
                  {project.status === 'NOT_STARTED' ? 'Projekt starten' : 'Weiterarbeiten'}
                  <Icon name="vor" size={16} />
                </Link>
              </Card>
            );
          })}
        </ul>
      </section>

      {betrieb.length > 0 ? (
        <section aria-labelledby="aus-dem-betrieb" className="pt-4">
          <h2 id="aus-dem-betrieb" className="text-xl font-bold tracking-tight">
            Aus dem Betrieb
          </h2>
          <p className="mt-1 text-[var(--text-muted)]">
            {BETRIEB_SATZ} Sie brauchen Programme, die ihnen Arbeit abnehmen. Zu den Modulen 5 bis
            8, und nichts davon ist gesperrt.
          </p>
          <ul className="lp-stage-slips mt-4">
            {betrieb.map((projekt) => (
              <li key={projekt.slug}>
                <BetriebsKarte projekt={projekt} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}

      <BetriebAnderswo />
    </div>
  );
}

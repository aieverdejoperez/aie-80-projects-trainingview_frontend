'use client';

// figma-frame: R024
// challenges-view.tsx — visual PURO de social-training/challenges. Recibe
// ChallengesViewProps; NO importa runtime de api/ (B8). v0 estructura-antes-de-mockup:
// Laurent refina contra el contrato. Tipos del contrato permitidos vía `import type`.

import { Button } from '@/shared/ui';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { ChallengeMetric } from '../api/contracts/challenges.contract';
import type { ChallengesViewProps } from './challenges-view-props';

const METRIC_LABEL: Record<ChallengeMetric, string> = {
  distance: 'Distancia',
  duration: 'Duración',
  elevation: 'Desnivel',
  sessions: 'Sesiones',
};

/** % de avance acotado a [0, 100], o null si el reto no tiene progreso. */
function progressPct(progress: number | undefined, goal: number): number | null {
  if (typeof progress !== 'number' || goal <= 0) return null;
  return Math.min(100, Math.max(0, Math.round((progress / goal) * 100)));
}

export function ChallengesView({
  challenges,
  loading,
  error,
  pendingId,
  onJoin,
}: ChallengesViewProps) {
  return (
    <div
      data-page-id="PAGE-R024-Challenges"
      data-figma-frame="R024"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
            Social Training
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-[10px] font-medium text-[color:var(--color-primary)]">
            R024
          </span>
        </div>
        <h2 className="text-[26px] font-semibold tracking-[-0.02em] text-[color:var(--color-text-strong)]">
          Retos
        </h2>
        <p className="text-[14px] text-[color:var(--color-text-muted)]">
          Metas medibles en una ventana de tiempo. Únete y sigue tu avance.
        </p>
      </header>

      {loading ? (
        <ChallengesSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          No se pudieron cargar los retos. Reintenta en unos segundos.
        </div>
      ) : challenges.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-[13px] text-[color:var(--color-text-muted)]">
          Aún no hay retos disponibles.
        </div>
      ) : (
        <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {challenges.map((challenge) => {
            const pct = progressPct(challenge.progress, challenge.goal);
            return (
              <li key={challenge.id}>
                <Card>
                  <CardBody className="gap-3">
                    <div className="flex items-center gap-4">
                      <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-primary)]">
                        <Icon name="trophy" size={20} />
                      </span>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[14.5px] font-semibold text-[color:var(--color-text)]">
                            {challenge.name}
                          </span>
                          {challenge.joined ? (
                            <Pill tone="success" variant="outline">
                              Unido
                            </Pill>
                          ) : null}
                        </div>
                        <div className="mt-0.5 truncate text-[12.5px] text-[color:var(--color-text-muted)]">
                          {METRIC_LABEL[challenge.metric]} · {challenge.goal} {challenge.unit} ·{' '}
                          {challenge.participantCount}{' '}
                          {challenge.participantCount === 1 ? 'participante' : 'participantes'}
                        </div>
                      </div>
                      {challenge.joined ? null : (
                        <Button
                          eventId="social.challenges.join"
                          eventProps={{ metric: challenge.metric }}
                          size="sm"
                          loading={pendingId === challenge.id}
                          onClick={() => onJoin(challenge)}
                        >
                          Unirse
                        </Button>
                      )}
                    </div>

                    {challenge.joined && pct !== null ? (
                      <div className="flex flex-col gap-1">
                        <div className="flex items-center justify-between text-[11.5px] text-[color:var(--color-text-muted)]">
                          <span>
                            {challenge.progress} / {challenge.goal} {challenge.unit}
                          </span>
                          <span className="font-medium text-[color:var(--color-text)]">{pct}%</span>
                        </div>
                        <div
                          className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]"
                          role="progressbar"
                          aria-valuenow={pct}
                          aria-valuemin={0}
                          aria-valuemax={100}
                        >
                          <div
                            className="h-full rounded-full bg-[color:var(--color-primary)]"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    ) : null}
                  </CardBody>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}

function ChallengesSkeleton() {
  return (
    <ul className="grid grid-cols-1 gap-3 md:grid-cols-2">
      {[0, 1, 2, 3].map((i) => (
        <li
          key={i}
          className="h-[96px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
        />
      ))}
    </ul>
  );
}

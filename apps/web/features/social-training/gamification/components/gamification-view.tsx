'use client';

// figma-frame: /social-training/gamification
// gamification-view.tsx — visual PURO de social-training/gamification. Recibe
// GamificationViewProps; NO importa runtime de api/ (B8). Pantalla de LECTURA (sin
// mutaciones). v0 estructura-antes-de-mockup: Laurent refina contra el contrato.

import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import type { GamificationViewProps } from './gamification-view-props';

/** % de avance hacia el siguiente nivel, acotado a [0, 100]. */
function levelPct(xp: number, xpToNext: number): number {
  const total = xp + xpToNext;
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((xp / total) * 100)));
}

export function GamificationView({ summary, loading, error }: GamificationViewProps) {
  return (
    <div
      data-page-id="PAGE-R027-Gamification"
      data-figma-frame="R027"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <div className="flex items-center gap-2.5">
          <span className="font-mono text-2xs font-semibold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            Social Training
          </span>
          <span className="rounded bg-[color:var(--color-primary-soft)] px-2 py-0.5 font-mono text-2xs font-medium text-[color:var(--color-text-strong)]">
            R027
          </span>
        </div>
        <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
          Gamificación
        </h2>
        <p className="text-base text-[color:var(--color-text-muted)]">
          Tu nivel, experiencia, insignias y racha de entrenamiento.
        </p>
      </header>

      {loading ? (
        <GamificationSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          No se pudo cargar tu progreso. Reintenta en unos segundos.
        </div>
      ) : !summary ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          Aún no hay datos de gamificación.
        </div>
      ) : (
        <div className="flex flex-col gap-4">
          {/* Nivel + XP hacia el siguiente */}
          <Card>
            <CardBody className="gap-3">
              <div className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                  <Icon name="zap" size={20} />
                </span>
                <div className="min-w-0 flex-1">
                  <div className="text-base font-semibold text-[color:var(--color-text)]">
                    Nivel {summary.level}
                  </div>
                  <div className="mt-0.5 text-xs text-[color:var(--color-text-muted)]">
                    {summary.xp} XP · faltan {summary.xpToNext} XP para el nivel {summary.level + 1}
                  </div>
                </div>
              </div>
              <div className="flex flex-col gap-1">
                <div
                  className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]"
                  role="progressbar"
                  aria-valuenow={levelPct(summary.xp, summary.xpToNext)}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <div
                    className="h-full rounded-full bg-[color:var(--color-primary)]"
                    style={{
                      width: `${levelPct(summary.xp, summary.xpToNext)}%`,
                    }}
                  />
                </div>
              </div>
            </CardBody>
          </Card>

          {/* Racha + ranking */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <Card>
              <CardBody className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                  <Icon name="trending" size={20} />
                </span>
                <div className="min-w-0">
                  <div className="text-xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
                    {summary.streakDays}
                  </div>
                  <div className="text-xs text-[color:var(--color-text-muted)]">
                    {summary.streakDays === 1 ? 'día de racha' : 'días de racha'}
                  </div>
                </div>
              </CardBody>
            </Card>
            <Card>
              <CardBody className="flex items-center gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]">
                  <Icon name="trophy" size={20} />
                </span>
                <div className="min-w-0">
                  <div className="text-xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
                    {typeof summary.rank === 'number' ? `#${summary.rank}` : '—'}
                  </div>
                  <div className="text-xs text-[color:var(--color-text-muted)]">
                    posición en el ranking
                  </div>
                </div>
              </CardBody>
            </Card>
          </div>

          {/* Insignias */}
          <Card>
            <CardBody className="gap-3">
              <div className="text-sm font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
                Insignias
              </div>
              {summary.badges.length === 0 ? (
                <div className="text-sm text-[color:var(--color-text-muted)]">
                  Todavía no has ganado insignias.
                </div>
              ) : (
                <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4">
                  {summary.badges.map((badge) => {
                    const earned = typeof badge.earnedAtUtc === 'string';
                    return (
                      <li
                        key={badge.id}
                        className="flex flex-col items-center gap-2 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]/40 px-3 py-4 text-center"
                      >
                        <span
                          className={
                            earned
                              ? 'flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
                              : 'flex h-11 w-11 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]'
                          }
                        >
                          <Icon name={earned ? 'star' : 'shield'} size={18} />
                        </span>
                        <span className="line-clamp-2 text-xs font-medium text-[color:var(--color-text)]">
                          {badge.name}
                        </span>
                        {earned ? (
                          <Pill tone="success" variant="outline">
                            Ganada
                          </Pill>
                        ) : (
                          <Pill tone="neutral" variant="ghost">
                            Bloqueada
                          </Pill>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      )}
    </div>
  );
}

function GamificationSkeleton() {
  return (
    <div className="flex flex-col gap-4">
      <div className="h-[112px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="h-[84px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]"
          />
        ))}
      </div>
      <div className="h-[180px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
    </div>
  );
}

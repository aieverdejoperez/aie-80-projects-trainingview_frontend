'use client';

// figma-frame: /social-training/gamification
// gamification-view.tsx — visual PURO de social-training/gamification. Recibe
// GamificationViewProps; NO importa runtime de api/ (B8). Pantalla de LECTURA (sin
// mutaciones). v0 estructura-antes-de-mockup: Laurent refina contra el contrato.

import { SOCIAL_TRAINING_DICTIONARIES } from '@/lib/i18n/dictionaries/social-training';
import { useDict } from '@/lib/i18n/provider';
import { Card, CardBody } from '@/shared/ui';
import { Icon } from '@/shared/ui';
import { KpiStrip } from '@/shared/ui';
import { Pill } from '@/shared/ui';
import { BadgeIcon } from '../../components/badge-icon';
import type { GamificationViewProps } from './gamification-view-props';

/** % de avance hacia el siguiente nivel, acotado a [0, 100]. */
/**
 * Avance dentro del nivel, o `null` cuando NO SE SABE.
 *
 * `xpToNext` es opcional porque el backend NO LO MANDA: su respuesta trae `level`,
 * `xp`, `badges`, `streakDays` y `rank`, y nada mas
 * (`SocialTrainingEndpoints.cs:26-34`). Sin el no hay denominador, y pintar «0 %»
 * ahi seria decir «no has avanzado nada» cuando lo cierto es «no se cuanto falta».
 * Devolver `null` obliga a quien lo use a decidir que ensena en ese caso.
 */
function levelPct(xp: number, xpToNext: number | null | undefined): number | null {
  if (typeof xpToNext !== 'number') return null;
  const total = xp + xpToNext;
  if (total <= 0) return 0;
  return Math.min(100, Math.max(0, Math.round((xp / total) * 100)));
}

/** «Ganada el 12 mar 2026». La fecha es lo que le da valor a una insignia. */
function ganadaEl(iso: string | null | undefined): string {
  if (!iso) return 'Ganada';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return 'Ganada';
  return `Ganada el ${d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' })}`;
}

export function GamificationView({ summary, loading, error }: GamificationViewProps) {
  const t = useDict(SOCIAL_TRAINING_DICTIONARIES);
  return (
    <div
      data-page-id="PAGE-R027-Gamification"
      data-figma-frame="R027"
      className="flex flex-col gap-6"
    >
      <header className="flex flex-col gap-2">
        <h2 className="text-3xl font-semibold tracking-tight text-[color:var(--color-text-strong)]">
          {t.juego_titulo}
        </h2>
        <p className="text-base text-[color:var(--color-text-muted)]">{t.juego_intro}</p>
      </header>

      {loading ? (
        <GamificationSkeleton />
      ) : error ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.juego_error}
        </div>
      ) : !summary ? (
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)]/40 px-6 py-12 text-center text-sm text-[color:var(--color-text-muted)]">
          {t.juego_vacio}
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
                {levelPct(summary.xp, summary.xpToNext) === null ? (
                  // Sin `xpToNext` no hay denominador y no hay barra que pintar. Una
                  // barra al 0 % diria «no has avanzado nada», y lo cierto es que no
                  // se sabe cuanto falta.
                  <span className="text-xs text-[color:var(--color-text-muted)]">
                    {summary.xp} XP · no sabemos cuánto falta para el siguiente nivel
                  </span>
                ) : (
                  <div
                    className="h-1.5 w-full overflow-hidden rounded-full bg-[color:var(--color-surface-muted)]"
                    role="progressbar"
                    aria-valuenow={levelPct(summary.xp, summary.xpToNext) ?? 0}
                    aria-valuemin={0}
                    aria-valuemax={100}
                  >
                    <div
                      className="h-full rounded-full bg-[color:var(--color-primary)]"
                      style={{
                        width: `${levelPct(summary.xp, summary.xpToNext) ?? 0}%`,
                      }}
                    />
                  </div>
                )}
              </div>
            </CardBody>
          </Card>

          {/* Racha + ranking. ERAN dos tarjetas con icono de 48 px, borde y sombra propios:
              dos objetos del peso de una sesión de hoy para enseñar dos números que no se
              pueden tocar. Y el icono ocupaba más que la cifra. Con la banda son dos celdas de
              una caja y el rótulo dice lo que el icono intentaba decir. */}
          <KpiStrip
            ariaLabel="Tu progreso"
            items={[
              {
                key: 'streak',
                label: 'Racha',
                value: summary.streakDays,
                unit: summary.streakDays === 1 ? 'día' : 'días',
              },
              {
                key: 'rank',
                label: 'Ranking',
                value: typeof summary.rank === 'number' ? `#${summary.rank}` : '—',
                hint: 'posición en la clasificación',
              },
            ]}
          />

          {/* Insignias */}
          <Card>
            <CardBody className="gap-3">
              <div className="text-sm font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
                {t.juego_insignias}
              </div>
              {summary.badges.length === 0 ? (
                <div className="text-sm text-[color:var(--color-text-muted)]">
                  {t.juego_sin_insignias}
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
                        {/* EL DIBUJO DE CADA INSIGNIA VIAJA EN EL DATO (`badge.iconUrl`)
                            y esta pantalla lo tiraba para pintar la misma estrella en
                            todas. `BadgeIcon` ya resuelve esto: usa el dibujo real y solo
                            cae a la copa si no hay o si la imagen falla. */}
                        <span className={earned ? undefined : 'opacity-45 grayscale'}>
                          <BadgeIcon iconUrl={badge.iconUrl} nombre={badge.name} size="md" />
                        </span>
                        <span className="line-clamp-2 text-xs font-medium text-[color:var(--color-text)]">
                          {badge.name}
                        </span>
                        {earned ? (
                          // La FECHA en que se gano, que es el dato que le da valor. Estaba
                          // en el contrato (`earnedAtUtc`) y solo se usaba como booleano.
                          <span className="text-[11px] text-[color:var(--color-text-muted)]">
                            {ganadaEl(badge.earnedAtUtc)}
                          </span>
                        ) : (
                          <Pill tone="neutral" variant="ghost">
                            {t.juego_bloqueada}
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
      {/* Racha + ranking ya no son dos tarjetas sino UNA banda: el esqueleto tiene que tener
          la forma de lo que va a llegar, o cada carga da un salto de maquetación. */}
      <div className="h-[58px] animate-pulse rounded-[var(--radius-lg)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)]" />
      <div className="h-[180px] animate-pulse rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]" />
    </div>
  );
}

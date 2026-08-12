'use client';

import {
  resolveSeasonIdFromSlug,
  useActivePlanQuery,
  useOwnedSeasons,
  usePlanificationVisibilityQuery,
  useSeasonVisibilityQuery,
} from '@/features/planning/seasons';
import { cn } from '@/lib/utils/cn';
import { KpiStrip } from '@/shared/ui';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import type { VisibilityReview } from '../api/contracts/visibility-review.contract';
import {
  useVisibilityResetMutation,
  useVisibilityReviewQuery,
} from '../api/queries/use-visibility-review';

type Target = 'season' | 'planification';
type ReviewRequest = { target: Target; id: string; isPublic: boolean };

function CountSummary({ review }: { review: VisibilityReview }) {
  const { public_count, private_count, unresolved_count } = review.counts;
  return (
    <div className="space-y-5" data-testid="visibility-review-counts">
      {/* LOS TRES RECUENTOS. Eran tres tarjetas sueltas con `border-2` y `rounded-2xl`, o
          sea el MISMO peso visual que las secciones «Temporada» y «Planificación» de abajo
          —que sí son objetos con los que se hace algo: tienen botones que cambian la
          visibilidad de verdad— sólo para enseñar tres números que no se pulsan. Y una de
          las tres iba rellena en ámbar, así que en un diálogo que ya usa ámbar para marcar
          CADA actividad sin resolver en la lista de abajo, el mismo color decía dos cosas a
          dos escalas distintas. Con una sola caja y filetes de 1 px los recuentos vuelven a
          ser lo que son —el encabezado del desglose— y el ámbar se queda donde señala algo
          accionable. Lo que se pierde de «sin resolver» se recupera en palabras: el pie de
          esa celda dice qué hay que hacer, que es más de lo que decía el color. */}
      <KpiStrip
        ariaLabel="Recuento de excepciones de visibilidad"
        items={[
          {
            key: 'public',
            label: 'Públicas por excepción',
            value: public_count,
          },
          {
            key: 'private',
            label: 'Privadas por excepción',
            value: private_count,
          },
          {
            key: 'unresolved',
            label: 'Sin resolver',
            value: unresolved_count,
            hint: unresolved_count > 0 ? 'Requieren decisión' : undefined,
          },
        ]}
      />

      {review.planifications.length > 0 && (
        <div className="space-y-3" data-testid="visibility-review-breakdown">
          <p className="text-2xs font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]">
            Desglose por planificación
          </p>
          {review.planifications.map((planification) => (
            <article
              key={planification.planification_id}
              className="rounded-2xl border-2 border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    {planification.name}
                  </h3>
                  <p className="mt-0.5 text-xs text-[color:var(--color-text-muted)]">
                    {planification.activities.length} actividades con excepción
                  </p>
                </div>
                <div className="flex shrink-0 gap-2 text-xs">
                  <span className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-semibold text-[color:var(--color-text-strong)]">
                    {planification.counts.public_count} púb.
                  </span>
                  <span className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-2 py-0.5 font-semibold text-[color:var(--color-text-strong)]">
                    {planification.counts.private_count} priv.
                  </span>
                  {planification.counts.unresolved_count > 0 && (
                    <span className="rounded-full border border-[color:var(--color-warn)] bg-[color:var(--color-warning-soft)] px-2 py-0.5 font-semibold text-[color:var(--color-text-strong)]">
                      {planification.counts.unresolved_count} sin res.
                    </span>
                  )}
                </div>
              </div>
              {planification.activities.length > 0 && (
                <ul
                  className="mt-3 divide-y divide-[color:var(--color-border)]"
                  aria-label={`Excepciones de ${planification.name}`}
                >
                  {planification.activities.map((activity) => (
                    <li
                      key={activity.activity_id}
                      className="flex items-center justify-between gap-3 py-2"
                    >
                      <span className="text-xs font-medium text-[color:var(--color-text-strong)]">
                        {activity.name}
                      </span>
                      <span
                        className={cn(
                          'rounded-full px-2 py-0.5 text-2xs font-bold uppercase tracking-wide',
                          activity.state === 'unresolved'
                            ? 'bg-[color:var(--color-warning-soft)] text-[color:var(--color-text-strong)]'
                            : activity.state === 'public'
                              ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)]'
                              : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
                        )}
                      >
                        {activity.state === 'unresolved'
                          ? 'Sin resolver'
                          : activity.state === 'public'
                            ? 'Pública'
                            : 'Privada'}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

function VisibilityCard({
  title,
  subtitle,
  currentLabel,
  isPublic,
  isBusy,
  onMakePrivate,
  onMakePublic,
  children,
}: {
  title: string;
  subtitle?: string;
  currentLabel: string;
  isPublic: boolean;
  isBusy: boolean;
  onMakePrivate: () => void;
  onMakePublic: () => void;
  children?: React.ReactNode;
}) {
  return (
    <section className="space-y-4 rounded-2xl border-2 border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="space-y-0.5">
          <h2 className="text-base font-bold text-[color:var(--color-text-strong)]">{title}</h2>
          {subtitle && <p className="text-xs text-[color:var(--color-text-muted)]">{subtitle}</p>}
          <div className="flex items-center gap-1.5 pt-1">
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-bold',
                isPublic
                  ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-on-primary)]'
                  : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]',
              )}
            >
              <span
                className={cn(
                  'size-1.5 rounded-full',
                  isPublic ? 'bg-[color:var(--color-primary)]' : 'bg-[color:var(--color-border)]',
                )}
              />
              {currentLabel}
            </span>
          </div>
        </div>
        <div className="flex gap-2">
          <button
            type="button"
            className={cn(
              'h-9 rounded-full border-2 px-4 text-xs font-bold transition-all',
              isPublic && !isBusy
                ? 'border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]'
                : 'cursor-not-allowed border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-faint)] opacity-50',
            )}
            disabled={isBusy || !isPublic}
            onClick={onMakePrivate}
          >
            Hacer privada
          </button>
          <button
            type="button"
            className={cn(
              'h-9 rounded-full px-4 text-xs font-bold transition-all',
              !isPublic && !isBusy
                ? 'bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] hover:opacity-90 shadow-sm'
                : 'cursor-not-allowed bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] opacity-40',
            )}
            disabled={isBusy || isPublic}
            onClick={onMakePublic}
          >
            Hacer pública
          </button>
        </div>
      </div>
      {children}
    </section>
  );
}

export function VisibilityReviewPage() {
  const params = useParams<{ seasonSlug: string }>();
  const seasons = useOwnedSeasons();
  const seasonId = useMemo(
    () => resolveSeasonIdFromSlug(params.seasonSlug, seasons) ?? '',
    [params.seasonSlug, seasons],
  );
  const season = seasons.find((item) => item.id === seasonId);
  const activePlan = useActivePlanQuery(seasonId);
  const planificationId = activePlan.data?.id ?? season?.active_planning_id ?? '';
  const seasonVisibility = useSeasonVisibilityQuery(seasonId);
  const planVisibility = usePlanificationVisibilityQuery(planificationId);
  const [reviewRequest, setReviewRequest] = useState<ReviewRequest | null>(null);
  const [confirmationOpen, setConfirmationOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const reviewQuery = useVisibilityReviewQuery({
    target: reviewRequest?.target ?? 'season',
    id: reviewRequest?.id ?? '',
    isPublic: reviewRequest?.isPublic ?? false,
    enabled: Boolean(reviewRequest),
  });
  const resetMutation = useVisibilityResetMutation({
    target: reviewRequest?.target ?? 'season',
    id: reviewRequest?.id ?? '',
    onSuccess: () => {
      setReviewRequest(null);
      setConfirmationOpen(false);
      setError(null);
    },
    onConflict: () => {
      setConfirmationOpen(false);
      setError('La revisión quedó obsoleta. Actualizando los conteos antes de confirmar otra vez.');
      void reviewQuery.refetch().then((result) => {
        if (result.isSuccess) {
          setError(null);
          setConfirmationOpen(true);
          return;
        }
        setError('No se pudo actualizar la revisión. Inténtalo de nuevo.');
      });
    },
    onError: () =>
      setError('No se pudo aplicar el cambio. No se ha aplicado ningún estado parcial.'),
  });

  if (!seasonId || !season) {
    return (
      <div className="flex min-h-[40vh] items-center justify-center p-6">
        <p className="text-sm text-[color:var(--color-text-muted)]">
          No encontramos esta temporada.
        </p>
      </div>
    );
  }

  const currentSeasonVisibility = seasonVisibility.data?.isPublic ?? false;
  const currentPlanVisibility = planVisibility.data?.effectiveIsPublic ?? currentSeasonVisibility;
  const isBusy = reviewQuery.isFetching || resetMutation.isPending;
  const visibleError =
    error ??
    (reviewQuery.isError ? 'No se pudo revisar la visibilidad. Inténtalo de nuevo.' : null);

  const requestReview = (target: Target, isPublic: boolean) => {
    if (isBusy) return;
    const id = target === 'season' ? seasonId : planificationId;
    if (!id) return;
    setError(null);
    setConfirmationOpen(true);
    setReviewRequest({ target, id, isPublic });
  };

  const confirm = (resetDescendants: boolean) => {
    if (!reviewRequest || !reviewQuery.data || isBusy) return;
    resetMutation.mutate({
      is_public: reviewRequest.isPublic,
      review_token: reviewQuery.data.review_token,
      reset_descendants: resetDescendants,
    });
  };

  return (
    <main className="mx-auto max-w-3xl space-y-5 px-4 py-6" data-testid="visibility-review-page">
      {/* Header */}
      <header className="space-y-1 pb-2">
        <p className="text-2xs font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          Privacidad de temporada
        </p>
        <h1 className="text-2xl font-black text-[color:var(--color-text-strong)]">Visibilidad</h1>
        <p className="text-sm text-[color:var(--color-text-muted)]">
          {season.name}. Revisa qué contenido conservará una excepción antes de cambiar el valor
          heredado.
        </p>
      </header>

      {/* Spinner de carga de revisión */}
      {reviewRequest && reviewQuery.isFetching && (
        <div
          role="status"
          className="flex items-center gap-2 rounded-2xl bg-[color:var(--color-surface-muted)] px-4 py-3"
        >
          <span className="size-4 animate-spin rounded-full border-2 border-[color:var(--color-primary)] border-t-transparent" />
          <p className="text-xs font-semibold text-[color:var(--color-text-muted)]">
            Cargando revisión de visibilidad…
          </p>
        </div>
      )}

      {/* Error global */}
      {visibleError && (
        <div className="rounded-2xl border-2 border-[color:var(--color-danger)] bg-[color:var(--color-danger-soft)] px-4 py-3">
          <p className="text-xs font-semibold text-[color:var(--color-danger-strong)]" role="alert">
            {visibleError}
          </p>
        </div>
      )}

      {/* Sección: Temporada */}
      <VisibilityCard
        title="Temporada"
        subtitle={`Configuración de privacidad para "${season.name}"`}
        currentLabel={currentSeasonVisibility ? 'Pública' : 'Privada'}
        isPublic={currentSeasonVisibility}
        isBusy={isBusy}
        onMakePrivate={() => requestReview('season', false)}
        onMakePublic={() => requestReview('season', true)}
      >
        {reviewRequest?.target === 'season' && reviewQuery.data && (
          <CountSummary review={reviewQuery.data} />
        )}
      </VisibilityCard>

      {/* Sección: Planificación activa */}
      {planificationId ? (
        <VisibilityCard
          title="Planificación activa"
          subtitle="Hereda el valor de la temporada salvo excepción explícita"
          currentLabel={currentPlanVisibility ? 'Pública' : 'Privada'}
          isPublic={currentPlanVisibility}
          isBusy={isBusy}
          onMakePrivate={() => requestReview('planification', false)}
          onMakePublic={() => requestReview('planification', true)}
        >
          {reviewRequest?.target === 'planification' && reviewQuery.data && (
            <CountSummary review={reviewQuery.data} />
          )}
        </VisibilityCard>
      ) : null}

      {/* Diálogo de confirmación */}
      {reviewRequest && reviewQuery.data && confirmationOpen && (
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="visibility-confirm-title"
          className="space-y-4 rounded-2xl border-2 border-[color:var(--color-warn)] bg-[color:var(--color-warning-soft)] p-5"
        >
          <div>
            <h2
              id="visibility-confirm-title"
              className="text-sm font-bold text-[color:var(--color-text-strong)]"
            >
              Confirma el cambio de visibilidad
            </h2>
            <p className="mt-1 text-xs text-[color:var(--color-text-strong)]">
              Las excepciones mostradas se conservarán salvo que elijas volver a heredar. Las
              entradas sin resolver no se pueden reiniciar desde aquí.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="h-9 rounded-full border-2 border-[color:var(--color-warn)] px-4 text-xs font-bold text-[color:var(--color-text-strong)] transition-all hover:bg-[color:var(--color-warning-soft)] disabled:opacity-50"
              disabled={isBusy}
              onClick={() => confirm(false)}
            >
              Cambiar conservando excepciones
            </button>
            <button
              type="button"
              // Tinta NEGRA invariante sobre el ámbar, no blanca: blanco sobre
              // --color-warn da ~2:1 y el botón principal del diálogo es lo último que
              // puede quedarse sin leer.
              className="h-9 rounded-full bg-[color:var(--color-warn)] px-4 text-xs font-bold text-[color:var(--color-on-primary)] transition-all hover:opacity-90 disabled:opacity-50"
              disabled={isBusy}
              onClick={() => confirm(true)}
            >
              Cambiar y volver a heredar
            </button>
            <button
              type="button"
              className="h-9 px-3 text-xs font-semibold text-[color:var(--color-text-strong)] underline underline-offset-2 disabled:opacity-50"
              disabled={isBusy}
              onClick={() => {
                setConfirmationOpen(false);
                setReviewRequest(null);
              }}
            >
              Cancelar
            </button>
          </div>
        </section>
      )}
    </main>
  );
}

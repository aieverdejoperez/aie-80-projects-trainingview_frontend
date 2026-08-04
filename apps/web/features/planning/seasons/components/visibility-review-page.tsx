'use client';

import {
  resolveSeasonIdFromSlug,
  useActivePlanQuery,
  useOwnedSeasons,
  usePlanificationVisibilityQuery,
  useSeasonVisibilityQuery,
} from '@/features/planning/seasons';
import { AutoSkeleton } from '@/shared/ui';
import { useParams } from 'next/navigation';
import { useMemo, useState } from 'react';

import type { VisibilityReview } from '../api/contracts/visibility-review.contract';
import {
  useVisibilityResetMutation,
  useVisibilityReviewQuery,
} from '../api/queries/use-visibility-review';

type Target = 'season' | 'planification';
type ReviewRequest = { target: Target; id: string; isPublic: boolean };

function isConflict(error: unknown) {
  return Boolean(
    error &&
      typeof error === 'object' &&
      'response' in error &&
      (error.response as Response | undefined)?.status === 409,
  );
}

function CountSummary({ review }: { review: VisibilityReview }) {
  const { public_count, private_count, unresolved_count } = review.counts;
  return (
    <div className="space-y-4" data-testid="visibility-review-counts">
      <div className="grid gap-3 sm:grid-cols-3">
        <div className="rounded-lg border border-[color:var(--color-border)] p-3">
          <strong className="block text-lg">{public_count}</strong>
          <span className="text-xs text-[color:var(--color-text-muted)]">
            Públicas por excepción
          </span>
        </div>
        <div className="rounded-lg border border-[color:var(--color-border)] p-3">
          <strong className="block text-lg">{private_count}</strong>
          <span className="text-xs text-[color:var(--color-text-muted)]">
            Privadas por excepción
          </span>
        </div>
        <div className="rounded-lg border border-amber-300 bg-amber-50 p-3">
          <strong className="block text-lg text-amber-900">{unresolved_count}</strong>
          <span className="text-xs text-amber-900">Sin resolver (solo revisar)</span>
        </div>
      </div>

      <div className="space-y-3" data-testid="visibility-review-breakdown">
        {review.planifications.map((planification) => (
          <article
            key={planification.planification_id}
            className="rounded-lg border border-[color:var(--color-border)] p-3"
          >
            <div className="flex items-center justify-between gap-3">
              <h3 className="font-medium">{planification.name}</h3>
              <span className="text-xs text-[color:var(--color-text-muted)]">
                {planification.activities.length} actividades
              </span>
            </div>
            <p className="mt-1 text-xs text-[color:var(--color-text-muted)]">
              Públicas: {planification.counts.public_count} · Privadas:{' '}
              {planification.counts.private_count} · Sin resolver:{' '}
              {planification.counts.unresolved_count}
            </p>
            {planification.activities.length > 0 ? (
              <ul
                className="mt-2 space-y-1 text-xs"
                aria-label={`Excepciones de ${planification.name}`}
              >
                {planification.activities.map((activity) => (
                  <li key={activity.activity_id} className="flex justify-between gap-3">
                    <span>{activity.name}</span>
                    <span
                      className={
                        activity.state === 'unresolved'
                          ? 'font-medium text-amber-800'
                          : 'text-[color:var(--color-text-muted)]'
                      }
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
            ) : null}
          </article>
        ))}
      </div>
    </div>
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

  if (!seasonId || !season) return <p className="p-6">No encontramos esta temporada.</p>;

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
    <main className="-mx-4 -my-5 flex min-h-screen flex-col gap-6 bg-[color:var(--color-bg)] px-4 py-5 lg:-mx-6 lg:px-6" data-testid="visibility-review-page">
      <div className="mx-auto w-full max-w-4xl space-y-6">
      <header>
        <p className="text-xs font-semibold uppercase tracking-wider text-[color:var(--color-text-muted)]">
          Privacidad de temporada
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-[color:var(--color-text-strong)]">
          Excepciones de visibilidad
        </h1>
        <p className="mt-2 text-sm text-[color:var(--color-text-muted)]">
          {season.name}. Revisa qué contenido conservará una excepción antes de cambiar el valor
          heredado.
        </p>
      </header>

      <section className="space-y-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-semibold">Temporada</h2>
            <p className="text-sm text-[color:var(--color-text-muted)]">
              Actual: {currentSeasonVisibility ? 'Pública' : 'Privada'}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              type="button"
              className="rounded-md border px-3 py-2 text-sm"
              disabled={isBusy || !currentSeasonVisibility}
              onClick={() => requestReview('season', false)}
            >
              Hacer privada
            </button>
            <button
              type="button"
              className="rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-sm text-white"
              disabled={isBusy || currentSeasonVisibility}
              onClick={() => requestReview('season', true)}
            >
              Hacer pública
            </button>
          </div>
        </div>
        {reviewRequest && reviewQuery.isFetching ? (
          <AutoSkeleton variant="table" rows={4} cols={3} className="my-4" />
        ) : null}

        {reviewRequest?.target === 'season' && reviewQuery.data ? (
          <CountSummary review={reviewQuery.data} />
        ) : null}
      </section>

      {planificationId ? (
        <section className="space-y-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-semibold">Planificación activa</h2>
              <p className="text-sm text-[color:var(--color-text-muted)]">
                Actual: {currentPlanVisibility ? 'Pública' : 'Privada'}
              </p>
            </div>
            <div className="flex gap-2">
              <button
                type="button"
                className="rounded-md border px-3 py-2 text-sm"
                disabled={isBusy || !currentPlanVisibility}
                onClick={() => requestReview('planification', false)}
              >
                Hacer privada
              </button>
              <button
                type="button"
                className="rounded-md bg-[color:var(--color-primary)] px-3 py-2 text-sm text-white"
                disabled={isBusy || currentPlanVisibility}
                onClick={() => requestReview('planification', true)}
              >
                Hacer pública
              </button>
            </div>
          </div>
          {reviewRequest?.target === 'planification' && reviewQuery.data ? (
            <CountSummary review={reviewQuery.data} />
          ) : null}
        </section>
      ) : null}

      {visibleError ? (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-800">
          {visibleError}
        </p>
      ) : null}

      {reviewRequest && reviewQuery.data && confirmationOpen ? (
        <section
          role="dialog"
          aria-modal="true"
          aria-labelledby="visibility-confirm-title"
          className="space-y-4 rounded-xl border-2 border-amber-300 bg-amber-50 p-5"
        >
          <div>
            <h2 id="visibility-confirm-title" className="font-semibold text-amber-950">
              Confirma el cambio de visibilidad
            </h2>
            <p className="mt-1 text-sm text-amber-900">
              Las excepciones mostradas se conservarán salvo que elijas volver a heredar. Las
              entradas sin resolver no se pueden reiniciar desde aquí.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              className="rounded-md border border-amber-700 px-3 py-2 text-sm text-amber-950"
              disabled={isBusy}
              onClick={() => confirm(false)}
            >
              Cambiar conservando
            </button>
            <button
              type="button"
              className="rounded-md bg-amber-800 px-3 py-2 text-sm text-white"
              disabled={isBusy}
              onClick={() => confirm(true)}
            >
              Cambiar y volver a heredar
            </button>
            <button
              type="button"
              className="rounded-md px-3 py-2 text-sm text-amber-950 underline"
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
      ) : null}
      </div>
    </main>
  );
}

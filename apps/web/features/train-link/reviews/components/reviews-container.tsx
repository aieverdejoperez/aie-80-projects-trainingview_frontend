'use client';

// reviews-container.tsx — wiring de train-link/reviews. Cablea useReviewsQuery +
// mutation crear. Renderiza <ReviewsView/>. Invalida la query al crear para
// reflejar la nueva reseña.
//
// v0 estructura-antes-de-mockup: "Escribir reseña" envía un borrador placeholder
// (el formulario/modal real de captura llega con diseño). El contrato exige
// coachId + rating (1–5), así que se mandan valores mínimos válidos.

import { useQueryClient } from '@tanstack/react-query';
import { useCreateReviewMutation, useReviewsQuery } from '../api/queries';
import { ReviewsView } from './reviews-view';

export function ReviewsContainer() {
  const queryClient = useQueryClient();
  const { data, isPending, isError } = useReviewsQuery();

  const create = useCreateReviewMutation({
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['train-link', 'reviews'] }),
  });

  const handleCreate = () => {
    create.mutate({ coachId: 'coach-placeholder', rating: 5, comment: '' });
  };

  return (
    <ReviewsView
      reviews={data?.reviews ?? []}
      loading={isPending}
      error={isError}
      creating={create.isPending}
      onCreate={handleCreate}
    />
  );
}

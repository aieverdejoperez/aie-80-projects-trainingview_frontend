'use client';

import {
  SessionEditorContainer,
  SessionsEmptyState,
  WeeklyPlannerContainer,
  useSessionsQuery,
} from '@/features/planning/sessions';
import { Spinner } from '@/shared/ui';

export function SessionsPageClient({ seasonSlug }: { seasonSlug: string }) {
  const { data: sessions, isLoading, isError } = useSessionsQuery({ seasonId: seasonSlug });

  if (isLoading) {
    return (
      <div className="flex h-full items-center justify-center">
        <Spinner size="lg" className="text-primary" />
      </div>
    );
  }

  // Fallback to Editor if error or if we have sessions
  if (isError || (sessions && sessions.length > 0)) {
    return (
      <div className="flex h-full w-full flex-row gap-4 overflow-hidden">
        <div className="flex w-1/2 min-w-[400px] h-full overflow-hidden">
          <WeeklyPlannerContainer sessions={sessions ?? []} seasonSlug={seasonSlug} />
        </div>
        <div className="flex w-1/2 min-w-[400px] h-full overflow-hidden">
          <SessionEditorContainer />
        </div>
      </div>
    );
  }

  // Si no hay sesiones, renderizamos el empty state
  return <SessionsEmptyState seasonSlug={seasonSlug} />;
}

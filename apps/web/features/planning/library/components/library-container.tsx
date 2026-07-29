'use client';

import { useSeasonListQuery } from '@/features/planning/seasons/api/queries';
import { useSportDisciplinesQuery } from '@/shared/sports-catalog';
import { useState } from 'react';
import type { LibraryItem } from '../api/contracts/library.contract';
import { useApplyPlanningTemplateMutation, usePlanningTemplatesQuery } from '../api/queries';
import { LibraryView } from './library-view';
import type { TemplateApplyTarget } from './template-apply-dialog';

export function LibraryContainer() {
  const [query, setQuery] = useState('');
  const { data, isPending, isError } = usePlanningTemplatesQuery();
  const { data: seasonData } = useSeasonListQuery();
  const apply = useApplyPlanningTemplateMutation();
  const disciplinesQuery = useSportDisciplinesQuery('selectable');
  const [applyTarget, setApplyTarget] = useState<TemplateApplyTarget | null>(null);
  const needle = query.trim().toLowerCase();
  const items: LibraryItem[] = (data?.items ?? [])
    .filter((template) => !needle || template.name.toLowerCase().includes(needle))
    .map((template) => ({
      id: template.id,
      name: template.name,
      kind: 'plan',
      sport:
        template.disciplineSummary
          .map(
            (summary) =>
              disciplinesQuery.data?.find(
                (discipline) => discipline.id === summary.sportDisciplineId,
              )?.name,
          )
          .filter((name): name is string => Boolean(name))
          .join(', ') || 'Sin modalidades',
      durationMin: template.durationDays * 24 * 60,
      description: `${template.plan.macros.length} macrociclos · plantilla relativa`,
      tags: ['template'],
      updatedAtUtc: template.updatedAtUtc,
    }));

  const handleOpen = (item: LibraryItem) => {
    const template = data?.items.find((candidate) => candidate.id === item.id);
    if (template)
      setApplyTarget({
        id: template.id,
        name: template.name,
        durationDays: template.durationDays,
      });
  };

  const handleApply = (templateId: string, seasonId: string, startDate: string, name: string) => {
    apply.mutate(
      { templateId, seasonId, startDate, name },
      { onSuccess: () => setApplyTarget(null) },
    );
  };

  return (
    <LibraryView
      items={items}
      loading={isPending}
      error={isError || apply.isError}
      query={query}
      onQueryChange={setQuery}
      onOpen={handleOpen}
      seasons={(seasonData?.seasons ?? []).map((season) => ({
        id: season.id,
        name: season.name,
        startDate: season.start_date,
        endDate: season.end_date,
      }))}
      applyTarget={applyTarget}
      applyPending={apply.isPending}
      onApplyClose={(open) => !open && setApplyTarget(null)}
      onApply={handleApply}
    />
  );
}

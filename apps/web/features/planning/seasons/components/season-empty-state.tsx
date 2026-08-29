'use client';

// Estado vacío de la sección /season/<seasonSlug>/… — PRIMER USO.
//
// Un usuario sin ninguna temporada no tiene slug al que canonicalizar: antes el
// layout intentaba rebotar a la temporada activa (que no existía), redirigía a
// un slug vacío y entraba en bucle de `router.replace` → error boundary (React
// error 185, "Maximum update depth exceeded"). Ahora el layout renderiza ESTA
// pantalla y no navega.
//
// Copy reutilizado de `seasons.empty_*` / `seasons.new_season` (ya traducido en
// los 7 locales de PLANNING_DICTIONARIES), y misma alta que el selector del
// top-nav (NewSeasonModal + useCreateSeasonMutation).

import { readSubject } from '@/lib/coaching/subject';
import { useViewerRole } from '@/lib/coaching/use-viewer-role';
import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { useDict } from '@/lib/i18n/provider';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Icon, Text } from '@/shared/ui';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';

import { useCreateSeasonMutation } from '../api/queries';
import { buildSeasonSlug, withSeasonSlug } from '../lib/season-slug';
import { useSeasonStore } from '../season-store';
import { CoachOwnSeasonEmptyState } from './coach-own-season-empty-state';
import { NewSeasonModal } from './new-season-modal';

export function SeasonEmptyState() {
  const t = useDict(PLANNING_DICTIONARIES).seasons;
  const router = useLocalizedRouter();
  const searchParams = useSearchParams();
  const subject = readSubject(searchParams);
  const viewerRole = useViewerRole();
  const [modalOpen, setModalOpen] = useState(false);
  const upsertSeason = useSeasonStore((s) => s.upsertSeason);
  const setActiveSeason = useSeasonStore((s) => s.setActiveSeason);

  if (viewerRole.isCoach && subject.kind === 'self') {
    return <CoachOwnSeasonEmptyState />;
  }

  const createMutation = useCreateSeasonMutation({
    onSuccess: (created) => {
      upsertSeason({
        id: created.id,
        name: created.name,
        sportId: created.sport_id ?? undefined,
        athlete_id: created.athlete_id,
        group_id: created.group_id,
      });
      setActiveSeason(created.id);
      const base = withSeasonSlug(ROUTES.app.season.bySeason.plan(), buildSeasonSlug(created));
      router.push(base);
      setModalOpen(false);
    },
  });

  return (
    <div className="px-4 py-10 lg:px-6" data-testid="season-empty-state">
      <div
        className="mx-auto flex max-w-[720px] flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-6 pb-20 pt-[72px] text-center"
        role="status"
      >
        <span className="flex size-24 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
          <Icon name="seasons" size={38} />
        </span>
        <Text as="h1" family="display" size="lg" weight="bold" tone="strong">
          {t.empty_title}
        </Text>
        <Text as="p" size="sm" tone="muted" className="max-w-md">
          {t.empty_body}
        </Text>
        <Button
          eventId="planning.season.create"
          variant="primary"
          size="md"
          iconLeft={<Icon name="plus" size={16} />}
          onClick={() => setModalOpen(true)}
          className="mt-1"
        >
          {t.new_season}
        </Button>
      </div>

      <NewSeasonModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        submitting={createMutation.isPending}
        submitError={createMutation.error}
        initialAthleteId={subject.kind === 'athlete' ? subject.id : null}
        initialGroupId={subject.kind === 'group' ? subject.id : null}
        onSubmit={(body) => createMutation.mutate(body)}
      />
    </div>
  );
}

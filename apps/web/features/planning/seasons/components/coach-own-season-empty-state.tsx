'use client';

import { useLocalizedRouter } from '@/lib/i18n/navigation';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Icon, Text } from '@/shared/ui';

export function CoachOwnSeasonEmptyState() {
  const router = useLocalizedRouter();

  return (
    <div className="px-4 py-10 lg:px-6" data-testid="coach-own-season-empty">
      <div
        className="mx-auto flex max-w-[720px] flex-col items-center gap-4 rounded-[var(--radius-lg)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-6 pb-20 pt-[72px] text-center"
        role="status"
      >
        <span className="flex size-24 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-muted)]">
          <Icon name="briefcase" size={38} />
        </span>
        <Text as="h1" family="display" size="lg" weight="bold" tone="strong">
          Estás en modo Entrenador
        </Text>
        <Text as="p" size="sm" tone="muted" className="max-w-md">
          Para ver tu propia temporada, cambia a tu perfil de Deportista desde el menú superior. En
          modo Entrenador puedes ver la temporada de tus atletas. Si aún no tienes atletas,
          invítalos desde tu Roster.
        </Text>
        <Button
          eventId="planning.season.coach_empty_roster"
          variant="primary"
          size="md"
          iconLeft={<Icon name="users" size={16} />}
          onClick={() => router.push(ROUTES.app.athletes())}
          className="mt-1"
        >
          Ir a mis deportistas
        </Button>
      </div>
    </div>
  );
}

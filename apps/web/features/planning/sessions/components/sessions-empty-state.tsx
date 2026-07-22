'use client';

import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Heading, Icon, Text } from '@/shared/ui';
import Link from 'next/link';

interface SessionsEmptyStateProps {
  seasonSlug: string;
}

export function SessionsEmptyState({ seasonSlug }: SessionsEmptyStateProps) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in-95 duration-500">
      <div className="mb-6 rounded-full bg-primary/10 p-6">
        <Icon name="calendar" className="h-12 w-12 text-primary" />
      </div>

      <Heading level={4} className="mb-2 text-foreground">
        Aún no hay sesiones programadas
      </Heading>

      <Text tone="muted" className="mb-8 max-w-md">
        Comienza a planificar tu temporada creando tu primera sesión de entrenamiento o utiliza
        nuestro asistente SIKU para generar una estructura inteligente.
      </Text>

      <div className="flex flex-col gap-4 sm:flex-row">
        <Button
          eventId="planning.session.empty.assistant"
          asChild
          variant="primary"
          size="lg"
          className="gap-2 transition-transform hover:scale-105"
        >
          <Link
            href={withSeasonSlug(
              ROUTES.app.season.bySeason.sessions.create.assistant(),
              seasonSlug,
            )}
          >
            <Icon name="sparkles" className="h-4 w-4" />
            Crear con Asistente
          </Link>
        </Button>
        <Button
          eventId="planning.session.empty.manual"
          asChild
          variant="secondary"
          size="lg"
          className="gap-2 transition-transform hover:scale-105"
        >
          {/*
            Antes apuntaba a un segmento `sessions/new` que NO existe en app/: era un 404.
            Se redirige al editor de sesiones, que es la superficie de alta manual que sí
            existe hoy. Si el diseño pide una pantalla propia de creación manual, hay que
            crearla y declararla en lib/routes/config.ts antes de enlazarla.
          */}
          <Link href={withSeasonSlug(ROUTES.app.season.bySeason.sessions.editor(), seasonSlug)}>
            <Icon name="plus" className="h-4 w-4" />
            Creación Manual
          </Link>
        </Button>
      </div>
    </div>
  );
}

'use client';

import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { ROUTES } from '@/lib/routes/gen';
import { Button, Heading, Text } from '@/shared/ui';
import Link from 'next/link';

interface SessionsEmptyStateProps {
  seasonSlug: string;
  /**
   * Alta de la sesión (POST training-sessions). La dispara la página, que es quien
   * resuelve el identificador de temporada; al volver el 201 navega al editor con
   * el id real. Sin este callback el editor abriría en blanco y sin sesión.
   */
  onCreateSession?: () => void;
  creating?: boolean;
  error?: string | null;
}

export function SessionsEmptyState({
  seasonSlug,
  onCreateSession,
  creating,
  error,
}: SessionsEmptyStateProps) {
  return (
    <div className="flex h-full w-full flex-col items-center justify-center p-8 text-center animate-in fade-in zoom-in-95 duration-500">
      <div className="flex max-w-2xl flex-col items-center justify-center space-y-6">
        <Text className="text-xs font-extrabold uppercase tracking-widest text-[color:var(--color-text-faint)]">
          EMPIEZA AQUÍ
        </Text>

        <Heading
          level={1}
          className="text-4xl md:text-5xl font-extrabold tracking-tight text-foreground"
        >
          Crea tu primera sesión
          <br />
          de entrenamiento
        </Heading>

        <Text tone="muted" className="max-w-lg text-lg">
          Desde cero, a partir de una plantilla oficial o con SIKU. Estructura tus bloques, zonas y
          materiales en minutos.
        </Text>

        <div className="mt-4 flex flex-col gap-4 sm:flex-row">
          <Button
            eventId="planning.session.empty.manual"
            variant="primary"
            size="lg"
            className="rounded-full font-semibold"
            onClick={onCreateSession}
            disabled={!onCreateSession || creating}
          >
            {creating ? 'Creando sesión…' : '+ Nueva sesión'}
          </Button>

          <Button
            eventId="planning.session.empty.assistant"
            asChild
            variant="secondary"
            size="lg"
            className="rounded-full font-semibold"
          >
            <Link
              href={withSeasonSlug(
                ROUTES.app.season.bySeason.sessions.create.assistant(),
                seasonSlug,
              )}
            >
              Generar con SIKU
            </Link>
          </Button>
        </div>

        {error && (
          <Text tone="muted" className="text-sm text-[color:var(--color-danger)]">
            {error}
          </Text>
        )}
      </div>
    </div>
  );
}

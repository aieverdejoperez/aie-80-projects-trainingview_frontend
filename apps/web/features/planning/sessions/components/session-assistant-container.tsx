// Contenedor del alta de sesión asistida: catálogo, filtrado, agrupación y navegación.
//
// Dos pasos sobre la misma ruta:
//   1. elegir DEPORTE  (Figma 17824-10135) — `session-assistant-view.tsx`
//   2. describirle la sesión a SIKU        — `session-assistant-prompt.tsx`
//
// Los deportes salen del catálogo real (`GET /sports-catalog/sports`), no de una lista
// escrita a mano: ese cruce de listas que no coinciden es el gap que cierra
// `shared/sports-catalog`. La sección de cada deporte también sale de ahí
// (`sport-groups.ts`): un mapa de secciones escrito en la pantalla es justo la lista
// suelta que el guard `audit-catalog-literals` existe para impedir.

'use client';

import { resolveSeasonIdFromSlug, useSeasonListQuery } from '@/features/planning/seasons';
import { withSeasonSlug } from '@/features/planning/seasons/lib/season-slug';
import { buildNewSessionRequest, useCreateSessionMutation } from '@/features/planning/sessions';
import type { SessionBlock } from '@/features/planning/sessions/api/contracts/sessions.contract';
import { useSikuStream } from '@/features/siku/api/queries';
import { SIKU_QUICK_PROMPTS } from '@/lib/data/session-editor-mocks';
import type { ChatMessage } from '@/lib/data/session-editor-types';
import { useAthleteProfileQuery } from '@/shared/athlete-profile';
import { ROUTES } from '@/lib/routes/gen';
import {
  SPORT_GROUPS,
  normalizeSportCode,
  sportGlyphForCode,
  sportGroupIdForCode,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { useRouter } from 'next/navigation';
import { useCallback, useMemo, useState } from 'react';
import { SessionAssistantPrompt } from './session-assistant-prompt';
import { SessionAssistantView } from './session-assistant-view';
import type { AssistantSportGroup, AssistantSportOption } from './session-assistant-view-props';

interface SessionAssistantContainerProps {
  seasonSlug: string;
}

/** Coincidencia del buscador sin tildes ni mayúsculas: "natacion" encuentra "Natación". */
function matchesQuery(sport: AssistantSportOption, needle: string): boolean {
  if (!needle) return true;
  return (
    normalizeSportCode(sport.name).includes(needle) ||
    normalizeSportCode(sport.code).includes(needle)
  );
}

export function SessionAssistantContainer({ seasonSlug }: SessionAssistantContainerProps) {
  const router = useRouter();
  const sportsQuery = useSportsQuery();

  const [query, setQuery] = useState('');
  const [selectedSportId, setSelectedSportId] = useState<string | null>(null);
  const [step, setStep] = useState<'sport' | 'prompt'>('sport');

  /** Deportes activos del catálogo, ya con su pictograma resuelto. */
  const options = useMemo<AssistantSportOption[]>(
    () =>
      (sportsQuery.data ?? [])
        .filter((sport) => sport.isActive)
        .map((sport) => ({
          id: sport.id,
          code: sport.code,
          name: sport.name,
          glyph: sportGlyphForCode(sport.code),
        })),
    [sportsQuery.data],
  );

  const groups = useMemo<AssistantSportGroup[]>(() => {
    const needle = normalizeSportCode(query);
    const visible = options.filter((sport) => matchesQuery(sport, needle));
    // Se recorren las secciones en su orden fijo y se descartan las vacías: una
    // cabecera "AGUA" sin tarjetas debajo sólo confunde.
    return SPORT_GROUPS.map((group) => ({
      id: group.id,
      label: group.label,
      sports: visible.filter((sport) => sportGroupIdForCode(sport.code) === group.id),
    })).filter((group) => group.sports.length > 0);
  }, [options, query]);

  const selectedSport = useMemo(
    () => options.find((sport) => sport.id === selectedSportId) ?? null,
    [options, selectedSportId],
  );

  const goToEditor = useCallback(
    (sportCode?: string) => {
      const editor = withSeasonSlug(ROUTES.app.season.bySeason.sessions.editor(), seasonSlug);
      router.push(sportCode ? `${editor}?sport=${encodeURIComponent(sportCode)}` : editor);
    },
    [router, seasonSlug],
  );

  if (step === 'prompt') {
    return (
      <SessionAssistantPrompt
        seasonSlug={seasonSlug}
        sport={selectedSport}
        onBack={() => setStep('sport')}
        // Hasta que el backend devuelva el id de la sesión generada no se puede abrir
        // el editor por id: se vuelve al listado de la temporada, que es donde acaba
        // de aparecer. Inventarse un id sería peor.
        onGenerated={() =>
          router.push(withSeasonSlug(ROUTES.app.season.bySeason.sessions(), seasonSlug))
        }
      />
    );
  }

  return (
    <SessionAssistantView
      groups={groups}
      selectedSportId={selectedSportId}
      query={query}
      isLoading={sportsQuery.isPending}
      isError={sportsQuery.isError}
      isEmpty={!sportsQuery.isPending && !sportsQuery.isError && groups.length === 0}
      onQueryChange={setQuery}
      onSelectSport={setSelectedSportId}
      onBack={() => router.back()}
      onSkip={() => goToEditor()}
      onContinue={() => {
        if (!selectedSport) return;
        setStep('prompt');
      }}
      onRetry={() => void sportsQuery.refetch()}
    />
  );
}

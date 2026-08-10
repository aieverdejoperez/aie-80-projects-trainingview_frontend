// figma-frame: /season/[seasonSlug]/sessions/create/assistant
//
// Paso 1 del alta de sesión: elegir deporte (Figma 17824-10135). Es la pantalla a la
// que lleva el botón "Nueva sesión" de la cabecera del planificador.
//
// Vista PURA: recibe las secciones ya agrupadas y filtradas. Todo lo que sea catálogo,
// filtrado o navegación vive en el contenedor.

'use client';

import { SESSION_ASSISTANT_DICTIONARIES } from '@/lib/i18n/dictionaries/session-assistant';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Spinner, SportGlyph, Text } from '@/shared/ui';
import { ArrowLeft, ArrowRight, Search } from 'lucide-react';
import type {
  AssistantSportOption,
  SessionAssistantViewProps,
} from './session-assistant-view-props';

/** Tarjeta de deporte: 150x120, radio 18, icono circular de 48 con glifo de 26. */
function SportCard({
  sport,
  selected,
  onSelect,
}: {
  sport: AssistantSportOption;
  selected: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      // `aria-pressed` en vez de `aria-selected`: son botones de una rejilla de
      // selección, no pestañas. Además es lo que distingue las tarjetas de deporte
      // de los demás botones de la pantalla cuando se consulta por rol.
      aria-pressed={selected}
      data-event-id="planning.session.assistant.select_sport"
      onClick={onSelect}
      className={cn(
        'flex h-[120px] w-[150px] shrink-0 flex-col items-center justify-center gap-2.5 rounded-[18px] px-2.5 py-3.5 transition-colors duration-150 ease-out outline-none focus-visible:ring-2 focus-visible:ring-[color:var(--color-text-strong)] focus-visible:ring-offset-2',
        selected
          ? 'border-2 border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)]'
          : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] hover:border-[color:var(--color-label)]',
      )}
    >
      <span
        className={cn(
          'flex size-12 shrink-0 items-center justify-center rounded-full',
          selected
            ? 'bg-[color:var(--color-primary)]'
            : 'border border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
        )}
      >
        {/* Sin glifo reconocido se pinta el genérico del propio SportGlyph: nunca el
            pictograma de otro deporte. */}
        <SportGlyph
          name={sport.glyph}
          size={26}
          className="text-[color:var(--color-text-strong)]"
        />
      </span>
      <span className="text-center font-[family-name:var(--font-display)] text-[15px] font-bold leading-[19px] text-[color:var(--color-text-strong)]">
        {sport.name}
      </span>
    </button>
  );
}

export function SessionAssistantView({
  groups,
  selectedSportId,
  query,
  isLoading,
  isError,
  isEmpty,
  onQueryChange,
  onSelectSport,
  onBack,
  onSkip,
  onContinue,
  onRetry,
}: SessionAssistantViewProps) {
  const t = useDict(SESSION_ASSISTANT_DICTIONARIES);

  return (
    <div className="flex min-h-full w-full flex-col gap-6 px-9 py-5">
      {/* Pregunta + buscador */}
      <div className="flex flex-col items-stretch gap-3 md:flex-row md:items-center md:gap-8">
        <h2 className="shrink-0 font-[family-name:var(--font-display)] text-[19px] font-semibold text-[color:var(--color-text-strong)]">
          {t.question}
        </h2>
        <div className="flex flex-1 items-center gap-2.5 rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-[11px] focus-within:border-[color:var(--color-label)]">
          <Search size={16} strokeWidth={2} className="shrink-0 text-[color:var(--color-label)]" />
          <input
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t.search_placeholder}
            aria-label={t.search_label}
            className="w-full bg-transparent text-sm text-[color:var(--color-text-strong)] outline-none placeholder:text-[color:var(--color-label)]"
          />
        </div>
      </div>

      {/* Secciones */}
      <div className="flex flex-1 flex-col gap-[22px]">
        {isLoading && (
          <div className="flex flex-1 items-center justify-center py-16">
            <Spinner size="lg" className="text-[color:var(--color-primary)]" />
          </div>
        )}

        {/* El catálogo es el contenido de esta pantalla: si falla, no se puede elegir
            nada, así que se dice y se ofrece reintentar en vez de pintar una rejilla
            vacía que parece que no hay deportes. */}
        {isError && !isLoading && (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-16 text-center">
            <Text className="text-sm text-[color:var(--color-danger)]">{t.error_body}</Text>
            <button
              type="button"
              data-event-id="planning.session.assistant.retry"
              onClick={onRetry}
              className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-[11px] text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
            >
              {t.retry}
            </button>
          </div>
        )}

        {isEmpty && !isLoading && !isError && (
          <div className="flex flex-1 items-center justify-center py-16">
            <Text tone="muted" className="text-sm">
              {t.empty_no_match} «{query}».
            </Text>
          </div>
        )}

        {!isLoading &&
          !isError &&
          groups.map((group) => (
            <section key={group.id} className="flex flex-col gap-3">
              <h3 className="font-[family-name:var(--font-body)] text-xs font-semibold uppercase tracking-[0.8px] text-[color:var(--color-label)]">
                {group.label}
              </h3>
              <div className="flex flex-wrap items-start gap-3.5">
                {group.sports.map((sport) => (
                  <SportCard
                    key={sport.id}
                    sport={sport}
                    selected={sport.id === selectedSportId}
                    onSelect={() => onSelectSport(sport.id)}
                  />
                ))}
              </div>
            </section>
          ))}
      </div>

      {/* Pie */}
      <div className="flex items-center justify-between gap-3 pt-2">
        <button
          type="button"
          data-event-id="planning.session.assistant.back"
          onClick={onBack}
          className="flex items-center gap-2 rounded-[10px] px-4 py-[11px] text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
        >
          <ArrowLeft size={15} strokeWidth={2} />
          {t.back}
        </button>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            data-event-id="planning.session.assistant.skip"
            onClick={onSkip}
            className="rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-[11px] text-sm font-semibold text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            {t.skip}
          </button>
          <button
            type="button"
            data-event-id="planning.session.assistant.continue"
            onClick={onContinue}
            // Sin deporte elegido no hay nada que continuar. Se deja visible y
            // deshabilitado, no escondido: así se ve que el paso existe.
            disabled={!selectedSportId}
            className="flex items-center gap-2 rounded-[10px] bg-[color:var(--color-primary)] px-4 py-[11px] text-sm font-semibold text-[color:var(--color-on-primary)] transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <ArrowRight size={15} strokeWidth={2} />
            {t.continue_}
          </button>
        </div>
      </div>
    </div>
  );
}

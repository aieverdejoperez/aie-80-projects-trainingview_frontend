import { PLANNING_DICTIONARIES } from '@/lib/i18n/dictionaries/planning';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { Button, SportGlyph } from '@/shared/ui';
import { ChevronLeft, ChevronRight, Layers, Plus, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { WeeklyPlannerViewProps } from '../weekly-planner-view-props';
import { GripDots, useSportColorResolver, useSportGlyphResolver } from './planner-atoms';

export function LibraryPanel({
  libraryItems,
  selectedSportId,
  onSelectSport,
  sportsList,
  onClose,
  onCreateSession,
}: {
  libraryItems: WeeklyPlannerViewProps['libraryItems'];
  selectedSportId: string;
  onSelectSport: (id: string) => void;
  sportsList: {
    id: string;
    label: string;
    sportId: string;
    colorHex?: string | null;
  }[];
  onClose?: () => void;
  onCreateSession?: WeeklyPlannerViewProps['onCreateSession'];
}) {
  const resolveColor = useSportColorResolver();
  const resolveGlyph = useSportGlyphResolver();
  const dict = useDict(PLANNING_DICTIONARIES);
  const [startIndex, setStartIndex] = useState(0);

  // Mantiene la vista en la página del deporte seleccionado inicialmente si se abre el panel
  useEffect(() => {
    const idx = sportsList.findIndex(
      (s) => s.id === selectedSportId || (selectedSportId === '' && s.sportId === 'swimming'),
    );
    if (idx >= 0) {
      setStartIndex(Math.floor(idx / 4) * 4);
    }
  }, [selectedSportId, sportsList]);

  const maxIndex = Math.max(0, sportsList.length - 4);

  const handlePrevPage = () => {
    setStartIndex((prev) => Math.max(0, prev - 4));
  };

  const handleNextPage = () => {
    setStartIndex((prev) => Math.min(maxIndex, prev + 4));
  };

  const visibleSports = sportsList.slice(startIndex, startIndex + 4);

  return (
    <aside className="flex w-[340px] shrink-0 flex-col rounded-[24px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 gap-3.5 overflow-hidden shadow-md transition-all duration-300">
      {/* Header — 1:1 Figma Screenshot */}
      <div className="flex items-center justify-between px-1">
        <div className="flex items-center gap-2.5">
          <Layers size={22} className="text-[color:var(--color-text-strong)]" />
          <span className="text-base font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
            Biblioteca Sesiones
          </span>
        </div>
        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={onClose}
          className="flex size-[36px] items-center justify-center rounded-[12px] border border-[color:var(--color-border)] bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-border)] p-0 transition-all hover:rotate-90 duration-200"
        >
          <X size={18} strokeWidth={2} />
        </Button>
      </div>

      {/* 4 Sport Filter Cards — 1:1 Match with user image */}
      <div className="flex items-center gap-1.5 w-full">
        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={handlePrevPage}
          disabled={startIndex === 0}
          className="text-[color:var(--color-text-muted)] shrink-0 hover:text-[color:var(--color-text-strong)] p-1 h-auto transition-transform active:scale-90 disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronLeft size={18} />
        </Button>

        <div className="grid grid-cols-4 gap-2 flex-1">
          {visibleSports.map((sport) => {
            const isActive =
              sport.id === selectedSportId ||
              (selectedSportId === '' && sport.sportId === 'swimming');
            const sportColor = resolveColor(sport.sportId);
            return (
              <Button
                key={sport.id}
                variant="ghost"
                eventId="planning.session.create"
                onClick={() => onSelectSport(sport.id)}
                // Marca la selección para lectores de pantalla y, con ella, el primitivo
                // `Button` desactiva su hover en el chip ya elegido.
                aria-pressed={isActive}
                style={isActive ? { backgroundColor: sport.colorHex || sportColor } : undefined}
                className={cn(
                  'flex flex-col items-center justify-center gap-0.5 rounded-[18px] py-1.5 px-1 transition-all duration-200 active:scale-95 text-center h-[68px] w-full border-0',
                  isActive
                    ? 'text-white shadow-sm'
                    : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-border)]/50 hover:text-[color:var(--color-text-strong)]',
                )}
              >
                <SportGlyph
                  name={resolveGlyph(sport.sportId) as never}
                  size={26}
                  className={isActive ? 'text-white' : 'text-[color:var(--color-text-strong)]'}
                />
                <span
                  className={cn(
                    'text-xs font-bold leading-none truncate w-full text-center',
                    isActive ? 'text-white' : 'text-[color:var(--color-text-muted)]',
                  )}
                >
                  {sport.label}
                </span>
              </Button>
            );
          })}
        </div>

        <Button
          variant="ghost"
          eventId="planning.session.create"
          onClick={handleNextPage}
          disabled={startIndex >= maxIndex}
          className="text-[color:var(--color-text-muted)] shrink-0 hover:text-[color:var(--color-text-strong)] p-1 h-auto transition-transform active:scale-90 disabled:opacity-30 disabled:pointer-events-none"
        >
          <ChevronRight size={18} />
        </Button>
      </div>

      {/* Divider */}
      <div className="h-px w-full bg-[color:var(--color-border)]/60 my-0.5" />

      {/* Library items list — Exactly 3 items 1:1 screenshot */}
      <div className="flex flex-1 flex-col gap-2.5 max-h-[225px] overflow-y-auto pr-0.5 py-1">
        {(libraryItems ?? []).length === 0 ? (
          <div className="flex flex-1 items-center justify-center px-4 py-8 text-center text-xs text-[color:var(--color-text-muted)]">
            Aún no tienes sesiones guardadas en la biblioteca.
          </div>
        ) : (
          (libraryItems ?? []).map((item) => (
            <div
              key={item.id}
              role="button"
              tabIndex={0}
              draggable={true}
              onDragStart={(e) => {
                const payload = JSON.stringify({ type: 'library-item', item });
                e.dataTransfer.setData('application/json', payload);
                e.dataTransfer.setData('text/plain', payload);
                e.dataTransfer.effectAllowed = 'copy';
              }}
              onClick={() => onCreateSession?.(item)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  onCreateSession?.(item);
                }
              }}
              className="group flex cursor-grab active:cursor-grabbing items-center gap-3 rounded-[18px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-3 transition-all duration-200 hover:-translate-y-0.5 hover:shadow-xs hover:border-[color:var(--color-label)] active:translate-y-0 active:scale-[0.98] shadow-2xs h-[66px] shrink-0"
            >
              <GripDots className="shrink-0 text-[color:var(--color-label)] transition-colors group-hover:text-[color:var(--color-text-strong)]" />

              {/* Light gray rounded square for sport icon or colored if we have it */}
              <span
                className={cn(
                  'flex size-[42px] shrink-0 items-center justify-center rounded-[14px] transition-transform group-hover:scale-105',
                  !item.colorHex && 'bg-[color:var(--color-surface-inset)]',
                )}
                style={item.colorHex ? { backgroundColor: item.colorHex } : undefined}
              >
                <SportGlyph
                  name={resolveGlyph(item.sportId ?? 'swimming') as never}
                  size={22}
                  className={item.colorHex ? 'text-white' : 'text-[color:var(--color-text-strong)]'}
                />
              </span>

              {/* Title & Detail */}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-bold text-[color:var(--color-text-strong)] leading-tight">
                  {item.title}
                </p>
                <p className="truncate text-xs font-medium text-[color:var(--color-text-muted)] mt-0.5">
                  {item.detail}
                </p>
              </div>

              {/* Plus button inside light gray rounded square */}
              <Button
                variant="ghost"
                eventId="planning.session.create"
                onClick={(e) => {
                  e.stopPropagation();
                  onCreateSession?.(item);
                }}
                className="flex size-[36px] shrink-0 items-center justify-center rounded-[12px] bg-[color:var(--color-surface-inset)] border border-transparent p-0 hover:bg-[color:var(--color-border)] hover:scale-105 transition-all"
              >
                <Plus size={18} strokeWidth={2} className="text-[color:var(--color-text-strong)]" />
              </Button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}

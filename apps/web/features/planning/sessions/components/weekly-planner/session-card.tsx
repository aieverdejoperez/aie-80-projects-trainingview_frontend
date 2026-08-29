import { cn } from '@/lib/utils/cn';
import { SportGlyph } from '@/shared/ui';
import { Play } from 'lucide-react';
import { useState } from 'react';
import type { WeeklyPlannerViewProps } from '../weekly-planner-view-props';
import { GripDots, useSportColorResolver, useSportGlyphResolver } from './planner-atoms';

export function SessionCard({
  session,
  isSelected,
  onSelect,
  onDragStateChange,
}: {
  session: WeeklyPlannerViewProps['sessions'][number];
  isSelected: boolean;
  onSelect: () => void;
  /** Avisa al planificador de que esta tarjeta empieza (true) o termina (false) de arrastrarse. */
  onDragStateChange?: (
    dragging: boolean,
    session?: WeeklyPlannerViewProps['sessions'][number],
  ) => void;
}) {
  const resolveColor = useSportColorResolver();
  const resolveGlyph = useSportGlyphResolver();
  const sportColor = resolveColor(session.sportId ?? 'running');
  const [isDragging, setIsDragging] = useState(false);

  return (
    <div
      role="button"
      tabIndex={0}
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData(
          'application/json',
          JSON.stringify({ type: 'move-session', session }),
        );
        e.dataTransfer.effectAllowed = 'move';
        // Fantasma de arrastre: la tarjeta ENTERA como imagen, en vez del recorte
        // translúcido y descuadrado que genera el navegador por su cuenta. El offset
        // (18,18) deja el puntero sobre el chip del deporte, que es de donde se agarra.
        e.dataTransfer.setDragImage(e.currentTarget, 18, 18);
        setIsDragging(true);
        onDragStateChange?.(true, session);
      }}
      onDragEnd={() => {
        setIsDragging(false);
        onDragStateChange?.(false);
      }}
      onClick={onSelect}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') onSelect();
      }}
      className={cn(
        // Figma 18869:31632 — tarjeta compacta: 10px de radio, 9/8 de padding, chip de
        // deporte de 22px. Antes era 14px de radio con chip de 34px y sangría de 42px.
        'group flex w-full cursor-grab active:cursor-grabbing flex-col gap-1.5 rounded-[10px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-2 text-left transition-all duration-200 ease-out transform active:scale-[0.98]',
        isSelected ? 'shadow-md' : 'hover:border-[color:var(--color-label)] hover:shadow-xs',
        // Mientras se arrastra, el original se queda como "hueco" para que se vea de dónde
        // sale la tarjeta sin competir con el fantasma que sigue al cursor.
        isDragging && 'opacity-40 border-dashed shadow-none',
      )}
      style={{
        borderColor: isSelected
          ? `color-mix(in srgb, ${sportColor || 'var(--color-primary)'} 55%, var(--color-border))`
          : undefined,
        boxShadow: isSelected
          ? `inset 0 0 0 1px color-mix(in srgb, ${sportColor || 'var(--color-primary)'} 45%, transparent)`
          : undefined,
        backgroundColor: isSelected
          ? `color-mix(in srgb, ${sportColor || 'var(--color-surface-muted)'} 6%, var(--color-surface))`
          : undefined,
      }}
    >
      {/* Chip de deporte · (título + duración·Load) · grip, en UNA fila centrada
          verticalmente. El grip estaba metido dentro de la fila del título, así que
          `self-center` lo centraba respecto a esa fila de 22px y no respecto a la tarjeta:
          quedaba pegado arriba. Ahora es hermano del bloque de texto y sí queda centrado. */}
      <div className="flex items-center gap-2">
        <span
          className="flex size-[22px] shrink-0 items-center justify-center rounded-[7px] text-white"
          style={{ backgroundColor: sportColor }}
        >
          <SportGlyph
            name={resolveGlyph(session.sportId ?? 'running') as never}
            size={14}
            className="text-white"
          />
        </span>
        <div className="flex min-w-0 flex-1 flex-col gap-1">
          <div className="flex items-center gap-1.5">
            <span className="truncate text-sm font-extrabold leading-tight text-[color:var(--color-text-strong)]">
              {session.title}
            </span>
            {session.isPlayable && (
              <div
                className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-primary)]/10 text-[color:var(--color-olive)]"
                title="Esta sesión está planificada y puede ser programada/reproducida"
              >
                <Play size={10} className="ml-0.5 fill-current" />
              </div>
            )}
          </div>
          {/* La segunda línea es el dato que más se consulta (duración y carga): sube a 12px
              semibold y al gris de texto, en vez de 10,5px medium en gris de etiqueta, que
              apenas se leía. */}
          <div className="flex items-center justify-between gap-2">
            <span className="truncate text-xs font-semibold leading-tight text-[color:var(--color-text-muted)]">
              {session.detail}
            </span>
            <div
              className="flex items-end gap-[2px] h-3 shrink-0"
              title={`Carga SIKU - Neuro: ${session.neuromuscularLoad || 0} | Cardio: ${session.cardiovascularLoad || 0} | Metab: ${session.metabolicLoad || 0}`}
            >
              <div
                className="w-1.5 bg-purple-500 rounded-[1px]"
                style={{
                  height: `${Math.max(20, Math.min(100, session.neuromuscularLoad || 0))}%`,
                }}
              />
              <div
                className="w-1.5 bg-rose-500 rounded-[1px]"
                style={{
                  height: `${Math.max(20, Math.min(100, session.cardiovascularLoad || 0))}%`,
                }}
              />
              <div
                className="w-1.5 bg-amber-500 rounded-[1px]"
                style={{
                  height: `${Math.max(20, Math.min(100, session.metabolicLoad || 0))}%`,
                }}
              />
            </div>
          </div>
        </div>
        <GripDots className="shrink-0 text-[color:var(--color-label)] transition-colors group-hover:text-[color:var(--color-text-strong)]" />
      </div>
    </div>
  );
}

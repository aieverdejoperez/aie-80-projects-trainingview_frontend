'use client';

// CMP-R012.C001-EDITOR-SportProfileBar — fila de perfil deportivo.
// Sport · Specific Sport · Intensity Zones Profile · Material Profile.
// Patrón: avatar de deporte (color del catálogo, `colorHex`) + 4 pill-selects.

import { INTENSITY_PROFILES, MATERIAL_PROFILES } from '@/lib/data/session-editor-mocks';
import { useSessionEditorStore } from '@/lib/data/session-editor-store';
import { cn } from '@/lib/utils/cn';
import {
  sportColor,
  sportGlyphForCode,
  useSportDisciplinesQuery,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { AutoSkeleton } from '@/shared/ui';
import { SportGlyph } from '@/shared/ui/primitives/sport-glyph';
import * as Popover from '@radix-ui/react-popover';
import { Activity, Check, ChevronDown } from 'lucide-react';
import { useMemo } from 'react';

// Color e icono son PRESENTACIÓN, pero ya no se inventan aquí: el pictograma sale del
// set estático del FE por `code` (shared/sports-catalog) y el COLOR lo sirve el propio
// catálogo en `colorHex`. Antes había dos mapas escritos a mano en inglés que no
// casaban con los codes reales (`natacion`, `ciclismo`…) y caían a `?? Waves`, así que
// TODOS los deportes salían con la ola de natación.
//
// Un deporte que el FE no reconoce se pinta NEUTRO: icono genérico y gris. Sigue
// siendo seleccionable — lo que no hace es disfrazarse de otro deporte.
function SportAvatarGlyph({ code, className }: { code: string | undefined; className?: string }) {
  const glyph = sportGlyphForCode(code);
  // `data-sport-glyph` deja el veredicto visible en el DOM: qué pictograma se eligió,
  // o `generic` si el FE no reconoce el deporte. Es lo que asertan los tests.
  if (!glyph) return <Activity className={className} data-sport-glyph="generic" aria-hidden />;
  return <SportGlyph name={glyph} className={className} data-sport-glyph={glyph} />;
}

interface PillProps {
  label: string;
  value: React.ReactNode;
  ariaLabel: string;
  className?: string;
  children: React.ReactNode;
  disabled?: boolean;
}

function Pill({ label, value, ariaLabel, className, children, disabled }: PillProps) {
  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={ariaLabel}
        disabled={disabled}
        className={cn(
          'group flex h-9 min-w-0 flex-1 items-center justify-between gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-xs font-medium text-[color:var(--color-text)]',
          'transition-[border-color,background-color,box-shadow] duration-150 outline-none',
          'hover:border-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:shadow-[var(--shadow-sm)]',
          'focus-visible:border-[color:var(--color-primary)] focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary-soft)]',
          'data-[state=open]:border-[color:var(--color-primary)] data-[state=open]:ring-2 data-[state=open]:ring-[color:var(--color-primary-soft)] data-[state=open]:bg-[color:var(--color-surface)]',
          'disabled:cursor-not-allowed disabled:opacity-50 disabled:hover:shadow-none',
          className,
        )}
      >
        <span className="flex min-w-0 flex-col items-start truncate text-left">
          <span className="text-3xs font-semibold uppercase tracking-widest leading-tight text-[color:var(--color-text-muted)]">
            {label}
          </span>
          <span className="max-w-full truncate text-sm font-semibold leading-tight text-[color:var(--color-text-strong)]">
            {value}
          </span>
        </span>
        <ChevronDown
          className="h-4 w-4 shrink-0 text-[color:var(--color-text-muted)] transition-transform duration-200 group-hover:text-[color:var(--color-text)] group-data-[state=open]:rotate-180 group-data-[state=open]:text-[color:var(--color-text-strong)]"
          aria-hidden
        />
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Content
          align="start"
          sideOffset={6}
          className="z-50 max-h-[320px] w-[--radix-popover-trigger-width] overflow-y-auto rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-lg)]"
        >
          {children}
        </Popover.Content>
      </Popover.Portal>
    </Popover.Root>
  );
}

interface ItemProps {
  selected: boolean;
  onSelect: () => void;
  primary: string;
  secondary?: string;
  swatch?: string;
}

function Item({ selected, onSelect, primary, secondary, swatch }: ItemProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={cn(
        'flex w-full items-center gap-2 rounded-[var(--radius-sm)] px-2 py-1.5 text-left text-sm outline-none transition-colors',
        selected
          ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
          : 'hover:bg-[color:var(--color-surface-muted)]',
        'focus-visible:bg-[color:var(--color-primary-soft)] focus-visible:text-[color:var(--color-text-strong)]',
      )}
    >
      <span className="flex h-4 w-4 items-center justify-center text-[color:var(--color-text-strong)]">
        {selected && <Check className="h-3.5 w-3.5" />}
      </span>
      {swatch && (
        <span
          className="h-3 w-3 shrink-0 rounded-full ring-1 ring-[color:var(--color-border)]"
          style={{ background: swatch }}
          aria-hidden
        />
      )}
      <span className="flex flex-1 flex-col leading-tight">
        <span className="font-medium">{primary}</span>
        {secondary && (
          <span className="text-2xs text-[color:var(--color-text-muted)]">{secondary}</span>
        )}
      </span>
    </button>
  );
}

export function SportProfileBar({
  variant = 'standalone',
}: { variant?: 'standalone' | 'embedded' } = {}) {
  const draft = useSessionEditorStore((s) => s.draft);
  const setSport = useSessionEditorStore((s) => s.setSport);
  const setSpecific = useSessionEditorStore((s) => s.setSpecificSport);
  const setIntensity = useSessionEditorStore((s) => s.setIntensityProfile);
  const setMaterial = useSessionEditorStore((s) => s.setMaterialProfile);

  // Catálogo real: los dos selectores de deporte NO tienen lista propia. Mapeo
  // siempre por `code` (el GUID del catálogo de beta se cargó por CSV y no es
  // estable); el GUID solo se usa para relacionar disciplina → deporte padre.
  const sportsQuery = useSportsQuery('selectable');
  const disciplinesQuery = useSportDisciplinesQuery('selectable');

  const sports = useMemo(() => sportsQuery.data ?? [], [sportsQuery.data]);
  const sportsLoading = sportsQuery.isPending;
  // Un catálogo vacío es tan inservible como uno caído: en ambos casos se avisa y no
  // se deja elegir. Nunca se cae de vuelta a una lista escrita a mano (ADR 2026-07-006).
  const sportsUnavailable = !sportsLoading && (sportsQuery.isError || sports.length === 0);

  const sport = useMemo(
    () => sports.find((s) => s.code === draft.sportId),
    [sports, draft.sportId],
  );

  const specificOptions = useMemo(() => {
    if (!sport) return [];
    return (disciplinesQuery.data ?? []).filter((d) => d.sportId === sport.id);
  }, [disciplinesQuery.data, sport]);

  const specific = useMemo(
    () => specificOptions.find((s) => s.code === draft.specificSportId),
    [draft.specificSportId, specificOptions],
  );

  const specificLoading = Boolean(sport) && disciplinesQuery.isPending;
  const specificUnavailable =
    Boolean(sport) &&
    !specificLoading &&
    (disciplinesQuery.isError || specificOptions.length === 0);
  const intensity = useMemo(
    () => INTENSITY_PROFILES.find((p) => p.id === draft.intensityProfileId),
    [draft.intensityProfileId],
  );
  const material = useMemo(
    () => MATERIAL_PROFILES.find((m) => m.id === draft.materialProfileId),
    [draft.materialProfileId],
  );

  // El color sale del catálogo. Sin deporte elegido, sin `colorHex`, o con un valor
  // que no es un hex → neutro. El FE ya no tiene una tabla de colores por deporte.
  const avatarColor = sportColor(sport);

  // Mientras carga no se finge una opción, y si el catálogo no está no se ofrece
  // ninguna: el valor lo dice y el selector queda deshabilitado.
  const sportValue = sportsLoading ? (
    <AutoSkeleton variant="text" lines={1} className="h-3 w-16 inline-block" />
  ) : sportsUnavailable ? (
    'No disponible'
  ) : (
    (sport?.name ?? 'Selecciona deporte')
  );

  const specificValue = !sport ? (
    '—'
  ) : specificLoading ? (
    <AutoSkeleton variant="text" lines={1} className="h-3 w-16 inline-block" />
  ) : specificUnavailable ? (
    'No disponible'
  ) : (
    (specific?.name ?? '—')
  );

  return (
    <section
      data-component-id="CMP-R012.C001-EDITOR-SportProfileBar"
      aria-label="Perfil deportivo de la sesión"
      className={cn(
        'flex flex-col gap-1',
        variant === 'standalone' &&
          'rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 shadow-[var(--shadow-sm)]',
      )}
    >
      <div className="flex items-center gap-2">
        {/* Avatar deporte — el glyph es monocromo sobre `currentColor`, así que teñirlo
            con el color del catálogo es poner ese color en el contenedor. */}
        <div
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full shadow-[var(--shadow-sm)]"
          style={{
            color: avatarColor,
            background: `color-mix(in oklch, ${avatarColor} 14%, transparent)`,
          }}
          aria-hidden
        >
          <SportAvatarGlyph code={sport?.code} className="h-5 w-5" />
        </div>

        <Pill
          label="Sport"
          ariaLabel="Seleccionar deporte"
          value={sportValue}
          disabled={sportsLoading || sportsUnavailable}
        >
          {sports.map((s) => (
            <Item
              key={s.id}
              selected={s.code === draft.sportId}
              onSelect={() => setSport(s.code)}
              primary={s.name}
              swatch={sportColor(s)}
            />
          ))}
        </Pill>

        <Pill
          label="Specific sport"
          ariaLabel="Seleccionar especialidad"
          value={specificValue}
          disabled={specificOptions.length === 0}
        >
          {specificOptions.map((s) => (
            <Item
              key={s.id}
              selected={s.code === draft.specificSportId}
              onSelect={() => setSpecific(s.code)}
              primary={s.name}
            />
          ))}
        </Pill>

        <Pill
          label="Intensity zones profile"
          ariaLabel="Seleccionar perfil de zonas de intensidad"
          value={intensity?.label ?? 'Sin perfil'}
        >
          {INTENSITY_PROFILES.map((p) => (
            <Item
              key={p.id}
              selected={p.id === draft.intensityProfileId}
              onSelect={() => setIntensity(p.id)}
              primary={p.label}
              secondary={`${p.zones.length} zonas`}
            />
          ))}
        </Pill>

        <Pill
          label="Material profile"
          ariaLabel="Seleccionar perfil de material"
          value={material?.label ?? 'Sin material'}
        >
          {MATERIAL_PROFILES.map((m) => (
            <Item
              key={m.id}
              selected={m.id === draft.materialProfileId}
              onSelect={() => setMaterial(m.id)}
              primary={m.label}
              secondary={m.items.join(' · ')}
            />
          ))}
        </Pill>
      </div>

      {sportsUnavailable && (
        <p role="alert" className="text-2xs text-[color:var(--color-danger)]">
          No se ha podido cargar el catálogo de deportes. Vuelve a intentarlo.
        </p>
      )}
      {!sportsUnavailable && specificUnavailable && (
        <p role="alert" className="text-2xs text-[color:var(--color-danger)]">
          No se han podido cargar las modalidades de este deporte.
        </p>
      )}
    </section>
  );
}

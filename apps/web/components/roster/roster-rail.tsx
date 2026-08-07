'use client';

// roster-rail.tsx — carril de atletas a la izquierda de Temporada, Calendario y Sesión.
//
// PARA QUÉ: el entrenador entra aquí a trabajar sobre la semana de ALGUIEN. Antes
// tenía que salir a /athletes, elegir persona y volver. El carril pone su roster a
// un clic sin robarle sitio al calendario, que es lo que de verdad tiene que verse.
//
// DECISIONES DE INTERACCIÓN (las que se notan si se hacen mal):
//
// · SE EXPANDE COMO CAPA, NO EMPUJANDO. 60px fijos siempre; al pasar por encima se
//   despliega a 236px en `absolute` por encima del contenido. Si ensanchara la
//   columna, el calendario se recompondría entero en cada hover — mareante y además
//   caro (el grid del mes son 42 celdas).
// · El despliegue responde a hover Y a foco. Con teclado hay que poder leer los
//   nombres igual que con ratón.
// · Los grupos se abren en acordeón DENTRO del carril, no en un popover: al elegir
//   grupo se sigue viendo quién hay dentro, que es de lo que va la vista de grupo.
// · Pulsar el grupo (no un miembro) selecciona el GRUPO entero. Es una acción propia:
//   ver el calendario agregado del equipo.
//
// Es PURO: recibe datos y callbacks. El cableado vive en roster-rail-container.tsx.

import { cn } from '@/lib/utils/cn';
import { ChevronDown, Users } from 'lucide-react';
import type { RailAthlete, RailGroup, RosterRailProps } from './roster-rail-props';

/** Ancho recogido. Cabe un avatar de 36 con aire a los lados y nada más. */
const COLLAPSED = 60;
/** Ancho desplegado. Suficiente para un nombre y un apellido sin cortar. */
const EXPANDED = 236;

export function RosterRail({
  athletes,
  groups,
  tab,
  selected,
  expandedGroupId,
  expanded,
  loading,
  t,
  onTabChange,
  onSelectAthlete,
  onSelectGroup,
  onToggleGroup,
  onExpandedChange,
}: RosterRailProps) {
  return (
    <div
      style={{ width: COLLAPSED }}
      // `self-stretch` es lo que da altura a este hueco: el padre es `items-start`, así
      // que sin esto mediría lo que midan sus hijos. Y `sticky` necesita un contenedor
      // MÁS ALTO que él para tener recorrido: si el hueco midiera lo mismo que el
      // carril, no habría por dónde deslizarse y el `sticky` no haría nada.
      //
      // El ancho se queda clavado en 60: es lo que impide que el contenido de al lado
      // se mueva cuando el carril se despliega.
      className="relative shrink-0 self-stretch"
      onMouseEnter={() => onExpandedChange(true)}
      onMouseLeave={() => onExpandedChange(false)}
      onFocus={() => onExpandedChange(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node)) onExpandedChange(false);
      }}
    >
      <nav
        aria-label={t.rail_label}
        style={{ width: expanded ? EXPANDED : COLLAPSED }}
        // `sticky`, NO `absolute`. Con `absolute inset-y-0` el carril heredaba la altura
        // del hueco — que era cero, porque su único hijo era el propio carril absoluto —
        // y no se veía nada. Siendo `sticky` está en el flujo: mide lo que mide su
        // contenido, con tope de pantalla y scroll propio, y además acompaña al usuario
        // cuando baja por un calendario largo.
        //
        // Al desplegarse se sale del hueco de 60px por encima del contenido (z-30) sin
        // recolocarlo: exactamente el efecto que se buscaba con `absolute`, pero sin
        // depender de una altura que no existía.
        className={cn(
          'sticky top-0 z-30 flex max-h-[calc(100vh-7.5rem)] min-h-[220px] flex-col gap-2 overflow-hidden rounded-[14px] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] py-2 transition-[width] duration-150 ease-out',
          expanded && 'shadow-lg',
        )}
      >
        <TabSwitch tab={tab} expanded={expanded} t={t} onTabChange={onTabChange} />

        <div className="flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overflow-x-hidden px-2">
          {loading && <RailSkeleton />}

          {!loading && tab === 'individual' && (
            <>
              {athletes.map((a) => (
                <AthleteRow
                  key={a.id}
                  athlete={a}
                  expanded={expanded}
                  selected={selected.kind === 'athlete' && selected.id === a.id}
                  onSelect={() => onSelectAthlete(a.id)}
                />
              ))}
              {athletes.length === 0 && <EmptyHint expanded={expanded} text={t.rail_empty} />}
            </>
          )}

          {!loading &&
            tab === 'groups' &&
            groups.map((g) => (
              <GroupBlock
                key={g.id}
                group={g}
                expanded={expanded}
                open={expandedGroupId === g.id}
                selected={selected.kind === 'group' && selected.id === g.id}
                selectedAthleteId={selected.kind === 'athlete' ? selected.id : null}
                t={t}
                onSelectGroup={() => onSelectGroup(g.id)}
                onToggle={() => onToggleGroup(g.id)}
                onSelectAthlete={onSelectAthlete}
              />
            ))}
          {!loading && tab === 'groups' && groups.length === 0 && (
            <EmptyHint expanded={expanded} text={t.rail_empty_groups} />
          )}
        </div>
      </nav>
    </div>
  );
}

/** Individual / Grupos. Recogido son dos iconos; desplegado, dos pestañas con texto. */
function TabSwitch({
  tab,
  expanded,
  t,
  onTabChange,
}: Pick<RosterRailProps, 'tab' | 'expanded' | 't' | 'onTabChange'>) {
  const base =
    'flex flex-1 items-center justify-center gap-1.5 rounded-[8px] py-1.5 text-2xs font-bold transition-colors';
  return (
    <div className="mx-2 flex gap-1 rounded-[10px] bg-[color:var(--color-surface-inset)] p-1">
      <button
        type="button"
        data-event-id="roster.rail.tab_individual"
        onClick={() => onTabChange('individual')}
        aria-pressed={tab === 'individual'}
        title={t.rail_tab_individual}
        className={cn(
          base,
          tab === 'individual'
            ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
            : 'text-[color:var(--color-text-muted)]',
        )}
      >
        <PersonGlyph />
        {expanded && t.rail_tab_individual}
      </button>
      <button
        type="button"
        data-event-id="roster.rail.tab_groups"
        onClick={() => onTabChange('groups')}
        aria-pressed={tab === 'groups'}
        title={t.rail_tab_groups}
        className={cn(
          base,
          tab === 'groups'
            ? 'bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] shadow-2xs'
            : 'text-[color:var(--color-text-muted)]',
        )}
      >
        <Users size={13} strokeWidth={2} />
        {expanded && t.rail_tab_groups}
      </button>
    </div>
  );
}

function AthleteRow({
  athlete,
  expanded,
  selected,
  indented = false,
  onSelect,
}: {
  athlete: RailAthlete;
  expanded: boolean;
  selected: boolean;
  indented?: boolean;
  onSelect: () => void;
}) {
  return (
    <button
      type="button"
      data-event-id="roster.rail.select_athlete"
      onClick={onSelect}
      aria-current={selected ? 'true' : undefined}
      title={athlete.name}
      className={cn(
        'flex items-center gap-2.5 rounded-[10px] px-1 py-1 text-left transition-colors',
        selected
          ? 'bg-[color:var(--color-surface-inset)]'
          : 'hover:bg-[color:var(--color-surface-muted)]',
        indented && expanded && 'pl-4',
      )}
    >
      <span className="relative shrink-0">
        <span
          className={cn(
            'flex size-9 items-center justify-center rounded-full font-bold text-[13px] transition-shadow',
            selected
              ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] ring-2 ring-[color:var(--color-primary)] ring-offset-1 ring-offset-[color:var(--color-surface)]'
              : 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)]',
          )}
        >
          {athlete.initials}
        </span>
        {/* Punto de estado: el único color del carril, y sólo cuando dice algo. */}
        {athlete.attention && (
          <span
            aria-hidden="true"
            className="absolute right-0 bottom-0 size-2.5 rounded-full border-2 border-[color:var(--color-surface)]"
            style={{ background: 'var(--color-danger)' }}
          />
        )}
      </span>

      {/* El nombre sólo se monta desplegado: recogido no se ve y estorbaría al lector
          de pantalla, que ya tiene el nombre en `title` y en el texto accesible. */}
      {expanded && (
        <span className="flex min-w-0 flex-col">
          <span className="truncate text-xs font-semibold text-[color:var(--color-text-strong)]">
            {athlete.name}
          </span>
          {athlete.metaLabel && (
            <span className="truncate text-3xs text-[color:var(--color-text-muted)]">
              {athlete.metaLabel}
            </span>
          )}
        </span>
      )}
    </button>
  );
}

/** Un grupo: fila propia (selecciona el grupo entero) + sus miembros en acordeón. */
function GroupBlock({
  group,
  expanded,
  open,
  selected,
  selectedAthleteId,
  t,
  onSelectGroup,
  onToggle,
  onSelectAthlete,
}: {
  group: RailGroup;
  expanded: boolean;
  open: boolean;
  selected: boolean;
  selectedAthleteId: string | null;
  t: RosterRailProps['t'];
  onSelectGroup: () => void;
  onToggle: () => void;
  onSelectAthlete: (id: string) => void;
}) {
  return (
    <div className="flex flex-col">
      <div
        className={cn(
          'flex items-center gap-1 rounded-[10px] transition-colors',
          selected
            ? 'bg-[color:var(--color-surface-inset)]'
            : 'hover:bg-[color:var(--color-surface-muted)]',
        )}
      >
        <button
          type="button"
          data-event-id="roster.rail.select_group"
          onClick={onSelectGroup}
          aria-current={selected ? 'true' : undefined}
          title={group.name}
          className="flex min-w-0 flex-1 items-center gap-2.5 px-1 py-1 text-left"
        >
          <span
            className={cn(
              'flex size-9 shrink-0 items-center justify-center rounded-[11px] text-[11px] font-bold',
              selected
                ? 'bg-[color:var(--color-text-strong)] text-[color:var(--color-surface)] ring-2 ring-[color:var(--color-primary)] ring-offset-1 ring-offset-[color:var(--color-surface)]'
                : 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-strong)]',
            )}
          >
            {group.memberCount}
          </span>
          {expanded && (
            <span className="flex min-w-0 flex-col">
              <span className="truncate text-xs font-semibold text-[color:var(--color-text-strong)]">
                {group.name}
              </span>
              <span className="truncate text-3xs text-[color:var(--color-text-muted)]">
                {group.memberCount} {t.rail_members}
              </span>
            </span>
          )}
        </button>

        {/* Desplegar es una acción DISTINTA de seleccionar: se puede mirar quién hay
            dentro sin cambiar lo que muestra el calendario. */}
        {expanded && group.members.length > 0 && (
          <button
            type="button"
            data-event-id="roster.rail.toggle_group"
            onClick={onToggle}
            aria-expanded={open}
            aria-label={t.rail_toggle_group}
            className="mr-1 flex size-6 shrink-0 items-center justify-center rounded-[7px] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface)] hover:text-[color:var(--color-text-strong)]"
          >
            <ChevronDown
              size={14}
              strokeWidth={2.2}
              className={cn('transition-transform', open && 'rotate-180')}
            />
          </button>
        )}
      </div>

      {open && expanded && (
        <div className="flex flex-col gap-0.5 border-[color:var(--color-border)] border-l pt-0.5 pb-1 pl-1.5 ml-4">
          {group.members.map((m) => (
            <AthleteRow
              key={m.id}
              athlete={m}
              expanded={expanded}
              indented
              selected={selectedAthleteId === m.id}
              onSelect={() => onSelectAthlete(m.id)}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function EmptyHint({ expanded, text }: { expanded: boolean; text: string }) {
  if (!expanded) return null;
  return <p className="px-2 py-3 text-3xs text-[color:var(--color-text-muted)]">{text}</p>;
}

function RailSkeleton() {
  return (
    <div className="flex flex-col gap-1.5 px-1 py-1">
      {[0, 1, 2, 3, 4].map((i) => (
        <span
          key={i}
          className="size-9 shrink-0 animate-pulse rounded-full bg-[color:var(--color-surface-inset)]"
        />
      ))}
    </div>
  );
}

/** Silueta de persona a 13px. Lucide `User` a este tamaño se lee como una mancha. */
function PersonGlyph() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="8" r="3.4" stroke="currentColor" strokeWidth="2" />
      <path
        d="M5 20c0-3.3 3.1-5.5 7-5.5s7 2.2 7 5.5"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

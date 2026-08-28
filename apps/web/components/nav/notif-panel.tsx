'use client';
import { Icon, type IconName } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { ROUTES } from '@/lib/routes/gen';
import { cn } from '@/lib/utils/cn';
import {
  isNeutralSportColor,
  normalizeSportCode,
  sportColor,
  sportGlyphForCode,
  useSportsQuery,
} from '@/shared/sports-catalog';
import { SportGlyph } from '@/shared/ui';
import { hace } from '@/shared/utils/hace';
import { useEffect, useMemo, useRef, useState } from 'react';
import { ORDEN_DE_BLOQUES, bloqueDeFecha, destinoDeNotificacion } from './destino-de-notificacion';
import { useMarkNotificationsAsReadMutation, useNotificationsQuery } from './use-notifications';

// CMP-R06-FLOAT-NotifPanel — slide-over derecho con el feed de notificaciones.
//
// El tile de cada fila es EL MISMO de toda la app (calendar-month-view, calendar-view,
// session-detail-*): cuadrado de 36 px, radio 10, fondo SÓLIDO del color del deporte y
// pictograma del set Figma en BLANCO. Ni emojis ni fondos pastel inventados.
//
// El color NO se escribe aquí: la notificación trae el `code` del deporte y el color sale
// del catálogo (`colorHex` → `sportColor`), igual que en el calendario. Deporte sin color,
// o notificación que no va de un deporte (informe, dispositivo) → tile neutro sobre
// `surface-muted` con la tinta del texto; nunca el color prestado de otro deporte.
//
// El feed todavía no existe en backend: los datos de demo viven en `fixtures/` (fuera del
// componente, que es además lo que exige `catalog:audit`) y el día que exista el endpoint
// se inyectan por la prop `items` sin tocar el render.

interface NotifItem {
  id: string;
  title: string;
  desc: string;
  time: string;
  /** Marcador de agrupación: la cabecera del bloque al que pertenece («Hoy», «Ayer»…). */
  group: string;
  /**
   * A dónde lleva la fila, o `null` si ese tipo no tiene destino.
   *
   * `null` NO es un olvido: un aviso general del sistema no lleva a ninguna parte, y
   * hacerlo pulsable para que no pase nada es peor que dejarlo quieto.
   */
  href?: string | null;
  /** `code` del deporte de la sesión a la que se refiere, si la hay. */
  sportCode?: string;
  /** Icono del sistema — solo se usa cuando la notificación no va de un deporte. */
  icon?: string | null;
  unread?: boolean;
}

interface NotifPanelProps {
  open: boolean;
  onClose: () => void;
  /** Inyectable desde el borde cuando exista feed de servidor. */
  items?: NotifItem[];
}

export function NotifPanel({ open, onClose, items }: NotifPanelProps) {
  const { data: serverItems, isLoading } = useNotificationsQuery();
  const markReadMutation = useMarkNotificationsAsReadMutation();

  // Use props if provided, else use server data
  const feedItems = useMemo(() => {
    if (items) return items;
    if (!serverItems) return [];

    return serverItems.map((n) => ({
      id: n.id,
      title: n.title,
      desc: n.description,
      // LA HORA, LEGIBLE. Aquí iba `n.createdAt` en crudo —un ISO— con un comentario
      // que lo reconocía («keeping simple»). En pantalla salía escrito
      // `2026-08-28T17:43:13.727Z` debajo de cada notificación.
      time: hace(n.createdAt),
      // EL BLOQUE ES UNA FECHA, NO EL TIPO. `n.group` es el TIPO de notificación
      // (`team_invitation`, `broadcast`) y se estaba usando como cabecera de sección:
      // en pantalla salían títulos que ponían literalmente «team_invitation».
      group: bloqueDeFecha(n.createdAt),
      // A DÓNDE LLEVA. Sale del tipo, que es quien lo sabe.
      href: destinoDeNotificacion(n.group, n.entityId),
      sportCode: n.sportCode ?? undefined,
      icon: n.icon ?? undefined,
      unread: !n.isRead,
    }));
  }, [items, serverItems]);

  const [onlyUnread, setOnlyUnread] = useState(false);
  const [hasOpened, setHasOpened] = useState(false);
  const panelRef = useRef<HTMLElement>(null);

  useEffect(() => {
    if (open) setHasOpened(true);
  }, [open]);

  // Escape cierra + bloqueo de scroll del body mientras el slide-over está abierto.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.focus();
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = previousOverflow;
    };
  }, [open, onClose]);

  const list = useMemo(() => feedItems, [feedItems]);
  const unreadCount = list.filter((n) => n.unread).length;

  const markAll = () => markReadMutation.mutate(null);
  const markOne = (id: string) => markReadMutation.mutate(id);

  return (
    <>
      <button
        type="button"
        tabIndex={open ? 0 : -1}
        aria-label="Cerrar notificaciones"
        onClick={onClose}
        className={cn(
          'fixed inset-0 z-[105] cursor-default bg-[color-mix(in_oklch,var(--color-text-strong)_38%,transparent)] backdrop-blur-[2px] transition-opacity duration-200',
          open ? 'opacity-100' : 'pointer-events-none opacity-0',
        )}
      />
      <aside
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-label="Notificaciones"
        tabIndex={-1}
        inert={!open}
        className={cn(
          'fixed bottom-0 right-0 top-0 z-[110] flex w-full max-w-[420px] flex-col',
          'border-l border-[color:var(--color-border)] bg-[color:var(--color-surface)]',
          'shadow-[var(--shadow-lg)] outline-none transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        )}
        data-component-id="CMP-R06-FLOAT-NotifPanel"
      >
        {/* Cabecera — misma altura que la fila 1 de la TopNav para que casen al abrir. */}
        <header className="flex h-[72px] shrink-0 items-center gap-2 border-b border-[color:var(--color-border-soft)] px-4">
          <div className="flex min-w-0 flex-1 items-center gap-2">
            <h2 className="text-md font-bold text-[color:var(--color-text-strong)]">
              Notificaciones
            </h2>
            {unreadCount > 0 && (
              <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-[color:var(--color-primary)] px-1.5 font-mono text-2xs font-bold text-[var(--color-on-primary)]">
                {unreadCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={markAll}
            disabled={unreadCount === 0}
            className="hidden items-center gap-1.5 rounded-[var(--radius-pill)] px-2.5 py-1.5 text-xs font-medium text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)] disabled:pointer-events-none disabled:opacity-40 sm:inline-flex"
          >
            <Icon name="check" size={14} />
            Marcar todas
          </button>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <Icon name="x" size={17} />
          </button>
        </header>

        {/* Filtro — pills al estilo de la sub-nav (borde lima + accent-soft en activo). */}
        <div className="flex shrink-0 items-center gap-1 border-b border-[color:var(--color-border-soft)] px-4 py-2.5">
          <FilterPill active={!onlyUnread} onClick={() => setOnlyUnread(false)}>
            Todas
          </FilterPill>
          <FilterPill active={onlyUnread} onClick={() => setOnlyUnread(true)}>
            Sin leer{unreadCount > 0 ? ` · ${unreadCount}` : ''}
          </FilterPill>
        </div>

        <div className="flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
          {/* El feed solo se monta cuando el panel se ha abierto alguna vez: así el
              catálogo de deportes (que tiñe los tiles) no se pide en cada pantalla. */}
          {hasOpened && (
            <NotifFeed
              items={onlyUnread ? list.filter((n) => n.unread) : list}
              onlyUnread={onlyUnread}
              onRead={markOne}
            />
          )}
        </div>

        <footer className="shrink-0 border-t border-[color:var(--color-border-soft)] p-2">
          <Link
            href={ROUTES.app.settings.notifications()}
            onClick={onClose}
            className="flex items-center justify-center gap-1.5 rounded-[var(--radius-md)] py-2.5 text-sm font-semibold text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          >
            <Icon name="sliders" size={14} />
            Preferencias de notificaciones
          </Link>
        </footer>
      </aside>
    </>
  );
}

function FilterPill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        'inline-flex h-7 items-center rounded-[var(--radius-pill)] border px-3 text-xs transition',
        'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
        active
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-accent-soft)] font-semibold text-[color:var(--color-text-strong)]'
          : 'border-transparent font-medium text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]',
      )}
    >
      {children}
    </button>
  );
}

/** Lista agrupada. Aquí vive la lectura del catálogo: es lo único que necesita color. */
function NotifFeed({
  items,
  onlyUnread,
  onRead,
}: {
  items: NotifItem[];
  onlyUnread: boolean;
  onRead: (id: string) => void;
}) {
  const { data: sports } = useSportsQuery();

  // `code` normalizado → color servido por el catálogo (`colorHex`). Solo entran los
  // deportes que TIENEN color propio: el neutro se queda fuera a propósito, porque es
  // `--color-text-strong` (blanco en los temas oscuros) y como fondo de un tile con
  // icono blanco desaparecería. Sin color → el tile lo pinta la rama neutra de NotifRow.
  const colorByCode = useMemo(() => {
    const map = new Map<string, string>();
    for (const sport of sports ?? []) {
      const color = sportColor(sport);
      if (!isNeutralSportColor(color)) map.set(normalizeSportCode(sport.code), color);
    }
    return map;
  }, [sports]);

  // AGRUPACIÓN POR FECHA, EN SU ORDEN.
  //
  // Agrupaba «preservando el orden de llegada», que sólo funciona si el servidor manda
  // las notificaciones ya ordenadas y sin intercalar: con una de hoy detrás de una de
  // ayer aparecían DOS bloques «Hoy». Ahora se agrupa por clave y se recorre el orden
  // declarado, así que cada bloque sale una vez y siempre en el mismo sitio.
  const porBloque = new Map<string, NotifItem[]>();
  for (const n of items) {
    const lista = porBloque.get(n.group);
    if (lista) lista.push(n);
    else porBloque.set(n.group, [n]);
  }
  const groups = ORDEN_DE_BLOQUES.filter((label) => porBloque.has(label)).map((label) => ({
    label,
    items: porBloque.get(label) as NotifItem[],
  }));

  if (groups.length === 0) return <EmptyState onlyUnread={onlyUnread} />;

  return (
    <>
      {groups.map((group) => (
        <section key={group.label}>
          <h3 className="sticky top-0 z-10 bg-[color:var(--color-surface)] px-3 pb-1.5 pt-4 font-mono text-2xs font-bold uppercase tracking-widest text-[color:var(--color-text-faint)]">
            {group.label}
          </h3>
          <ul className="flex flex-col gap-0.5">
            {group.items.map((n) => (
              <li key={n.id}>
                <NotifRow
                  item={n}
                  color={colorByCode.get(normalizeSportCode(n.sportCode))}
                  onRead={() => onRead(n.id)}
                />
              </li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}

function NotifRow({
  item,
  color,
  onRead,
}: {
  item: NotifItem;
  color?: string;
  onRead: () => void;
}) {
  // Tile sólido del color del deporte + pictograma BLANCO: el mismo chip que pintan las
  // tarjetas de sesión del calendario. Sin color de catálogo (notificación de sistema, o
  // deporte sin `colorHex`) → tile neutro sobre `surface-muted` con la tinta del texto:
  // el blanco solo es legible sobre el color sólido del deporte.
  const glyph = sportGlyphForCode(item.sportCode);

  // UNA FILA CON DESTINO ES UN ENLACE, no un botón. Un botón que navega se salta el
  // clic con el botón central, «abrir en pestaña nueva» y el menú contextual — y quien
  // usa el teclado no oye que va a ir a otro sitio. Sin destino sigue siendo un botón,
  // porque entonces lo único que hace es marcarla como leída.
  const clases = cn(
    'group flex w-full gap-3 rounded-[var(--radius-lg)] p-3 text-left transition',
    'hover:bg-[color:var(--color-surface-muted)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
  );
  const Contenedor = item.href
    ? ({ children }: { children: React.ReactNode }) => (
        <Link href={item.href as string} onClick={onRead} className={clases}>
          {children}
        </Link>
      )
    : ({ children }: { children: React.ReactNode }) => (
        <button type="button" onClick={onRead} className={clases}>
          {children}
        </button>
      );

  return (
    <Contenedor>
      <span
        aria-hidden
        className={cn(
          'inline-flex size-9 shrink-0 items-center justify-center rounded-[var(--radius-icon)] shadow-2xs',
          color
            ? 'text-white'
            : 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]',
        )}
        style={color ? { backgroundColor: color } : undefined}
      >
        {glyph ? (
          <SportGlyph name={glyph} size={22} />
        ) : (
          <Icon name={(item.icon as IconName) ?? 'bell'} size={18} />
        )}
      </span>
      <span className="min-w-0 flex-1">
        <span className="flex items-start gap-2">
          <span
            className={cn(
              'min-w-0 flex-1 text-sm leading-snug',
              item.unread
                ? 'font-semibold text-[color:var(--color-text-strong)]'
                : 'font-medium text-[color:var(--color-text-muted)]',
            )}
          >
            {item.title}
          </span>
          {item.unread && (
            <span
              className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-[color:var(--color-primary)] shadow-[0_0_0_3px_var(--color-accent-soft)]"
              aria-label="Sin leer"
            />
          )}
        </span>
        <span className="mt-0.5 block text-xs leading-snug text-[color:var(--color-text-muted)]">
          {item.desc}
        </span>
        <span className="mt-1.5 block font-mono text-2xs text-[color:var(--color-text-faint)]">
          {item.time}
        </span>
      </span>
    </Contenedor>
  );
}

function EmptyState({ onlyUnread }: { onlyUnread: boolean }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 px-6 py-16 text-center">
      <span className="flex h-12 w-12 items-center justify-center rounded-full bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-faint)]">
        <Icon name="bell" size={20} />
      </span>
      <p className="text-sm font-semibold text-[color:var(--color-text-strong)]">
        {onlyUnread ? 'Todo al día' : 'Sin notificaciones'}
      </p>
      <p className="text-xs text-[color:var(--color-text-muted)]">
        {onlyUnread
          ? 'No te queda ninguna notificación sin leer.'
          : 'Aquí verás la actividad de tus sesiones, informes y dispositivos.'}
      </p>
    </div>
  );
}

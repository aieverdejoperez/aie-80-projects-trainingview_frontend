// SessionCard — la cajita de una sesión. La MISMA en programación y en la ficha del atleta.
//
// POR QUÉ VIVE EN `shared/ui` Y NO EN EL CALENDARIO:
// esta cajita nació dentro de `features/planning/programming` (`getChipStyle` + `SessionChip`),
// que es donde se diseñó. Pero la semana del atleta enseña exactamente lo mismo —una sesión
// programada, con su deporte, su título y su duración— y la regla B1 prohíbe que
// `features/athletes` importe de `features/planning`. Sin un sitio neutro la alternativa era
// volver a dibujarla a mano en Atletas, que es lo que ya había pasado: unas cajitas
// diminutas, grises, sin el color del deporte, que no se parecían en nada a las de
// programación. Dos dibujos de la misma cosa siempre acaban divergiendo, y el entrenador
// que mira las dos pantallas no entiende por qué la misma sesión se ve distinta.
//
// `shared/**` no puede importar de `features/**` (B3), así que el componente NO conoce el
// contrato del calendario ni el de la semana: recibe un VIEW-MODEL mínimo (`SessionCardVM`)
// y cada lado lo construye desde su propio contrato. Ese view-model es la frontera.
//
// LO QUE EL COMPONENTE NO HACE, a propósito:
//  · No arrastra. El drag-and-drop del calendario es de la REJILLA (origen y destino), no de
//    la cajita; se le pasan `draggable` + `onDragStart` desde fuera y aquí solo se reenvían.
//  · No navega por su cuenta: o recibe `href` (ya construido con los builders de rutas, B9)
//    o recibe `onClick`.
//  · No decide el color: sale del catálogo deportivo (`colorHex`) y, si aún no ha llegado,
//    del color por defecto del deporte. Nunca un hexadecimal escrito aquí.

import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import {
  NEUTRAL_SPORT_COLOR,
  defaultSportColor,
  isNeutralSportColor,
  sportGlyphForCode,
} from '@/shared/sports-catalog';
import { GripVertical } from 'lucide-react';
import Link from 'next/link';
import type { CSSProperties, DragEventHandler, MouseEventHandler, ReactNode } from 'react';
import { SPORT_GLYPH_NAMES, SportGlyph, type SportGlyphName } from './sport-glyph';

/**
 * Estado de la sesión. Es lo que decide el DISEÑO de la cajita, no un adorno:
 *  · `planned`   → fondo sólido del deporte, texto blanco (lo que toca hacer).
 *  · `completed` → tarjeta blanca con borde sólido del deporte (lo que ya está hecho).
 *  · `draft`     → borde punteado y tinte suave (lo que aún no está confirmado).
 *  · `skipped`   → cae en el trato de `planned`; no tiene diseño propio todavía.
 */
export type SessionCardStatus =
  | 'planned'
  | 'finished'
  | 'skipped'
  | 'draft'
  | 'scheduled'
  | 'assigned';

/**
 * Densidad. Dos y solo dos, porque hay dos sitios donde vive la cajita y tienen anchos
 * incompatibles: la celda de un mes (≈150 px) y una de las siete columnas de una tira
 * semanal metida en media pantalla (≈90 px). Con una sola densidad, o la del calendario se
 * queda pequeña o la de la tira desborda. El COLOR y la jerarquía son idénticos en las dos:
 * lo único que cambia es el espaciado y el cuerpo de letra.
 */
export type SessionCardDensity = 'comfortable' | 'compact';

/**
 * El view-model compartido. Deliberadamente mínimo: solo lo que la cajita PINTA.
 *
 * `sport` es una cadena y no un enum cerrado porque los dos lados hablan vocabularios
 * distintos —el calendario trae ya el nombre del pictograma (`running`), la semana del
 * atleta trae el `code` del catálogo (`natacion`)— y cerrar el tipo obligaría a uno de los
 * dos a mentir. Aquí se resuelven ambos; lo que no se reconozca se pinta neutro, nunca
 * disfrazado del pictograma de otro deporte.
 */
export interface SessionCardVM {
  /** Identidad estable (clave de lista y, si hay navegación, sujeto del enlace). */
  id: string;
  /** Línea principal. Ya resuelta por quien construye el VM: aquí no hay fallbacks. */
  title: string;
  /** Línea secundaria: duración, distancia, carga… lo que ese lado considere el dato. */
  subtitle: string;
  /** `code` del catálogo o nombre de pictograma. `null` = sin deporte resuelto. */
  sport: string | null;
  /** Color servido por el catálogo. Sin él se cae al color por defecto del deporte. */
  colorHex?: string | null;
  status?: SessionCardStatus;
  /** Si true, muestra el botón de play para iniciar/programar la sesión. */
  isPlayable?: boolean;
}

/** Geometría de la caja por densidad. El color no vive aquí: es el mismo en las dos. */
const BOX: Record<SessionCardDensity, string> = {
  comfortable:
    'group w-full text-left pl-4 pr-3 py-2.5 rounded-xl min-h-[48px] flex items-center gap-3 focus:outline-none select-none relative overflow-hidden',
  compact:
    'group w-full text-left pl-2.5 pr-1.5 py-1.5 rounded-[9px] flex items-center gap-1.5 focus:outline-none select-none relative overflow-hidden',
};

const TITLE_SIZE: Record<SessionCardDensity, string> = {
  comfortable: 'text-sm',
  compact: 'text-[11px]',
};

const LABEL_SIZE: Record<SessionCardDensity, string> = {
  comfortable: 'text-xs',
  compact: 'text-[10px]',
};

/** Lado de la baldosa de deporte y del pictograma suelto, en px. */
const TILE_PX: Record<SessionCardDensity, number> = {
  comfortable: 28,
  compact: 22,
};
const GLYPH_PX: Record<SessionCardDensity, number> = {
  comfortable: 24,
  compact: 18,
};

/**
 * Pictograma de la sesión. Acepta tanto el `code` del catálogo como el propio nombre del
 * pictograma, porque los dos consumidores traen uno de los dos. Lo que no case con ninguno
 * devuelve `undefined` y `SportGlyph` pinta el genérico.
 */
function glyphOf(sport: string | null | undefined): SportGlyphName | undefined {
  if (!sport) return undefined;
  const fromCatalog = sportGlyphForCode(sport);
  if (fromCatalog) return fromCatalog;
  return SPORT_GLYPH_NAMES.includes(sport as SportGlyphName)
    ? (sport as SportGlyphName)
    : undefined;
}

/**
 * Lo que la cajita necesita para pintarse. Se declara EXPLÍCITO (y no inferido de los
 * cuatro `return`) porque los consumidores leen `iconStyle`/`titleStyle`/`labelStyle`, que
 * solo existen en el diseño «planificada»: con el tipo inferido serían una unión y cada
 * lectura tendría que estrecharla a mano.
 */
export interface SessionCardStyle {
  className: string;
  style: CSSProperties;
  /** `true` cuando el pictograma va dentro de una baldosa del color del deporte. */
  useTileBadge: boolean;
  tileBg?: string;
  tileClassName?: string;
  tileStyle?: CSSProperties;
  iconClassName: string;
  iconStyle?: CSSProperties;
  titleClassName: string;
  titleStyle?: CSSProperties;
  labelClassName: string;
  labelStyle?: CSSProperties;
}

/**
 * Clases y estilos de la cajita según deporte y estado. Es la función que vivía en
 * `calendar-view-props.ts` como `getChipStyle`; se movió tal cual (con la geometría
 * parametrizada por densidad) para que las dos pantallas pinten el MISMO diseño y no dos
 * interpretaciones de él. El calendario la sigue llamando a través de `getChipStyle`, que
 * ahora es un adaptador de una línea.
 */
export function getSessionCardStyle(
  session: Pick<SessionCardVM, 'sport' | 'colorHex' | 'status'>,
  density: SessionCardDensity = 'comfortable',
): SessionCardStyle {
  const box = BOX[density];
  const titleSize = TITLE_SIZE[density];
  const labelSize = LABEL_SIZE[density];
  const isSport = session.sport !== null;
  const status = session.status ?? 'planned';

  if (!isSport) {
    // Eventos no deportivos o sin disciplina específica
    return {
      className: `${box} border border-[color:var(--color-card-border)] bg-[color:var(--color-surface-muted)] shadow-2xs text-[color:var(--color-text-strong)] transition-colors hover:bg-[color:var(--color-surface-muted)]/80`,
      style: {},
      useTileBadge: true,
      tileBg: session.colorHex || NEUTRAL_SPORT_COLOR,
      iconClassName: 'text-[color:var(--color-text-strong)]',
      titleClassName: `${titleSize} font-extrabold leading-snug text-[color:var(--color-text-strong)]`,
      labelClassName: `${labelSize} font-semibold text-[color:var(--color-text-muted)] leading-snug`,
    };
  }

  const hasValidColor = session.colorHex && !isNeutralSportColor(session.colorHex);
  const sportColor = hasValidColor
    ? session.colorHex!
    : defaultSportColor(glyphOf(session.sport) ?? session.sport);

  if (status === 'finished') {
    // REALIZADA (Figma Biblioteca): tarjeta blanca + borde SÓLIDO 2px del deporte + baldosa
    // sólida con pictograma blanco + texto ónix.
    return {
      className: `${box} bg-[color:var(--color-surface)] border-2 transition-all hover:shadow-md shadow-xs text-[color:var(--color-text-strong)]`,
      style: { borderColor: sportColor },
      useTileBadge: true,
      tileBg: sportColor,
      iconClassName: 'text-white',
      titleClassName: `${titleSize} font-extrabold leading-snug text-[color:var(--color-text-strong)]`,
      labelClassName: `${labelSize} font-semibold text-[color:var(--color-text-muted)] leading-snug`,
    };
  }

  if (status === 'draft') {
    // PLANIFICADA: Tile con borde PUNTEADO + tinte suave + texto normal (estilo calendario)
    return {
      className: `${box} bg-[color:var(--color-surface)] transition-all hover:bg-[color:var(--color-surface-muted)]/70 shadow-xs`,
      style: {},
      useTileBadge: true,
      tileClassName: 'border-[1.5px] border-dashed shadow-2xs',
      tileStyle: {
        backgroundColor: `color-mix(in oklch, ${sportColor} 12%, transparent)`,
        borderColor: sportColor,
        color: sportColor,
      },
      iconClassName: '',
      iconStyle: { color: sportColor },
      titleClassName: `${titleSize} font-extrabold leading-snug text-[color:var(--color-text-strong)]`,
      titleStyle: {},
      labelClassName: `${labelSize} font-semibold text-[color:var(--color-text-muted)] leading-snug`,
      labelStyle: {},
    };
  }

  // PROGRAMADA: Sin fondo sólido, icono y texto del color del deporte
  return {
    className: `${box} bg-[color:var(--color-surface)] border border-[color:var(--color-border-soft)] transition-all hover:bg-[color:var(--color-surface-muted)]/70 shadow-xs text-[color:var(--color-text-strong)]`,
    style: {},
    useTileBadge: false,
    tileBg: undefined,
    iconClassName: '',
    iconStyle: { color: sportColor },
    titleClassName: `${titleSize} font-extrabold leading-snug text-[color:var(--color-text-strong)]`,
    labelClassName: `${labelSize} font-semibold text-[color:var(--color-text-muted)] leading-snug`,
  };
}

export interface SessionCardProps {
  session: SessionCardVM;
  density?: SessionCardDensity;
  className?: string;
  style?: CSSProperties;
  draggable?: boolean;
  /**
   * Destino ya construido por el borde (contenedor) con los builders de rutas. Con `href` la
   * cajita es un enlace de verdad —se puede abrir en otra pestaña y el navegador la anuncia
   * como enlace—; sin él, un botón.
   */
  href?: string;
  onClick?: MouseEventHandler<HTMLElement>;
  onDoubleClick?: MouseEventHandler<HTMLElement>;
  onDragStart?: DragEventHandler<HTMLElement>;
  /** Tooltip nativo. Útil en densidad compacta, donde el texto se trunca. */
  title?: string;
  'data-event-id'?: string;
}

export function SessionCard({
  session,
  density = 'comfortable',
  href,
  onClick,
  onDoubleClick,
  draggable,
  onDragStart,
  title,
  className,
  style: customStyle,
  'data-event-id': dataEventId,
}: SessionCardProps) {
  const styles = getSessionCardStyle(session, density);
  const glyph = glyphOf(session.sport);
  const tilePx = TILE_PX[density];

  const hasValidColor2 = session.colorHex && !isNeutralSportColor(session.colorHex);
  const sportColor =
    session.sport !== null
      ? hasValidColor2
        ? session.colorHex!
        : defaultSportColor(glyph ?? session.sport)
      : session.colorHex || NEUTRAL_SPORT_COLOR;

  const content: ReactNode = (
    <>
      {session.sport !== null && (
        <div
          className="absolute left-0 top-0 bottom-0"
          style={{
            width: density === 'compact' ? '4px' : '6px',
            background: `linear-gradient(to bottom, ${sportColor}, color-mix(in srgb, ${sportColor} 40%, transparent))`,
          }}
        />
      )}
      {session.sport !== null && (
        <div
          className="absolute inset-0 pointer-events-none"
          style={{
            background: `linear-gradient(to right, color-mix(in srgb, ${sportColor} 12%, transparent) 0%, transparent 60%)`,
          }}
        />
      )}
      {styles.useTileBadge ? (
        <span
          className={cn(
            'flex shrink-0 items-center justify-center rounded-md shadow-2xs relative z-10',
            styles.tileClassName,
          )}
          style={{
            width: tilePx,
            height: tilePx,
            backgroundColor: styles.tileBg,
            ...styles.tileStyle,
          }}
        >
          <SportGlyph
            name={glyph}
            size={Math.round(tilePx * 0.58)}
            className={styles.iconClassName}
            style={styles.iconStyle}
          />
        </span>
      ) : (
        <SportGlyph
          name={glyph}
          size={GLYPH_PX[density]}
          className={cn('shrink-0 mt-0.5 self-start relative z-10', styles.iconClassName)}
          style={styles.iconStyle}
        />
      )}
      <span className="flex min-w-0 flex-1 flex-col relative z-10">
        <span
          className={cn('capitalize truncate font-extrabold leading-snug', styles.titleClassName)}
          style={styles.titleStyle}
        >
          {session.title}
        </span>
        <span
          className={cn('truncate leading-snug', styles.labelClassName)}
          style={styles.labelStyle}
        >
          {session.subtitle}
        </span>
      </span>
      {draggable && (
        <GripVertical
          size={density === 'compact' ? 14 : 16}
          className={cn(
            'shrink-0 text-[color:var(--color-label)] transition-all group-hover:text-[color:var(--color-text-strong)] relative z-10',
            density === 'compact' ? 'opacity-0 group-hover:opacity-100' : 'opacity-100',
          )}
        />
      )}
      {session.isPlayable && (
        <button
          type="button"
          className="flex shrink-0 items-center justify-center ml-1 p-1 rounded-full text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)] transition-colors cursor-pointer relative z-10"
          onClick={(e) => {
            e.preventDefault();
            e.stopPropagation();
            if (onDoubleClick) onDoubleClick(e as unknown as React.MouseEvent<HTMLElement>);
            else if (onClick) onClick(e as unknown as React.MouseEvent<HTMLElement>);
          }}
          title="Programar sesión"
        >
          <Icon name="play" size={16} className="ml-[1px]" />
        </button>
      )}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        title={title}
        data-event-id={dataEventId}
        onClick={onClick}
        onDoubleClick={onDoubleClick}
        draggable={draggable}
        onDragStart={onDragStart}
        className={cn(styles.className, className)}
        style={{ ...styles.style, ...customStyle }}
      >
        {content}
      </Link>
    );
  }

  return (
    <button
      type="button"
      title={title}
      data-event-id={dataEventId}
      onClick={onClick}
      onDoubleClick={onDoubleClick}
      draggable={draggable}
      onDragStart={onDragStart}
      className={cn(styles.className, className)}
      style={{ ...styles.style, ...customStyle }}
    >
      {content}
    </button>
  );
}

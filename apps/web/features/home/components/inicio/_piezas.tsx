// Pieza del inicio, extraída de `home-view.tsx`.
//
// Ese fichero tenía 2.307 líneas y 36 componentes, cuando el límite del proyecto es 400. No
// era sólo deuda: era el punto donde chocaba todo el mundo. Medido el 29-08-2026 — de los 33
// ficheros que toqué en una jornada, 18 los tocaba también otra persona, y éste el que más
// (25 veces en 30 días por su parte, 6 por la mía en un día). Con una tarjeta por fichero,
// dos personas pueden trabajar en el inicio sin tocar la misma línea.
//
// La partición NO cambia comportamiento: el contenido de cada componente entra tal cual, con
// sus comentarios, y se verifica comparando la pantalla carácter a carácter antes y después.

'use client';

// figma-frame: /home
// home-view.tsx — visual PURO del dashboard de INICIO del entrenador.
// Figma 19681:28040 "INICIO · Entrenador (mix completo)".
//
// Medidas tomadas del frame, NO a ojo: contenido 1368 con padding 36 · KPIs 5×260
// con gap 16 · rejilla 898 + 24 + 446 · banda inferior 437 + 24 + 437 + 24 + 446 ·
// tarjetas con padding 18/20 y cabecera separada 16 del cuerpo.
//
// Reglas de color que respeta:
//   · La lima es marca y ACCIÓN (CTA principal, "hoy", progreso). Nunca dato suelto.
//   · Las variaciones al alza van en verde de éxito, no en lima.
//   · Las zonas usan su propia rampa `--color-zone-1…5` de theme.css.
//   · El color del deporte viene del catálogo y tiñe avatares y píldoras de deporte.
// NO importa api/ (guard B8): los tipos llegan por home-view-props (B10).

import { Icon, type IconName } from '@/components/ui/icon';
import { Link } from '@/lib/i18n/link';
import { cn } from '@/lib/utils/cn';
import { Button, Text, WidgetVacio } from '@/shared/ui';
import type { ReactNode } from 'react';
import type { HomeAthleteAlert, HomeViewProps } from '../home-view-props';
import { Sparkbars } from './_graficos';

/** CTA lima (acción principal) y CTA de contorno (secundaria). */
const CTA =
  'inline-flex h-[35px] shrink-0 items-center justify-center gap-1.5 whitespace-nowrap rounded-full px-4 text-xs font-bold transition-opacity';
export const CTA_PRIMARY = `${CTA} bg-[color:var(--color-primary)] text-[var(--color-on-primary)] hover:opacity-90`;
export const CTA_GHOST = `${CTA} border border-[color:var(--color-border)] bg-[color:var(--color-surface)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]`;

/**
 * El siku-service devuelve a veces una frase entera como `ctaWhy` en vez de una
 * etiqueta ("Tu Readiness está en -13, zona de fatiga moderada — …"). Metida en un botón
 * revienta la barra, así que por encima de este largo el botón usa la etiqueta corta
 * del diseño y la frase baja al detalle desplegable, donde sí se lee.
 */
export const LONG_CTA = 22;

/** Token de color por zona de intensidad (rampa real de theme.css). */
const ZONE_COLOR = (z: number) => `var(--color-zone-${z})`;

// ─── Piezas compartidas ───────────────────────────────────────────────────

/** Tarjeta base: blanca, radio 16, borde divisor, padding 18. */
/**
 * Tarjeta de un widget que todavia no tiene datos.
 *
 * Usa el MISMO `Card` y la MISMA `CardHeader` que la version llena, asi que cuando llega
 * el primer dato la tarjeta no salta de sitio ni cambia de ancho: solo se le cae el
 * interior. Sin esto, el home se reorganizaria entero en cuanto el usuario registra su
 * primera sesion.
 */
export function TarjetaVacia({
  titulo,
  icono,
  que,
  como,
  accion,
  href,
}: {
  titulo: string;
  icono: IconName;
  /** Que ES esta seccion. */
  que: string;
  /** Que tiene que hacer el usuario para que se llene. */
  como: string;
  accion?: string;
  href?: string;
}) {
  return (
    <Card>
      <CardHeader title={titulo} />
      <WidgetVacio icono={icono} titulo={que} instruccion={como} accion={accion} href={href} />
    </Card>
  );
}

export function Card({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <section
      className={cn(
        'rounded-[var(--radius-xl)] border border-[color:var(--color-card-border)] bg-[color:var(--color-surface)] p-[18px]',
        className,
      )}
    >
      {children}
    </section>
  );
}

/**
 * Cabecera de tarjeta: título a la izquierda, filete que rellena el hueco y CTA a la
 * derecha. El filete es del Figma y es lo que hace que todas las cabeceras se lean
 * como una sola familia.
 */

/**
 * Cabecera de tarjeta: título a la izquierda, filete que rellena el hueco y CTA a la
 * derecha. El filete es del Figma y es lo que hace que todas las cabeceras se lean
 * como una sola familia.
 */
export function CardHeader({
  title,
  badge,
  action,
  href,
  onClick,
  eventId,
}: {
  title: string;
  badge?: ReactNode;
  action?: string;
  href?: string;
  onClick?: () => void;
  eventId?: string;
}) {
  const cta = action ? (
    <span className="flex shrink-0 items-center gap-1 text-xs font-medium text-[color:var(--color-label)] transition-colors group-hover/cta:text-[color:var(--color-text-strong)]">
      {action}
      <Icon name="chevron" size={11} />
    </span>
  ) : null;

  return (
    <header className="mb-4 flex items-center gap-3">
      <Text as="h2" size="base" weight="bold" tone="strong" family="display" className="shrink-0">
        {title}
      </Text>
      {badge}
      <span
        className="h-px min-w-4 flex-1 bg-[color:var(--color-card-border)]"
        aria-hidden="true"
      />
      {action &&
        (href ? (
          <Link href={href} data-event-id={eventId} className="group/cta">
            {cta}
          </Link>
        ) : (
          <Button
            variant="link"
            size="sm"
            eventId="home.widget.action"
            onClick={onClick}
            className="group/cta h-auto p-0 normal-case tracking-normal no-underline"
          >
            {cta}
          </Button>
        ))}
    </header>
  );
}

/** Micro-etiqueta gris de 10px en versalitas, la que rotula cada dato del Figma. */

/** Micro-etiqueta gris de 10px en versalitas, la que rotula cada dato del Figma. */
export function Micro({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <span
      className={cn(
        'text-2xs font-medium uppercase tracking-[0.6px] text-[color:var(--color-label)]',
        className,
      )}
    >
      {children}
    </span>
  );
}

/** Píldora suave reutilizable (estado, contador, etiqueta). */

/** Píldora suave reutilizable (estado, contador, etiqueta). */
export function Pill({
  children,
  tone = 'neutral',
  className,
}: {
  children: ReactNode;
  tone?: 'neutral' | 'lime' | 'danger' | 'success';
  className?: string;
}) {
  const tones = {
    neutral: 'bg-[color:var(--color-surface-inset)] text-[color:var(--color-text-muted)]',
    lime: 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]',
    // `--color-danger` sobre `--color-danger-soft` da 4,17:1 y suspende AA a 10,5 px en
    // negrita. `--color-danger-strong` existe justo para esto y da 4,79. No es solo de una
    // tarjeta: esta pastilla la usan tambien `BusinessCard` y `AlertRow`.
    danger: 'bg-[color:var(--color-danger-soft)] text-[color:var(--color-danger-strong)]',
    success: 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-olive)]',
  } as const;
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center gap-1 rounded-full px-2 py-0.5 text-2xs font-bold',
        tones[tone],
        className,
      )}
    >
      {children}
    </span>
  );
}
export function Avatar({
  initials,
  color,
  size = 34,
  className,
}: {
  initials: string;
  color?: string;
  size?: number;
  className?: string;
}) {
  return (
    <span
      style={{
        width: size,
        height: size,
        fontSize: Math.round(size * 0.36),
        background: color ?? 'var(--color-text-strong)',
      }}
      className={cn(
        'flex shrink-0 items-center justify-center rounded-full font-bold text-[color:var(--color-surface)]',
        className,
      )}
    >
      {initials}
    </span>
  );
}

// ─── Hero + SIKU ──────────────────────────────────────────────────────────

// «NUEVA SESIÓN» VUELVE, y «Personalizar» no. No es el mismo caso.
//
// Aquí ponía que los dos sobraban porque «"Nueva sesión" ya está en la tarjeta de la sesión
// de hoy». Medido: esa tarjeta ofrece «Iniciar sesión» y «Ver detalles», que son otra cosa
// —arrancar la sesión que YA tienes, no crear una—, y además sólo se pinta si hay sesión
// hoy. Un día en blanco, que es justo cuando querrías crear una, no había ni tarjeta ni
// botón. Y `onNewSession` llevaba desde entonces siendo una prop obligatoria que el
// container rellenaba y que la vista NO invocaba en ningún sitio: un gesto muerto.
//
// «Personalizar» sí se queda fuera, y por su propia razón: no existe. Barrido en el
// repositorio, cero resultados fuera del banner de cookies y del alta. Un botón que no
// hace nada es peor que no tenerlo.

export function LegendDot({ color, label }: { color: string; label: string }) {
  return (
    <span className="flex items-center gap-1.5 text-2xs text-[color:var(--color-text-muted)]">
      <span className="size-2 rounded-full" style={{ background: color }} aria-hidden="true" />
      {label}
    </span>
  );
}

export function LoadStat({ value, label, tag }: { value: string; label: string; tag?: string }) {
  return (
    <div className="flex flex-col gap-0.5">
      <span className="flex items-center gap-2">
        <Text as="span" size="xl" weight="bold" tone="strong" family="display">
          {value}
        </Text>
        {tag && <Pill tone="lime">{tag}</Pill>}
      </span>
      <span className="text-2xs text-[color:var(--color-label)]">{label}</span>
    </div>
  );
}

// ─── Tu rendimiento (898×192) ─────────────────────────────────────────────

export function PerfBlock({
  label,
  value,
  detail,
  highlight,
}: {
  label: string;
  value: string;
  detail: string;
  highlight?: boolean;
}) {
  return (
    <div className="flex flex-col gap-1">
      <Micro>{label}</Micro>
      <Text
        as="span"
        size="xl"
        weight="bold"
        family="display"
        className={cn(
          'leading-none',
          highlight ? 'text-[color:var(--color-olive)]' : 'text-[color:var(--color-text-strong)]',
        )}
      >
        {value}
      </Text>
      <span className="text-2xs text-[color:var(--color-label)]">{detail}</span>
    </div>
  );
}

// ─── Feed (898×224, filas compactas) ──────────────────────────────────────

export function AlertRow({
  alert,
  onAction,
}: {
  alert: HomeAthleteAlert;
  onAction: HomeViewProps['onAthleteAction'];
}) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-[var(--radius-icon)] bg-[color:var(--color-surface)] px-2.5 py-2">
      <Avatar initials={alert.initials} color={alert.color} size={34} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Text as="span" size="sm" weight="bold" tone="strong">
          {alert.name}
        </Text>
        <span className="truncate text-2xs text-[color:var(--color-danger)]">{alert.reason}</span>
      </div>
      {/* LA MINI-ONDA SOLO SI HAY SERIE. `spark` paso a opcional el 29-08: la lista de
          atletas no trae serie diaria, y una onda inventada dibuja una forma que nadie ha
          medido. Sin ella la fila sigue diciendo lo que importa —quien se ha pasado de
          carga y cuanto—, que es lo que se lee. */}
      {alert.spark && alert.spark.length > 0 ? (
        <Sparkbars values={alert.spark} className="hidden h-[30px] w-[46px] shrink-0 sm:flex" />
      ) : null}
      <button
        type="button"
        onClick={() => onAction(alert.id, alert.action)}
        data-event-id="home.widget.action"
        className={cn(CTA_GHOST, 'h-[33px]')}
      >
        {alert.actionLabel}
      </button>
    </li>
  );
}
export function UnreadDot({ count }: { count: number }) {
  return (
    <span className="flex size-[18px] items-center justify-center rounded-full bg-[color:var(--color-danger)] text-3xs font-bold text-[color:var(--color-surface)]">
      {count}
    </span>
  );
}

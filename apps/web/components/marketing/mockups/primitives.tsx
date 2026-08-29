// Primitivas de ilustración para marketing — el sustituto de la caja gris.
//
// Nacen extraídas de `components/landing/features.tsx`, donde vivían como funciones
// locales sin exportar: la home tenía mockups tokenizados de calidad y el resto de la
// web tenía rectángulos grises con el literal "Captura representativa de la
// funcionalidad". El problema no era de diseño, era de alcance: lo bueno no se podía
// importar.
//
// Reglas que estas primitivas hacen cumplir por construcción:
//   · Cero hex crudo. Todo por token, porque el tema se cambia en runtime.
//   · El lima es color de FONDO. La tinta encima es `--color-on-primary`.
//   · Ningún ancho fijo sin su `max-w-full`: el viewport de referencia es 360 px
//     (Huawei P30), no 375. A 360 un `w-[520px]` no se ve estrecho, se RECORTA, y el
//     `overflow-x: clip` del tema hace que desaparezca sin dejar barra de scroll.

import type React from 'react';

// ─────────────────────────────────────────────────────────────────────────────
// Stage — el fondo hace de imagen.
// Gradiente de marca a 144° + halo elíptico difuso. Es lo que sustituye a la foto
// que no existe: da profundidad y color sin fingir una captura de pantalla.
// ─────────────────────────────────────────────────────────────────────────────

export interface MockupStageProps {
  children: React.ReactNode;
  /** Esquina del halo difuso. `none` lo apaga en composiciones densas. */
  ellipsePos?: 'left' | 'right' | 'none';
  /** `feature` fija 420 px en escritorio; `fluid` deja que mande el contenido. */
  variant?: 'feature' | 'fluid';
  className?: string;
}

export function MockupStage({
  children,
  ellipsePos = 'right',
  variant = 'feature',
  className,
}: MockupStageProps) {
  return (
    <div
      className={`relative flex w-full max-w-[580px] items-center justify-center overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[linear-gradient(144deg,var(--color-primary-soft)_0%,var(--color-surface-muted)_71%)] p-4 sm:p-6 lg:p-10 ${
        variant === 'feature' ? 'lg:h-[420px]' : ''
      } ${className ?? ''}`}
    >
      {ellipsePos !== 'none' ? (
        <div
          className={`pointer-events-none absolute -top-[121px] h-[360px] w-[360px] rounded-full bg-[var(--color-primary)] opacity-25 blur-3xl ${
            ellipsePos === 'right' ? '-right-[40px]' : '-left-[120px]'
          }`}
          aria-hidden="true"
        />
      ) : null}
      <div className="relative w-full max-w-[500px]">{children}</div>
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Window — la tarjeta que contiene la interfaz.
// ─────────────────────────────────────────────────────────────────────────────

export interface MockupWindowProps {
  children: React.ReactNode;
  /** `flat` para composiciones apiladas donde dos sombras se pelean. */
  elevation?: 'default' | 'flat';
  className?: string;
}

export function MockupWindow({ children, elevation = 'default', className }: MockupWindowProps) {
  return (
    <div
      className={`overflow-hidden rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] ${
        elevation === 'default' ? 'shadow-[var(--shadow-lg)]' : ''
      } ${className ?? ''}`}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// ChromeBar — cromo de ventana.
// Los tres puntos van en `--color-border`, NEUTROS. En rojo/ámbar/verde imitarían
// un semáforo de macOS y además meterían tres colores semánticos que aquí no
// significan nada.
// ─────────────────────────────────────────────────────────────────────────────

export interface MockupChromeBarProps {
  title: string;
  /** Accesorio a la derecha: una pastilla de estado, un contador. */
  pill?: React.ReactNode;
  showDots?: boolean;
  className?: string;
}

export function MockupChromeBar({ title, pill, showDots = true, className }: MockupChromeBarProps) {
  return (
    <div
      className={`flex items-center gap-2.5 border-b border-[var(--color-border)] bg-[var(--color-surface-muted)] px-3 py-2.5 sm:px-4 sm:py-3 ${className ?? ''}`}
    >
      {showDots ? (
        <span className="flex gap-1.5" aria-hidden="true">
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
          <span className="h-2.5 w-2.5 rounded-full bg-[var(--color-border)]" />
        </span>
      ) : null}
      <span className="flex-1 truncate text-center text-[12px] font-semibold text-[var(--color-text-muted)] sm:text-[13px]">
        {title}
      </span>
      {pill ? <span className="shrink-0">{pill}</span> : <span className="w-8 sm:w-12" />}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// FloatCard — el elemento que rompe el rectángulo.
//
// `stackOnMobile` existe porque una tarjeta en `absolute` sobre un stage de 360 px
// se sale por el lado o tapa el contenido. Bajo `sm` pasa a flujo normal al pie.
// ─────────────────────────────────────────────────────────────────────────────

const POSICIONES = {
  'bottom-left': 'sm:-bottom-5 sm:-left-1',
  'bottom-right': 'sm:-bottom-6 sm:-right-1',
  'top-left': 'sm:-top-5 sm:-left-1',
  'top-right': 'sm:-top-5 sm:-right-1',
} as const;

export interface MockupFloatCardProps {
  children: React.ReactNode;
  position?: keyof typeof POSICIONES;
  /** Si es `false`, flota también en móvil. Por defecto se apila, que es lo seguro. */
  stackOnMobile?: boolean;
  className?: string;
}

export function MockupFloatCard({
  children,
  position = 'bottom-right',
  stackOnMobile = true,
  className,
}: MockupFloatCardProps) {
  const flotar = `sm:absolute sm:z-10 ${POSICIONES[position]}`;
  const base = stackOnMobile ? `relative mt-3 ${flotar}` : `absolute z-10 ${POSICIONES[position]}`;
  return (
    <div
      className={`${base} flex items-center gap-3 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-[var(--color-surface)] py-2.5 pl-3 pr-4 shadow-[var(--shadow-lg)] sm:mt-0 sm:py-3 ${className ?? ''}`}
    >
      {children}
    </div>
  );
}

// ─────────────────────────────────────────────────────────────────────────────
// Pill y Metric — las dos piezas que le daban cuerpo a los mockups de /features.
//
// Vivían como funciones privadas dentro de `feature-mockups.tsx`, así que
// `/cases` no podía usarlas y acababa dibujando sus propias barras sueltas: la
// misma marca contando lo mismo con dos vocabularios distintos, y el de /cases
// mucho más pobre. Subirlas aquí es lo que permite que las dos páginas hablen
// igual sin duplicar el componente, que es como se llega a dos copias que se
// separan con el tiempo.
// ─────────────────────────────────────────────────────────────────────────────

export interface MockupPillProps {
  children: React.ReactNode;
  /** `live` lleva el punto delante; `plain` es solo la chapa. */
  variant?: 'live' | 'plain';
}

/** Chapa de estado para la barra de cromo. Fondo verde pálido, tinta NEGRA. */
export function MockupPill({ children, variant = 'live' }: MockupPillProps) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-[var(--radius-pill)] bg-[var(--color-primary-soft)] px-2 py-0.5 text-[10px] font-semibold text-[var(--color-on-primary)] sm:px-2.5 sm:py-1">
      {variant === 'live' ? (
        <span
          className="h-1.5 w-1.5 rounded-full bg-[var(--color-on-primary)]"
          aria-hidden="true"
        />
      ) : null}
      {children}
    </span>
  );
}

export interface MockupMetricProps {
  etiqueta: string;
  valor: string;
  /** Apostilla corta al lado de la cifra: «−8 h», «×3»… */
  nota?: string;
}

/** Tesela de métrica: rótulo pequeño arriba y la cifra en tipografía de display. */
export function MockupMetric({ etiqueta, valor, nota }: MockupMetricProps) {
  return (
    <div className="flex min-w-0 flex-col gap-0.5 rounded-[var(--radius-lg)] bg-[var(--color-surface-muted)] px-2 py-2 sm:px-3 sm:py-2.5">
      <span className="truncate text-[9px] font-medium text-[var(--color-text-muted)] sm:text-[10px]">
        {etiqueta}
      </span>
      <span className="flex items-baseline gap-1 font-[family-name:var(--font-display)] text-[13px] font-semibold text-[color:var(--color-text-strong)] sm:text-sm">
        {valor}
        {nota ? (
          <span className="font-[family-name:var(--font-body)] text-[10px] font-semibold text-[var(--color-olive)]">
            {nota}
          </span>
        ) : null}
      </span>
    </div>
  );
}

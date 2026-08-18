// SessionDayColumn — la columna de UN día dentro de una rejilla de sesiones.
//
// Es la caja que rodea a las `SessionCard`: borde, radio, cabecera del día y la pila de
// sesiones. Se extrajo junto con la cajita porque el problema era el mismo: la celda de día
// del calendario y la columna de la tira semanal de la ficha del atleta son la MISMA cosa
// —un día con lo que toca hacer ese día— y estaban dibujadas con radios, bordes y
// espaciados distintos, así que las dos pantallas no parecían la misma app.
//
// Lo que NO entra aquí, a propósito: el drop-zone del calendario, el botón «+» de alta y el
// desplegable «+N sesiones». Son comportamiento del calendario, no de una columna de día.
// La columna se limita a REENVIAR los handlers de arrastre (`onDragOver`, `onDrop`…) porque
// el destino del arrastre es geométricamente la caja, y a colocar en su sitio lo que le
// pasen como `header`, `meta` y `footer`.

import { cn } from '@/lib/utils/cn';
import type { ComponentPropsWithoutRef, ReactNode } from 'react';
import type { SessionCardDensity } from './session-card';

/** Geometría por densidad. Misma pareja de densidades que `SessionCard`, y por lo mismo. */
const BOX: Record<SessionCardDensity, string> = {
  comfortable:
    'flex flex-col gap-1.5 min-h-[100px] transition-colors duration-150 bg-[color:var(--color-surface)] border-[1.5px] rounded-[14px] p-3 select-none',
  compact:
    'flex flex-col gap-1 min-h-[112px] transition-colors duration-150 bg-[color:var(--color-surface)] border-[1.5px] rounded-[12px] p-1.5 select-none',
};

const STACK: Record<SessionCardDensity, string> = {
  comfortable: 'flex flex-col gap-1.5 px-0.5',
  compact: 'flex flex-col gap-1 px-0.5',
};

export interface SessionDayColumnProps extends Omit<ComponentPropsWithoutRef<'div'>, 'children'> {
  /** Izquierda de la cabecera: el número del día, su inicial… lo que identifique la columna. */
  header: ReactNode;
  /** Derecha de la cabecera: la cifra del día (carga, volumen). Opcional. */
  meta?: ReactNode;
  /** Pie pegado abajo (el «+» del calendario). Se pinta tal cual, sin envoltorio. */
  footer?: ReactNode;
  /** Las sesiones del día. */
  children: ReactNode;
  density?: SessionCardDensity;
  /** Día seleccionado / día de hoy: se marca con el borde, no con el fondo. */
  selected?: boolean;
  /** Día fuera del periodo pintado (los de otro mes en la rejilla del calendario). */
  muted?: boolean;
  /** Hay algo arrastrándose encima y este día es un destino válido. */
  dropActive?: boolean;
}

export function SessionDayColumn({
  header,
  meta,
  footer,
  children,
  density = 'comfortable',
  selected = false,
  muted = false,
  dropActive = false,
  className,
  ...rest
}: SessionDayColumnProps) {
  return (
    <div
      {...rest}
      className={cn(
        BOX[density],
        selected
          ? 'border-[color:var(--color-surface-inverse)]'
          : 'border-[color:var(--color-card-border)]',
        muted ? 'opacity-40 grayscale-[0.2]' : 'opacity-100',
        dropActive &&
          'bg-[color:var(--color-surface-muted)]/80 border-[color:var(--color-surface-inverse)] border-dashed',
        className,
      )}
    >
      <div className="flex items-center justify-between gap-1 mb-0.5 px-0.5 pt-0.5">
        {header}
        {meta}
      </div>

      <div className={STACK[density]}>{children}</div>

      {footer}
    </div>
  );
}

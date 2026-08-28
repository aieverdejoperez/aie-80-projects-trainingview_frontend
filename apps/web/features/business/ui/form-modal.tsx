'use client';

// form-modal.tsx — el chasis compartido de los diálogos del gestor de negocio.
//
// POR QUÉ EXISTE
//
// Los formularios de Negocio (emitir factura, crear servicio, dar de alta un cliente,
// contratar un servicio) son la misma caja: cabecera con título y cierre, cuerpo con
// scroll propio, pie con las acciones ancladas. Cuando cada pantalla se lo montaba por su
// cuenta, la única forma de que los cuatro se parecieran era que cuatro personas copiaran
// bien las mismas quince clases — y a la tercera copia siempre hay un padding distinto.
//
// NO es un componente de `shared/ui`: el `Input` del design system es una píldora (radio
// completo, alto fijo) pensada para los formularios de auth y onboarding, y aquí lo que se
// rellena son rejillas densas de datos de negocio —importe, IVA, periodicidad— donde el
// campo rectangular alineado en cuadrícula es lo que deja comparar de un vistazo. Mezclar
// las dos formas en el mismo diálogo se ve como un remiendo. Lo que sí se reutiliza tal
// cual es `Button`, que es idéntico en los dos mundos.

import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import type { ReactNode } from 'react';

/** Campo rectangular de la rejilla de negocio. Un solo tratamiento para input/select/textarea. */
export const fieldInputClass =
  'w-full rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3.5 py-2.5 text-sm text-[color:var(--color-text-strong)] outline-none transition-[border-color] focus-visible:border-[color:var(--color-primary)]';

export interface FormModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  /** Rótulo accesible del botón de cierre. */
  closeLabel: string;
  /** Ancho máximo del diálogo en px. Por defecto 620 (el de emitir factura). */
  width?: number;
  /** Identificador de componente para el registro de diseño. */
  componentId?: string;
  /** Acciones del pie. Se anclan abajo y no scrollean con el cuerpo. */
  footer?: ReactNode;
  children: ReactNode;
}

/**
 * Diálogo modal de negocio. El cuerpo scrollea y el pie queda SIEMPRE visible: un
 * formulario cuyo botón de guardar hay que ir a buscar con la rueda del ratón se abandona
 * a la mitad.
 */
export function FormModal({
  open,
  onOpenChange,
  title,
  closeLabel,
  width = 620,
  componentId,
  footer,
  children,
}: FormModalProps) {
  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm" />
        <Dialog.Content
          data-component-id={componentId}
          style={{ width: `min(${width}px, calc(100vw - 32px))` }}
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[92vh] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none"
        >
          <header className="flex items-center justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-6 py-4">
            <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-extrabold text-[color:var(--color-text-strong)]">
              {title}
            </Dialog.Title>
            <Dialog.Close
              aria-label={closeLabel}
              className="flex size-8 items-center justify-center rounded-full text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)]"
            >
              <X size={17} strokeWidth={2.2} />
            </Dialog.Close>
          </header>

          <div className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto px-6 py-5">
            {children}
          </div>

          {footer && (
            <footer className="flex flex-wrap items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-inset)]/50 px-6 py-4">
              {footer}
            </footer>
          )}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

/**
 * Campo con su rótulo.
 *
 * El rótulo va LEGIBLE —`text-xs font-semibold` sobre la tinta fuerte—, no en mono,
 * versalitas de 10 px y gris claro. El motivo lo dejó escrito el modal de nueva factura
 * cuando rechazó ese tratamiento: «nueve campos con ese rótulo se leen como una lista de
 * códigos, no como las preguntas que son».
 */
export function Field({
  label,
  hint,
  children,
  className,
}: {
  label: string;
  hint?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <label className={cn('flex flex-col gap-1.5', className)}>
      <span className="text-xs font-semibold text-[color:var(--color-text-strong)]">{label}</span>
      {children}
      {hint && <span className="text-2xs text-[color:var(--color-text-muted)]">{hint}</span>}
    </label>
  );
}

/**
 * Grupo de opciones excluyentes en forma de chapas. Se usa para las decisiones cortas y
 * cerradas (periodicidad, método de cobro): un `<select>` de cuatro opciones esconde tres
 * de ellas detrás de un clic cuando caben todas a la vista.
 */
export function ChoiceGroup<T extends string>({
  value,
  options,
  eventId,
  onChange,
}: {
  value: T;
  options: { value: T; label: string }[];
  /** Todas las chapas emiten el mismo evento del formulario que las contiene. */
  eventId: string;
  onChange: (value: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1.5">
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          data-event-id={eventId}
          onClick={() => onChange(option.value)}
          className={cn(
            'rounded-full border px-3.5 py-1.5 text-xs font-semibold transition-colors',
            value === option.value
              ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary-soft)] text-[color:var(--color-text-strong)]'
              : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
          )}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

/** Aviso dentro de un formulario. `tone` sólo se tiñe cuando el aviso ES un problema. */
export function FormNotice({
  tone = 'neutral',
  children,
}: {
  tone?: 'neutral' | 'warn' | 'danger';
  children: ReactNode;
}) {
  const background =
    tone === 'danger'
      ? 'var(--color-danger-soft)'
      : tone === 'warn'
        ? 'var(--color-warn-soft)'
        : 'var(--color-surface-inset)';
  const color =
    tone === 'danger'
      ? 'var(--color-danger)'
      : tone === 'warn'
        ? 'var(--color-warn)'
        : 'var(--color-text-muted)';

  return (
    <p
      role={tone === 'danger' ? 'alert' : undefined}
      className="rounded-[var(--radius-md)] px-3.5 py-2.5 text-xs leading-relaxed"
      style={{ background, color }}
    >
      {children}
    </p>
  );
}

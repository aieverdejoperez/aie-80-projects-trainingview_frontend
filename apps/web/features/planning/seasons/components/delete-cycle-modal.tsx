'use client';

// delete-cycle-modal.tsx — «¿seguro que borras esto?» dentro del editor de periodización.
//
// LO QUE SUSTITUYE
//
// Cuatro `window.confirm()` («¿Eliminar macrociclo «Base 1»?»). El cuadro del navegador
// tiene dos problemas y el segundo es el grave:
//
//  1. No se puede diseñar: ni tema, ni tipografía, ni foco; aparece pegado al borde de la
//     ventana y rompe el hilo visual de la pantalla.
//  2. **MIENTE POR OMISIÓN.** Preguntaba por el macrociclo y no decía que con él se van
//     sus mesociclos, sus microciclos y todas sus sesiones. Un «Aceptar» de un clic podía
//     llevarse cuarenta sesiones colocadas a mano, y el editor no tiene deshacer.
//
// LAS TRES DECISIONES QUE LO SOSTIENEN
//
//  1. **Enseña el arrastre.** El bloque del centro enumera lo que cae con el elemento
//     («3 mesociclos · 12 microciclos · 48 sesiones»). Eso es lo único que convierte esta
//     ventana en una decisión informada y no en un `confirm()` con las esquinas redondas.
//     Si no arrastra nada, el bloque NO se pinta: un recuento de ceros es ruido.
//  2. **Borrar es la acción de riesgo**, así que va en `danger`, nunca como primaria.
//  3. **Cancelar es lo más fácil**: Escape, clic fuera y el botón hacen lo mismo. De un
//     diálogo destructivo se tiene que poder salir sin pensar.

import { Button, Icon, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';

/** Los cuatro niveles que se pueden borrar desde el editor. */
export type DeleteCycleKind = 'macro' | 'meso' | 'micro' | 'day';

/**
 * Lo que se lleva por delante el borrado. Todo opcional porque cada nivel arrastra cosas
 * distintas: un macro arrastra mesos, micros y sesiones; un día sólo sus sesiones.
 */
export interface DeleteCycleImpact {
  mesocycles?: number;
  microcycles?: number;
  days?: number;
  sessions?: number;
}

export interface DeleteCycleModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  kind: DeleteCycleKind;
  /** Nombre del elemento. Para `day`, la etiqueta ya montada: `3 · lun 4 may`. */
  name: string;
  /** Recuento de lo que cae con él. Lo calcula quien tiene el árbol delante (el editor). */
  impact?: DeleteCycleImpact;
  onConfirm: () => void;
}

const NOUN: Record<DeleteCycleKind, string> = {
  macro: 'macrociclo',
  meso: 'mesociclo',
  micro: 'microciclo',
  day: 'día',
};

/** Singular y plural de cada cosa que puede caer, en el orden en que se enseña: de fuera
 *  hacia dentro, que es como se lee el arrastre. */
const COLLATERAL: Array<[keyof DeleteCycleImpact, string, string]> = [
  ['mesocycles', 'mesociclo', 'mesociclos'],
  ['microcycles', 'microciclo', 'microciclos'],
  ['days', 'día', 'días'],
  ['sessions', 'sesión', 'sesiones'],
];

function collateral(impact: DeleteCycleImpact | undefined) {
  if (!impact) return [];
  return COLLATERAL.filter(([key]) => (impact[key] ?? 0) > 0).map(([key, one, many]) => {
    const count = impact[key] ?? 0;
    return { key, count, label: count === 1 ? one : many };
  });
}

export function DeleteCycleModal({
  open,
  onOpenChange,
  kind,
  name,
  impact,
  onConfirm,
}: DeleteCycleModalProps) {
  const items = collateral(impact);
  // El día no tiene nombre que el entrenador haya escrito: su identidad es la posición y
  // la fecha («3 · lun 4 may»). Entrecomillar eso sonaría a etiqueta, y no lo es.
  const heading =
    kind === 'day' ? `¿Eliminar el día ${name}?` : `¿Eliminar el ${NOUN[kind]} «${name}»?`;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-Planning-DeleteCycle"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          {/* Sin arrastre no hay bloque de recuento, así que el aire de debajo lo pone la
              cabecera: si no, el pie se pegaría al párrafo. */}
          <div className={cn('flex items-start gap-3.5 px-6 pt-6', items.length === 0 && 'pb-6')}>
            <span
              aria-hidden
              className="mt-0.5 inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-danger-soft)] text-[color:var(--color-danger)]"
            >
              <Icon name="trash" size={18} />
            </span>
            <div className="flex min-w-0 flex-col gap-1.5">
              <Dialog.Title asChild>
                <Text as="h2" size="lg" weight="bold" tone="strong">
                  {heading}
                </Text>
              </Dialog.Title>
              <Dialog.Description asChild>
                <Text as="p" size="sm" tone="muted">
                  {items.length > 0
                    ? 'Se borra también todo lo que hay dentro, y esto no se puede deshacer:'
                    : 'Se quita del plan y no se puede deshacer.'}
                </Text>
              </Dialog.Description>
            </div>
          </div>

          {/* El arrastre. Es la razón de ser del diálogo, así que va en su propio bloque
              con fondo, no como una coletilla del párrafo de arriba. */}
          {items.length > 0 && (
            <ul className="mx-6 my-5 flex flex-col gap-2 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] px-4 py-3.5">
              {items.map((item) => (
                <li key={item.key} className="flex items-center gap-2.5">
                  <span
                    aria-hidden
                    className="size-1.5 shrink-0 rounded-full"
                    style={{ backgroundColor: 'var(--color-danger)' }}
                  />
                  <Text as="span" size="sm" tone="strong">
                    <span className="font-bold tabular-nums">{item.count}</span> {item.label}
                  </Text>
                </li>
              ))}
            </ul>
          )}

          <div className="flex flex-wrap justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-6 py-4">
            <Dialog.Close asChild>
              <Button
                eventId="planning.creator.delete_cycle.cancel"
                type="button"
                variant="ghost"
                size="md"
              >
                Cancelar
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.creator.delete_cycle.confirm"
              type="button"
              variant="danger"
              size="md"
              onClick={onConfirm}
            >
              Eliminar {NOUN[kind]}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

'use client';

// unsaved-changes-modal.tsx — «tienes cambios sin guardar».
//
// LO QUE SUSTITUYE
//
// El cuadro gris del navegador (`beforeunload`), que dice «los cambios no se guardarán»
// y no dice CUÁLES. Con un plan de tres macrociclos y cuarenta sesiones eso no es una
// advertencia: es una ruleta. El entrenador no sabe si va a perder un nombre que retocó
// o media semana de trabajo, así que guarda por miedo o cancela por miedo. Además el
// cuadro del sistema no se puede diseñar, no respeta el tema y en algunos navegadores ni
// siquiera enseña el texto que le pasas.
//
// LAS TRES DECISIONES QUE LO SOSTIENEN
//
//  1. **Enseña la lista.** «2 microciclos nuevos · 1 sesión borrada» convierte una
//     amenaza abstracta en una decisión que se puede tomar en dos segundos.
//  2. **Guardar es la acción PRINCIPAL y salir sin guardar es la de riesgo.** Salir va en
//     `danger`, no en `ghost`: es la única de las tres que destruye trabajo.
//  3. **Cancelar es lo más fácil de hacer.** Escape, clic fuera y el botón de cerrar
//     hacen lo mismo: volver a lo que estabas haciendo. Un diálogo del que sólo se sale
//     decidiendo empuja a decidir mal.

import { Button, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import type { PlanningChange } from '../lib/planning-changes';

export interface UnsavedChangesModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Lo que ha cambiado desde el último guardado. Si viene vacío, el modal no se abre. */
  changes: PlanningChange[];
  /** Guardando: el diálogo se queda, con el botón en curso. */
  saving?: boolean;
  /** Guardar y continuar con lo que el usuario iba a hacer. */
  onSave: () => void;
  /** Salir perdiendo los cambios. Es la acción de riesgo. */
  onDiscard: () => void;
}

/** Un punto de color por tipo de cambio. Verde entra, rojo sale, neutro se retoca. */
const DOT: Record<PlanningChange['kind'], string> = {
  added: 'var(--color-success)',
  removed: 'var(--color-danger)',
  renamed: 'var(--color-text-faint)',
};

export function UnsavedChangesModal({
  open,
  onOpenChange,
  changes,
  saving = false,
  onSave,
  onDiscard,
}: UnsavedChangesModalProps) {
  // Sin cambios que enumerar no hay nada que advertir: abrirlo sería pedir una decisión
  // sobre nada.
  if (changes.length === 0) return null;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-Planning-UnsavedChanges"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <div className="flex flex-col gap-1.5 px-6 pt-6">
            <Dialog.Title asChild>
              <Text as="h2" size="lg" weight="bold" tone="strong">
                Tienes cambios sin guardar
              </Text>
            </Dialog.Title>
            <Dialog.Description asChild>
              <Text as="p" size="sm" tone="muted">
                Si sales ahora se pierden. Esto es lo que has hecho desde la última vez que
                guardaste:
              </Text>
            </Dialog.Description>
          </div>

          {/* La lista. Es el motivo de que este diálogo exista, así que va en su propio
              bloque con fondo, no como una línea más de texto corrido. */}
          <ul className="mx-6 my-5 flex flex-col gap-2 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] px-4 py-3.5">
            {changes.map((change) => (
              <li key={change.id} className="flex items-center gap-2.5">
                <span
                  aria-hidden
                  className="size-1.5 shrink-0 rounded-full"
                  style={{ backgroundColor: DOT[change.kind] }}
                />
                <Text as="span" size="sm" tone="strong">
                  {change.label}
                </Text>
              </li>
            ))}
          </ul>

          <div className="flex flex-wrap justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-6 py-4">
            <Dialog.Close asChild>
              <Button
                eventId="planning.creator.unsaved.cancel"
                type="button"
                variant="ghost"
                size="md"
                disabled={saving}
              >
                Seguir editando
              </Button>
            </Dialog.Close>
            <Button
              eventId="planning.creator.unsaved.discard"
              type="button"
              variant="danger"
              size="md"
              disabled={saving}
              onClick={onDiscard}
            >
              Salir sin guardar
            </Button>
            <Button
              eventId="planning.creator.unsaved.save"
              type="button"
              size="md"
              loading={saving}
              onClick={onSave}
            >
              {saving ? 'Guardando…' : 'Guardar y salir'}
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

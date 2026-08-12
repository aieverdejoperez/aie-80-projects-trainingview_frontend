'use client';

// cannot-save-modal.tsx — «esto todavía no se puede guardar».
//
// LO QUE SUSTITUYE
//
// Dos `window.alert()` en la ruta de guardado. Además de ser el cuadro gris del sistema
// —sin tema, sin foco recuperable, apilado por encima de todo—, el de la modalidad
// mentía: decía «busca el selector en color rojo» cuando ese borde rojo ya no existe,
// así que mandaba a buscar una señal que no está en la pantalla.
//
// LAS DOS DECISIONES QUE LO SOSTIENEN
//
//  1. **Dice DÓNDE, no cuántas.** «Hay 3 sesiones sin modalidad» obliga a repasar el
//     plan entero a mano. Aquí cada sesión viene con su microciclo y su día, que es lo
//     único que convierte el aviso en una tarea de un minuto.
//  2. **No finge que hay una decisión.** No se puede guardar: no hay dos caminos. Un solo
//     botón, «Entendido», y todas las salidas —Escape, clic fuera, la X— hacen lo mismo.
//     Ofrecer «Cancelar / Aceptar» aquí insinuaría que Aceptar guarda igualmente.

import { Button, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { AlertTriangle } from 'lucide-react';
import type { SaveBlocker } from '../use-planning-persistence';

export interface CannotSaveModalProps {
  /** Qué impide guardar. `null` cierra el diálogo. */
  blocker: SaveBlocker | null;
  onDismiss: () => void;
}

export function CannotSaveModal({ blocker, onDismiss }: CannotSaveModalProps) {
  if (!blocker) return null;

  const missing = blocker.kind === 'missing-discipline' ? blocker.sessions : [];

  return (
    <Dialog.Root
      open
      onOpenChange={(next) => {
        if (!next) onDismiss();
      }}
    >
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-Planning-CannotSave"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex w-[min(480px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <div className="flex items-start gap-3 px-6 pt-6">
            {/* Fondo de aviso INVARIANTE con su tinta INVARIANTE. Con
                --color-text-strong el icono sería blanco sobre ámbar claro en los cuatro
                temas oscuros, que es el fallo que persigue `npm run ink:audit`. */}
            <span
              aria-hidden
              className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-full bg-[color:var(--color-warn-soft)]"
            >
              <AlertTriangle className="size-[18px] text-[color:var(--color-warn-strong)]" />
            </span>
            <div className="flex flex-col gap-1.5">
              <Dialog.Title asChild>
                <Text as="h2" size="lg" weight="bold" tone="strong">
                  Todavía no se puede guardar
                </Text>
              </Dialog.Title>
              <Dialog.Description asChild>
                <Text as="p" size="sm" tone="muted">
                  {blocker.kind === 'missing-discipline'
                    ? missing.length === 1
                      ? 'Una sesión no tiene modalidad. Elígesela y vuelve a guardar:'
                      : `${missing.length} sesiones no tienen modalidad. Elígesela a cada una y vuelve a guardar:`
                    : blocker.message}
                </Text>
              </Dialog.Description>
            </div>
          </div>

          {missing.length > 0 && (
            // Se enseñan hasta ocho: una lista de cuarenta deja de ser una lista y el
            // diálogo pasaría a tener scroll propio, que es justo lo que no debe pedir un
            // aviso. El resto se cuenta.
            <div className="mx-6 my-5 flex flex-col gap-2 rounded-[var(--radius-lg)] bg-[color:var(--color-surface-inset)] px-4 py-3.5">
              {missing.slice(0, 8).map((session) => (
                <div key={session.id} className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                  <Text as="span" size="sm" weight="medium" tone="strong">
                    {session.name}
                  </Text>
                  <Text as="span" size="xs" tone="faint">
                    {session.where}
                  </Text>
                </div>
              ))}
              {missing.length > 8 && (
                <Text as="span" size="xs" tone="faint">
                  y {missing.length - 8} más
                </Text>
              )}
            </div>
          )}

          <div
            className={cn(
              'flex justify-end border-t border-[color:var(--color-border-soft)] px-6 py-4',
              missing.length === 0 && 'mt-5',
            )}
          >
            <Button
              eventId="planning.creator.save_blocked.dismiss"
              type="button"
              size="md"
              onClick={onDismiss}
            >
              Entendido
            </Button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

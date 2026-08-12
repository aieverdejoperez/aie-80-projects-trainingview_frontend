'use client';

// save-template-modal.tsx — «guardar este plan como plantilla».
//
// LO QUE SUSTITUYE
//
// Un `window.prompt('Nombre de la plantilla', …)`. Tres cosas iban mal ahí:
//
//  1. **No se puede diseñar ni traducir**, y en varios navegadores móviles no aparece
//     siquiera: el usuario pulsa «guardar como plantilla» y no pasa nada.
//  2. **No valida.** El prompt devuelve lo que sea; el nombre vacío o de 200 caracteres
//     sólo se descubría al fallar la petición, o peor, no se descubría.
//  3. **No dice qué está guardando.** Una plantilla es una copia congelada del plan: el
//     entrenador no ve desde el cuadro del sistema qué plan está copiando.
//
// LAS DOS DECISIONES QUE LO SOSTIENEN
//
//  - **El nombre llega propuesto y SELECCIONADO.** Aceptar es pulsar Enter; cambiarlo es
//     escribir encima. El caso mayoritario no cuesta nada y el otro tampoco.
//  - **Guardar se bloquea si el nombre no vale**, en vez de dejar pulsar y fallar después.

import { Button, Input, Label, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useRef, useState } from 'react';

/** Mismo tope que `name` en el contrato de plantillas: se avisa aquí, no al fallar. */
const MAX_NAME = 120;

export interface SaveTemplateModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** Nombre propuesto. Se recalcula cada vez que el diálogo se abre. */
  defaultName: string;
  /** Nombre del plan que se va a copiar, para que se vea qué se guarda. */
  planName: string;
  saving?: boolean;
  onConfirm: (name: string) => void;
}

export function SaveTemplateModal({
  open,
  onOpenChange,
  defaultName,
  planName,
  saving = false,
  onConfirm,
}: SaveTemplateModalProps) {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);

  // Al abrir se vuelve a proponer el nombre: si el entrenador renombró el plan entre dos
  // aperturas, la propuesta vieja llevaría el nombre anterior.
  useEffect(() => {
    if (!open) return;
    setName(defaultName);
    // Seleccionado, no sólo enfocado: escribir sustituye la propuesta entera en vez de
    // pegarse a ella.
    const id = window.requestAnimationFrame(() => inputRef.current?.select());
    return () => window.cancelAnimationFrame(id);
  }, [open, defaultName]);

  const trimmed = name.trim();
  const valid = trimmed.length > 0 && trimmed.length <= MAX_NAME;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-40 bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-Planning-SaveTemplate"
          className={cn(
            'fixed left-1/2 top-1/2 z-50 flex w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (valid && !saving) onConfirm(trimmed);
            }}
          >
            <div className="flex flex-col gap-1.5 px-6 pt-6">
              <Dialog.Title asChild>
                <Text as="h2" size="lg" weight="bold" tone="strong">
                  Guardar como plantilla
                </Text>
              </Dialog.Title>
              <Dialog.Description asChild>
                <Text as="p" size="sm" tone="muted">
                  Se copia «{planName}» tal y como está ahora. La plantilla no cambia si después
                  editas el plan.
                </Text>
              </Dialog.Description>
            </div>

            <div className="flex flex-col gap-1.5 px-6 py-5">
              <Label htmlFor="template-name">Nombre de la plantilla</Label>
              <Input
                ref={inputRef}
                id="template-name"
                value={name}
                maxLength={MAX_NAME}
                disabled={saving}
                invalid={name.length > 0 && !valid}
                onChange={(event) => setName(event.target.value)}
              />
            </div>

            <div className="flex justify-end gap-2 border-t border-[color:var(--color-border-soft)] px-6 py-4">
              <Dialog.Close asChild>
                <Button
                  eventId="planning.creator.save_template.cancel"
                  type="button"
                  variant="ghost"
                  size="md"
                  disabled={saving}
                >
                  Cancelar
                </Button>
              </Dialog.Close>
              <Button
                eventId="planning.creator.save_template.confirm"
                type="submit"
                size="md"
                loading={saving}
                disabled={!valid || saving}
              >
                {saving ? 'Guardando…' : 'Guardar plantilla'}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

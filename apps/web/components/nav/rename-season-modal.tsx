'use client';

import { Button, Input, Label, Text } from '@/shared/ui';
import { cn } from '@/shared/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { useEffect, useRef, useState } from 'react';

const MAX_NAME = 120;

export interface RenameSeasonModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  defaultName: string;
  saving?: boolean;
  onConfirm: (name: string) => void;
}

export function RenameSeasonModal({
  open,
  onOpenChange,
  defaultName,
  saving = false,
  onConfirm,
}: RenameSeasonModalProps) {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    setName(defaultName);
    const id = window.requestAnimationFrame(() => inputRef.current?.select());
    return () => window.cancelAnimationFrame(id);
  }, [open, defaultName]);

  const trimmed = name.trim();
  const valid = trimmed.length > 0 && trimmed.length <= MAX_NAME;

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[100] bg-[color:var(--color-text-strong)]/55 backdrop-blur-sm data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:fade-in-0 data-[state=closed]:fade-out-0" />
        <Dialog.Content
          data-component-id="CMP-Nav-RenameSeason"
          className={cn(
            'fixed left-1/2 top-1/2 z-[110] flex w-[min(460px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none',
            'data-[state=open]:animate-in data-[state=closed]:animate-out data-[state=open]:zoom-in-95 data-[state=closed]:zoom-out-95',
          )}
        >
          <form
            onSubmit={(event) => {
              event.preventDefault();
              if (valid && !saving && trimmed !== defaultName) onConfirm(trimmed);
              else if (trimmed === defaultName) onOpenChange(false);
            }}
          >
            <div className="flex flex-col gap-1.5 px-6 pt-6">
              <Dialog.Title asChild>
                <Text as="h2" size="lg" weight="bold" tone="strong">
                  Renombrar temporada
                </Text>
              </Dialog.Title>
              <Dialog.Description asChild>
                <Text as="p" size="sm" tone="muted">
                  Introduce el nuevo nombre para esta temporada.
                </Text>
              </Dialog.Description>
            </div>

            <div className="flex flex-col gap-1.5 px-6 py-5">
              <Label htmlFor="season-name">Nuevo nombre</Label>
              <Input
                ref={inputRef}
                id="season-name"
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
                disabled={!valid || saving || trimmed === defaultName}
              >
                {saving ? 'Guardando…' : 'Renombrar'}
              </Button>
            </div>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

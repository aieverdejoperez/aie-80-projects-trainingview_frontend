'use client';

import { SessionEditorContainer } from '@/features/planning/sessions';
import { Button } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';

interface SessionDetailModalProps {
  open: boolean;
  onClose: () => void;
  sessionId: string | null;
}

export function SessionDetailModal({ open, onClose, sessionId }: SessionDetailModalProps) {
  if (!open || !sessionId) return null;

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        {/* Backdrop sutil semi-transparente y desenfocado para ver el programmingio detrás */}
        <Dialog.Overlay className="fixed inset-0 z-50 bg-black/40 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex h-[92vh] max-h-[96vh] w-[min(1360px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl md:rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3.5 lg:p-5 shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          {/* Header del modal con título accesible y aspa de cierre */}
          <div className="flex shrink-0 items-center justify-between border-b border-[color:var(--color-border-soft)] px-2 pb-2.5">
            <div>
              <Dialog.Title className="text-sm font-extrabold tracking-tight text-[color:var(--color-text-strong)]">
                Editor de Sesión · SIKU
              </Dialog.Title>
              <Dialog.Description className="sr-only">
                Editor interactivo de sesión con asistente SIKU y bloques de entrenamiento
              </Dialog.Description>
            </div>
            <Button
              eventId="planning.calendar.session_detail.close"
              variant="ghost"
              size="sm"
              onClick={onClose}
              title="Cerrar"
              className="flex size-8 items-center justify-center rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-0 text-[color:var(--color-text-strong)] shadow-2xs transition hover:bg-[color:var(--color-surface-muted)] cursor-pointer"
            >
              <X size={16} />
            </Button>
          </div>

          {/* Cuerpo: el mismo editor SIKU + bloques prescriptivos del planificador semanal */}
          <div className="flex-1 min-h-0 overflow-y-auto pt-2.5">
            <SessionEditorContainer sessionId={sessionId} />
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

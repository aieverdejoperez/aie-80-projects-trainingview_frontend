'use client';

// siku-coach-assistant-modal.tsx — CABLEADO entre dos features: el asistente de SIKU
// dentro del área de entrenador.
//
// POR QUÉ VIVE AQUÍ Y NO EN `features/coach/`. Este modal es de `coach` por fuera y de
// `siku` por dentro: monta `SikuChatInterface`. Una feature no puede importar de otra
// (guard B1), y el sitio donde se juntan dos features es la capa de composición —
// `components/`— exactamente igual que `components/seasons/siku-plan-chat.tsx`, que es
// el mismo caso resuelto antes. Estaba en `features/coach/components/` y dejaba el guard
// en rojo para todo el árbol.

import type { CoachTemplate } from '@/features/coach/api/contracts/coach.contract';
import { SikuChatInterface } from '@/features/siku/components/siku-chat-interface';
import { BrandLogo } from '@/shared/ui/primitives/brand-logo';
import { X } from 'lucide-react';

interface SikuCoachAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  onTemplateCreated?: (template: CoachTemplate) => void;
}

export function SikuCoachAssistantModal({
  isOpen,
  onClose,
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  onTemplateCreated,
}: SikuCoachAssistantModalProps) {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="fixed inset-0 bg-[color:var(--color-text-strong)]/20 backdrop-blur-sm transition-opacity"
        onClick={onClose}
        onKeyDown={(e) => {
          if (e.key === 'Escape' || e.key === 'Enter') onClose();
        }}
        role="presentation"
      />

      {/* Modal Dialog */}
      <div className="relative w-full max-w-2xl overflow-hidden rounded-[var(--radius-xl)] border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-2xl)] backdrop-blur-xl">
        <div className="flex items-center justify-between border-b border-[color:var(--color-border-soft)] pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]">
              <BrandLogo className="h-6 w-6" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-extrabold text-[color:var(--color-text-strong)]">
                  SIKU AI Coach Assistant
                </h2>
                <span className="rounded-full bg-[color:var(--color-primary-soft)] px-2.5 py-0.5 text-[10px] font-bold text-[color:var(--color-primary)]">
                  PRO AI
                </span>
              </div>
              <p className="text-xs text-[color:var(--color-text-muted)]">
                Generador inteligente de sesiones y microciclos para entrenadores.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[color:var(--color-text-faint)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] transition-colors"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="h-[400px] mt-4">
          <SikuChatInterface mode="inline" context={{ surface: 'coach_assistant' }} />
        </div>
      </div>
    </div>
  );
}

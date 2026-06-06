'use client';

import { useEffect, useState } from 'react';

// CMP-R001.C023-AddonModal — réplica fiel del Figma 8455:22.
// Modal 640×640 centrado sobre overlay rgba(0,0,0,0.5). Triggered desde /pricing addon card.

export interface AddonData {
  emoji: string;
  name: string;
  subtitle: string;
  description: string;
  pricePerMonth: number;
  annualDiscount?: number;
  features: string[];
}

interface AddonModalProps {
  addon: AddonData | null;
  onClose: () => void;
  onActivate: (interval: 'monthly' | 'annual') => void;
}

export function AddonModal({ addon, onClose, onActivate }: AddonModalProps) {
  const [interval, setInterval] = useState<'monthly' | 'annual'>('monthly');

  useEffect(() => {
    if (!addon) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [addon, onClose]);

  if (!addon) return null;

  return (
    <div
      className="fixed inset-0 z-[70] flex items-center justify-center bg-black/50 px-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="addon-modal-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      data-component-id="CMP-R001.C023-AddonModal"
      data-figma-node="8455:22"
    >
      <div
        className="flex w-[640px] max-w-full flex-col rounded-[var(--radius-xl)] bg-[var(--color-surface)] p-8"
        style={{ boxShadow: '0 24px 64px rgba(0,0,0,0.20)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4">
            <span
              className="flex h-[56px] w-[56px] items-center justify-center rounded-[var(--radius-lg)] bg-[var(--color-accent)]/30 text-3xl"
              aria-hidden="true"
            >
              {addon.emoji}
            </span>
            <div className="flex flex-col gap-1">
              <h2
                id="addon-modal-title"
                className="font-[family-name:var(--font-display)] text-3xl font-bold text-[color:var(--color-text-strong)]"
              >
                {addon.name}
              </h2>
              <p className="text-base text-[var(--color-text-muted)]">{addon.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="flex h-[36px] w-[36px] items-center justify-center rounded-full bg-[var(--color-bg)] text-base text-[var(--color-text)] transition-colors duration-150 ease-out hover:bg-[var(--color-border)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            ✕
          </button>
        </div>

        <p className="mt-4 text-base leading-relaxed text-[var(--color-text)]">
          {addon.description}
        </p>

        <div className="mt-5 flex items-center justify-between rounded-[var(--radius-lg)] bg-[var(--color-bg)] p-5">
          <div className="flex items-baseline gap-1.5">
            <span className="font-[family-name:var(--font-display)] text-4xl font-bold text-[color:var(--color-text-strong)]">
              +€{addon.pricePerMonth}
            </span>
            <span className="text-xs text-[var(--color-text-muted)]">/mes sobre tu plan base</span>
          </div>
          <div
            role="radiogroup"
            aria-label="Intervalo facturación"
            className="flex items-center gap-1.5 rounded-[var(--radius-xl)] border border-[var(--color-border)] bg-[var(--color-surface)] p-1"
          >
            <button
              type="button"
              role="radio"
              aria-checked={interval === 'monthly'}
              onClick={() => setInterval('monthly')}
              className={`h-[28px] rounded-[var(--radius-lg)] px-3 text-xs font-semibold transition-colors duration-150 ${interval === 'monthly' ? 'bg-[var(--color-primary)] text-[var(--color-text-strong)]' : 'text-[var(--color-text)]'}`}
            >
              Mensual
            </button>
            <button
              type="button"
              role="radio"
              aria-checked={interval === 'annual'}
              onClick={() => setInterval('annual')}
              className={`h-[28px] rounded-[var(--radius-lg)] px-3 text-xs font-semibold transition-colors duration-150 ${interval === 'annual' ? 'bg-[var(--color-primary)] text-[var(--color-text-strong)]' : 'text-[var(--color-text)]'}`}
            >
              Anual{' '}
              <span className="ml-1 rounded-full bg-[var(--color-accent)] px-1.5 py-[1px] text-3xs text-[var(--color-primary-deep)]">
                -17%
              </span>
            </button>
          </div>
        </div>

        <ul className="mt-5 flex flex-col gap-2.5">
          {addon.features.map((f) => (
            <li
              key={f}
              className="flex items-start gap-2.5 text-sm leading-normal text-[var(--color-text)]"
            >
              <span
                className="mt-[3px] flex h-[16px] w-[16px] shrink-0 items-center justify-center rounded-full bg-[var(--color-training)]/12 text-[var(--color-training)]"
                aria-hidden="true"
              >
                ✓
              </span>
              <span>{f}</span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex items-center gap-3">
          <button
            type="button"
            onClick={onClose}
            className="flex h-[44px] flex-1 items-center justify-center rounded-[var(--radius-md)] border-[1.5px] border-[var(--color-border)] bg-[var(--color-surface)] text-base font-semibold text-[var(--color-text)] transition-colors duration-150 ease-out hover:border-[var(--color-primary)]/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Cancelar
          </button>
          <button
            type="button"
            onClick={() => onActivate(interval)}
            className="flex h-[44px] flex-1 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary)] text-base font-semibold text-[var(--color-text-strong)] transition-colors duration-150 ease-out hover:bg-[var(--color-primary-deep)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-primary)]/40"
          >
            Activar {addon.name} →
          </button>
        </div>
      </div>
    </div>
  );
}

// Datos del addon Coach Pack (literal Figma C023)
export const COACH_PACK_ADDON: AddonData = {
  emoji: '🎯',
  name: 'Coach Pack',
  subtitle: 'Add-on modular · Cancelable en cualquier momento',
  description:
    'Añade capacidades profesionales de entrenador a tu plan base. Ideal si gestionas una cartera de atletas y quieres monetizar tus servicios con Train-Link Pro sin saltar al plan Elite completo.',
  pricePerMonth: 19,
  annualDiscount: 17,
  features: [
    'Gestión ilimitada de cartera de atletas',
    'Train-Link Pro (perfil destacado + analytics)',
    'Stripe Connect KYB completo (cobro automatizado)',
    'Facturación profesional con serie propia',
    'Plantillas avanzadas de sesiones por deporte',
    'Panel performance unificado por atleta',
    'Comisión Train-Link reducida a 5%',
    'Soporte prioritario por email',
  ],
};

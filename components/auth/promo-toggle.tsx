'use client';

import {
  type AuthValidatePromoResponse,
  validatePromoRequest,
} from '@/features/auth/api/contracts';
import { REGISTER_DICTIONARIES } from '@/lib/i18n/dictionaries/register';
import { useDict } from '@/lib/i18n/provider';
import { cn } from '@/lib/utils/cn';
import { CheckCircle2, Tag, Ticket, X } from 'lucide-react';
import { useState } from 'react';

// CMP-R002.C006-AUTH-PromoToggle — coupon o license validados inline.
// Mejora del feature original "+ Tengo un cupón / + Tengo una licencia gratuita":
// segmented switch + input con validate inline + estado aplicado con badge verde.
// Mock conventions (handlers.ts):
//   coupon "TVPRO*" → 20% / 3 cycles · "TV50" → 50% / 1 cycle
//   license "FREE*" → free permanente · "CLUB*" → club_basic
//   "*EXPIRED*" / "*USED*" → invalid

type AppliedPromo = Extract<AuthValidatePromoResponse, { valid: true }>;

interface PromoToggleProps {
  /** Notifica al padre cuando se aplica/quita un código (para guardar en form/store). */
  onApply: (promo: AppliedPromo | null) => void;
}

export function PromoToggle({ onApply }: PromoToggleProps) {
  const t = useDict(REGISTER_DICTIONARIES);
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'coupon' | 'license'>('coupon');
  const [code, setCode] = useState('');
  const [validating, setValidating] = useState(false);
  const [applied, setApplied] = useState<AppliedPromo | null>(null);
  const [error, setError] = useState<'invalid' | 'expired' | 'used' | null>(null);

  async function handleApply() {
    if (!code.trim()) return;
    setValidating(true);
    setError(null);
    try {
      const response = await validatePromoRequest({ code: code.trim(), type });
      if (response.valid) {
        setApplied(response);
        onApply(response);
      } else {
        setApplied(null);
        onApply(null);
        setError(
          response.reason === 'expired'
            ? 'expired'
            : response.reason === 'used'
              ? 'used'
              : 'invalid',
        );
      }
    } catch {
      setError('invalid');
    } finally {
      setValidating(false);
    }
  }

  function handleRemove() {
    setApplied(null);
    setCode('');
    setError(null);
    onApply(null);
  }

  // Estado aplicado — badge verde, no edit, botón quitar.
  if (applied) {
    return (
      <div
        className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[color:var(--color-success)] bg-[color-mix(in_oklch,var(--color-success)_10%,var(--color-surface))] px-3.5 py-2.5"
        data-component-id="CMP-R002.C006-AUTH-PromoApplied"
      >
        <div className="flex items-center gap-2.5 min-w-0">
          <CheckCircle2
            size={18}
            className="shrink-0 text-[color:var(--color-success)]"
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-col">
            <span className="font-mono text-[11px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
              {applied.type === 'coupon' ? t.step1.promo_label_coupon : t.step1.promo_label_license}{' '}
              ·{' '}
              <span className="font-semibold text-[color:var(--color-success)]">
                {code.toUpperCase()}
              </span>
            </span>
            <span className="truncate text-[13px] font-medium text-[color:var(--color-text-strong)]">
              {applied.label}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRemove}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          aria-label={t.step1.promo_remove}
          data-component-id="CMP-R002.C006-AUTH-PromoRemove"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  // Estado cerrado — toggle inicial con dos pills.
  if (!open) {
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setType('coupon');
            setOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-[color:var(--color-border)] bg-transparent px-3 text-[12px] font-medium text-[color:var(--color-primary)] transition hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          data-component-id="CMP-R002.C006-AUTH-PromoToggle-coupon"
        >
          <Ticket size={13} aria-hidden="true" />
          {t.step1.promo_toggle_coupon}
        </button>
        <button
          type="button"
          onClick={() => {
            setType('license');
            setOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-[color:var(--color-border)] bg-transparent px-3 text-[12px] font-medium text-[color:var(--color-primary)] transition hover:border-[color:var(--color-primary)] hover:bg-[color:var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          data-component-id="CMP-R002.C006-AUTH-PromoToggle-license"
        >
          <Tag size={13} aria-hidden="true" />
          {t.step1.promo_toggle_license}
        </button>
      </div>
    );
  }

  // Estado abierto — segmented control + input + apply.
  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-3 tv-fade-up">
      {/* Segmented switch coupon|license */}
      <div
        className="flex h-8 items-center gap-1 rounded-[var(--radius-sm)] bg-[color:var(--color-surface)] p-0.5"
        role="tablist"
      >
        {(['coupon', 'license'] as const).map((kind) => {
          const active = type === kind;
          return (
            <button
              key={kind}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => {
                setType(kind);
                setError(null);
                setCode('');
              }}
              className={cn(
                'flex flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-[12px] transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]',
                active
                  ? 'bg-[color:var(--color-primary-soft)] font-bold text-[color:var(--color-primary)]'
                  : 'font-medium text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
              )}
              data-component-id={`CMP-R002.C006-AUTH-PromoTab-${kind}`}
            >
              {kind === 'coupon' ? (
                <Ticket size={12} aria-hidden="true" />
              ) : (
                <Tag size={12} aria-hidden="true" />
              )}
              {kind === 'coupon' ? t.step1.promo_toggle_coupon : t.step1.promo_toggle_license}
            </button>
          );
        })}
        <button
          type="button"
          onClick={() => {
            setOpen(false);
            setCode('');
            setError(null);
          }}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          aria-label={t.step1.promo_remove}
        >
          <X size={12} />
        </button>
      </div>

      {/* Input + Apply */}
      <div className="flex gap-2">
        <input
          type="text"
          autoComplete="off"
          spellCheck={false}
          value={code}
          onChange={(e) => {
            setCode(e.target.value);
            setError(null);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleApply();
            }
          }}
          placeholder={
            type === 'coupon' ? t.step1.promo_placeholder_coupon : t.step1.promo_placeholder_license
          }
          className={cn(
            'h-10 flex-1 rounded-[var(--radius-sm)] border bg-[color:var(--color-surface)] px-3 text-[13px] font-mono uppercase outline-none transition',
            'border-[color:var(--color-border)] focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]',
            error &&
              'border-[color:var(--color-danger)] focus:border-[color:var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
          )}
          aria-invalid={!!error || undefined}
          aria-label={type === 'coupon' ? t.step1.promo_label_coupon : t.step1.promo_label_license}
          data-component-id="CMP-R002.C006-AUTH-PromoInput"
        />
        <button
          type="button"
          onClick={handleApply}
          disabled={!code.trim() || validating}
          className="inline-flex h-10 items-center justify-center rounded-[var(--radius-sm)] bg-[color:var(--color-primary)] px-3.5 text-[13px] font-semibold text-white transition hover:bg-[color:var(--color-primary-deep)] disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[color:var(--color-primary)]"
          data-component-id="CMP-R002.C006-AUTH-PromoApply"
        >
          {validating ? t.step1.promo_validating : t.step1.promo_validate}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-[11px] font-medium text-[color:var(--color-danger)]">
          {error === 'expired'
            ? t.step1.promo_expired
            : error === 'used'
              ? t.step1.promo_used
              : t.step1.promo_invalid}
        </p>
      )}
    </div>
  );
}

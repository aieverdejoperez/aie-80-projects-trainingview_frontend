'use client';

// PromoToggle — coupon o license validados inline (CMP-R002.C006-AUTH-PromoToggle).
//
// Estados: closed (2 pills) · open (segmented + input + apply) · applied (badge).
// Recibe textos como props (sin i18n hook) → testeable sin providers.
// Usa `useValidatePromoMutation` para la llamada al backend.

import { CheckCircle2, Tag, Ticket, X } from 'lucide-react';
import { useState } from 'react';

import { cn } from '@/shared/utils/cn';
import type { AuthValidatePromoResponse } from '../api/contracts';
import { useValidatePromoMutation } from '../api/queries';

export type AppliedPromo = Extract<AuthValidatePromoResponse, { valid: true }>;

export interface PromoToggleTexts {
  toggleCoupon: string;
  toggleLicense: string;
  labelCoupon: string;
  labelLicense: string;
  placeholderCoupon: string;
  placeholderLicense: string;
  validate: string;
  validating: string;
  remove: string;
  invalid: string;
  expired: string;
  used: string;
}

interface PromoToggleProps {
  onApply: (promo: AppliedPromo | null) => void;
  texts: PromoToggleTexts;
}

export function PromoToggle({ onApply, texts }: PromoToggleProps) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState<'coupon' | 'license'>('coupon');
  const [code, setCode] = useState('');
  const [applied, setApplied] = useState<AppliedPromo | null>(null);
  const [error, setError] = useState<'invalid' | 'expired' | 'used' | null>(null);

  const validateMutation = useValidatePromoMutation({
    onSuccess: (response) => {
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
    },
    onError: () => setError('invalid'),
  });

  function handleApply() {
    if (!code.trim()) return;
    setError(null);
    validateMutation.mutate({ code: code.trim(), type });
  }

  function handleRemove() {
    setApplied(null);
    setCode('');
    setError(null);
    onApply(null);
  }

  if (applied) {
    return (
      <div
        className="flex items-center justify-between gap-3 rounded-[var(--radius-md)] border border-[var(--color-success)] bg-[color-mix(in_oklch,var(--color-success)_10%,var(--color-surface))] px-3.5 py-2.5"
        data-component-id="CMP-R002.C006-AUTH-PromoApplied"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <CheckCircle2
            size={18}
            className="shrink-0 text-[var(--color-success)]"
            aria-hidden="true"
          />
          <div className="flex min-w-0 flex-col">
            <span className="font-mono text-2xs uppercase tracking-widest text-[var(--color-text-faint)]">
              {applied.type === 'coupon' ? texts.labelCoupon : texts.labelLicense} ·{' '}
              <span className="font-semibold text-[var(--color-success)]">
                {code.toUpperCase()}
              </span>
            </span>
            <span className="truncate text-sm font-medium text-[var(--color-text-strong)]">
              {applied.label}
            </span>
          </div>
        </div>
        <button
          type="button"
          onClick={handleRemove}
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-danger)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          aria-label={texts.remove}
          data-component-id="CMP-R002.C006-AUTH-PromoRemove"
        >
          <X size={14} />
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <div className="flex flex-wrap gap-2">
        <button
          type="button"
          onClick={() => {
            setType('coupon');
            setOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-[var(--color-border)] bg-transparent px-3 text-xs font-medium text-[color:var(--color-text-strong)] transition hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          data-component-id="CMP-R002.C006-AUTH-PromoToggle-coupon"
        >
          <Ticket size={13} aria-hidden="true" />
          {texts.toggleCoupon}
        </button>
        <button
          type="button"
          onClick={() => {
            setType('license');
            setOpen(true);
          }}
          className="inline-flex h-8 items-center gap-1.5 rounded-full border border-dashed border-[var(--color-border)] bg-transparent px-3 text-xs font-medium text-[color:var(--color-text-strong)] transition hover:border-[var(--color-primary)] hover:bg-[var(--color-primary-soft)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          data-component-id="CMP-R002.C006-AUTH-PromoToggle-license"
        >
          <Tag size={13} aria-hidden="true" />
          {texts.toggleLicense}
        </button>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-surface-muted)] p-3 tv-fade-up">
      <div
        className="flex h-8 items-center gap-1 rounded-[var(--radius-sm)] bg-[var(--color-surface)] p-0.5"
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
                'flex flex-1 items-center justify-center gap-1.5 rounded-[var(--radius-sm)] px-2 text-xs transition',
                'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]',
                active
                  ? 'bg-[var(--color-primary-soft)] font-bold text-[color:var(--color-text-strong)]'
                  : 'font-medium text-[var(--color-text-muted)] hover:text-[var(--color-text-strong)]',
              )}
              data-component-id={`CMP-R002.C006-AUTH-PromoTab-${kind}`}
            >
              {kind === 'coupon' ? (
                <Ticket size={12} aria-hidden="true" />
              ) : (
                <Tag size={12} aria-hidden="true" />
              )}
              {kind === 'coupon' ? texts.toggleCoupon : texts.toggleLicense}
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
          className="flex h-7 w-7 shrink-0 items-center justify-center rounded-[var(--radius-sm)] text-[var(--color-text-muted)] transition hover:bg-[var(--color-surface-muted)] hover:text-[var(--color-text-strong)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)]"
          aria-label={texts.remove}
        >
          <X size={12} />
        </button>
      </div>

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
          placeholder={type === 'coupon' ? texts.placeholderCoupon : texts.placeholderLicense}
          className={cn(
            'h-10 flex-1 rounded-[var(--radius-sm)] border bg-[var(--color-surface)] px-3 font-mono text-sm uppercase outline-none transition',
            'border-[var(--color-border)] focus:border-[var(--color-primary)] focus:ring-2 focus:ring-[var(--color-primary-soft)]',
            error &&
              'border-[var(--color-danger)] focus:border-[var(--color-danger)] focus:ring-[color-mix(in_oklch,var(--color-danger)_20%,transparent)]',
          )}
          aria-invalid={Boolean(error) || undefined}
          aria-label={type === 'coupon' ? texts.labelCoupon : texts.labelLicense}
          data-component-id="CMP-R002.C006-AUTH-PromoInput"
        />
        <button
          type="button"
          onClick={handleApply}
          disabled={!code.trim() || validateMutation.isPending}
          className="inline-flex h-10 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary)] px-3.5 text-sm font-semibold text-[var(--color-text-strong)] transition hover:bg-[var(--color-primary-deep)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60"
          data-component-id="CMP-R002.C006-AUTH-PromoApply"
        >
          {validateMutation.isPending ? texts.validating : texts.validate}
        </button>
      </div>

      {error && (
        <p role="alert" className="text-2xs font-medium text-[var(--color-danger)]">
          {error === 'expired' ? texts.expired : error === 'used' ? texts.used : texts.invalid}
        </p>
      )}
    </div>
  );
}

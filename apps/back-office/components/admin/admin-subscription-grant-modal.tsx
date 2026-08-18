'use client';

import type { BillingPlan } from '@/features/admin/api/contracts/comm-billing.contract';
import {
  type AdminUserListItem,
  fetchAdminUserList,
} from '@/features/admin/api/contracts/users.contract';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { useEffect, useId, useState } from 'react';

const ALL_PLANS: BillingPlan[] = [
  'free',
  'athlete_basic',
  'athlete_premium',
  'coach_basic',
  'coach_pro',
  'coach_elite',
  'health_pro',
  'club_basic',
  'club_premium',
  'club_elite',
  'center_basic',
  'center_premium',
];

export interface AdminSubscriptionGrantModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  targetUser?: { userId: string; userEmail: string } | null;
  onConfirm: (params: {
    userId: string;
    userEmail?: string;
    plan: BillingPlan;
    reason: string;
  }) => Promise<void>;
}

const REASON_MIN = 20;

export function AdminSubscriptionGrantModal({
  open,
  onOpenChange,
  title = 'Añadir suscripción manualmente',
  description = 'Concede una suscripción gratuita o manual a un usuario sin procesar pagos en Stripe (MRR €0.00). Se registrará en la auditoría.',
  targetUser = null,
  onConfirm,
}: AdminSubscriptionGrantModalProps) {
  const [selectedUser, setSelectedUser] = useState<{
    id: string;
    email: string;
    name?: string;
  } | null>(null);
  const [userQuery, setUserQuery] = useState('');
  const [searchResults, setSearchResults] = useState<AdminUserListItem[]>([]);
  const [searching, setSearching] = useState(false);
  const [reason, setReason] = useState('');
  const [plan, setPlan] = useState<BillingPlan | ''>('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const titleId = useId();
  const descId = useId();

  useEffect(() => {
    if (open) {
      if (targetUser) {
        setSelectedUser({ id: targetUser.userId, email: targetUser.userEmail });
      } else {
        setSelectedUser(null);
      }
      setUserQuery('');
      setSearchResults([]);
      setSearching(false);
      setPlan('');
      setReason('');
      setError(null);
      setSubmitting(false);
    }
  }, [open, targetUser]);

  // Automatic user search if targetUser is not pre-set
  useEffect(() => {
    if (targetUser || !open) return;
    const query = userQuery.trim();
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    let cancelled = false;
    setSearching(true);
    const timer = setTimeout(() => {
      void fetchAdminUserList({ q: query, limit: 8, sort: 'created_desc' })
        .then((res) => {
          if (!cancelled) {
            setSearchResults(res.items);
          }
        })
        .catch((err) => {
          logError('user-search-grant', err);
          if (!cancelled) setSearchResults([]);
        })
        .finally(() => {
          if (!cancelled) setSearching(false);
        });
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [userQuery, open, targetUser]);

  const reasonValid = reason.trim().length >= REASON_MIN;
  const planValid = plan !== '';
  const userValid = selectedUser !== null;

  async function handleConfirm() {
    if (!selectedUser || !reasonValid || !planValid || submitting) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm({
        userId: selectedUser.id,
        userEmail: selectedUser.email,
        plan: plan as BillingPlan,
        reason: reason.trim(),
      });
      onOpenChange(false);
    } catch (err) {
      logError('subscription-grant', err);
      setError('Error al crear la suscripción. Reintenta.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/40 backdrop-blur-[2px]" />
        <Dialog.Content
          aria-labelledby={titleId}
          aria-describedby={descId}
          className="fixed left-1/2 top-1/2 z-50 w-full max-w-[560px] -translate-x-1/2 -translate-y-1/2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)]"
        >
          <div className="mb-3 flex items-start gap-3">
            <span
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg"
              style={{
                background: 'color-mix(in srgb, var(--color-primary) 12%, transparent)',
                color: 'var(--color-primary)',
              }}
              aria-hidden="true"
            >
              <Icon name="pay" size={16} strokeWidth={2.25} />
            </span>
            <div className="flex flex-col gap-1">
              <Dialog.Title
                id={titleId}
                className="font-[family-name:var(--font-display)] text-[18px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]"
              >
                {title}
              </Dialog.Title>
              <Dialog.Description
                id={descId}
                className="text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]"
              >
                {description}
              </Dialog.Description>
            </div>
          </div>

          <div className="my-4 flex flex-col gap-4">
            {/* User Selector */}
            {targetUser ? (
              <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)] block">
                  Usuario destino
                </span>
                <span className="font-mono font-semibold text-[color:var(--color-text-strong)]">
                  {targetUser.userEmail}
                </span>
              </div>
            ) : (
              <div className="flex flex-col gap-1.5 relative">
                <label
                  htmlFor="grant-user-search"
                  className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]"
                >
                  Usuario *
                </label>
                {selectedUser ? (
                  <div className="flex items-center justify-between rounded-md border border-[color:var(--color-accent)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]">
                    <div className="flex flex-col">
                      <span className="font-semibold text-[color:var(--color-text-strong)]">
                        {selectedUser.name
                          ? `${selectedUser.name} (${selectedUser.email})`
                          : selectedUser.email}
                      </span>
                      <span className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                        ID: {selectedUser.id}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedUser(null);
                        setUserQuery('');
                      }}
                      className="text-[11px] font-semibold text-[color:var(--color-primary-deep)] hover:underline"
                    >
                      Cambiar
                    </button>
                  </div>
                ) : (
                  <div className="relative">
                    <input
                      id="grant-user-search"
                      type="text"
                      value={userQuery}
                      disabled={submitting}
                      onChange={(e) => setUserQuery(e.target.value)}
                      placeholder="Buscar por email o nombre de usuario..."
                      className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                    />
                    {searching && (
                      <span className="absolute right-3 top-2.5 font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
                        Buscando…
                      </span>
                    )}
                    {searchResults.length > 0 && !selectedUser && (
                      <ul className="absolute left-0 right-0 top-full z-10 mt-1 max-h-48 overflow-y-auto rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-lg">
                        {searchResults.map((u) => (
                          <li key={u.id}>
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedUser({
                                  id: u.id,
                                  email: u.email,
                                  name: u.name,
                                });
                                setSearchResults([]);
                              }}
                              className="w-full text-left px-3 py-2 text-[12.5px] hover:bg-[color:var(--color-surface-muted)] flex flex-col border-b border-[color:var(--color-border-soft)] last:border-b-0"
                            >
                              <span className="font-semibold text-[color:var(--color-text-strong)]">
                                {u.name || u.email}
                              </span>
                              <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                                {u.email} · plan actual: {u.plan || 'free'}
                              </span>
                            </button>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Plan Selector */}
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Plan *
              </span>
              <select
                value={plan}
                disabled={submitting}
                onChange={(e) => setPlan(e.target.value as BillingPlan)}
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
              >
                <option value="" disabled>
                  Selecciona un plan
                </option>
                {ALL_PLANS.map((p) => (
                  <option key={p} value={p}>
                    {p}
                  </option>
                ))}
              </select>
            </label>

            {/* Reason */}
            <label className="flex flex-col gap-1.5">
              <span className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
                Motivo (mínimo 20 caracteres) * · {reason.trim().length}/{REASON_MIN}+
              </span>
              <textarea
                rows={3}
                maxLength={1000}
                value={reason}
                disabled={submitting}
                onChange={(e) => setReason(e.target.value)}
                placeholder="Justifica la concesión manual de la suscripción..."
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text-strong)] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)] disabled:opacity-60"
                aria-invalid={reason.length > 0 && !reasonValid}
              />
            </label>

            {error && (
              <div
                role="alert"
                aria-live="polite"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
              >
                {error}
              </div>
            )}
          </div>

          <div className="mt-5 flex justify-end gap-2">
            <Dialog.Close asChild>
              <button
                type="button"
                disabled={submitting}
                className="flex h-9 items-center rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[12.5px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-60"
              >
                Cancelar
              </button>
            </Dialog.Close>
            <button
              type="button"
              disabled={!userValid || !reasonValid || !planValid || submitting}
              onClick={handleConfirm}
              className="flex h-9 items-center rounded-md bg-[color:var(--color-primary)] px-3 text-[12.5px] font-semibold tracking-tight shadow-[var(--shadow-cta)] transition-all hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-60"
              style={{ color: 'rgb(255 255 255)' }}
            >
              {submitting ? 'Otorgando…' : 'Otorgar plan sin pagar'}
            </button>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

'use client';

import {
  type AdminUserDetail,
  fetchAdminUserDetail,
} from '@/features/admin/api/contracts/users.contract';
import { logError } from '@/lib/log-error';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useState } from 'react';

// CMP-R025.C02-UserDrawer — drawer lateral 600px con tabs (Perfil · Suscripciones · Audit · Notas).

interface AdminUserDrawerProps {
  userId: string | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Tab = 'profile' | 'subscriptions' | 'audit' | 'notes';

export function AdminUserDrawer({ userId, open, onOpenChange }: AdminUserDrawerProps) {
  const [tab, setTab] = useState<Tab>('profile');
  const [detail, setDetail] = useState<AdminUserDetail | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open || !userId) return;
    setLoading(true);
    setError(null);
    fetchAdminUserDetail(userId)
      .then((d) => setDetail(d))
      .catch((err) => {
        logError('user-drawer', err);
        setError('No se pudo cargar el detalle.');
      })
      .finally(() => setLoading(false));
  }, [userId, open]);

  useEffect(() => {
    if (!open) {
      setDetail(null);
      setTab('profile');
    }
  }, [open]);

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[1px]" />
        <Dialog.Content
          className="fixed right-0 top-0 z-50 flex h-screen w-full max-w-[640px] flex-col bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
          aria-describedby={undefined}
          data-component-id="CMP-R025.C02-UserDrawer"
        >
          <header className="flex items-start justify-between gap-3 border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
            <div className="flex flex-col gap-1">
              <Dialog.Title className="font-[family-name:var(--font-display)] text-[16px] font-semibold leading-tight tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                {detail?.name ?? 'Cargando…'}
              </Dialog.Title>
              {detail && (
                <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {detail.email}
                </span>
              )}
            </div>
            <Dialog.Close asChild>
              <button
                type="button"
                aria-label="Cerrar drawer"
                className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-primary)]"
              >
                <Icon name="x" size={14} strokeWidth={2.25} />
              </button>
            </Dialog.Close>
          </header>

          <nav
            className="flex border-b border-[color:var(--color-border-soft)] px-5"
            aria-label="Secciones detalle usuario"
          >
            {TABS.map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setTab(t.id)}
                className={cn(
                  'relative px-3 py-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.12em] transition-colors',
                  tab === t.id
                    ? 'text-[color:var(--color-primary)]'
                    : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                )}
                aria-current={tab === t.id ? 'page' : undefined}
                data-component-id={`CMP-R025.C02-UserDrawer-Tab-${t.id}`}
              >
                {t.label}
                {tab === t.id && (
                  <span className="absolute bottom-0 left-0 right-0 h-[2px] bg-[color:var(--color-primary)]" />
                )}
              </button>
            ))}
          </nav>

          <div className="flex-1 overflow-y-auto px-5 py-4">
            {loading && (
              <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Cargando detalle…
              </div>
            )}
            {error && !loading && (
              <div
                role="alert"
                className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12px]"
              >
                {error}
              </div>
            )}
            {detail && !loading && (
              <>
                {tab === 'profile' && <ProfileTab detail={detail} />}
                {tab === 'subscriptions' && <SubscriptionsTab detail={detail} />}
                {tab === 'audit' && <AuditTab detail={detail} />}
                {tab === 'notes' && <NotesTab detail={detail} />}
              </>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

const TABS: Array<{ id: Tab; label: string }> = [
  { id: 'profile', label: 'Perfil' },
  { id: 'subscriptions', label: 'Suscripciones' },
  { id: 'audit', label: 'Audit log' },
  { id: 'notes', label: 'Notas' },
];

function ProfileTab({ detail }: { detail: AdminUserDetail }) {
  return (
    <dl className="grid grid-cols-[120px_1fr] gap-y-2.5 text-[12.5px]">
      <Field label="ID">
        <code className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
          {detail.id}
        </code>
      </Field>
      <Field label="Email">
        <span className="font-mono">{detail.email}</span>
      </Field>
      <Field label="Nombre">{detail.name}</Field>
      <Field label="Roles">
        <div className="flex flex-wrap gap-1">
          {detail.roles.map((r) => (
            <span
              key={r}
              className="rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]"
            >
              {r}
            </span>
          ))}
        </div>
      </Field>
      <Field label="Plan">
        <span className="font-mono text-[11px] uppercase">{detail.plan}</span>
      </Field>
      <Field label="País">{detail.country}</Field>
      <Field label="Locale">{detail.locale}</Field>
      <Field label="Timezone">{detail.timezone}</Field>
      <Field label="Estado">
        {detail.isActive ? (
          <span className="font-semibold text-[color:var(--color-accent)]">Activo</span>
        ) : (
          <span className="font-semibold text-[color:var(--color-primary-deep)]">Suspendido</span>
        )}
      </Field>
      <Field label="2FA">{detail.is2faEnabled ? 'Activado' : 'Desactivado'}</Field>
      <Field label="KYC">{detail.kycStatus}</Field>
      <Field label="Menor de edad">{detail.isMinor ? 'Sí' : 'No'}</Field>
      <Field label="Last login">
        {detail.lastLoginAt ? (
          new Date(detail.lastLoginAt).toLocaleString('es-ES')
        ) : (
          <span className="text-[color:var(--color-text-faint)]">nunca</span>
        )}
      </Field>
      <Field label="Creado">{new Date(detail.createdAt).toLocaleDateString('es-ES')}</Field>
      <Field label="Reseñas">{detail.reviewsReceived}</Field>
      <Field label="Reportes">{detail.reportsReceived}</Field>
    </dl>
  );
}

function SubscriptionsTab({ detail }: { detail: AdminUserDetail }) {
  return (
    <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-4 text-center">
      <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
        {detail.subscriptionsCount > 0
          ? `${detail.subscriptionsCount} suscripciones activas. Detalle disponible en EJ-13 Billing.`
          : 'Sin suscripciones activas.'}
      </p>
    </div>
  );
}

function AuditTab({ detail }: { detail: AdminUserDetail }) {
  return (
    <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-4 text-center">
      <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
        Audit log filtrado por user_id = {detail.id}. Vista completa disponible en EJ-09{' '}
        <code className="font-mono text-[11px]">/admin/audit</code>.
      </p>
    </div>
  );
}

function NotesTab({ detail }: { detail: AdminUserDetail }) {
  return (
    <div className="flex flex-col gap-2">
      <textarea
        rows={6}
        defaultValue={detail.internalNotes}
        placeholder="Notas internas (visibles solo a platform_admin)…"
        className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] outline-none ring-2 ring-transparent transition-all focus:border-[color:var(--color-primary)] focus:ring-[color:var(--color-primary-soft)]"
      />
      <p className="font-mono text-[10.5px] text-[color:var(--color-text-faint)]">
        Persistencia editor notas: EJ-09 audit panel + endpoint dedicated.
      </p>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <>
      <dt className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </dt>
      <dd className="text-[color:var(--color-text)]">{children}</dd>
    </>
  );
}

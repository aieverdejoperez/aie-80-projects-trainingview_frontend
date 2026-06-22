'use client';

import type { AdminUserListItem } from '@/features/admin/api/contracts/users.contract';
import * as Dialog from '@radix-ui/react-dialog';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useEffect, useState } from 'react';

// CMP-R025.C02-UserDrawer — drawer lateral con tabs (Perfil · Suscripciones · Audit · Notas).
//
// Se alimenta de la FILA real ya cargada (AdminUserListItem), que viene del endpoint
// real `GET backoffice/users`. NO hace un fetch de detalle aparte: el backend todavía
// NO expone `GET backoffice/users/{id}` (eso es lo que antes daba "No se pudo cargar el
// detalle" al pulsar un usuario real). Muestra los campos reales que tenemos y marca
// como "no disponible" los que requieren el endpoint de detalle/enriquecido del backend.

interface AdminUserDrawerProps {
  user: AdminUserListItem | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

type Tab = 'profile' | 'subscriptions' | 'audit' | 'notes';

export function AdminUserDrawer({ user, open, onOpenChange }: AdminUserDrawerProps) {
  const [tab, setTab] = useState<Tab>('profile');

  useEffect(() => {
    if (!open) setTab('profile');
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
                {user?.name ?? '—'}
              </Dialog.Title>
              {user && (
                <span className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                  {user.email}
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
            {!user && (
              <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Sin usuario seleccionado
              </div>
            )}
            {user && tab === 'profile' && <ProfileTab user={user} />}
            {user && tab !== 'profile' && <PendingBackendTab userId={user.id} tab={tab} />}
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

function ProfileTab({ user }: { user: AdminUserListItem }) {
  return (
    <div className="flex flex-col gap-4">
      <dl className="grid grid-cols-[120px_1fr] gap-y-2.5 text-[12.5px]">
        <Field label="ID">
          <code className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
            {user.id}
          </code>
        </Field>
        <Field label="Email">
          <span className="font-mono">{user.email}</span>
        </Field>
        <Field label="Nombre">{user.name}</Field>
        <Field label="Roles">
          {user.roles.length > 0 ? (
            <div className="flex flex-wrap gap-1">
              {user.roles.map((r) => (
                <span
                  key={r}
                  className="rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.08em]"
                >
                  {r}
                </span>
              ))}
            </div>
          ) : (
            <Unavailable />
          )}
        </Field>
        <Field label="Estado">
          {user.isActive ? (
            <span className="font-semibold text-[color:var(--color-accent)]">Activo</span>
          ) : (
            <span className="font-semibold text-[color:var(--color-primary-deep)]">Suspendido</span>
          )}
        </Field>
        <Field label="Creado">{new Date(user.createdAt).toLocaleDateString('es-ES')}</Field>
      </dl>

      <p className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 font-mono text-[10.5px] leading-relaxed text-[color:var(--color-text-faint)]">
        Plan, país, 2FA, KYC y último acceso no están disponibles aún: requieren el endpoint de
        detalle / DTO enriquecido en el backend (pendiente).
      </p>
    </div>
  );
}

function PendingBackendTab({ userId, tab }: { userId: string; tab: Tab }) {
  const label = tab === 'subscriptions' ? 'Suscripciones' : tab === 'audit' ? 'Audit log' : 'Notas';
  return (
    <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-4 text-center">
      <p className="text-[12.5px] text-[color:var(--color-text-muted)]">
        {label}: sin endpoint de backend todavía (user_id{' '}
        <code className="font-mono">{userId}</code>). Se mostrará cuando el backend lo exponga.
      </p>
    </div>
  );
}

function Unavailable() {
  return <span className="text-[color:var(--color-text-faint)]">—</span>;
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

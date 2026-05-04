'use client';

import { useState } from 'react';
import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import { AdminImpersonateConfirmModal } from '@/components/admin/admin-impersonate-confirm-modal';
import { AdminShell } from '@/components/admin/admin-shell';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { emitAudit } from '@/lib/admin/audit-client';
import { MOCK_IMPERSONATE_TARGETS } from '@/lib/api/mocks/admin-handlers';

// PAGE-R025.C02-users-stub — stub EJ-04 para validar flujo impersonate + destructive modal.
// EJ-06 reemplaza con tabla virtualizada + drawer + bulk actions reales.

type Target = (typeof MOCK_IMPERSONATE_TARGETS)[number];

export default function AdminUsersStubPage() {
  useRequirePermission('users.read');

  const [impersonateOpen, setImpersonateOpen] = useState(false);
  const [impersonateTarget, setImpersonateTarget] = useState<Target | null>(null);
  const [destructiveOpen, setDestructiveOpen] = useState(false);
  const [destructiveTarget, setDestructiveTarget] = useState<Target | null>(null);

  function openImpersonate(t: Target) {
    setImpersonateTarget(t);
    setImpersonateOpen(true);
  }

  function openAnonymize(t: Target) {
    setDestructiveTarget(t);
    setDestructiveOpen(true);
  }

  async function handleAnonymize() {
    if (!destructiveTarget) return;
    await emitAudit({
      action: 'admin.users.anonymize',
      entity: { type: 'user', id: destructiveTarget.id },
      severity: 'CRITICAL',
      reason: 'mock anonymize from stub users page',
      before: { email: destructiveTarget.email, name: destructiveTarget.name },
      after: { email: '[anonymized]', name: '[anonymized]' },
    });
  }

  return (
    <AdminShell pageTitle="Gestión de usuarios" crumb="R025 · C02 (stub)">
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] p-4">
          <div className="font-mono text-[10.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-accent)]">
            EJ-04 · stub validación impersonate + destructive
          </div>
          <p className="mt-1 text-[12.5px] text-[color:var(--color-text-muted)]">
            EJ-06 reemplaza esta página con tabla virtualizada real, drawer detalle,
            bulk actions, RGPD export. Por ahora valida los flujos de modales y
            audit emit.
          </p>
        </div>

        <table className="w-full overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] text-[12.5px]">
          <thead className="bg-[color:var(--color-surface-muted)]">
            <tr>
              <Th>Email</Th>
              <Th>Nombre</Th>
              <Th>Rol</Th>
              <Th>Acciones</Th>
            </tr>
          </thead>
          <tbody>
            {MOCK_IMPERSONATE_TARGETS.map((t) => (
              <tr
                key={t.id}
                className="border-t border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)]"
                data-component-id={`CMP-R025.C02-UserRow-${t.id}`}
              >
                <Td>
                  <span className="font-mono text-[12px]">{t.email}</span>
                </Td>
                <Td>{t.name}</Td>
                <Td>
                  <span
                    className="rounded-md px-1.5 py-0.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em]"
                    style={{
                      background:
                        t.role === 'super_admin'
                          ? 'color-mix(in srgb, var(--color-primary-deep) 12%, transparent)'
                          : 'var(--color-surface-muted)',
                      color:
                        t.role === 'super_admin'
                          ? 'var(--color-primary-deep)'
                          : 'var(--color-text-muted)',
                    }}
                  >
                    {t.role}
                  </span>
                </Td>
                <Td>
                  <div className="flex gap-2">
                    <ActionButton
                      onClick={() => openImpersonate(t)}
                      data-component-id="CMP-R025.C02-ImpersonateBtn"
                    >
                      Impersonate
                    </ActionButton>
                    <ActionButton
                      tone="danger"
                      onClick={() => openAnonymize(t)}
                      data-component-id="CMP-R025.C02-AnonymizeBtn"
                    >
                      Anonimizar
                    </ActionButton>
                  </div>
                </Td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {impersonateTarget && (
        <AdminImpersonateConfirmModal
          open={impersonateOpen}
          onOpenChange={setImpersonateOpen}
          target={impersonateTarget}
        />
      )}

      {destructiveTarget && (
        <AdminConfirmDestructiveModal
          open={destructiveOpen}
          onOpenChange={setDestructiveOpen}
          title="Anonimizar usuario"
          description={`Esta acción es irreversible. PII de ${destructiveTarget.email} se elimina, reseñas se anonimizan, y el evento se registra en audit_log.`}
          confirmWord="ANONIMIZAR"
          confirmLabel="Anonimizar usuario"
          onConfirm={handleAnonymize}
        />
      )}
    </AdminShell>
  );
}

function Th({ children }: { children: React.ReactNode }) {
  return (
    <th className="px-3 py-2 text-left font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
      {children}
    </th>
  );
}

function Td({ children }: { children: React.ReactNode }) {
  return <td className="px-3 py-2 text-[color:var(--color-text)]">{children}</td>;
}

interface ActionButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  tone?: 'default' | 'danger';
}

function ActionButton({ tone = 'default', children, ...rest }: ActionButtonProps) {
  return (
    <button
      type="button"
      {...rest}
      className="flex h-7 items-center rounded-md border px-2 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] transition-colors"
      style={{
        borderColor:
          tone === 'danger' ? 'var(--color-primary-deep)' : 'var(--color-border)',
        color:
          tone === 'danger' ? 'var(--color-primary-deep)' : 'var(--color-text-muted)',
        background: 'var(--color-surface)',
      }}
    >
      {children}
    </button>
  );
}

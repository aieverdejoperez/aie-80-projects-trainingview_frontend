'use client';

// CMP-R025.C09-SIKU-Memory — memoria por atleta F4 (dato de salud potencial, gate
// DPIA/D5): listado de atletas con memoria + borrado RGPD (siku.write, CRITICAL).

import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import {
  type SikuAdminMemoryAthlete,
  deleteSikuAdminMemory,
  fetchSikuAdminMemory,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission } from '@/lib/admin/use-require-permission';
import { useState } from 'react';
import {
  SikuBadge,
  SikuCard,
  SikuStateBlock,
  fmtDateTime,
  resolveUserName,
  useSikuFetch,
  useSikuUserMap,
} from './siku-shared';

export function SikuMemoryTab() {
  const canWrite = useHasPermission('siku.write');
  const userMap = useSikuUserMap();
  const [deleting, setDeleting] = useState<SikuAdminMemoryAthlete | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { state, reload } = useSikuFetch(() => fetchSikuAdminMemory(), []);

  if (state.status !== 'ready')
    return <SikuStateBlock state={state} onRetry={() => void reload()} />;

  const { enabled, athletes } = state.data;

  async function handleDelete(reason?: string) {
    if (!deleting) return;
    setActionError(null);
    try {
      await deleteSikuAdminMemory(deleting.user_id);
      await emitAudit({
        action: 'admin.siku.memory_delete',
        entity: { type: 'siku_athlete_memory', id: deleting.user_id },
        severity: 'CRITICAL',
        reason: `Memoria del atleta borrada (RGPD) · ${reason ?? ''}`,
      });
      void reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      <div
        role="status"
        className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3 text-[12.5px]"
        data-component-id="CMP-R025.C09-SIKU-MemoryGate"
      >
        <strong className="font-mono text-[10.5px] uppercase tracking-[0.12em]">
          Gate F4: {enabled ? 'ACTIVO' : 'APAGADO'}
        </strong>
        <p className="mt-0.5 text-[color:var(--color-text-muted)]">
          {enabled
            ? 'La memoria por atleta está entrando en los prompts (SIKU_ATHLETE_MEMORY_ENABLED=true).'
            : 'La memoria NO entra en los prompts (default hasta que la DPIA/D5 esté aprobada). Los derechos RGPD (leer/borrar) funcionan igualmente.'}
        </p>
      </div>

      {actionError && (
        <div role="alert" className="text-[12px] text-[color:var(--color-primary-deep)]">
          {actionError}
        </div>
      )}

      <SikuCard
        title="Atletas con memoria"
        subtitle="facts extraídos de ediciones estructuradas · borrado = derecho al olvido"
        componentId="CMP-R025.C09-SIKU-MemoryTable"
      >
        {athletes.length === 0 ? (
          <p className="py-4 text-center text-[12px] text-[color:var(--color-text-muted)]">
            Ningún atleta tiene memoria almacenada.
          </p>
        ) : (
          <table className="w-full border-collapse text-[12px]">
            <thead>
              <tr className="border-b border-[color:var(--color-border-soft)]">
                <th className="px-2 py-1.5 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                  Atleta
                </th>
                <th className="px-2 py-1.5 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                  Consentimiento
                </th>
                <th className="px-2 py-1.5 text-right font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                  Facts
                </th>
                <th className="px-2 py-1.5 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
                  Actualizada
                </th>
                {canWrite && <th aria-label="Acciones" />}
              </tr>
            </thead>
            <tbody>
              {athletes.map((a) => (
                <tr
                  key={a.user_id}
                  className="border-b border-[color:var(--color-border-soft)] last:border-b-0"
                >
                  <td className="px-2 py-2">
                    <span className="text-[11px] font-medium" title={a.user_id}>
                      {resolveUserName(a.user_id, userMap)}
                    </span>
                  </td>
                  <td className="px-2 py-2">
                    {a.consent_at ? (
                      <SikuBadge tone="success">sí · {fmtDateTime(a.consent_at)}</SikuBadge>
                    ) : (
                      <SikuBadge tone="warning">sin consentir</SikuBadge>
                    )}
                  </td>
                  <td className="px-2 py-2 text-right font-mono text-[11px] tabular-nums">
                    {a.fact_count}
                  </td>
                  <td className="px-2 py-2 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                    {fmtDateTime(a.updated_at)}
                  </td>
                  {canWrite && (
                    <td className="px-2 py-2 text-right">
                      <button
                        type="button"
                        onClick={() => setDeleting(a)}
                        className="rounded-md border border-[color:var(--color-border)] px-2 py-1 text-[10.5px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary-deep)] hover:text-[color:var(--color-primary-deep)]"
                        data-component-id="CMP-R025.C09-SIKU-DeleteMemoryBtn"
                      >
                        Borrar (RGPD)
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </SikuCard>

      <AdminConfirmDestructiveModal
        open={deleting !== null}
        onOpenChange={(open) => {
          if (!open) setDeleting(null);
        }}
        title="Borrar memoria del atleta"
        description={`Se borra TODA la memoria de ${deleting?.user_id ?? ''} de forma irreversible (derecho al olvido, RGPD art. 17). El atleta no pierde sus planes ni sesiones — solo los facts que SIKU aprendió de él. Queda registrado con severity CRITICAL.`}
        confirmWord="BORRAR"
        confirmLabel="Borrar memoria"
        tone="danger"
        requireReason
        onConfirm={handleDelete}
      />
    </div>
  );
}

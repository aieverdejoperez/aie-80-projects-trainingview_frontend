'use client';

import { AdminDisputeDetailView } from '@/components/admin/admin-dispute-detail';
import { AdminDisputeResolveModal } from '@/components/admin/admin-dispute-resolve-modal';
import { AdminDisputesList } from '@/components/admin/admin-disputes-list';
import { AdminMakerCheckerModal } from '@/components/admin/admin-maker-checker-modal';
import { AdminShell } from '@/components/admin/admin-shell';
import {
  type AdminDisputeDetail,
  type AdminDisputeListItem,
  type DisputeListRequest,
  type DisputeStatus,
  disputeEscalateRequest,
  disputeResolveRequest,
  fetchAdminDisputeDetail,
  fetchAdminDisputeList,
} from '@/features/admin/api/contracts/disputes.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { Button } from '@shared/ui';
import { useCallback, useEffect, useState } from 'react';

// PAGE-R025.C04-disputes — gestión disputas service_agreement.
// Detalle: R025_BACKOFFICE_SPEC.md §4.4 + PRD §22.3 maker-checker.

export default function AdminDisputesPage() {
  useRequirePermission('disputes.read');

  const [filters, setFilters] = useState<DisputeListRequest>({});
  const [items, setItems] = useState<AdminDisputeListItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [detail, setDetail] = useState<AdminDisputeDetail | null>(null);
  const [_loadingList, setLoadingList] = useState(true);
  const [loadingDetail, setLoadingDetail] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resolveOpen, setResolveOpen] = useState(false);
  const [escalateOpen, setEscalateOpen] = useState(false);

  const loadList = useCallback(async () => {
    setLoadingList(true);
    setError(null);
    try {
      const data = await fetchAdminDisputeList(filters);
      setItems(data.items);
      if (selectedId && !data.items.find((i) => i.id === selectedId)) {
        setSelectedId(data.items[0]?.id ?? null);
      } else if (!selectedId && data.items.length > 0) {
        setSelectedId(data.items[0]?.id ?? null);
      }
    } catch (err) {
      logError('disputes', err);
      setError('No se pudieron cargar las disputas.');
    } finally {
      setLoadingList(false);
    }
  }, [filters, selectedId]);

  useEffect(() => {
    void loadList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  useEffect(() => {
    if (!selectedId) {
      setDetail(null);
      return;
    }
    setLoadingDetail(true);
    fetchAdminDisputeDetail(selectedId)
      .then(setDetail)
      .catch((err) => {
        logError('dispute-detail', err);
        setError('No se pudo cargar el detalle.');
      })
      .finally(() => setLoadingDetail(false));
  }, [selectedId]);

  async function handleResolve(params: {
    compensationPct: number;
    reason: string;
  }) {
    if (!detail) return;
    const response = await disputeResolveRequest(detail.id, params);
    if (response.ok === false) {
      throw new Error(response.message);
    }
    await emitAudit({
      action: response.requiresApproval
        ? 'admin.disputes.resolve_pending_approval'
        : 'admin.disputes.resolve',
      entity: { type: 'dispute', id: detail.id },
      severity: response.requiresApproval ? 'WARN' : 'INFO',
      reason: params.reason,
      after: {
        compensationPct: params.compensationPct,
        compensationEur: (detail.amountEur * params.compensationPct) / 100,
        newStatus: response.newStatus,
      },
    });
    // Reload local
    setItems((prev) =>
      prev.map((i) =>
        i.id === detail.id ? { ...i, status: response.newStatus as DisputeStatus } : i,
      ),
    );
    if (selectedId) {
      const fresh = await fetchAdminDisputeDetail(selectedId);
      setDetail(fresh);
    }
  }

  async function handleEscalate(params: { reason: string }) {
    if (!detail) return;
    await disputeEscalateRequest(detail.id, params.reason);
    await emitAudit({
      action: 'admin.disputes.escalate',
      entity: { type: 'dispute', id: detail.id },
      severity: 'CRITICAL',
      reason: params.reason,
    });
    setItems((prev) => prev.map((i) => (i.id === detail.id ? { ...i, status: 'escalated' } : i)));
  }

  return (
    <AdminShell pageTitle="Disputas" crumb="R025 · C04">
      <div className="flex flex-col gap-3">
        <FilterBar filters={filters} onChange={setFilters} totalCount={items.length} />

        {error && (
          <div
            role="alert"
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]"
          >
            {error}
            <Button
              type="button"
              variant="link"
              size="sm"
              eventId="nav.cmd.open"
              onClick={() => void loadList()}
              className="ml-2"
            >
              Reintentar
            </Button>
          </div>
        )}

        <div
          className="grid grid-cols-[340px_1fr] overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          style={{ minHeight: 'calc(100vh - 240px)' }}
          data-component-id="CMP-R025.C04-SplitScreen"
        >
          <div className="border-r border-[color:var(--color-border-soft)]">
            <AdminDisputesList items={items} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <div className="flex flex-col">
            <AdminDisputeDetailView detail={detail} loading={loadingDetail} />
            {detail && detail.status !== 'resolved' && detail.status !== 'pending_approval' && (
              <ActionsBar
                onResolve={() => setResolveOpen(true)}
                onEscalate={() => setEscalateOpen(true)}
              />
            )}
          </div>
        </div>
      </div>

      {detail && (
        <AdminDisputeResolveModal
          open={resolveOpen}
          onOpenChange={setResolveOpen}
          amountEur={detail.amountEur}
          onConfirm={handleResolve}
        />
      )}

      {detail && (
        <AdminMakerCheckerModal
          open={escalateOpen}
          onOpenChange={setEscalateOpen}
          title={'Escalar disputa a Director Comercial'}
          description={`La disputa ${detail.id} se moverá a estado "escalated" y se notificará a Director Comercial. Acción crítica · queda registrada en audit_log.`}
          confirmLabel="Escalar"
          destructive
          onConfirm={handleEscalate}
        />
      )}
    </AdminShell>
  );
}

interface FilterBarProps {
  filters: DisputeListRequest;
  onChange: (f: DisputeListRequest) => void;
  totalCount: number;
}

function FilterBar({ filters, onChange, totalCount }: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-3" data-component-id="CMP-R025.C04-FilterBar">
      <select
        value={filters.status ?? ''}
        onChange={(e) =>
          onChange({
            ...filters,
            status: (e.target.value || undefined) as never,
          })
        }
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        aria-label="Filtrar por estado"
        data-component-id="CMP-R025.C04-FilterStatus"
      >
        <option value="">Todos estados</option>
        <option value="open">Abierta</option>
        <option value="in_review">En revisión</option>
        <option value="pending_approval">Pending checker</option>
        <option value="resolved">Resuelta</option>
        <option value="escalated">Escalada</option>
      </select>
      <select
        value={filters.aging ?? ''}
        onChange={(e) =>
          onChange({
            ...filters,
            aging: (e.target.value || undefined) as never,
          })
        }
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        aria-label="Filtrar por antigüedad"
      >
        <option value="">Todo aging</option>
        <option value="fresh">Reciente (&lt;7d)</option>
        <option value="stale">Estancada (7-30d)</option>
        <option value="critical">Crítica (&gt;30d)</option>
      </select>
      <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
        {totalCount} disputas
      </span>
    </div>
  );
}

interface ActionsBarProps {
  onResolve: () => void;
  onEscalate: () => void;
}

function ActionsBar({ onResolve, onEscalate }: ActionsBarProps) {
  return (
    <div
      className="flex items-center justify-end gap-2 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3"
      data-component-id="CMP-R025.C04-ActionsBar"
    >
      <button
        type="button"
        onClick={onEscalate}
        className="flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] px-2.5 text-[11.5px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)]"
        data-component-id="CMP-R025.C04-Action-Escalate"
      >
        <Icon name="bell" size={12} strokeWidth={2.25} />
        Escalar dirección
      </button>
      <button
        type="button"
        onClick={onResolve}
        className="flex h-8 items-center gap-1.5 rounded-md bg-[color:var(--color-primary)] px-2.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
        style={{ color: 'rgb(255 255 255)' }}
        data-component-id="CMP-R025.C04-Action-Resolve"
      >
        <Icon name="check" size={12} strokeWidth={2.25} />
        Resolver con compensación
      </button>
    </div>
  );
}

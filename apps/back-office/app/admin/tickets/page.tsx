'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type TicketPriority,
  type TicketStatus,
  type TicketsAdmin,
  fetchTicketsAdmin,
  patchTicketStatus,
  postTicketReply,
} from '@/features/admin/api/contracts/kb-tickets.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useEffect, useMemo, useState } from 'react';

// PAGE-R025.C17-tickets — Bandeja tickets con SLA timer + plantillas + link KB + escalar dev.

const PRIORITY_TONE: Record<TicketPriority, { bg: string; label: string }> = {
  p1_critical: { bg: 'var(--color-primary-deep)', label: 'P1' },
  p2_high: { bg: 'var(--color-primary)', label: 'P2' },
  p3_normal: { bg: 'var(--color-text-muted)', label: 'P3' },
  p4_low: { bg: 'var(--color-text-faint)', label: 'P4' },
};

const STATUS_LABEL: Record<TicketStatus, string> = {
  new: 'Nuevo',
  open: 'Abierto',
  pending_user: 'Pdte. user',
  pending_internal: 'Pdte. interno',
  resolved: 'Resuelto',
  closed: 'Cerrado',
};

export default function AdminTicketsPage() {
  useRequirePermission('tickets.read');
  const [data, setData] = useState<TicketsAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [filterStatus, setFilterStatus] = useState<TicketStatus | 'all'>('all');
  const [filterPriority, setFilterPriority] = useState<TicketPriority | 'all'>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [reply, setReply] = useState('');

  async function reload() {
    setLoading(true);
    try {
      const res = await fetchTicketsAdmin();
      setData(res);
      if (!selectedId && res.tickets.length > 0) setSelectedId(res.tickets[0]!.id);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredTickets = useMemo(() => {
    if (!data) return [];
    return data.tickets.filter((t) => {
      if (filterStatus !== 'all' && t.status !== filterStatus) return false;
      if (filterPriority !== 'all' && t.priority !== filterPriority) return false;
      return true;
    });
  }, [data, filterStatus, filterPriority]);

  const selected = data?.tickets.find((t) => t.id === selectedId) ?? null;

  async function handleSendReply() {
    if (!selected || reply.trim().length < 5) return;
    await postTicketReply(selected.id, { body: reply.trim() });
    await emitAudit({
      action: 'admin.tickets.reply',
      entity: { type: 'ticket', id: selected.id },
      severity: 'INFO',
      reason: `Reply sent on ticket ${selected.id}`,
    });
    setReply('');
    void reload();
  }

  async function handleStatusChange(status: TicketStatus) {
    if (!selected) return;
    await patchTicketStatus(selected.id, { status });
    await emitAudit({
      action: 'admin.tickets.status_change',
      entity: { type: 'ticket', id: selected.id },
      severity: 'INFO',
      reason: `Ticket ${selected.id} → ${status}`,
    });
    void reload();
  }

  function applyTemplate(templateBody: string) {
    setReply(templateBody);
  }

  if (loading || !data) {
    return (
      <AdminShell pageTitle="Tickets" crumb="R025 · C17">
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </AdminShell>
    );
  }

  return (
    <AdminShell pageTitle="Tickets" crumb="R025 · C17">
      <div className="flex flex-col gap-4">
        {/* Métricas */}
        <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C17-Metrics">
          <Metric label="Open total" value={`${data.metrics.totalOpen}`} />
          <Metric
            label="SLA breach"
            value={`${data.metrics.slaBreaches}`}
            tone={data.metrics.slaBreaches > 0 ? 'danger' : 'neutral'}
          />
          <Metric label="Avg resol. (h)" value={data.metrics.avgResolutionH.toFixed(1)} />
          <Metric
            label="P1 pendientes"
            value={`${data.metrics.pendingP1}`}
            tone={data.metrics.pendingP1 > 0 ? 'danger' : 'neutral'}
          />
        </div>

        {/* Toolbar */}
        <div
          className="flex items-center gap-3 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          data-component-id="CMP-R025.C17-Toolbar"
        >
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            Status:
          </span>
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value as TicketStatus | 'all')}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
            data-component-id="CMP-R025.C17-StatusFilter"
          >
            <option value="all">Todos</option>
            {(Object.keys(STATUS_LABEL) as TicketStatus[]).map((s) => (
              <option key={s} value={s}>
                {STATUS_LABEL[s]} ({data.statusCounts[s] ?? 0})
              </option>
            ))}
          </select>
          <span className="font-mono text-[10px] uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
            Priority:
          </span>
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value as TicketPriority | 'all')}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
            data-component-id="CMP-R025.C17-PriorityFilter"
          >
            <option value="all">Todas</option>
            <option value="p1_critical">P1</option>
            <option value="p2_high">P2</option>
            <option value="p3_normal">P3</option>
            <option value="p4_low">P4</option>
          </select>
          <span className="ml-auto font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
            {filteredTickets.length} / {data.tickets.length}
          </span>
        </div>

        <div className="grid grid-cols-[400px_1fr] gap-4">
          {/* Bandeja */}
          <ul
            className="flex flex-col gap-1 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1.5 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C17-Inbox"
          >
            {filteredTickets.map((t) => {
              const slaState =
                t.slaRemainingMs < 0 ? 'red' : t.slaRemainingMs < 6 * 3600000 ? 'yellow' : 'green';
              return (
                <li key={t.id}>
                  <button
                    type="button"
                    onClick={() => setSelectedId(t.id)}
                    className={cn(
                      'flex w-full flex-col gap-1 rounded-md border px-2.5 py-2 text-left transition-colors',
                      selectedId === t.id
                        ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                        : 'border-transparent hover:border-[color:var(--color-border)] hover:bg-[color:var(--color-surface-muted)]',
                    )}
                    data-component-id={`CMP-R025.C17-TicketItem-${t.id}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <PriorityBadge priority={t.priority} />
                      <SlaTimer state={slaState} ms={t.slaRemainingMs} />
                      <code className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                        {t.id}
                      </code>
                      <span className="ml-auto font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                        {STATUS_LABEL[t.status]}
                      </span>
                    </div>
                    <div className="text-[12.5px] font-semibold leading-tight text-[color:var(--color-text-strong)]">
                      {t.subject}
                    </div>
                    <div className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      {t.userEmail}
                    </div>
                    {t.assignedTo && (
                      <div className="font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-accent)]">
                        ➤ {t.assignedTo.split('@')[0]}
                      </div>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>

          {/* Detalle ticket */}
          <div
            className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C17-TicketDetail"
          >
            {selected ? (
              <>
                <header className="flex items-start justify-between gap-3">
                  <div>
                    <div className="flex items-center gap-2">
                      <PriorityBadge priority={selected.priority} />
                      <code className="font-mono text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                        {selected.id} · {selected.category}
                      </code>
                    </div>
                    <h3 className="mt-1 font-[family-name:var(--font-display)] text-[16px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                      {selected.subject}
                    </h3>
                    <p className="font-mono text-[11px] text-[color:var(--color-text-muted)]">
                      {selected.userEmail}
                    </p>
                  </div>
                  <select
                    value={selected.status}
                    onChange={(e) => void handleStatusChange(e.target.value as TicketStatus)}
                    className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1 font-mono text-[10.5px] uppercase tracking-[0.06em] outline-none focus-visible:border-[color:var(--color-primary)]"
                    data-component-id="CMP-R025.C17-StatusChange"
                  >
                    {(Object.keys(STATUS_LABEL) as TicketStatus[]).map((s) => (
                      <option key={s} value={s}>
                        {STATUS_LABEL[s]}
                      </option>
                    ))}
                  </select>
                </header>

                {/* Linked KB / Dev */}
                {(selected.linkedKbSlugs.length > 0 || selected.linkedDevIssue) && (
                  <div className="flex flex-wrap items-center gap-2 rounded-md bg-[color:var(--color-surface-muted)] p-2">
                    {selected.linkedKbSlugs.map((slug) => (
                      <a
                        key={slug}
                        href={`/support/kb/${slug}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-sm bg-[color:var(--color-accent)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] hover:opacity-90"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id={`CMP-R025.C17-KbLink-${slug}`}
                      >
                        📖 {slug}
                      </a>
                    ))}
                    {selected.linkedDevIssue && (
                      <span
                        className="rounded-sm bg-[color:var(--color-primary-deep)] px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id="CMP-R025.C17-DevIssue"
                      >
                        🔧 {selected.linkedDevIssue}
                      </span>
                    )}
                  </div>
                )}

                {/* Timeline mensajes */}
                <ul className="flex flex-col gap-2" data-component-id="CMP-R025.C17-Messages">
                  {selected.messages.map((m) => (
                    <li
                      key={m.id}
                      className={cn(
                        'rounded-md border px-3 py-2',
                        m.authorType === 'admin'
                          ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_4%,transparent)]'
                          : m.authorType === 'system'
                            ? 'border-dashed border-[color:var(--color-border)]'
                            : 'border-[color:var(--color-border-soft)]',
                      )}
                    >
                      <div className="flex items-center justify-between font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                        <span>
                          {m.authorType === 'admin'
                            ? '🛠 '
                            : m.authorType === 'system'
                              ? '⚙ '
                              : '👤 '}
                          {m.authorEmail}
                        </span>
                        <time>{new Date(m.createdAt).toLocaleString('es-ES')}</time>
                      </div>
                      <p className="mt-1 whitespace-pre-line text-[12.5px] leading-relaxed text-[color:var(--color-text)]">
                        {m.body}
                      </p>
                    </li>
                  ))}
                </ul>

                {/* Reply box */}
                {selected.status !== 'closed' && selected.status !== 'resolved' && (
                  <div className="flex flex-col gap-2 rounded-md border border-[color:var(--color-border-soft)] p-3">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                        Plantillas:
                      </span>
                      {data.templates.map((tpl) => (
                        <button
                          key={tpl.id}
                          type="button"
                          onClick={() => applyTemplate(tpl.body)}
                          className="rounded-md border border-[color:var(--color-border)] px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.06em] transition-colors hover:bg-[color:var(--color-surface-muted)]"
                          data-component-id={`CMP-R025.C17-Template-${tpl.id}`}
                        >
                          {tpl.name}
                        </button>
                      ))}
                    </div>
                    <textarea
                      value={reply}
                      onChange={(e) => setReply(e.target.value)}
                      placeholder="Escribe tu respuesta…"
                      className="min-h-[100px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[12.5px] outline-none focus-visible:border-[color:var(--color-primary)]"
                      data-component-id="CMP-R025.C17-ReplyTextarea"
                    />
                    <div className="flex justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => void handleStatusChange('resolved')}
                        className="rounded-md border border-[color:var(--color-accent)] px-3 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-accent)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,transparent)]"
                        data-component-id="CMP-R025.C17-ResolveBtn"
                      >
                        ✓ Marcar resuelto
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleSendReply()}
                        disabled={reply.trim().length < 5}
                        className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-40"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id="CMP-R025.C17-SendReplyBtn"
                      >
                        Enviar respuesta
                      </button>
                    </div>
                  </div>
                )}
              </>
            ) : (
              <span className="text-[12px] text-[color:var(--color-text-muted)]">
                Selecciona un ticket
              </span>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function SlaTimer({ state, ms }: { state: 'green' | 'yellow' | 'red'; ms: number }) {
  const absHours = Math.floor(Math.abs(ms) / 3600000);
  const display = ms < 0 ? `-${absHours}h` : `${absHours}h`;
  const color =
    state === 'red'
      ? 'var(--color-primary-deep)'
      : state === 'yellow'
        ? 'var(--color-primary)'
        : 'var(--color-accent)';
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em] tabular-nums"
      style={{ background: color, color: 'rgb(255 255 255)' }}
      data-sla-state={state}
    >
      SLA {display}
    </span>
  );
}

function PriorityBadge({ priority }: { priority: TicketPriority }) {
  const tone = PRIORITY_TONE[priority];
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
      style={{ background: tone.bg, color: 'rgb(255 255 255)' }}
    >
      {tone.label}
    </span>
  );
}

function Metric({
  label,
  value,
  tone = 'neutral',
}: {
  label: string;
  value: string;
  tone?: 'neutral' | 'danger';
}) {
  const color = tone === 'danger' ? 'var(--color-primary-deep)' : 'var(--color-text-strong)';
  return (
    <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-3 shadow-[var(--shadow-sm)]">
      <div className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div
        className="mt-1 font-[family-name:var(--font-display)] text-[18px] font-semibold leading-none tracking-[-0.015em] tabular-nums"
        style={{ color }}
      >
        {value}
      </div>
    </div>
  );
}

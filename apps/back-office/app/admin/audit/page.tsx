'use client';

import { AdminShell } from '@/components/admin/admin-shell';
import {
  type AuditLogEntry,
  type AuditLogQueryRequest,
  type AuditLogSeverity,
  fetchAuditLog,
} from '@/features/admin/api/contracts/audit-log.contract';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import { Icon } from '@shared/ui';
import { Button } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useState } from 'react';

// PAGE-R025.C05-audit-log — visor audit_log con filtros + export CSV/JSON.

const SEVERITY_OPTIONS: AuditLogSeverity[] = ['DEBUG', 'INFO', 'WARN', 'ERROR', 'CRITICAL'];

export default function AdminAuditPage() {
  useRequirePermission('audit.read');

  const [filters, setFilters] = useState<Partial<AuditLogQueryRequest>>({});
  const [items, setItems] = useState<AuditLogEntry[]>([]);
  const [totalCount, setTotalCount] = useState(0);
  const [nextCursor, setNextCursor] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [expandedDiffId, setExpandedDiffId] = useState<string | null>(null);

  const loadEntries = useCallback(
    async (cursor: string | null = null) => {
      setLoading(true);
      setError(null);
      try {
        const data = await fetchAuditLog({ ...filters, cursor, limit: 100 });
        setItems(data.items);
        setNextCursor(data.nextCursor);
        setTotalCount(data.totalCount);
      } catch (err) {
        logError('audit', err);
        setError('No se pudo cargar el audit log.');
      } finally {
        setLoading(false);
      }
    },
    [filters],
  );

  useEffect(() => {
    void loadEntries(null);
  }, [loadEntries]);

  function exportCsv() {
    const rows = [
      [
        'timestamp',
        'actor_email',
        'actor_role',
        'action',
        'entity_type',
        'entity_id',
        'severity',
        'ip',
      ],
      ...items.map((e) => [
        e.timestamp,
        e.actorEmail ?? '',
        e.actorRole ?? '',
        e.action,
        e.entity.type,
        e.entity.id,
        e.severity,
        e.ipAddress ?? '',
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'csv');
  }

  function exportJson() {
    downloadBlob(new Blob([JSON.stringify(items, null, 2)], { type: 'application/json' }), 'json');
  }

  function downloadBlob(blob: Blob, ext: string) {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tv-admin-audit-${new Date().toISOString().slice(0, 10)}.${ext}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <AdminShell pageTitle="Audit log" crumb="R025 · C05">
      <div className="flex flex-col gap-3">
        <FilterBar
          filters={filters}
          onChange={setFilters}
          totalCount={totalCount}
          onExportCsv={exportCsv}
          onExportJson={exportJson}
          disabled={loading || items.length === 0}
        />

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
              onClick={() => void loadEntries(null)}
              className="ml-2"
            >
              Reintentar
            </Button>
          </div>
        )}

        <div
          className="overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          data-component-id="CMP-R025.C05-AuditLogTable"
        >
          <table className="w-full text-[12px]">
            <thead className="bg-[color:var(--color-surface-muted)]">
              <tr>
                <Th className="w-44">Timestamp</Th>
                <Th>Actor</Th>
                <Th>Acción</Th>
                <Th>Entidad</Th>
                <Th className="w-20">Severity</Th>
                <Th className="w-32">IP</Th>
                <Th className="w-12">Diff</Th>
              </tr>
            </thead>
            <tbody>
              {loading && items.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                  >
                    Cargando…
                  </td>
                </tr>
              )}
              {items.map((e) => (
                <AuditRow
                  key={e.id}
                  entry={e}
                  expanded={expandedDiffId === e.id}
                  onToggle={() => setExpandedDiffId((prev) => (prev === e.id ? null : e.id))}
                />
              ))}
              {!loading && items.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                  >
                    Sin resultados con los filtros aplicados
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <Pagination
          current={items.length}
          total={totalCount}
          loading={loading}
          onPrev={() => void loadEntries(null)}
          onNext={() => nextCursor && void loadEntries(nextCursor)}
          hasNext={nextCursor !== null}
        />
      </div>
    </AdminShell>
  );
}

interface FilterBarProps {
  filters: Partial<AuditLogQueryRequest>;
  onChange: (f: Partial<AuditLogQueryRequest>) => void;
  totalCount: number;
  onExportCsv: () => void;
  onExportJson: () => void;
  disabled: boolean;
}

function FilterBar({
  filters,
  onChange,
  totalCount,
  onExportCsv,
  onExportJson,
  disabled,
}: FilterBarProps) {
  return (
    <div className="flex flex-wrap items-center gap-2" data-component-id="CMP-R025.C05-FilterBar">
      <input
        type="search"
        placeholder="Actor email…"
        value={filters.actorEmail ?? ''}
        onChange={(e) => onChange({ ...filters, actorEmail: e.target.value || undefined })}
        className="h-7 min-w-[180px] rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        data-component-id="CMP-R025.C05-FilterActor"
      />
      <input
        type="search"
        placeholder="Acción (admin.users.suspend…)"
        value={filters.action ?? ''}
        onChange={(e) => onChange({ ...filters, action: e.target.value || undefined })}
        className="h-7 min-w-[200px] rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 font-mono text-[11px]"
        data-component-id="CMP-R025.C05-FilterAction"
      />
      <select
        value={filters.severity ?? ''}
        onChange={(e) =>
          onChange({
            ...filters,
            severity: (e.target.value || undefined) as never,
          })
        }
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        data-component-id="CMP-R025.C05-FilterSeverity"
      >
        <option value="">Todas severidades</option>
        {SEVERITY_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <input
        type="search"
        placeholder="IP"
        value={filters.ipAddress ?? ''}
        onChange={(e) => onChange({ ...filters, ipAddress: e.target.value || undefined })}
        className="h-7 w-32 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 font-mono text-[11px]"
      />

      <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
        {totalCount.toLocaleString('es-ES')} eventos
      </span>

      <button
        type="button"
        onClick={onExportCsv}
        disabled={disabled}
        className="flex h-7 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:opacity-50"
        data-component-id="CMP-R025.C05-ExportCsv"
      >
        <Icon name="download" size={11} strokeWidth={2.25} />
        CSV
      </button>
      <button
        type="button"
        onClick={onExportJson}
        disabled={disabled}
        className="flex h-7 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:opacity-50"
        data-component-id="CMP-R025.C05-ExportJson"
      >
        <Icon name="download" size={11} strokeWidth={2.25} />
        JSON
      </button>
    </div>
  );
}

interface AuditRowProps {
  entry: AuditLogEntry;
  expanded: boolean;
  onToggle: () => void;
}

function AuditRow({ entry, expanded, onToggle }: AuditRowProps) {
  return (
    <>
      <tr
        className="border-t border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)]"
        data-component-id={`CMP-R025.C05-AuditRow-${entry.id}`}
      >
        <Td>
          <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
            {new Date(entry.timestamp).toLocaleString('es-ES', {
              year: '2-digit',
              month: '2-digit',
              day: '2-digit',
              hour: '2-digit',
              minute: '2-digit',
              second: '2-digit',
            })}
          </span>
        </Td>
        <Td>
          <div className="flex flex-col">
            <span className="font-mono text-[11px]">{entry.actorEmail ?? '—'}</span>
            <span className="font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
              {entry.actorRole ?? ''}
            </span>
          </div>
        </Td>
        <Td>
          <code className="font-mono text-[11px] text-[color:var(--color-text)]">
            {entry.action}
          </code>
        </Td>
        <Td>
          <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
            {entry.entity.type}/{entry.entity.id}
          </span>
        </Td>
        <Td>
          <SeverityBadge severity={entry.severity} />
        </Td>
        <Td>
          <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
            {entry.ipAddress ?? '—'}
          </span>
        </Td>
        <Td>
          {entry.diff && (
            <button
              type="button"
              onClick={onToggle}
              aria-label={expanded ? 'Colapsar diff' : 'Expandir diff'}
              className="flex h-5 w-5 items-center justify-center rounded-md hover:bg-[color:var(--color-surface)]"
            >
              <Icon
                name="chevron"
                size={11}
                strokeWidth={2.25}
                className={cn('transition-transform', expanded ? 'rotate-90' : '')}
              />
            </button>
          )}
        </Td>
      </tr>
      {expanded && entry.diff && (
        <tr className="border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]">
          <td colSpan={7} className="px-3 py-2">
            <div className="grid grid-cols-2 gap-3 font-mono text-[11px]">
              <div>
                <div className="mb-1 font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                  Before
                </div>
                <pre className="overflow-x-auto rounded-md bg-[color:var(--color-surface)] p-2 text-[10.5px]">
                  {JSON.stringify(entry.diff.before, null, 2)}
                </pre>
              </div>
              <div>
                <div className="mb-1 font-semibold uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                  After
                </div>
                <pre className="overflow-x-auto rounded-md bg-[color:var(--color-surface)] p-2 text-[10.5px]">
                  {JSON.stringify(entry.diff.after, null, 2)}
                </pre>
              </div>
            </div>
          </td>
        </tr>
      )}
    </>
  );
}

function SeverityBadge({ severity }: { severity: AuditLogSeverity }) {
  const tone: Record<AuditLogSeverity, string> = {
    DEBUG: 'var(--color-text-faint)',
    INFO: 'var(--color-text-muted)',
    WARN: 'var(--color-primary)',
    ERROR: 'var(--color-primary-deep)',
    CRITICAL: 'var(--color-primary-deep)',
  };
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
      style={{
        background: `color-mix(in srgb, ${tone[severity]} 14%, transparent)`,
        color: tone[severity],
      }}
    >
      {severity}
    </span>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]',
        className,
      )}
    >
      {children}
    </th>
  );
}

function Td({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <td className={cn('px-3 py-2 align-top text-[color:var(--color-text)]', className)}>
      {children}
    </td>
  );
}

function Pagination({
  current,
  total,
  loading,
  onPrev,
  onNext,
  hasNext,
}: {
  current: number;
  total: number;
  loading: boolean;
  onPrev: () => void;
  onNext: () => void;
  hasNext: boolean;
}) {
  return (
    <div
      className="flex items-center justify-between rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
      data-component-id="CMP-R025.C05-Pagination"
    >
      <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
        Mostrando {current}/{total}
      </span>
      <div className="flex gap-1">
        <button
          type="button"
          onClick={onPrev}
          disabled={loading}
          className="flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-primary)] disabled:opacity-40"
        >
          Inicio
        </button>
        <button
          type="button"
          onClick={onNext}
          disabled={loading || !hasNext}
          className="flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-primary)] disabled:opacity-40"
          data-component-id="CMP-R025.C05-PaginationNext"
        >
          Siguiente
        </button>
      </div>
    </div>
  );
}

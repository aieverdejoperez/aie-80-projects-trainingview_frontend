'use client';

import {
  type AuditLogView,
  fetchAuditLog,
} from '@/features/admin/api/contracts/audit-log.contract';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import { Button, Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';

// PAGE-R025.C05-audit-log — visor audit_log read-only sobre backoffice/audits.
// Backend real: array directo de AuditLogView (sin filtros server). Búsqueda en
// cliente (eventType/category/message/actor) + export CSV/JSON del shape real.

export default function AdminAuditPage() {
  useRequirePermission('audit.read');

  const [entries, setEntries] = useState<AuditLogView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const loadEntries = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchAuditLog();
      setEntries(data);
    } catch (err) {
      logError('audit', err);
      setError('No se pudo cargar el registro de auditoría.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadEntries();
  }, [loadEntries]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return entries;
    return entries.filter((e) =>
      [e.eventType, e.category, e.message, e.actorUserId ?? ''].join(' ').toLowerCase().includes(q),
    );
  }, [entries, query]);

  const exportDisabled = loading || filtered.length === 0;

  function exportCsv() {
    const rows = [
      ['created_at', 'category', 'event_type', 'actor_user_id', 'message', 'ip_address'],
      ...filtered.map((e) => [
        e.createdAt,
        e.category,
        e.eventType,
        e.actorUserId ?? '',
        e.message,
        e.ipAddress ?? '',
      ]),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'csv');
  }

  function exportJson() {
    downloadBlob(
      new Blob([JSON.stringify(filtered, null, 2)], { type: 'application/json' }),
      'json',
    );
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
    <div className="flex flex-col gap-3">
      <div
        className="flex flex-wrap items-center gap-2"
        data-component-id="CMP-R025.C05-AuditToolbar"
      >
        <label className="relative flex min-w-[220px] flex-1 items-center">
          <span className="pointer-events-none absolute left-2 text-[color:var(--color-text-faint)]">
            <Icon name="search" size={13} strokeWidth={2} />
          </span>
          <input
            type="search"
            placeholder="Buscar por evento, categoría, mensaje o actor…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            className="h-8 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] pl-7 pr-2 text-[12px] text-[color:var(--color-text)]"
            data-component-id="CMP-R025.C05-AuditSearch"
          />
        </label>

        <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
          {filtered.length.toLocaleString('es-ES')} eventos
        </span>

        <button
          type="button"
          onClick={exportCsv}
          disabled={exportDisabled}
          className="flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:opacity-50"
          data-component-id="CMP-R025.C05-ExportCsv"
        >
          <Icon name="download" size={11} strokeWidth={2.25} />
          CSV
        </button>
        <button
          type="button"
          onClick={exportJson}
          disabled={exportDisabled}
          className="flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-primary)] disabled:opacity-50"
          data-component-id="CMP-R025.C05-ExportJson"
        >
          <Icon name="download" size={11} strokeWidth={2.25} />
          JSON
        </button>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px] text-[color:var(--color-text)]"
        >
          {error}
          <Button
            type="button"
            variant="link"
            size="sm"
            eventId="nav.cmd.open"
            onClick={() => void loadEntries()}
            className="ml-2"
          >
            Reintentar
          </Button>
        </div>
      )}

      <div
        className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
        data-component-id="CMP-R025.C05-AuditLogTable"
      >
        <table className="w-full min-w-[760px] text-[12px]">
          <thead className="bg-[color:var(--color-surface-muted)]">
            <tr>
              <Th className="w-44">Fecha</Th>
              <Th className="w-28">Categoría</Th>
              <Th className="w-40">Evento</Th>
              <Th className="w-56">Actor</Th>
              <Th>Mensaje</Th>
              <Th className="w-40">IP</Th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  Cargando…
                </td>
              </tr>
            )}
            {!loading &&
              filtered.map((e) => (
                <tr
                  key={e.auditId}
                  className="border-t border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)]"
                  data-component-id={`CMP-R025.C05-AuditRow-${e.auditId}`}
                >
                  <Td>
                    <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
                      {new Date(e.createdAt).toLocaleString('es-ES', {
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
                    <span className="rounded-sm bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
                      {e.category}
                    </span>
                  </Td>
                  <Td>
                    <code className="font-mono text-[11px] text-[color:var(--color-text)]">
                      {e.eventType}
                    </code>
                  </Td>
                  <Td>
                    <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      {e.actorUserId ?? '—'}
                    </span>
                  </Td>
                  <Td>
                    <span className="text-[11.5px] text-[color:var(--color-text)]">
                      {e.message}
                    </span>
                  </Td>
                  <Td>
                    <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      {e.ipAddress ?? '—'}
                    </span>
                  </Td>
                </tr>
              ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td
                  colSpan={6}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  {entries.length === 0
                    ? 'Sin eventos de auditoría'
                    : 'Sin resultados para la búsqueda'}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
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

'use client';

import { AdminUserDrawer } from '@/components/admin/admin-user-drawer';
import {
  type AuditLogView,
  fetchAuditLog,
} from '@/features/admin/api/contracts/audit-log.contract';
import { fetchAdminUserList } from '@/features/admin/api/contracts/users.contract';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { logError } from '@/lib/log-error';
import { Button, Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';

// PAGE-R025.C05-audit-log — visor audit_log read-only sobre backoffice/audits.
// Backend real: array directo de AuditLogView (sin filtros ni paginación server).
// Búsqueda + paginación EN CLIENTE sobre el array completo (50 eventos/página).

const PAGE_SIZE = 50;
const ZERO_GUID = '00000000-0000-0000-0000-000000000000';

function extractEmail(text: string | null | undefined): string | null {
  if (!text) return null;
  const match = text.match(/([a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,})/);
  return match?.[1] ?? null;
}

export default function AdminAuditPage() {
  useRequirePermission('audit.read');

  const [entries, setEntries] = useState<AuditLogView[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [eventTypeFilter, setEventTypeFilter] = useState('');
  const [page, setPage] = useState(0);
  // Mapa actorUserId → identidad legible. El DTO de auditoría solo trae el UUID
  // del actor; resolvemos el nombre cruzando con la lista de usuarios real
  // (mismos IDs de IdentityAccess). Best-effort: si falla (p.ej. sin permiso
  // users.read), se cae al UUID corto sin romper.
  const [actorMap, setActorMap] = useState<Record<string, { name: string; email: string }>>({});
  const [drawerUserId, setDrawerUserId] = useState<string | null>(null);
  const [ipMap, setIpMap] = useState<Record<string, { country: string }>>({});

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

  // Carga la lista de usuarios para resolver el nombre del actor (best-effort).
  // Se piden páginas con limit=100 (límite máximo permitido por el schema de usuarios).
  useEffect(() => {
    let cancelled = false;
    async function loadActors() {
      try {
        const map: Record<string, { name: string; email: string }> = {};
        let cursor: string | null = null;
        let pagesFetched = 0;
        const maxPages = 5;
        do {
          const res = await fetchAdminUserList({
            limit: 100,
            cursor: cursor ?? undefined,
            sort: 'created_desc',
          });
          if (cancelled) return;
          for (const u of res.items) {
            map[u.id] = { name: u.name || u.email, email: u.email };
          }
          cursor = res.nextCursor;
          pagesFetched++;
        } while (cursor && pagesFetched < maxPages);
        setActorMap(map);
      } catch (err) {
        logError('audit-actor-resolve', err);
      }
    }
    void loadActors();
    return () => {
      cancelled = true;
    };
  }, []);

  // Carga el país para cada IP única (para mostrar las banderas)
  useEffect(() => {
    let cancelled = false;
    async function loadIps() {
      if (entries.length === 0) return;
      const uniqueCleanIps = Array.from(
        new Set(
          entries
            .map((e) => (e.ipAddress ? formatIp(e.ipAddress) : null))
            .filter((ip): ip is string => Boolean(ip) && ip !== '—'),
        ),
      );
      if (uniqueCleanIps.length === 0) return;

      const map: Record<string, { country: string }> = {};
      const chunkSize = 100;
      for (let i = 0; i < uniqueCleanIps.length; i += chunkSize) {
        if (cancelled) break;
        const chunk = uniqueCleanIps.slice(i, i + chunkSize);
        try {
          const res = await fetch(`https://get.geojs.io/v1/ip/country.json?ip=${chunk.join(',')}`);
          if (res.ok) {
            const data = (await res.json()) as Array<{ ip: string; country?: string }>;
            for (const item of data) {
              if (item.country) {
                map[item.ip] = { country: item.country };
              }
            }
          }
        } catch (err) {
          logError('audit-ip-resolve', err);
        }
      }
      if (!cancelled) setIpMap(map);
    }
    void loadIps();
    return () => {
      cancelled = true;
    };
  }, [entries]);

  // Opciones de los desplegables, derivadas de los datos cargados (distintos).
  const categories = useMemo(
    () => Array.from(new Set(entries.map((e) => e.category))).sort(),
    [entries],
  );
  const eventTypes = useMemo(
    () => Array.from(new Set(entries.map((e) => e.eventType))).sort(),
    [entries],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return entries.filter((e) => {
      if (categoryFilter && e.category !== categoryFilter) return false;
      if (eventTypeFilter && e.eventType !== eventTypeFilter) return false;
      if (!q) return true;
      const isZero = e.actorUserId === ZERO_GUID;
      const effId = isZero ? null : e.actorUserId;
      const resolved = effId ? actorMap[effId] : undefined;
      const extracted = extractEmail(e.message) ?? '';
      const isUnregistered = isZero || !effId || e.eventType.includes('login_failed');
      return [
        e.eventType,
        e.category,
        e.message,
        e.actorName ?? '',
        e.actorEmail ?? '',
        resolved?.name ?? '',
        resolved?.email ?? '',
        extracted,
        isUnregistered ? 'no registrado anonimo no-registrado' : '',
        effId ?? '',
        e.ipAddress ?? '',
      ]
        .join(' ')
        .toLowerCase()
        .includes(q);
    });
  }, [entries, query, categoryFilter, eventTypeFilter, actorMap]);

  // Cualquier cambio de búsqueda/filtro (o recarga) vuelve a la primera página.
  useEffect(() => {
    setPage(0);
  }, [query, categoryFilter, eventTypeFilter, entries]);

  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, pageCount - 1);
  const paged = useMemo(
    () => filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE),
    [filtered, safePage],
  );
  const from = filtered.length === 0 ? 0 : safePage * PAGE_SIZE + 1;
  const to = safePage * PAGE_SIZE + paged.length;

  const exportDisabled = loading || filtered.length === 0;

  function exportCsv() {
    const rows = [
      ['created_at', 'category', 'event_type', 'actor', 'message', 'ip_address'],
      ...filtered.map((e) => {
        const isZero = e.actorUserId === ZERO_GUID;
        const effId = isZero ? null : e.actorUserId;
        const resolved = effId ? actorMap[effId] : undefined;
        const extracted = extractEmail(e.message);
        const actorDisplay =
          e.actorEmail ??
          e.actorName ??
          resolved?.email ??
          resolved?.name ??
          (extracted
            ? `${extracted} (no registrado)`
            : (effId ?? (e.eventType.includes('login_failed') ? 'no registrado' : 'sistema')));
        return [
          e.createdAt,
          e.category,
          e.eventType,
          actorDisplay,
          e.message,
          formatIp(e.ipAddress),
        ];
      }),
    ];
    const csv = rows
      .map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(','))
      .join('\n');
    downloadBlob(new Blob([csv], { type: 'text/csv;charset=utf-8' }), 'csv');
  }

  function exportJson() {
    downloadBlob(
      new Blob([JSON.stringify(filtered, null, 2)], {
        type: 'application/json',
      }),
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
      {/* Menu superior de categorias */}
      <div
        className="mb-1 flex items-center gap-2 overflow-x-auto pb-1"
        data-component-id="CMP-R025.C05-CategoryTabs"
      >
        <button
          type="button"
          onClick={() => setCategoryFilter('')}
          className={cn(
            'whitespace-nowrap rounded-full border px-3 py-1.5 text-[11.5px] font-semibold transition-colors',
            !categoryFilter
              ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-sm'
              : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]',
          )}
        >
          Todos los logs
        </button>
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategoryFilter(c)}
            className={cn(
              'whitespace-nowrap rounded-full border px-3 py-1.5 text-[11px] font-semibold uppercase tracking-[0.06em] transition-colors',
              categoryFilter === c
                ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-[color:var(--color-on-primary)] shadow-sm'
                : 'border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]',
            )}
          >
            {c}
          </button>
        ))}
      </div>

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
            placeholder="Buscar por evento, mensaje, actor o IP…"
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
          className="flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)] disabled:opacity-50"
          data-component-id="CMP-R025.C05-ExportCsv"
        >
          <Icon name="download" size={11} strokeWidth={2.25} />
          CSV
        </button>
        <button
          type="button"
          onClick={exportJson}
          disabled={exportDisabled}
          className="flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)] disabled:opacity-50"
          data-component-id="CMP-R025.C05-ExportJson"
        >
          <Icon name="download" size={11} strokeWidth={2.25} />
          JSON
        </button>
      </div>

      <div
        className="flex flex-wrap items-center gap-2"
        data-component-id="CMP-R025.C05-AuditFilters"
      >
        <FilterSelect
          label="Evento"
          value={eventTypeFilter}
          onChange={setEventTypeFilter}
          options={eventTypes}
        />
        {(categoryFilter || eventTypeFilter) && (
          <button
            type="button"
            onClick={() => {
              setCategoryFilter('');
              setEventTypeFilter('');
            }}
            className="flex h-8 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 text-[11px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary)] hover:text-[color:var(--color-olive)]"
          >
            Limpiar filtros
          </button>
        )}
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
              <Th className="w-24">Fecha</Th>
              <Th className="w-20">Hora</Th>
              <Th className="w-28">Categoría</Th>
              <Th className="w-40">Evento</Th>
              <Th className="w-44">Actor</Th>
              <Th>Mensaje</Th>
              <Th className="w-36">IP</Th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td
                  colSpan={7}
                  className="px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                >
                  Cargando…
                </td>
              </tr>
            )}
            {!loading &&
              paged.map((e) => (
                <tr
                  key={e.auditId}
                  className="border-t border-[color:var(--color-border-soft)] hover:bg-[color:var(--color-surface-muted)]"
                  data-component-id={`CMP-R025.C05-AuditRow-${e.auditId}`}
                >
                  <Td>
                    <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
                      {new Date(e.createdAt).toLocaleDateString('es-ES', {
                        year: '2-digit',
                        month: '2-digit',
                        day: '2-digit',
                      })}
                    </span>
                  </Td>
                  <Td>
                    <span className="font-mono text-[11px] tabular-nums text-[color:var(--color-text-muted)]">
                      {new Date(e.createdAt).toLocaleTimeString('es-ES', {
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
                    <ActorCell entry={e} actorMap={actorMap} onClick={setDrawerUserId} />
                  </Td>
                  <Td>
                    <span className="text-[11.5px] text-[color:var(--color-text)]">
                      {e.message}
                    </span>
                  </Td>
                  <Td>
                    <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)] flex items-center gap-1.5">
                      {(() => {
                        const cleanIp = formatIp(e.ipAddress);
                        const country = ipMap[cleanIp]?.country;
                        return (
                          <>
                            {country && (
                              <span title={country} className="text-[12px] leading-none">
                                {countryToFlag(country)}
                              </span>
                            )}
                            <span>{cleanIp}</span>
                          </>
                        );
                      })()}
                    </span>
                  </Td>
                </tr>
              ))}
            {!loading && filtered.length === 0 && (
              <tr>
                <td
                  colSpan={7}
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

      {!loading && filtered.length > 0 && (
        <div
          className="flex items-center justify-between rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-3 py-2"
          data-component-id="CMP-R025.C05-AuditPagination"
        >
          <span className="font-mono text-[10.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
            Mostrando {from.toLocaleString('es-ES')}–{to.toLocaleString('es-ES')} de{' '}
            {filtered.length.toLocaleString('es-ES')}
          </span>
          <div className="flex items-center gap-1">
            <PageButton
              onClick={() => setPage((p) => Math.max(0, p - 1))}
              disabled={safePage === 0}
              label="Anterior"
              rotate
            />
            <span className="px-1 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
              {safePage + 1}/{pageCount}
            </span>
            <PageButton
              onClick={() => setPage((p) => Math.min(pageCount - 1, p + 1))}
              disabled={safePage >= pageCount - 1}
              label="Siguiente"
            />
          </div>
        </div>
      )}

      <AdminUserDrawer
        userId={drawerUserId}
        summaryUser={null}
        open={drawerUserId !== null}
        onOpenChange={(open) => !open && setDrawerUserId(null)}
      />
    </div>
  );
}

/** Actor legible. Orden de prioridad:
 *  1. Si es un intento de login fallido / no registrado / 00000000...:
 *     - Extrae el email intentado (de actorEmail o del mensaje).
 *     - Muestra un badge en ROJO destacando que el intento fue con cuenta no registrada o fallida.
 *  2. actorName del DTO (cuando el backend lo envíe desde el JOIN con accounts).
 *  3. Email resuelto de la lista de usuarios (actorMap).
 *  4. actorEmail del DTO (si el backend lo envía).
 *  5. UUID corto con tooltip (nunca 00000000...) → "sistema" si no hay actor. */
function ActorCell({
  entry,
  actorMap,
  onClick,
}: {
  entry: AuditLogView;
  actorMap: Record<string, { name: string; email: string }>;
  onClick?: (id: string) => void;
}) {
  const isZeroGuid = entry.actorUserId === ZERO_GUID;
  const effectiveActorId = isZeroGuid ? null : entry.actorUserId;
  const isAuthFailure =
    entry.eventType.includes('login_failed') ||
    entry.eventType.includes('2fa_login_failed') ||
    entry.message.toLowerCase().includes('no registrado') ||
    isZeroGuid;

  const resolved = effectiveActorId ? actorMap[effectiveActorId] : undefined;
  const displayName = entry.actorName ?? resolved?.name;
  const displayEmail = entry.actorEmail ?? resolved?.email;
  const extractedEmail = extractEmail(entry.message) ?? entry.actorEmail;

  let content: React.ReactNode = null;

  if (isAuthFailure) {
    if (extractedEmail && (!effectiveActorId || !resolved)) {
      content = (
        <span
          title={`Intento de acceso con cuenta no registrada (${extractedEmail})`}
          className="inline-flex items-center gap-1 rounded bg-[color:var(--color-danger)]/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[color:var(--color-danger)] border border-[color:var(--color-danger)]/20"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-danger)] shrink-0" />
          {extractedEmail}
        </span>
      );
    } else if (!effectiveActorId || !resolved) {
      content = (
        <span
          title="Intento de acceso de cuenta no registrada o anónima"
          className="inline-flex items-center gap-1 rounded bg-[color:var(--color-danger)]/10 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-[color:var(--color-danger)] border border-[color:var(--color-danger)]/20"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-danger)] shrink-0" />
          No registrado
        </span>
      );
    } else {
      content = (
        <span
          title={`Intento de login fallido para usuario registrado (${displayEmail ?? displayName})`}
          className="inline-flex items-center gap-1 rounded bg-[color:var(--color-danger)]/10 px-1.5 py-0.5 text-[11px] font-medium text-[color:var(--color-danger)] border border-[color:var(--color-danger)]/20"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[color:var(--color-danger)] shrink-0" />
          {displayName || displayEmail}
        </span>
      );
    }
  } else if (displayName) {
    content = (
      <span
        title={
          displayEmail && displayEmail !== displayName
            ? displayEmail
            : (effectiveActorId ?? undefined)
        }
        className="text-[11px] text-[color:var(--color-text)]"
      >
        {displayName}
      </span>
    );
  } else if (displayEmail) {
    content = (
      <span
        title={effectiveActorId ?? undefined}
        className="text-[11px] text-[color:var(--color-text)]"
      >
        {displayEmail}
      </span>
    );
  } else if (effectiveActorId) {
    content = (
      <span
        title={effectiveActorId}
        className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]"
      >
        {shortenId(effectiveActorId)}
      </span>
    );
  } else {
    content = <span className="text-[color:var(--color-text-faint)]">sistema</span>;
  }

  if (effectiveActorId && onClick && !isAuthFailure) {
    return (
      <button
        type="button"
        onClick={() => onClick(effectiveActorId)}
        className="text-left hover:text-[color:var(--color-olive)] underline decoration-dotted underline-offset-4 transition-colors"
      >
        {content}
      </button>
    );
  }

  return content;
}

function FilterSelect({
  label,
  value,
  onChange,
  options,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  options: string[];
}) {
  return (
    <label className="flex items-center gap-1.5">
      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
        {label}
      </span>
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="h-8 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[12px] text-[color:var(--color-text)]"
      >
        <option value="">Todos</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
    </label>
  );
}

/** IPv4-mapped IPv6 → IPv4 plano (::ffff:100.64.62.113 → 100.64.62.113). */
function formatIp(ip: string | null): string {
  if (!ip) return '—';
  return ip.replace(/^::ffff:/i, '');
}

/** Convierte un código de país (ej. "ES", "US") en el emoji de su bandera. */
function countryToFlag(countryCode: string | undefined): string {
  if (!countryCode) return '';
  return countryCode
    .toUpperCase()
    .replace(/./g, (char) => String.fromCodePoint(char.charCodeAt(0) + 127397));
}

/** UUID largo → forma corta legible con tooltip del id completo. */
function shortenId(id: string): string {
  return id.length > 14 ? `${id.slice(0, 8)}…${id.slice(-4)}` : id;
}

function PageButton({
  onClick,
  disabled,
  label,
  rotate,
}: {
  onClick: () => void;
  disabled: boolean;
  label: string;
  rotate?: boolean;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      className="flex h-7 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-40"
    >
      <Icon name="chevron" size={11} strokeWidth={2.25} className={cn(rotate && 'rotate-180')} />
      {label}
    </button>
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

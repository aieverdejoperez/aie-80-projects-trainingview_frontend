'use client';

// CMP-R025.C09-SIKU-Conversations — turnos del motor (siku_turns): tabla densa con
// filtros user/surface/días + paginación + drawer de detalle. El texto libre del
// usuario (raw_request) es DATO SENSIBLE: no aparece en el listado y en el detalle
// se muestra solo tras acción explícita del operador.

import {
  type SikuAdminTurnDetail,
  fetchSikuAdminTurnDetail,
  fetchSikuAdminTurns,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { Icon } from '@shared/ui';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useState } from 'react';
import {
  SIKU_FEEDBACK_LABELS,
  SIKU_SURFACE_LABELS,
  SikuBadge,
  SikuStateBlock,
  fmtDateTime,
  fmtTokens,
  resolveUserName,
  shortUserId,
  surfaceLabel,
  useSikuFetch,
  useSikuUserMap,
} from './siku-shared';

const PAGE_SIZE = 25;

export function SikuConversationsTab() {
  const userMap = useSikuUserMap();
  const [userId, setUserId] = useState('');
  const [surface, setSurface] = useState('');
  const [days, setDays] = useState(7);
  const [page, setPage] = useState(0);
  const [detailId, setDetailId] = useState<string | null>(null);

  const { state, reload } = useSikuFetch(
    () =>
      fetchSikuAdminTurns({
        user_id: userId.trim() || undefined,
        surface: surface || undefined,
        days,
        limit: PAGE_SIZE,
        offset: page * PAGE_SIZE,
      }),
    [userId, surface, days, page],
  );

  return (
    <div className="flex flex-col gap-3">
      {/* Filtros */}
      <div
        className="flex flex-wrap items-center gap-2"
        data-component-id="CMP-R025.C09-SIKU-TurnFilters"
      >
        <label className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
            Usuario
          </span>
          <input
            type="text"
            list="siku-user-list"
            value={userId}
            placeholder="Buscar por Nombre o UUID…"
            onChange={(e) => {
              setUserId(e.target.value);
              setPage(0);
            }}
            className="w-64 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-[11px] outline-none transition-colors focus:border-[color:var(--color-primary)]"
          />
          <datalist id="siku-user-list">
            {userMap &&
              Array.from(userMap.entries()).map(([id, name]) => (
                <option key={id} value={id}>
                  {name} ({shortUserId(id)})
                </option>
              ))}
          </datalist>
        </label>
        <label className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
            Superficie
          </span>
          <select
            value={surface}
            onChange={(e) => {
              setSurface(e.target.value);
              setPage(0);
            }}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-[11.5px] outline-none"
          >
            <option value="">Todas</option>
            {Object.entries(SIKU_SURFACE_LABELS).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5">
          <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
            Rango
          </span>
          <select
            value={days}
            onChange={(e) => {
              setDays(Number(e.target.value));
              setPage(0);
            }}
            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 py-1.5 text-[11.5px] outline-none"
          >
            <option value={1}>Hoy</option>
            <option value={7}>7 días</option>
            <option value={30}>30 días</option>
            <option value={90}>90 días</option>
          </select>
        </label>
      </div>

      {state.status !== 'ready' ? (
        <SikuStateBlock state={state} onRetry={() => void reload()} />
      ) : (
        <>
          <div
            className="overflow-x-auto rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
            data-component-id="CMP-R025.C09-SIKU-TurnsTable"
          >
            <table className="w-full border-collapse text-[12px]">
              <thead>
                <tr className="border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)]">
                  <Th>Fecha</Th>
                  <Th>Usuario</Th>
                  <Th>Superficie</Th>
                  <Th>Tipo</Th>
                  <Th>Modelo</Th>
                  <Th className="text-right">Tokens in/out</Th>
                  <Th className="text-right">Latencia</Th>
                  <Th>Flags</Th>
                </tr>
              </thead>
              <tbody>
                {state.data.items.length === 0 && (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-3 py-6 text-center text-[12px] text-[color:var(--color-text-muted)]"
                    >
                      Sin turnos en el rango seleccionado.
                    </td>
                  </tr>
                )}
                {state.data.items.map((turn) => (
                  <tr
                    key={turn.id}
                    onClick={() => setDetailId(turn.id)}
                    className="cursor-pointer border-b border-[color:var(--color-border-soft)] transition-colors last:border-b-0 hover:bg-[color:var(--color-surface-muted)]"
                  >
                    <td className="whitespace-nowrap px-3 py-2 font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                      {fmtDateTime(turn.created_at)}
                    </td>
                    <td className="px-3 py-2">
                      <span className="text-[11px] font-medium" title={turn.user_id}>
                        {resolveUserName(turn.user_id, userMap)}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2">{surfaceLabel(turn.surface)}</td>
                    <td className="px-3 py-2 font-mono text-[10.5px]">{turn.request_kind}</td>
                    <td className="px-3 py-2">
                      <span className="font-mono text-[10.5px]">
                        {turn.model === 'pattern-cache' ? (
                          <SikuBadge tone="success">cache</SikuBadge>
                        ) : (
                          `${turn.tier} · ${turn.model}`
                        )}
                      </span>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2 text-right font-mono text-[10.5px] tabular-nums">
                      {fmtTokens(turn.input_tokens)} / {fmtTokens(turn.output_tokens)}
                    </td>
                    <td className="px-3 py-2 text-right font-mono text-[10.5px] tabular-nums">
                      {turn.latency_ms} ms
                    </td>
                    <td className="px-3 py-2">
                      <span className="flex gap-1">
                        {turn.escalated && <SikuBadge tone="warning">escalado</SikuBadge>}
                        {turn.validator_errors > 0 && (
                          <SikuBadge tone="danger">{turn.validator_errors} err</SikuBadge>
                        )}
                        {turn.pattern_key && <SikuBadge tone="neutral">patrón</SikuBadge>}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Paginación */}
          <div className="flex items-center justify-between text-[11.5px] text-[color:var(--color-text-muted)]">
            <span className="font-mono text-[10.5px] tabular-nums">
              {state.data.total} turnos · página {page + 1} de{' '}
              {Math.max(1, Math.ceil(state.data.total / PAGE_SIZE))}
            </span>
            <div className="flex gap-1.5">
              <PageBtn disabled={page === 0} onClick={() => setPage((p) => p - 1)}>
                ← Anterior
              </PageBtn>
              <PageBtn
                disabled={(page + 1) * PAGE_SIZE >= state.data.total}
                onClick={() => setPage((p) => p + 1)}
              >
                Siguiente →
              </PageBtn>
            </div>
          </div>
        </>
      )}

      {detailId && (
        <TurnDetailDrawer turnId={detailId} userMap={userMap} onClose={() => setDetailId(null)} />
      )}
    </div>
  );
}

function Th({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <th
      className={cn(
        'px-3 py-2 text-left font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]',
        className,
      )}
    >
      {children}
    </th>
  );
}

function PageBtn({
  children,
  disabled,
  onClick,
}: {
  children: React.ReactNode;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={onClick}
      className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2.5 py-1 text-[11px] font-semibold transition-colors hover:border-[color:var(--color-text-muted)] disabled:opacity-40"
    >
      {children}
    </button>
  );
}

// ─── Drawer de detalle ──────────────────────────────────────────────────────

function TurnDetailDrawer({
  turnId,
  userMap,
  onClose,
}: {
  turnId: string;
  userMap: Map<string, string> | null;
  onClose: () => void;
}) {
  const [detail, setDetail] = useState<SikuAdminTurnDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [showRawRequest, setShowRawRequest] = useState(false);

  const load = useCallback(async () => {
    setError(null);
    try {
      setDetail(await fetchSikuAdminTurnDetail(turnId));
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err));
    }
  }, [turnId]);

  useEffect(() => {
    setDetail(null);
    setShowRawRequest(false);
    void load();
  }, [load]);

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-label="Detalle del turno SIKU">
      {/* Backdrop */}
      <button
        type="button"
        aria-label="Cerrar detalle"
        onClick={onClose}
        className="absolute inset-0 h-full w-full cursor-default bg-[color:var(--color-text-strong)]/30 backdrop-blur-[1px]"
      />
      <aside
        className="absolute right-0 top-0 flex h-full w-[520px] max-w-[92vw] flex-col overflow-y-auto border-l border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)]"
        data-component-id="CMP-R025.C09-SIKU-TurnDrawer"
      >
        <header className="sticky top-0 flex items-center justify-between border-b border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] px-4 py-3">
          <div>
            <h3 className="font-[family-name:var(--font-display)] text-[14.5px] font-semibold tracking-[-0.015em]">
              Detalle del turno
            </h3>
            <code className="font-mono text-[10px] text-[color:var(--color-text-faint)]">
              {turnId}
            </code>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar"
            className="rounded-md p-1.5 text-[color:var(--color-text-muted)] transition-colors hover:bg-[color:var(--color-surface-muted)]"
          >
            <Icon name="x" size={14} strokeWidth={2} />
          </button>
        </header>

        <div className="flex flex-col gap-4 p-4">
          {error && (
            <div role="alert" className="text-[12px] text-[color:var(--color-primary-deep)]">
              {error}{' '}
              <button type="button" onClick={() => void load()} className="underline">
                Reintentar
              </button>
            </div>
          )}
          {!detail && !error && (
            <p className="py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
              Cargando…
            </p>
          )}
          {detail && (
            <>
              <dl className="grid grid-cols-2 gap-x-4 gap-y-2 text-[12px]">
                <DetailRow label="Usuario">
                  <span className="text-[12px] font-medium">
                    {resolveUserName(detail.user_id, userMap)}
                  </span>
                  <code className="ml-1.5 font-mono text-[10px] text-[color:var(--color-text-faint)]">
                    {shortUserId(detail.user_id)}
                  </code>
                </DetailRow>
                <DetailRow label="Fecha">{fmtDateTime(detail.created_at)}</DetailRow>
                <DetailRow label="Superficie">{surfaceLabel(detail.surface)}</DetailRow>
                <DetailRow label="Tipo">{detail.request_kind}</DetailRow>
                <DetailRow label="Modelo">
                  {detail.tier} · {detail.model}
                  {detail.escalated && (
                    <>
                      {' '}
                      <SikuBadge tone="warning">escalado</SikuBadge>
                    </>
                  )}
                </DetailRow>
                <DetailRow label="Tokens">
                  {fmtTokens(detail.input_tokens)} in / {fmtTokens(detail.output_tokens)} out
                </DetailRow>
                <DetailRow label="Latencia">{detail.latency_ms} ms</DetailRow>
                <DetailRow label="Validador">
                  {detail.validator_errors} errores · {detail.validator_warnings} warnings
                </DetailRow>
                {detail.sport && <DetailRow label="Deporte">{detail.sport}</DetailRow>}
                {detail.kb_version && (
                  <DetailRow label="KB">
                    <code className="font-mono text-[10.5px]">{detail.kb_version}</code>
                  </DetailRow>
                )}
                {detail.pattern_key && (
                  <DetailRow label="Patrón">
                    <code className="break-all font-mono text-[10.5px]">{detail.pattern_key}</code>
                  </DetailRow>
                )}
                {detail.context_bucket && (
                  <DetailRow label="Contexto">
                    <code className="font-mono text-[10.5px]">{detail.context_bucket}</code>
                  </DetailRow>
                )}
              </dl>

              {/* raw_request — dato sensible, gateado tras acción explícita */}
              <section>
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-muted)]">
                  Petición del usuario
                </h4>
                {detail.raw_request === null ? (
                  <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
                    Este turno no tiene texto de usuario (p. ej. recomendación diaria).
                  </p>
                ) : showRawRequest ? (
                  <pre className="mt-1.5 whitespace-pre-wrap rounded-md bg-[color:var(--color-surface-muted)] p-3 font-mono text-[11px] leading-relaxed">
                    {detail.raw_request}
                  </pre>
                ) : (
                  <button
                    type="button"
                    onClick={() => setShowRawRequest(true)}
                    className="mt-1.5 flex items-center gap-1.5 rounded-md border border-dashed border-[color:var(--color-border)] px-3 py-2 text-[11.5px] text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]"
                    data-component-id="CMP-R025.C09-SIKU-ShowRawRequest"
                  >
                    <Icon name="privacy" size={12} strokeWidth={2} />
                    Mostrar texto del usuario (dato sensible — puede contener información de salud)
                  </button>
                )}
              </section>

              {/* Propuesta emitida */}
              <section>
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-muted)]">
                  Propuesta emitida (output_blocks)
                </h4>
                {detail.output_blocks == null ? (
                  <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
                    Sin bloques estructurados (turno de Q&A o texto).
                  </p>
                ) : (
                  <pre className="mt-1.5 max-h-56 overflow-auto rounded-md bg-[color:var(--color-surface-muted)] p-3 font-mono text-[10.5px] leading-relaxed">
                    {JSON.stringify(detail.output_blocks, null, 2)}
                  </pre>
                )}
              </section>

              {/* Tools */}
              <section>
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-muted)]">
                  Tools ejecutados
                </h4>
                {Array.isArray(detail.tool_calls) && detail.tool_calls.length > 0 ? (
                  <ul className="mt-1.5 flex flex-wrap gap-1.5">
                    {(detail.tool_calls as Array<{ name: string }>).map((t, i) => (
                      <li key={`${t.name}-${i}`}>
                        <code className="rounded bg-[color:var(--color-surface-muted)] px-1.5 py-0.5 font-mono text-[10.5px]">
                          {t.name}
                        </code>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
                    Sin tools (respuesta directa o servida de caché).
                  </p>
                )}
              </section>

              {/* Feedback */}
              <section>
                <h4 className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-muted)]">
                  Feedback del atleta
                </h4>
                {detail.feedback.length === 0 ? (
                  <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
                    Sin feedback registrado para este turno.
                  </p>
                ) : (
                  <ul className="mt-1.5 flex flex-col gap-1">
                    {detail.feedback.map((f, i) => (
                      <li
                        key={`${f.kind}-${i}`}
                        className="flex items-center justify-between rounded-md bg-[color:var(--color-surface-muted)] px-2.5 py-1.5 text-[11.5px]"
                      >
                        <span className="flex items-center gap-1.5">
                          <SikuBadge
                            tone={
                              f.kind === 'accepted' || f.kind === 'accepted_with_edits'
                                ? 'success'
                                : f.kind === 'rejected'
                                  ? 'danger'
                                  : f.kind === 'rating'
                                    ? f.rating === 1
                                      ? 'success'
                                      : 'danger'
                                    : 'warning'
                            }
                          >
                            {SIKU_FEEDBACK_LABELS[f.kind] ?? f.kind}
                          </SikuBadge>
                          {f.kind === 'rating' && (
                            <span className="font-mono text-[10.5px]">
                              {f.rating === 1 ? '👍' : '👎'}
                            </span>
                          )}
                        </span>
                        <span className="font-mono text-[10px] text-[color:var(--color-text-faint)]">
                          {fmtDateTime(f.created_at)}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </>
          )}
        </div>
      </aside>
    </div>
  );
}

function DetailRow({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-0.5">
      <dt className="font-mono text-[9.5px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-faint)]">
        {label}
      </dt>
      <dd>{children}</dd>
    </div>
  );
}

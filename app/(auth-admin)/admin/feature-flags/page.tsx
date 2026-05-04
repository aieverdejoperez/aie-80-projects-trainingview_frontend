'use client';

import { useEffect, useState } from 'react';
import { AdminShell } from '@/components/admin/admin-shell';
import { Icon } from '@/components/ui/icon';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import {
  type FeatureFlag,
  fetchFeatureFlags,
  patchFeatureFlag,
} from '@/lib/api/contracts/admin-feature-flags.contract';
import { cn } from '@/lib/utils/cn';

// PAGE-R025.C07-feature-flags — CRUD flags + scope + rollout % + kill-switch + history.

export default function AdminFeatureFlagsPage() {
  useRequirePermission('feature_flags.read');
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [scopeFilter, setScopeFilter] = useState<string>('');
  const [statusFilter, setStatusFilter] = useState<string>('');

  async function reload() {
    setLoading(true);
    try {
      const data = await fetchFeatureFlags();
      setFlags(data);
      if (!selectedId && data.length > 0) setSelectedId(data[0]!.id);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    void reload();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filtered = flags.filter(
    (f) =>
      (!scopeFilter || f.scope === scopeFilter) &&
      (!statusFilter || f.status === statusFilter),
  );
  const selected = flags.find((f) => f.id === selectedId) ?? null;

  async function killSwitch(flag: FeatureFlag) {
    await patchFeatureFlag(flag.id, { status: 'off', killSwitch: true });
    await emitAudit({
      action: 'admin.feature_flags.kill_switch',
      entity: { type: 'feature_flag', id: flag.id },
      severity: 'CRITICAL',
      reason: `Kill switch · ${flag.name}`,
      before: { status: flag.status, rolloutPct: flag.rolloutPct },
      after: { status: 'off', rolloutPct: 0 },
    });
    void reload();
  }

  async function changeRollout(flag: FeatureFlag, pct: number) {
    await patchFeatureFlag(flag.id, { rolloutPct: pct });
    await emitAudit({
      action: 'admin.feature_flags.rollout',
      entity: { type: 'feature_flag', id: flag.id },
      severity: 'WARN',
      reason: `Rollout ${flag.rolloutPct}%→${pct}%`,
    });
    void reload();
  }

  async function changeStatus(flag: FeatureFlag, status: 'off' | 'staged' | 'on') {
    await patchFeatureFlag(flag.id, { status });
    await emitAudit({
      action: 'admin.feature_flags.status',
      entity: { type: 'feature_flag', id: flag.id },
      severity: 'WARN',
      reason: `Status ${flag.status}→${status}`,
    });
    void reload();
  }

  return (
    <AdminShell pageTitle="Feature flags" crumb="R025 · C07">
      <div className="flex flex-col gap-3">
        <FilterBar
          scopeFilter={scopeFilter}
          setScopeFilter={setScopeFilter}
          statusFilter={statusFilter}
          setStatusFilter={setStatusFilter}
          totalCount={filtered.length}
          loading={loading}
        />

        <div
          className="grid grid-cols-[420px_1fr] overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          style={{ minHeight: 'calc(100vh - 240px)' }}
          data-component-id="CMP-R025.C07-SplitScreen"
        >
          <div className="border-r border-[color:var(--color-border-soft)]">
            <FlagList items={filtered} selectedId={selectedId} onSelect={setSelectedId} />
          </div>
          <div>
            {selected ? (
              <FlagDetail
                flag={selected}
                onKillSwitch={killSwitch}
                onRolloutChange={changeRollout}
                onStatusChange={changeStatus}
                allFlags={flags}
              />
            ) : (
              <div className="flex h-full items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                Selecciona un flag
              </div>
            )}
          </div>
        </div>
      </div>
    </AdminShell>
  );
}

function FilterBar({
  scopeFilter,
  setScopeFilter,
  statusFilter,
  setStatusFilter,
  totalCount,
  loading,
}: {
  scopeFilter: string;
  setScopeFilter: (v: string) => void;
  statusFilter: string;
  setStatusFilter: (v: string) => void;
  totalCount: number;
  loading: boolean;
}) {
  return (
    <div
      className="flex items-center gap-3"
      data-component-id="CMP-R025.C07-FilterBar"
    >
      <select
        value={scopeFilter}
        onChange={(e) => setScopeFilter(e.target.value)}
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        data-component-id="CMP-R025.C07-FilterScope"
      >
        <option value="">Todos scopes</option>
        <option value="global">Global</option>
        <option value="plan">Plan</option>
        <option value="user">User</option>
        <option value="region">Region</option>
        <option value="cohort">Cohort</option>
      </select>
      <select
        value={statusFilter}
        onChange={(e) => setStatusFilter(e.target.value)}
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        data-component-id="CMP-R025.C07-FilterStatus"
      >
        <option value="">Todos estados</option>
        <option value="off">Off</option>
        <option value="staged">Staged</option>
        <option value="on">On</option>
      </select>
      <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
        {loading ? 'Cargando…' : `${totalCount} flags`}
      </span>
    </div>
  );
}

function FlagList({
  items,
  selectedId,
  onSelect,
}: {
  items: FeatureFlag[];
  selectedId: string | null;
  onSelect: (id: string) => void;
}) {
  return (
    <ul
      className="flex h-full flex-col overflow-y-auto"
      aria-label="Lista feature flags"
      data-component-id="CMP-R025.C07-FlagList"
    >
      {items.map((f) => {
        const isSelected = f.id === selectedId;
        return (
          <li key={f.id}>
            <button
              type="button"
              onClick={() => onSelect(f.id)}
              className={cn(
                'flex w-full flex-col gap-1 border-b border-[color:var(--color-border-soft)] px-3 py-2.5 text-left transition-colors',
                isSelected
                  ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                  : 'hover:bg-[color:var(--color-surface-muted)]',
              )}
              data-component-id={`CMP-R025.C07-FlagItem-${f.id}`}
            >
              <div className="flex items-center gap-1.5">
                <StatusBadge status={f.status} />
                <code className="truncate font-mono text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                  {f.name}
                </code>
                <span className="ml-auto font-mono text-[10px] tabular-nums text-[color:var(--color-text-muted)]">
                  {f.rolloutPct}%
                </span>
              </div>
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                <span>{f.scope}</span>
                {f.scopeFilter && <span className="truncate">· {f.scopeFilter}</span>}
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}

function StatusBadge({ status }: { status: FeatureFlag['status'] }) {
  const tone =
    status === 'on'
      ? 'var(--color-accent)'
      : status === 'staged'
        ? 'var(--color-primary)'
        : 'var(--color-text-faint)';
  return (
    <span
      className="rounded-sm px-1.5 py-0.5 font-mono text-[9.5px] font-bold uppercase tracking-[0.06em]"
      style={{
        background: `color-mix(in srgb, ${tone} 14%, transparent)`,
        color: tone,
      }}
    >
      {status}
    </span>
  );
}

function FlagDetail({
  flag,
  onKillSwitch,
  onRolloutChange,
  onStatusChange,
  allFlags,
}: {
  flag: FeatureFlag;
  onKillSwitch: (f: FeatureFlag) => void;
  onRolloutChange: (f: FeatureFlag, pct: number) => void;
  onStatusChange: (f: FeatureFlag, s: 'off' | 'staged' | 'on') => void;
  allFlags: FeatureFlag[];
}) {
  const [pendingPct, setPendingPct] = useState(flag.rolloutPct);
  useEffect(() => {
    setPendingPct(flag.rolloutPct);
  }, [flag.id, flag.rolloutPct]);

  return (
    <div className="flex h-full flex-col overflow-y-auto" data-component-id="CMP-R025.C07-FlagDetail">
      <header className="border-b border-[color:var(--color-border-soft)] px-5 py-3.5">
        <div className="flex items-center gap-2">
          <StatusBadge status={flag.status} />
          <code className="font-mono text-[15px] font-semibold tracking-[-0.005em] text-[color:var(--color-text-strong)]">
            {flag.name}
          </code>
          <span className="ml-auto font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
            scope: {flag.scope}
          </span>
        </div>
        <p className="mt-1 text-[12.5px] leading-relaxed text-[color:var(--color-text-muted)]">
          {flag.description}
        </p>
      </header>

      <section className="grid grid-cols-2 gap-4 px-5 py-4">
        <DetailField label="Scope filter">
          {flag.scopeFilter ? (
            <code className="font-mono text-[11px]">{flag.scopeFilter}</code>
          ) : (
            <span className="text-[color:var(--color-text-faint)]">—</span>
          )}
        </DetailField>
        <DetailField label="Affected users (estimado)">
          <span className="font-mono text-[12.5px] font-semibold tabular-nums">
            {flag.estimatedAffectedUsers.toLocaleString('es-ES')}
          </span>
        </DetailField>
        <DetailField label="Dependencies">
          {flag.dependencies.length === 0 ? (
            <span className="text-[color:var(--color-text-faint)]">Ninguna</span>
          ) : (
            <ul className="flex flex-col gap-1">
              {flag.dependencies.map((depId) => {
                const dep = allFlags.find((f) => f.id === depId);
                return (
                  <li key={depId} className="flex items-center gap-1.5 font-mono text-[11px]">
                    {dep ? <StatusBadge status={dep.status} /> : null}
                    <code>{dep?.name ?? depId}</code>
                  </li>
                );
              })}
            </ul>
          )}
        </DetailField>
        <DetailField label="Updated">
          <span className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
            {new Date(flag.updatedAt).toLocaleString('es-ES')} · {flag.updatedBy}
          </span>
        </DetailField>
      </section>

      <section className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
        <h4 className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
          Rollout
        </h4>
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-3">
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={pendingPct}
              onChange={(e) => setPendingPct(Number(e.target.value))}
              className="flex-1 accent-[color:var(--color-primary)]"
              aria-label="Rollout percentage"
              data-component-id="CMP-R025.C07-RolloutSlider"
            />
            <span className="w-16 text-right font-mono text-[14.5px] font-semibold tabular-nums">
              {pendingPct}%
            </span>
            <button
              type="button"
              disabled={pendingPct === flag.rolloutPct}
              onClick={() => onRolloutChange(flag, pendingPct)}
              className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:opacity-50"
              style={{ color: 'rgb(255 255 255)' }}
              data-component-id="CMP-R025.C07-ApplyRollout"
            >
              Aplicar
            </button>
          </div>
          <div className="flex justify-between font-mono text-[10px] text-[color:var(--color-text-faint)]">
            <span>0%</span>
            <span>25%</span>
            <span>50%</span>
            <span>75%</span>
            <span>100%</span>
          </div>
        </div>
      </section>

      <section className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
        <h4 className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
          Status
        </h4>
        <div className="flex gap-2">
          <StatusBtn
            status="off"
            current={flag.status}
            onClick={() => onStatusChange(flag, 'off')}
          >
            Off
          </StatusBtn>
          <StatusBtn
            status="staged"
            current={flag.status}
            onClick={() => onStatusChange(flag, 'staged')}
          >
            Staged
          </StatusBtn>
          <StatusBtn
            status="on"
            current={flag.status}
            onClick={() => onStatusChange(flag, 'on')}
          >
            On
          </StatusBtn>
          <button
            type="button"
            onClick={() => onKillSwitch(flag)}
            disabled={flag.status === 'off'}
            className="ml-auto flex items-center gap-1 rounded-md border border-[color:var(--color-primary-deep)] bg-[color:var(--color-surface)] px-2.5 py-1.5 text-[11.5px] font-semibold text-[color:var(--color-primary-deep)] transition-colors hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)] disabled:opacity-50"
            data-component-id="CMP-R025.C07-KillSwitch"
          >
            <Icon name="x" size={11} strokeWidth={2.5} />
            Kill switch (instant)
          </button>
        </div>
      </section>

      <section className="border-t border-[color:var(--color-border-soft)] px-5 py-4">
        <h4 className="mb-3 font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-muted)]">
          Historial
        </h4>
        <ol
          className="flex flex-col gap-2 text-[12px]"
          data-component-id="CMP-R025.C07-History"
        >
          {flag.history.slice().reverse().map((h, i) => (
            <li
              // biome-ignore lint/suspicious/noArrayIndexKey: history index estable
              key={i}
              className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-3 py-1.5"
            >
              <div className="flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                <span>{new Date(h.at).toLocaleString('es-ES')}</span>
                <span>·</span>
                <span>{h.actor}</span>
              </div>
              <div className="mt-0.5 text-[12px] text-[color:var(--color-text)]">{h.change}</div>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}

function DetailField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[color:var(--color-text-faint)]">
        {label}
      </div>
      <div className="mt-1 text-[12.5px] text-[color:var(--color-text)]">{children}</div>
    </div>
  );
}

function StatusBtn({
  status,
  current,
  onClick,
  children,
}: {
  status: 'off' | 'staged' | 'on';
  current: 'off' | 'staged' | 'on';
  onClick: () => void;
  children: React.ReactNode;
}) {
  const isCurrent = status === current;
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={isCurrent}
      className={cn(
        'flex h-8 items-center rounded-md border px-3 text-[11.5px] font-semibold transition-colors disabled:opacity-50',
        isCurrent
          ? 'border-[color:var(--color-primary)] bg-[color:var(--color-primary)] text-white'
          : 'border-[color:var(--color-border)] text-[color:var(--color-text)] hover:border-[color:var(--color-primary)]',
      )}
      style={isCurrent ? { color: 'rgb(255 255 255)' } : undefined}
      data-component-id={`CMP-R025.C07-StatusBtn-${status}`}
    >
      {children}
    </button>
  );
}

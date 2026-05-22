'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import { AdminModerationAiScore } from '@/components/admin/admin-moderation-ai-score';
import { AdminModerationDetail } from '@/components/admin/admin-moderation-detail';
import { AdminModerationQueue } from '@/components/admin/admin-moderation-queue';
import { AdminShell } from '@/components/admin/admin-shell';
import { Icon } from '@/components/ui/icon';
import { Button } from '@/shared/ui';
import { emitAudit } from '@/lib/admin/audit-client';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import {
  type ModerationContentType,
  type ModerationDecision,
  type ModerationItem,
  type ModerationListRequest,
  type ModerationSeverity,
  fetchModerationQueue,
  moderationDecide,
} from '@/lib/api/contracts/admin-moderation.contract';
import { cn } from '@/lib/utils/cn';

// PAGE-R025.C03-moderation — Cola moderación split-screen master-detail.
// Shortcuts: j/k navegar · a aprobar · r eliminar · s sancionar warning · ? cheatsheet.

const SEVERITY_OPTIONS: ModerationSeverity[] = ['critical', 'high', 'medium', 'low'];
const CATEGORY_OPTIONS: ModerationContentType[] = ['review', 'post', 'chat_message', 'profile', 'exercise'];

export default function AdminModerationPage() {
  useRequirePermission('moderation.read');

  const [filters, setFilters] = useState<ModerationListRequest>({});
  const [items, setItems] = useState<ModerationItem[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const loadQueue = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchModerationQueue(filters);
      setItems(data.items);
      // Si la item seleccionada ya no está, limpiar.
      if (selectedId && !data.items.find((i) => i.id === selectedId)) {
        setSelectedId(data.items[0]?.id ?? null);
      } else if (!selectedId && data.items.length > 0) {
        setSelectedId(data.items[0]!.id);
      }
    } catch (err) {
      console.error('[moderation] error:', err);
      setError('No se pudo cargar la cola.');
    } finally {
      setLoading(false);
    }
  }, [filters, selectedId]);

  useEffect(() => {
    void loadQueue();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [filters]);

  const selectedItem = useMemo(
    () => items.find((i) => i.id === selectedId) ?? null,
    [items, selectedId],
  );

  const decide = useCallback(
    async (decision: ModerationDecision, reason?: string) => {
      if (!selectedItem) return;
      setSubmitting(true);
      try {
        await moderationDecide(selectedItem.id, { decision, reason });
        await emitAudit({
          action: `admin.moderation.${decision}`,
          entity: { type: 'moderation_item', id: selectedItem.id },
          severity: decision === 'sanction_ban' ? 'CRITICAL' : 'WARN',
          reason: reason ?? `Decisión ${decision} desde panel`,
          before: { status: selectedItem.status },
          after: { status: 'resolved', decision },
        });
        // Marca local + auto-avanza al siguiente
        const idx = items.findIndex((i) => i.id === selectedItem.id);
        const remaining = items.filter((i) => i.id !== selectedItem.id);
        setItems(remaining);
        const next = remaining[Math.min(idx, remaining.length - 1)] ?? null;
        setSelectedId(next?.id ?? null);
      } catch (err) {
        console.error('[moderation] decide error:', err);
        setError('Error al aplicar la decisión.');
      } finally {
        setSubmitting(false);
      }
    },
    [items, selectedItem],
  );

  // ─── Keyboard shortcuts ────────────────────────────────────────
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      // Ignorar si user está escribiendo en input/textarea
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' || target.tagName === 'TEXTAREA' || target.isContentEditable)
      ) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      switch (e.key) {
        case 'j':
        case 'ArrowDown':
          e.preventDefault();
          navigateRel(1);
          break;
        case 'k':
        case 'ArrowUp':
          e.preventDefault();
          navigateRel(-1);
          break;
        case 'a':
          e.preventDefault();
          if (selectedItem && !submitting) void decide('approve');
          break;
        case 'r':
          e.preventDefault();
          if (selectedItem && !submitting) void decide('remove');
          break;
        case 's':
          e.preventDefault();
          if (selectedItem && !submitting)
            void decide('sanction_warning', 'Warning automático desde shortcut');
          break;
      }
    }

    function navigateRel(delta: number) {
      if (items.length === 0) return;
      const idx = items.findIndex((i) => i.id === selectedId);
      const next = items[Math.max(0, Math.min(items.length - 1, idx + delta))];
      if (next) setSelectedId(next.id);
    }

    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [items, selectedId, selectedItem, submitting, decide]);

  return (
    <AdminShell pageTitle="Moderación de contenido" crumb="R025 · C03">
      <div className="flex flex-col gap-3">
        <FilterBar
          filters={filters}
          onChange={setFilters}
          totalCount={items.length}
          loading={loading}
        />

        {error && (
          <div role="alert" className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-2 text-[12.5px]">
            {error}
            <Button
              type="button"
              variant="link"
              size="sm"
              eventId="nav.cmd.open"
              onClick={() => void loadQueue()}
              className="ml-2"
            >
              Reintentar
            </Button>
          </div>
        )}

        <div
          className="grid grid-cols-[320px_1fr_320px] gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] shadow-[var(--shadow-sm)]"
          style={{ minHeight: 'calc(100vh - 240px)' }}
          data-component-id="CMP-R025.C03-SplitScreen"
        >
          <div className="border-r border-[color:var(--color-border-soft)]">
            <AdminModerationQueue
              items={items}
              selectedId={selectedId}
              onSelect={setSelectedId}
            />
          </div>

          <div className="flex flex-col">
            <AdminModerationDetail item={selectedItem} />
            {selectedItem && (
              <ActionsBar
                onDecide={(d, reason) => void decide(d, reason)}
                disabled={submitting}
              />
            )}
          </div>

          <div className="border-l border-[color:var(--color-border-soft)] p-3">
            {selectedItem ? (
              <AdminModerationAiScore score={selectedItem.aiScore} />
            ) : (
              <div className="rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-8 text-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                AI score aparece al seleccionar item
              </div>
            )}
          </div>
        </div>

        <ShortcutsCheatsheet />
      </div>
    </AdminShell>
  );
}

interface FilterBarProps {
  filters: ModerationListRequest;
  onChange: (f: ModerationListRequest) => void;
  totalCount: number;
  loading: boolean;
}

function FilterBar({ filters, onChange, totalCount, loading }: FilterBarProps) {
  return (
    <div
      className="flex flex-wrap items-center gap-3"
      data-component-id="CMP-R025.C03-FilterBar"
    >
      <select
        value={filters.category ?? ''}
        onChange={(e) =>
          onChange({
            ...filters,
            category: (e.target.value || undefined) as ModerationContentType | undefined,
          })
        }
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        aria-label="Filtrar por categoría"
        data-component-id="CMP-R025.C03-FilterCategory"
      >
        <option value="">Todas categorías</option>
        {CATEGORY_OPTIONS.map((c) => (
          <option key={c} value={c}>
            {c.replace('_', ' ')}
          </option>
        ))}
      </select>
      <select
        value={filters.severity ?? ''}
        onChange={(e) =>
          onChange({
            ...filters,
            severity: (e.target.value || undefined) as ModerationSeverity | undefined,
          })
        }
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        aria-label="Filtrar por severidad"
        data-component-id="CMP-R025.C03-FilterSeverity"
      >
        <option value="">Todas severidades</option>
        {SEVERITY_OPTIONS.map((s) => (
          <option key={s} value={s}>
            {s}
          </option>
        ))}
      </select>
      <select
        value={filters.slaFilter ?? ''}
        onChange={(e) =>
          onChange({
            ...filters,
            slaFilter:
              (e.target.value || undefined) as 'breach' | 'warning' | 'ok' | undefined,
          })
        }
        className="h-7 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-2 text-[11.5px]"
        aria-label="Filtrar por SLA"
      >
        <option value="">Todo SLA</option>
        <option value="breach">SLA vencido</option>
        <option value="warning">SLA &lt;24h</option>
        <option value="ok">SLA OK</option>
      </select>

      <span className="ml-auto font-mono text-[10.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-muted)]">
        {loading ? 'Cargando…' : `${totalCount} en cola`}
      </span>
    </div>
  );
}

interface ActionsBarProps {
  onDecide: (decision: ModerationDecision, reason?: string) => void;
  disabled: boolean;
}

function ActionsBar({ onDecide, disabled }: ActionsBarProps) {
  return (
    <div
      className="flex items-center justify-between gap-2 border-t border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] px-4 py-3"
      data-component-id="CMP-R025.C03-ActionsBar"
    >
      <div className="flex flex-wrap items-center gap-1.5">
        <ActionBtn
          decision="approve"
          tone="accent"
          disabled={disabled}
          onClick={onDecide}
          shortcut="A"
        >
          Aprobar
        </ActionBtn>
        <ActionBtn
          decision="remove"
          tone="danger"
          disabled={disabled}
          onClick={onDecide}
          shortcut="R"
        >
          Eliminar
        </ActionBtn>
        <ActionBtn
          decision="sanction_warning"
          tone="warning"
          disabled={disabled}
          onClick={(d) => onDecide(d, 'Warning aplicado al autor')}
          shortcut="S"
        >
          Sanción · Warning
        </ActionBtn>
        <ActionBtn
          decision="sanction_timeout"
          tone="warning"
          disabled={disabled}
          onClick={(d) => onDecide(d, 'Timeout 7 días aplicado al autor')}
        >
          Sanción · Timeout
        </ActionBtn>
        <ActionBtn
          decision="sanction_ban"
          tone="danger"
          disabled={disabled}
          onClick={(d) => onDecide(d, 'Ban permanente · revisado y confirmado')}
        >
          Sanción · Ban
        </ActionBtn>
      </div>
      <div className="flex items-center gap-1.5">
        <ActionBtn decision="false_report" tone="default" disabled={disabled} onClick={onDecide}>
          Falso reporte
        </ActionBtn>
        <ActionBtn decision="escalate" tone="default" disabled={disabled} onClick={onDecide}>
          Escalar
        </ActionBtn>
      </div>
    </div>
  );
}

interface ActionBtnProps {
  decision: ModerationDecision;
  tone: 'accent' | 'warning' | 'danger' | 'default';
  disabled: boolean;
  onClick: (d: ModerationDecision) => void;
  shortcut?: string;
  children: React.ReactNode;
}

function ActionBtn({ decision, tone, disabled, onClick, shortcut, children }: ActionBtnProps) {
  const styles =
    tone === 'accent'
      ? 'border-[color:var(--color-accent)] text-[color:var(--color-accent)] hover:bg-[color-mix(in_srgb,var(--color-accent)_8%,transparent)]'
      : tone === 'danger'
        ? 'border-[color:var(--color-primary-deep)] text-[color:var(--color-primary-deep)] hover:bg-[color-mix(in_srgb,var(--color-primary-deep)_8%,transparent)]'
        : tone === 'warning'
          ? 'border-[color:var(--color-primary)] text-[color:var(--color-primary)] hover:bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
          : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-primary)]';
  return (
    <button
      type="button"
      onClick={() => onClick(decision)}
      disabled={disabled}
      className={cn(
        'flex h-8 items-center gap-1.5 rounded-md border bg-[color:var(--color-surface)] px-2.5 text-[11.5px] font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50',
        styles,
      )}
      data-component-id={`CMP-R025.C03-Action-${decision}`}
    >
      {children}
      {shortcut && (
        <span className="rounded-sm border border-current/30 px-1 font-mono text-[9px] uppercase tracking-[0.06em] opacity-70">
          {shortcut}
        </span>
      )}
    </button>
  );
}

function ShortcutsCheatsheet() {
  return (
    <div className="flex flex-wrap items-center gap-3 rounded-md border border-dashed border-[color:var(--color-border)] bg-[color:var(--color-surface-muted)] px-3 py-1.5 text-[10.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-muted)]">
      <span className="font-mono font-semibold">Atajos</span>
      <span>
        <Kbd>j</Kbd>/<Kbd>↓</Kbd> siguiente
      </span>
      <span>
        <Kbd>k</Kbd>/<Kbd>↑</Kbd> anterior
      </span>
      <span>
        <Kbd>A</Kbd> aprobar
      </span>
      <span>
        <Kbd>R</Kbd> eliminar
      </span>
      <span>
        <Kbd>S</Kbd> warning
      </span>
    </div>
  );
}

function Kbd({ children }: { children: React.ReactNode }) {
  return (
    <kbd className="mx-0.5 rounded-sm border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1 py-0.5 font-mono text-[9.5px] font-semibold text-[color:var(--color-text-strong)]">
      {children}
    </kbd>
  );
}

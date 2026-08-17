'use client';

// CMP-R025.C09-SIKU-Autolearning — feedback agregado semanal, pattern cache F3/F5
// (con retiro de patrones, permiso siku.write) y hit-rate + umbrales D4 vigentes.

import { AdminConfirmDestructiveModal } from '@/components/admin/admin-confirm-destructive-modal';
import {
  type SikuAdminFeedbackRow,
  type SikuAdminPattern,
  type SikuAdminPatternsResponse,
  fetchSikuAdminFeedback,
  fetchSikuAdminPatterns,
  retireSikuAdminPattern,
} from '@/features/admin/api/contracts/siku-admin.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { useHasPermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useState } from 'react';
import {
  SIKU_FEEDBACK_LABELS,
  SikuBadge,
  SikuCard,
  SikuStateBlock,
  fmtDate,
  fmtDateTime,
  surfaceLabel,
  useSikuFetch,
} from './siku-shared';

interface LearningData {
  feedback: SikuAdminFeedbackRow[];
  patterns: SikuAdminPatternsResponse;
}

export function SikuAutolearningTab() {
  const canWrite = useHasPermission('siku.write');
  const [retiring, setRetiring] = useState<SikuAdminPattern | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const { state, reload } = useSikuFetch<LearningData>(async () => {
    const [feedback, patterns] = await Promise.all([
      fetchSikuAdminFeedback(8),
      fetchSikuAdminPatterns(),
    ]);
    return { feedback, patterns };
  }, []);

  if (state.status !== 'ready')
    return <SikuStateBlock state={state} onRetry={() => void reload()} />;

  const { feedback, patterns } = state.data;

  // Agrupa feedback por semana → surface → kind.
  const weeks = [...new Set(feedback.map((r) => r.week))].sort().reverse();

  async function handleRetire(reason?: string) {
    if (!retiring) return;
    setActionError(null);
    try {
      await retireSikuAdminPattern(retiring.pattern_key, reason ?? '');
      await emitAudit({
        action: 'admin.siku.pattern_retire',
        entity: { type: 'siku_pattern', id: retiring.pattern_key },
        severity: 'WARN',
        reason: `Patrón retirado del cache · ${reason ?? ''}`,
      });
      void reload();
    } catch (err) {
      setActionError(err instanceof Error ? err.message : String(err));
      throw err;
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {actionError && (
        <div role="alert" className="text-[12px] text-[color:var(--color-primary-deep)]">
          {actionError}
        </div>
      )}

      {/* Feedback semanal */}
      <SikuCard
        title="Feedback semanal por superficie"
        subtitle="eventos F1 (accepted / rejected / regenerated / rating) · últimas 8 semanas"
        componentId="CMP-R025.C09-SIKU-FeedbackWeekly"
      >
        {feedback.length === 0 ? (
          <p className="py-4 text-center text-[12px] text-[color:var(--color-text-muted)]">
            Sin feedback registrado todavía.
          </p>
        ) : (
          <div className="flex flex-col gap-3">
            {weeks.map((week) => {
              const rows = feedback.filter((r) => r.week === week);
              const surfaces = [...new Set(rows.map((r) => r.surface))];
              return (
                <div key={week}>
                  <div className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[color:var(--color-text-muted)]">
                    Semana del {fmtDate(week)}
                  </div>
                  <div className="mt-1.5 flex flex-col gap-1">
                    {surfaces.map((surf) => {
                      const surfRows = rows.filter((r) => r.surface === surf);
                      const accepted = surfRows
                        .filter((r) => r.kind === 'accepted' || r.kind === 'accepted_with_edits')
                        .reduce((acc, r) => acc + r.count, 0);
                      const total = surfRows.reduce((acc, r) => acc + r.count, 0);
                      return (
                        <div
                          key={surf}
                          className="grid grid-cols-[210px_1fr_90px] items-center gap-2 text-[11.5px]"
                        >
                          <span>{surfaceLabel(surf)}</span>
                          <span className="flex flex-wrap gap-1">
                            {surfRows.map((r) => (
                              <SikuBadge
                                key={r.kind}
                                tone={
                                  r.kind === 'accepted' || r.kind === 'accepted_with_edits'
                                    ? 'success'
                                    : r.kind === 'rejected'
                                      ? 'danger'
                                      : 'neutral'
                                }
                              >
                                {SIKU_FEEDBACK_LABELS[r.kind] ?? r.kind}: {r.count}
                              </SikuBadge>
                            ))}
                          </span>
                          <span className="text-right font-mono text-[10.5px] tabular-nums text-[color:var(--color-text-muted)]">
                            {total > 0 ? `${Math.round((accepted / total) * 100)}% acept.` : '—'}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </SikuCard>

      <div className="grid grid-cols-[1fr_320px] gap-4">
        {/* Patrones */}
        <SikuCard
          title="Pattern cache"
          subtitle="patrones servidos sin LLM · retirar un patrón fuerza volver al modelo"
          componentId="CMP-R025.C09-SIKU-Patterns"
        >
          {patterns.patterns.length === 0 ? (
            <p className="py-4 text-center text-[12px] text-[color:var(--color-text-muted)]">
              El cache no tiene patrones todavía (promoción: ≥
              {String(patterns.config.min_distinct_users ?? 5)} usuarios distintos).
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {patterns.patterns.map((p) => (
                <li
                  key={p.pattern_key}
                  className={cn(
                    'rounded-md border px-3 py-2',
                    p.status === 'active'
                      ? 'border-[color:var(--color-accent)]'
                      : 'border-[color:var(--color-border-soft)]',
                    p.status === 'retired' && 'opacity-60',
                  )}
                >
                  <div className="flex items-center gap-2">
                    <SikuBadge
                      tone={
                        p.status === 'active'
                          ? 'success'
                          : p.status === 'candidate'
                            ? 'warning'
                            : 'neutral'
                      }
                    >
                      {p.status}
                    </SikuBadge>
                    <code className="break-all font-mono text-[10.5px] font-semibold">
                      {p.pattern_key}
                    </code>
                    {canWrite && p.status !== 'retired' && (
                      <button
                        type="button"
                        onClick={() => setRetiring(p)}
                        className="ml-auto shrink-0 rounded-md border border-[color:var(--color-border)] px-2 py-1 text-[10.5px] font-semibold text-[color:var(--color-text-muted)] transition-colors hover:border-[color:var(--color-primary-deep)] hover:text-[color:var(--color-primary-deep)]"
                        data-component-id="CMP-R025.C09-SIKU-RetirePatternBtn"
                      >
                        Retirar
                      </button>
                    )}
                  </div>
                  {p.notation_preview && (
                    <p className="mt-1 font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                      {p.notation_preview}
                    </p>
                  )}
                  <div className="mt-1.5 flex flex-wrap gap-x-3 gap-y-0.5 font-mono text-[10px] tabular-nums text-[color:var(--color-text-faint)]">
                    <span>{p.sport}</span>
                    <span>{p.distinct_accepting_users} usuarios</span>
                    <span>{p.hit_count} hits</span>
                    <span>
                      {p.post_serve_accepts}✓ / {p.post_serve_rejects}✗ post-serve
                    </span>
                    {p.promoted_at && <span>promovido {fmtDateTime(p.promoted_at)}</span>}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </SikuCard>

        <div className="flex flex-col gap-4">
          {/* Hit rate semanal */}
          <SikuCard
            title="Hit-rate del cache"
            subtitle="% de generates servidos sin LLM"
            componentId="CMP-R025.C09-SIKU-HitRate"
          >
            {patterns.hit_rate_weekly.length === 0 ? (
              <p className="py-2 text-center text-[12px] text-[color:var(--color-text-muted)]">
                Sin datos.
              </p>
            ) : (
              <ul className="flex flex-col gap-1.5">
                {patterns.hit_rate_weekly.map((w) => (
                  <li
                    key={w.week}
                    className="grid grid-cols-[70px_1fr_50px] items-center gap-2 text-[11.5px]"
                  >
                    <span className="font-mono text-[10px] text-[color:var(--color-text-muted)]">
                      {fmtDate(w.week)}
                    </span>
                    <div className="h-2 overflow-hidden rounded-md bg-[color:var(--color-surface-muted)]">
                      <div
                        className="h-full rounded-md bg-[color:var(--color-accent)]"
                        style={{ width: `${Math.min(100, w.hit_rate * 100)}%` }}
                      />
                    </div>
                    <span className="text-right font-mono text-[10.5px] tabular-nums">
                      {(w.hit_rate * 100).toFixed(0)}%
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </SikuCard>

          {/* Config vigente */}
          <SikuCard
            title="Umbrales vigentes (D4)"
            subtitle="config de promoción/decay · SIKU_PATTERN_* en Railway"
            componentId="CMP-R025.C09-SIKU-PatternConfig"
          >
            <dl className="flex flex-col gap-1">
              {Object.entries(patterns.config).map(([key, value]) => (
                <div key={key} className="flex items-center justify-between text-[11.5px]">
                  <dt className="font-mono text-[10.5px] text-[color:var(--color-text-muted)]">
                    {key}
                  </dt>
                  <dd className="font-mono text-[10.5px] font-semibold tabular-nums">
                    {String(value)}
                  </dd>
                </div>
              ))}
            </dl>
          </SikuCard>
        </div>
      </div>

      <AdminConfirmDestructiveModal
        open={retiring !== null}
        onOpenChange={(open) => {
          if (!open) setRetiring(null);
        }}
        title="Retirar patrón del cache"
        description={`El patrón «${retiring?.pattern_key ?? ''}» dejará de servirse sin LLM: las próximas peticiones equivalentes volverán al modelo (coste real). Queda registrado en audit_log.`}
        confirmWord="RETIRAR"
        confirmLabel="Retirar patrón"
        tone="warning"
        requireReason
        onConfirm={handleRetire}
      />
    </div>
  );
}

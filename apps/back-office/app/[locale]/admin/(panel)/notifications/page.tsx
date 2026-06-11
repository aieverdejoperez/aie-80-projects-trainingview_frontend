'use client';

import {
  type NotificationChannel,
  type NotificationsAdmin,
  fetchNotificationsAdmin,
  patchNotificationTemplate,
  postBroadcastSend,
} from '@/features/admin/api/contracts/comm-billing.contract';
import { emitAudit } from '@/lib/admin/audit-client';
import { ADMIN_ROUTES } from '@/lib/admin/routes';
import { useRequirePermission } from '@/lib/admin/use-require-permission';
import { cn } from '@shared/utils/cn';
import { useCallback, useEffect, useMemo, useState } from 'react';

// PAGE-R025.C12-notifications — Catálogo events + templates editables + broadcast con doble aprobación.

const CHANNEL_LABEL: Record<NotificationChannel, string> = {
  push: 'Push',
  email: 'Email',
  in_app: 'In-app',
  sms: 'SMS',
};

const CHANNEL_ICON: Record<NotificationChannel, string> = {
  push: '📱',
  email: '✉️',
  in_app: '🔔',
  sms: '💬',
};

export default function AdminNotificationsPage() {
  useRequirePermission('notifications.read');
  const [data, setData] = useState<NotificationsAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<'events' | 'broadcasts'>('events');
  const [selectedEventCode, setSelectedEventCode] = useState<string | null>(null);
  const [selectedTemplateIdx, setSelectedTemplateIdx] = useState(0);
  const [editing, setEditing] = useState<{
    subject: string;
    body: string;
  } | null>(null);

  const reload = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetchNotificationsAdmin();
      setData(res);
      if (!selectedEventCode && res.eventTypes.length > 0) {
        setSelectedEventCode(res.eventTypes[0]?.eventCode ?? null);
      }
    } finally {
      setLoading(false);
    }
  }, [selectedEventCode]);

  useEffect(() => {
    void reload();
  }, [reload]);

  const selectedEvent = useMemo(
    () => data?.eventTypes.find((e) => e.eventCode === selectedEventCode) ?? null,
    [data, selectedEventCode],
  );
  const selectedTemplate = selectedEvent?.templates[selectedTemplateIdx] ?? null;

  async function handleSaveTemplate() {
    if (!selectedEvent || !selectedTemplate || !editing) return;
    await patchNotificationTemplate(selectedEvent.eventCode, {
      channel: selectedTemplate.channel,
      locale: selectedTemplate.locale,
      subject: editing.subject || null,
      templateBody: editing.body,
    });
    await emitAudit({
      action: 'admin.notifications.template_update',
      entity: { type: 'notification_event', id: selectedEvent.eventCode },
      severity: 'INFO',
      reason: `Template ${selectedTemplate.channel}/${selectedTemplate.locale} actualizado`,
    });
    setEditing(null);
    void reload();
  }

  async function handleSendBroadcast(id: string) {
    await postBroadcastSend(id, 'Broadcast aprobado y disparado desde admin panel');
    await emitAudit({
      action: 'admin.notifications.broadcast_send',
      entity: { type: 'broadcast', id },
      severity: 'WARN',
      reason: `Broadcast ${id} enviado a destinatarios target`,
    });
    void reload();
  }

  if (loading || !data) {
    return (
      <>
        <div className="flex h-32 items-center justify-center font-mono text-[11px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
          Cargando…
        </div>
      </>
    );
  }

  return (
    <>
      <div className="flex flex-col gap-4">
        <div className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-start lg:justify-between">
            <div>
              <h2 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                Acceso al editor real
              </h2>
              <p className="mt-1 text-[12px] text-[color:var(--color-text-muted)]">
                Esta vista mantiene el mock histórico. El editor real de emailValidation vive aparte
                y usa el backend de plantillas.
              </p>
            </div>
            <a
              href={ADMIN_ROUTES.notificationsEmailValidation()}
              className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
              style={{ color: 'rgb(255 255 255)' }}
            >
              Abrir email validation
            </a>
          </div>
        </div>

        {/* Métricas 24h */}
        <div className="grid grid-cols-4 gap-3" data-component-id="CMP-R025.C12-Metrics">
          <Metric label="Enviadas 24h" value={data.metrics24h.sent.toLocaleString('es-ES')} />
          <Metric label="Delivered" value={data.metrics24h.delivered.toLocaleString('es-ES')} />
          <Metric
            label="Open rate"
            value={`${((data.metrics24h.opened / data.metrics24h.delivered) * 100).toFixed(1)}%`}
          />
          <Metric
            label="Failed"
            value={data.metrics24h.failed.toLocaleString('es-ES')}
            tone={data.metrics24h.failed > 5000 ? 'danger' : 'neutral'}
          />
        </div>

        {/* Tabs */}
        <div
          className="flex items-center gap-1 rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1"
          data-component-id="CMP-R025.C12-Tabs"
          role="tablist"
        >
          {(['events', 'broadcasts'] as const).map((t) => (
            <button
              key={t}
              type="button"
              role="tab"
              aria-selected={tab === t}
              onClick={() => setTab(t)}
              className={cn(
                'rounded px-3 py-1.5 font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] transition-colors',
                tab === t
                  ? 'bg-[color:var(--color-primary)]'
                  : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
              )}
              style={tab === t ? { color: 'rgb(255 255 255)' } : undefined}
              data-component-id={`CMP-R025.C12-Tab-${t}`}
            >
              {t === 'events'
                ? `Catálogo events (${data.eventTypes.length})`
                : `Broadcasts (${data.broadcasts.length})`}
            </button>
          ))}
        </div>

        {tab === 'events' && (
          <div className="grid grid-cols-[300px_1fr] gap-4">
            {/* Lista eventos */}
            <ul
              className="flex flex-col gap-1 overflow-hidden rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-1 shadow-[var(--shadow-sm)]"
              data-component-id="CMP-R025.C12-EventList"
            >
              {data.eventTypes.map((e) => (
                <li key={e.eventCode}>
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedEventCode(e.eventCode);
                      setSelectedTemplateIdx(0);
                      setEditing(null);
                    }}
                    className={cn(
                      'flex w-full flex-col gap-1 rounded-md px-2.5 py-2 text-left transition-colors',
                      selectedEventCode === e.eventCode
                        ? 'bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)]'
                        : 'hover:bg-[color:var(--color-surface-muted)]',
                    )}
                    data-component-id={`CMP-R025.C12-EventItem-${e.eventCode}`}
                  >
                    <div className="flex items-center gap-1.5">
                      <code className="font-mono text-[11.5px] font-semibold text-[color:var(--color-text-strong)]">
                        {e.eventCode}
                      </code>
                      {e.abTestActive && (
                        <span
                          className="rounded-sm bg-[color:var(--color-primary)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                          style={{ color: 'rgb(255 255 255)' }}
                        >
                          A/B
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-[color:var(--color-text-muted)]">
                      {e.description}
                    </p>
                    <div className="flex items-center gap-2 font-mono text-[9.5px] uppercase tracking-[0.08em] text-[color:var(--color-text-faint)]">
                      <span>{e.channels.map((c) => CHANNEL_ICON[c]).join(' ')}</span>
                      <span>·</span>
                      <span>{e.sentCount24h.toLocaleString('es-ES')} sent</span>
                      <span>·</span>
                      <span>{(e.openRate * 100).toFixed(0)}% open</span>
                    </div>
                  </button>
                </li>
              ))}
            </ul>

            {/* Detalle event + templates */}
            <div
              className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
              data-component-id="CMP-R025.C12-EventDetail"
            >
              {selectedEvent && (
                <>
                  <div>
                    <h3 className="font-[family-name:var(--font-display)] text-[15px] font-semibold tracking-[-0.015em] text-[color:var(--color-text-strong)]">
                      {selectedEvent.eventCode}
                    </h3>
                    <p className="text-[12px] text-[color:var(--color-text-muted)]">
                      {selectedEvent.description}
                    </p>
                  </div>

                  <div className="rounded-md border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface-muted)] p-2.5">
                    <span className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]">
                      Variables disponibles
                    </span>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {selectedEvent.vars.map((v) => (
                        <code
                          key={v}
                          className="rounded bg-[color:var(--color-surface)] px-1.5 py-0.5 font-mono text-[10px] text-[color:var(--color-text)]"
                        >
                          {`{{${v}}}`}
                        </code>
                      ))}
                    </div>
                  </div>

                  {/* Selector template (channel × locale) */}
                  <div
                    className="flex flex-wrap gap-1.5"
                    data-component-id="CMP-R025.C12-TemplateTabs"
                  >
                    {selectedEvent.templates.map((t, i) => (
                      <button
                        key={`${t.channel}-${t.locale}-${i}`}
                        type="button"
                        onClick={() => {
                          setSelectedTemplateIdx(i);
                          setEditing(null);
                        }}
                        className={cn(
                          'rounded-md border px-2.5 py-1 font-mono text-[10.5px] font-semibold uppercase tracking-[0.06em] transition-colors',
                          selectedTemplateIdx === i
                            ? 'border-[color:var(--color-primary)] bg-[color-mix(in_srgb,var(--color-primary)_8%,transparent)] text-[color:var(--color-primary-deep)]'
                            : 'border-[color:var(--color-border)] text-[color:var(--color-text-muted)] hover:border-[color:var(--color-text-muted)]',
                        )}
                        data-component-id={`CMP-R025.C12-TemplateTab-${t.channel}-${t.locale}`}
                      >
                        {CHANNEL_LABEL[t.channel]} · {t.locale}
                        {t.abVariantId && (
                          <span className="ml-1 text-[color:var(--color-text-faint)]">
                            ({t.abVariantId})
                          </span>
                        )}
                      </button>
                    ))}
                  </div>

                  {/* Editor template */}
                  {selectedTemplate && (
                    <div
                      className="flex flex-col gap-2"
                      data-component-id="CMP-R025.C12-TemplateEditor"
                    >
                      {selectedTemplate.subject !== null && (
                        <div className="flex flex-col gap-1">
                          <label
                            htmlFor="notifications-template-subject"
                            className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                          >
                            Subject
                          </label>
                          <input
                            id="notifications-template-subject"
                            type="text"
                            value={editing?.subject ?? selectedTemplate.subject ?? ''}
                            onChange={(e) =>
                              setEditing({
                                subject: e.target.value,
                                body: editing?.body ?? selectedTemplate.body,
                              })
                            }
                            className="rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-1.5 text-[12.5px] outline-none focus-visible:border-[color:var(--color-primary)]"
                            data-component-id="CMP-R025.C12-SubjectInput"
                          />
                        </div>
                      )}
                      <div className="flex flex-col gap-1">
                        <label
                          htmlFor="notifications-template-body"
                          className="font-mono text-[9.5px] uppercase tracking-[0.12em] text-[color:var(--color-text-faint)]"
                        >
                          Body
                        </label>
                        <textarea
                          id="notifications-template-body"
                          value={editing?.body ?? selectedTemplate.body}
                          onChange={(e) =>
                            setEditing({
                              subject: editing?.subject ?? selectedTemplate.subject ?? '',
                              body: e.target.value,
                            })
                          }
                          className="min-h-[140px] resize-y rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 font-mono text-[11.5px] leading-relaxed outline-none focus-visible:border-[color:var(--color-primary)]"
                          data-component-id="CMP-R025.C12-BodyTextarea"
                        />
                      </div>
                      {editing && (
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setEditing(null)}
                            className="rounded-md border border-[color:var(--color-border)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-surface-muted)]"
                            data-component-id="CMP-R025.C12-CancelEditBtn"
                          >
                            Cancelar
                          </button>
                          <button
                            type="button"
                            onClick={() => void handleSaveTemplate()}
                            className="rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)]"
                            style={{ color: 'rgb(255 255 255)' }}
                            data-component-id="CMP-R025.C12-SaveTemplateBtn"
                          >
                            Guardar template
                          </button>
                        </div>
                      )}
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        )}

        {tab === 'broadcasts' && (
          <ul className="flex flex-col gap-2" data-component-id="CMP-R025.C12-BroadcastList">
            {data.broadcasts.map((b) => {
              const requiresMakerChecker = b.estimatedRecipients > 100_000;
              const approvedCount = b.approvals.filter((a) => a.decision === 'approve').length;
              const canSend =
                b.status === 'pending_approval' && (!requiresMakerChecker || approvedCount >= 1);
              return (
                <li
                  key={b.id}
                  className="rounded-xl border border-[color:var(--color-border-soft)] bg-[color:var(--color-surface)] p-4 shadow-[var(--shadow-sm)]"
                  data-component-id={`CMP-R025.C12-Broadcast-${b.id}`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <h4 className="font-[family-name:var(--font-display)] text-[14px] font-semibold tracking-[-0.01em] text-[color:var(--color-text-strong)]">
                          {b.title}
                        </h4>
                        <span
                          className={cn(
                            'rounded-sm px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]',
                            b.status === 'sent'
                              ? 'bg-[color:var(--color-accent)]'
                              : b.status === 'pending_approval'
                                ? 'bg-[color:var(--color-primary)]'
                                : 'bg-[color:var(--color-text-muted)]',
                          )}
                          style={{ color: 'rgb(255 255 255)' }}
                        >
                          {b.status}
                        </span>
                        {requiresMakerChecker && (
                          <span
                            className="rounded-sm bg-[color:var(--color-primary-deep)] px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase tracking-[0.06em]"
                            style={{ color: 'rgb(255 255 255)' }}
                          >
                            4-EYES
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[12px] text-[color:var(--color-text)]">{b.body}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[10px] uppercase tracking-[0.08em] text-[color:var(--color-text-muted)]">
                        <span>
                          {CHANNEL_ICON[b.channel]} {CHANNEL_LABEL[b.channel]}
                        </span>
                        <span>📤 {b.estimatedRecipients.toLocaleString('es-ES')} target</span>
                        <span>👤 {b.createdBy.split('@')[0]}</span>
                        <span>
                          ✓ {approvedCount}/{requiresMakerChecker ? 2 : 1} approvals
                        </span>
                      </div>
                      <code className="mt-1 inline-block font-mono text-[9.5px] uppercase tracking-[0.06em] text-[color:var(--color-text-faint)]">
                        segment: {b.segment}
                      </code>
                    </div>
                    {b.status === 'pending_approval' && (
                      <button
                        type="button"
                        disabled={!canSend}
                        onClick={() => void handleSendBroadcast(b.id)}
                        className="shrink-0 rounded-md bg-[color:var(--color-primary)] px-3 py-1.5 text-[11.5px] font-semibold transition-colors hover:bg-[color:var(--color-primary-deep)] disabled:cursor-not-allowed disabled:opacity-40"
                        style={{ color: 'rgb(255 255 255)' }}
                        data-component-id={`CMP-R025.C12-SendBtn-${b.id}`}
                      >
                        {requiresMakerChecker && approvedCount < 1 ? 'Falta approval' : 'Enviar'}
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </>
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

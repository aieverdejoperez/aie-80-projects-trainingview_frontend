'use client';

import { ActivityIcon } from '@/components/ui/sport-icon';
import { cn } from '@/lib/utils/cn';
import { Button } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { Calendar, CheckCircle2, Dumbbell, X } from 'lucide-react';
import { useState } from 'react';
import { useCompleteSession, useSessionDetail } from '../api/use-session-detail';

type SessionModalTab = 'summary' | 'zones' | 'evolution' | 'metrics';

interface SessionDetailModalProps {
  open: boolean;
  onClose: () => void;
  sessionId: string | null;
}

export function SessionDetailModal({ open, onClose, sessionId }: SessionDetailModalProps) {
  const [activeTab, setActiveTab] = useState<SessionModalTab>('summary');
  const { data: session } = useSessionDetail(sessionId);
  const completeMutation = useCompleteSession();

  if (!open) return null;

  const handleComplete = () => {
    if (sessionId) {
      completeMutation.mutate(sessionId);
    }
  };

  const isCompleted = session?.status === 'completed';

  const sportColorVar = session?.sport
    ? `var(--color-sport-${session.sport})`
    : 'var(--color-sport-strength)';
  const sportSoftVar = session?.sport
    ? `var(--color-sport-${session.sport}-soft)`
    : 'var(--color-sport-strength-soft)';

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(700px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          {/* Header (Exact 1:1 HTML & Styling) */}
          <div className="flex items-center justify-between border-b border-[color:var(--color-border)] px-6 py-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg"
                style={{
                  background: sportSoftVar,
                  color: sportColorVar,
                }}
              >
                <ActivityIcon
                  icon={Dumbbell}
                  customSportIcon={session?.sport || 'strength'}
                  size={20}
                  strokeWidth={2.5}
                />
              </div>
              <div className="flex flex-col">
                <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {session?.title || 'Fuerza · core'}
                </Dialog.Title>
                <div className="flex items-center gap-2 text-sm text-[color:var(--color-text-muted)]">
                  <span
                    className="font-semibold uppercase tracking-wider text-2xs"
                    style={{ color: sportColorVar }}
                  >
                    {session?.category || 'Fuerza'}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Calendar size={14} />
                    {session?.dateFormatted || 'Hoy, 18:00'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                eventId="planning.calendar.session_detail.complete"
                variant="ghost"
                size="md"
                onClick={handleComplete}
                disabled={completeMutation.isPending || isCompleted}
                className={cn(
                  'relative select-none justify-center whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] motion-reduce:active:scale-100 bg-transparent flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 text-sm font-medium text-[color:var(--color-text-strong)] transition hover:bg-[color:var(--color-surface-muted)]',
                  isCompleted && 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700',
                )}
              >
                <CheckCircle2 size={16} className={isCompleted ? 'text-white' : 'text-[color:var(--color-text-muted)]'} />
                {isCompleted ? 'Completada' : 'Completar'}
              </Button>

              <Button
                eventId="planning.calendar.session_detail.close"
                variant="ghost"
                size="md"
                onClick={onClose}
                className="relative select-none gap-2 whitespace-nowrap font-[family-name:var(--font-body)] font-semibold duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] motion-reduce:active:scale-100 bg-transparent text-sm flex h-8 w-8 items-center justify-center rounded-md p-0 text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)]"
              >
                <X size={18} />
              </Button>
            </div>
          </div>

          {/* Body (Exact 1:1 HTML & Styling) */}
          <div className="flex flex-1 overflow-auto bg-[color:var(--color-surface-muted)]/30 p-6">
            <div className="grid w-full grid-cols-[2fr_1fr] gap-6">
              {/* Left Column */}
              <div className="flex flex-col gap-6">
                {/* Tabs (Resumen | Zonas | Evolutivo | Métricas) */}
                <div className="flex gap-6 border-b border-[color:var(--color-border)]">
                  {[
                    { id: 'summary', label: 'Resumen' },
                    { id: 'zones', label: 'Zonas' },
                    { id: 'evolution', label: 'Evolutivo' },
                    { id: 'metrics', label: 'Métricas' },
                  ].map((tab) => {
                    const active = activeTab === tab.id;
                    return (
                      <Button
                        key={tab.id}
                        eventId="planning.calendar.session_detail.change_tab"
                        variant="ghost"
                        size="md"
                        onClick={() => setActiveTab(tab.id as SessionModalTab)}
                        className={cn(
                          'relative inline-flex select-none items-center justify-center gap-2 whitespace-nowrap font-[family-name:var(--font-body)] duration-150 ease-[cubic-bezier(0.22,1,0.36,1)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--color-primary)] disabled:cursor-not-allowed disabled:opacity-60 active:scale-[0.98] motion-reduce:active:scale-100 h-auto rounded-none bg-transparent px-0 pb-3 text-sm font-medium transition-colors hover:bg-transparent',
                          active
                            ? 'border-b-2 border-[color:var(--color-primary)] text-[color:var(--color-text-strong)]'
                            : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                        )}
                      >
                        {tab.label}
                      </Button>
                    );
                  })}
                </div>

                {/* Tab: Resumen */}
                {activeTab === 'summary' && (
                  <>
                    <div className="flex flex-col gap-4">
                      <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                        Descripción
                      </h3>
                      <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 text-sm text-[color:var(--color-text)]">
                        {session?.description ||
                          'Circuito de core: 4 vueltas de 45s trabajo x 15s descanso. Planchas, russian twists, dead bugs.'}
                      </div>
                    </div>

                    <div className="flex flex-col gap-4">
                      <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                        Tiempo en zonas
                      </h3>
                      <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
                        {(
                          session?.zones || [
                            { zone: 'Z1', label: 'Z1', minutes: 10, percentage: 11.1111, colorToken: 'oklch(0.85 0.05 180)' },
                            { zone: 'Z2', label: 'Z2', minutes: 50, percentage: 55.5556, colorToken: 'oklch(0.7 0.1 200)' },
                            { zone: 'Z3', label: 'Z3', minutes: 30, percentage: 33.3333, colorToken: 'oklch(0.65 0.15 150)' },
                            { zone: 'Z4', label: 'Z4', minutes: 0, percentage: 0, colorToken: 'oklch(0.65 0.2 60)' },
                            { zone: 'Z5', label: 'Z5', minutes: 0, percentage: 0, colorToken: 'oklch(0.55 0.2 25)' },
                          ]
                        ).map((zone) => (
                          <div key={zone.zone} className="flex items-center gap-3">
                            <span className="w-6 text-sm font-medium text-[color:var(--color-text-muted)]">
                              {zone.label}
                            </span>
                            <div className="h-2 flex-1 rounded-full bg-[color:var(--color-surface-muted)] overflow-hidden">
                              <div
                                className="h-full rounded-full transition-all"
                                style={{
                                  width: `${zone.percentage}%`,
                                  backgroundColor: zone.colorToken,
                                }}
                              />
                            </div>
                            <span className="w-12 text-right text-sm font-medium text-[color:var(--color-text-strong)]">
                              {zone.minutes}m
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </>
                )}

                {/* Tab: Zonas */}
                {activeTab === 'zones' && (
                  <div className="flex flex-col gap-4">
                    <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                      Desglose por zonas
                    </h3>
                    <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
                      {(session?.zones || []).map((zone) => (
                        <div
                          key={zone.zone}
                          className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3 last:pb-0"
                        >
                          <span className="text-sm font-medium text-[color:var(--color-text-strong)]">
                            {zone.label}
                          </span>
                          <span className="text-sm font-semibold text-[color:var(--color-text-muted)]">
                            {zone.minutes}m ({Math.round(zone.percentage)}%)
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {/* Tab: Evolutivo */}
                {activeTab === 'evolution' && (
                  <div className="flex flex-col gap-4">
                    <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                      Evolutivo de carga
                    </h3>
                    <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 text-sm text-[color:var(--color-text-muted)]">
                      Gráfica de evolución de carga disponible con datos de entrenamientos continuos.
                    </div>
                  </div>
                )}

                {/* Tab: Métricas */}
                {activeTab === 'metrics' && (
                  <div className="flex flex-col gap-4">
                    <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                      Métricas registradas
                    </h3>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4">
                        <span className="text-xs text-[color:var(--color-text-muted)] uppercase">
                          Potencia Media
                        </span>
                        <p className="text-lg font-bold text-[color:var(--color-text-strong)]">
                          {session?.metrics.avgPowerWatts || 185} W
                        </p>
                      </div>
                      <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4">
                        <span className="text-xs text-[color:var(--color-text-muted)] uppercase">
                          FC Media
                        </span>
                        <p className="text-lg font-bold text-[color:var(--color-text-strong)]">
                          {session?.metrics.avgHrBpm || 138} ppm
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {/* Right Column (Exact 1:1 HTML & Styling) */}
              <div className="flex flex-col gap-4">
                <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
                  <div className="flex flex-col gap-5">
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-[color:var(--color-text-muted)] uppercase tracking-wider">
                        Duración
                      </span>
                      <span className="text-2xl font-bold text-[color:var(--color-text-strong)] font-[family-name:var(--font-display)]">
                        {session?.durationFormatted || '1h 30m'}
                      </span>
                    </div>
                    <div className="h-px w-full bg-[color:var(--color-border-soft)]" />
                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-[color:var(--color-text-muted)] uppercase tracking-wider">
                        Intensidad
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((level) => (
                            <div
                              key={level}
                              className={cn(
                                'h-1.5 w-4 rounded-full',
                                level <= (session?.intensityLevel || 3)
                                  ? 'bg-[color:var(--color-sport-strength)]'
                                  : 'bg-[color:var(--color-border)]',
                              )}
                            />
                          ))}
                        </div>
                        <span className="text-sm font-medium text-[color:var(--color-text-strong)]">
                          {session?.intensityLabel || 'Moderado'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

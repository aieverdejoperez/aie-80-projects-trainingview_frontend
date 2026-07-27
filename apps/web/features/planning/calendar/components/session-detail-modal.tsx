'use client';

import { cn } from '@/lib/utils/cn';
import { Button, SportGlyph } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { Calendar, CheckCircle2, X } from 'lucide-react';
import { useState } from 'react';
import { useCompleteSession, useSessionDetail } from '../api/use-session-detail';
import type { CalendarSportGlyph } from './calendar-view-props';

type SessionModalTab = 'summary' | 'zones' | 'evolution' | 'metrics';

interface SessionDetailModalProps {
  open: boolean;
  onClose: () => void;
  sessionId: string | null;
}

export function SessionDetailModal({ open, onClose, sessionId }: SessionDetailModalProps) {
  const [activeTab, setActiveTab] = useState<SessionModalTab>('summary');
  const { data: session, isLoading } = useSessionDetail(sessionId);
  const completeMutation = useCompleteSession();

  if (!open) return null;

  const handleComplete = () => {
    if (sessionId) {
      completeMutation.mutate(sessionId);
    }
  };

  const isCompleted = session?.status === 'completed';

  const sportName = (session?.sport || 'strength') as CalendarSportGlyph;
  const sportColorVar = `var(--color-sport-${sportName})`;
  const sportSoftVar = `var(--color-sport-${sportName}-soft)`;

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(700px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          {/* Header (Figma 18667-21280 1:1) */}
          <div className="flex items-center justify-between border-b border-[color:var(--color-border)] px-6 py-4">
            <div className="flex items-center gap-3">
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg shadow-2xs"
                style={{
                  background: sportSoftVar,
                  color: sportColorVar,
                }}
              >
                <SportGlyph name={sportName} size={20} />
              </div>
              <div className="flex flex-col">
                <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {session?.title || 'Detalle de Sesión'}
                </Dialog.Title>
                <div className="flex items-center gap-2 text-sm text-[color:var(--color-text-muted)]">
                  <span
                    className="font-semibold uppercase tracking-wider text-2xs"
                    style={{ color: sportColorVar }}
                  >
                    {session?.category || 'Deporte'}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1 font-medium text-xs">
                    <Calendar size={14} className="text-[color:var(--color-text-faint)]" />
                    {session?.dateFormatted || 'Hoy'}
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

          {/* Body */}
          <div className="flex flex-1 overflow-auto bg-[color:var(--color-surface-muted)]/30 p-6">
            {isLoading || !session ? (
              <div className="flex w-full items-center justify-center py-16 text-xs font-semibold text-[color:var(--color-text-muted)]">
                Cargando datos de la sesión...
              </div>
            ) : (
              <div className="grid w-full grid-cols-[2fr_1fr] gap-6">
                {/* Left Column */}
                <div className="flex flex-col gap-6">
                  {/* Tabs */}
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
                          {session.description || 'Sin descripción detallada para esta sesión.'}
                        </div>
                      </div>

                      <div className="flex flex-col gap-4">
                        <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                          Tiempo en zonas
                        </h3>
                        <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
                          {session.zones.map((zone) => (
                            <div key={zone.zone} className="flex items-center gap-3">
                              <span className="w-6 text-sm font-medium text-[color:var(--color-text-muted)]">
                                {zone.label}
                              </span>
                              <div className="h-2 flex-1 rounded-full bg-[color:var(--color-surface-muted)] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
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
                        Desglose de Zonas
                      </h3>
                      <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
                        {session.zones.map((zone) => (
                          <div
                            key={zone.zone}
                            className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3 last:pb-0"
                          >
                            <div className="flex items-center gap-2">
                              <span
                                className="size-3 rounded-full"
                                style={{ backgroundColor: zone.colorToken }}
                              />
                              <span className="text-sm font-bold text-[color:var(--color-text-strong)]">
                                {zone.label}
                              </span>
                            </div>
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
                        Evolutivo de Carga
                      </h3>
                      <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 text-sm text-[color:var(--color-text-muted)]">
                        Gráfica evolutiva acumulada.
                      </div>
                    </div>
                  )}

                  {/* Tab: Métricas */}
                  {activeTab === 'metrics' && (
                    <div className="flex flex-col gap-4">
                      <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                        Métricas Registradas
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4">
                          <span className="text-xs text-[color:var(--color-text-muted)] uppercase font-semibold">Potencia Media</span>
                          <p className="text-lg font-bold text-[color:var(--color-text-strong)] mt-1">{session.metrics.avgPowerWatts || 0} W</p>
                        </div>
                        <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4">
                          <span className="text-xs text-[color:var(--color-text-muted)] uppercase font-semibold">FC Media</span>
                          <p className="text-lg font-bold text-[color:var(--color-text-strong)] mt-1">{session.metrics.avgHrBpm || 0} ppm</p>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Right Column */}
                <div className="flex flex-col gap-4">
                  <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
                    <div className="flex flex-col gap-5">
                      <div className="flex flex-col gap-1">
                        <span className="text-xs font-medium text-[color:var(--color-text-muted)] uppercase tracking-wider">
                          Duración
                        </span>
                        <span className="text-2xl font-bold text-[color:var(--color-text-strong)] font-[family-name:var(--font-display)]">
                          {session.durationFormatted}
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
                                  'h-1.5 w-4 rounded-full transition-colors',
                                  level <= session.intensityLevel
                                    ? `bg-[color:var(--color-sport-${sportName})]`
                                    : 'bg-[color:var(--color-border)]',
                                )}
                              />
                            ))}
                          </div>
                          <span className="text-sm font-medium text-[color:var(--color-text-strong)]">
                            {session.intensityLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

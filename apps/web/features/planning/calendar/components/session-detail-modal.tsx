'use client';

import { cn } from '@/lib/utils/cn';
import { Button, Card, Icon, SportGlyph, Text } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { CheckCircle2, X } from 'lucide-react';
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
  const { data: session, isLoading } = useSessionDetail(sessionId);
  const completeMutation = useCompleteSession();

  if (!open) return null;

  const handleComplete = () => {
    if (sessionId) {
      completeMutation.mutate(sessionId);
    }
  };

  const isCompleted = session?.status === 'completed';

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(760px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          {/* Header (Figma 18667-21280) */}
          <div className="flex items-center justify-between border-b border-[color:var(--color-border)] px-6 py-4 bg-[color:var(--color-surface)]">
            <div className="flex items-center gap-3">
              <div
                className="flex size-10 items-center justify-center rounded-lg shadow-2xs"
                style={{
                  backgroundColor: session?.sport
                    ? `var(--color-sport-${session.sport}-soft)`
                    : 'var(--color-surface-muted)',
                  color: session?.sport ? `var(--color-sport-${session.sport})` : 'inherit',
                }}
              >
                {session?.sport && <SportGlyph name={session.sport} size={20} />}
              </div>
              <div className="flex flex-col">
                <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {session?.title || 'Cargando sesión...'}
                </Dialog.Title>
                <div className="flex items-center gap-2 text-sm text-[color:var(--color-text-muted)]">
                  <span
                    className="font-extrabold uppercase tracking-wider text-2xs"
                    style={{
                      color: session?.sport ? `var(--color-sport-${session.sport})` : undefined,
                    }}
                  >
                    {session?.category || 'Deporte'}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1 font-medium text-xs">
                    <Icon name="calendar" size={14} className="text-[color:var(--color-text-faint)]" />
                    {session?.dateFormatted || 'Hoy'}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <Button
                eventId="planning.calendar.session_detail.complete"
                variant={isCompleted ? 'primary' : 'ghost'}
                onClick={handleComplete}
                disabled={completeMutation.isPending || isCompleted}
                className={cn(
                  'flex h-8 items-center gap-1.5 rounded-md border px-3 text-sm font-semibold transition',
                  isCompleted
                    ? 'border-emerald-600 bg-emerald-600 text-white hover:bg-emerald-700'
                    : 'border-[color:var(--color-border)] text-[color:var(--color-text-strong)] hover:bg-[color:var(--color-surface-muted)]',
                )}
              >
                <CheckCircle2 size={16} className={isCompleted ? 'text-white' : 'text-[color:var(--color-text-muted)]'} />
                {isCompleted ? 'Completada' : 'Completar'}
              </Button>

              <Button
                eventId="planning.calendar.session_detail.close"
                variant="ghost"
                onClick={onClose}
                className="flex size-8 items-center justify-center rounded-md p-0 text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)]"
              >
                <X size={18} />
              </Button>
            </div>
          </div>

          {/* Body */}
          <div className="flex flex-1 overflow-auto bg-[color:var(--color-surface-muted)]/30 p-6">
            {isLoading || !session ? (
              <div className="flex w-full items-center justify-center py-16 text-xs font-semibold text-[color:var(--color-text-muted)]">
                Cargando detalle de la sesión...
              </div>
            ) : (
              <div className="grid w-full grid-cols-1 lg:grid-cols-[1fr_240px] gap-6">
                {/* Columna Izquierda: Tabs + Contenido */}
                <div className="flex flex-col gap-6">
                  {/* Pestañas (Figma: Resumen | Zonas | Evolutivo | Métricas) */}
                  <div className="flex gap-6 border-b border-[color:var(--color-border)]">
                    {[
                      { id: 'summary', label: 'Resumen' },
                      { id: 'zones', label: 'Zonas' },
                      { id: 'evolution', label: 'Evolutivo' },
                      { id: 'metrics', label: 'Métricas' },
                    ].map((tab) => {
                      const active = activeTab === tab.id;
                      return (
                        <button
                          key={tab.id}
                          type="button"
                          onClick={() => setActiveTab(tab.id as SessionModalTab)}
                          className={cn(
                            'h-auto rounded-none bg-transparent px-0 pb-3 text-sm font-semibold transition-colors focus:outline-none',
                            active
                              ? 'border-b-2 border-[color:var(--color-primary)] text-[color:var(--color-text-strong)]'
                              : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text-strong)]',
                          )}
                        >
                          {tab.label}
                        </button>
                      );
                    })}
                  </div>

                  {/* Tab 1: Resumen */}
                  {activeTab === 'summary' && (
                    <div className="flex flex-col gap-6">
                      <div className="flex flex-col gap-3">
                        <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                          Descripción
                        </h3>
                        <Card padding="md" radius="lg" className="border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                          <Text className="text-sm font-medium leading-relaxed text-[color:var(--color-text-strong)]">
                            {session.description || 'Sin descripción detallada para esta sesión.'}
                          </Text>
                        </Card>
                      </div>

                      <div className="flex flex-col gap-3">
                        <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                          Tiempo en zonas
                        </h3>
                        <Card padding="lg" radius="lg" className="flex flex-col gap-3 border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                          {session.zones.map((zone) => (
                            <div key={zone.zone} className="flex items-center gap-3">
                              <span className="w-6 text-sm font-bold text-[color:var(--color-text-muted)]">
                                {zone.label}
                              </span>
                              <div className="h-2.5 flex-1 rounded-full bg-[color:var(--color-surface-muted)] overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-300"
                                  style={{
                                    width: `${zone.percentage}%`,
                                    backgroundColor: zone.colorToken,
                                  }}
                                />
                              </div>
                              <span className="w-12 text-right text-sm font-bold text-[color:var(--color-text-strong)]">
                                {zone.minutes}m
                              </span>
                            </div>
                          ))}
                        </Card>
                      </div>
                    </div>
                  )}

                  {/* Tab 2: Zonas */}
                  {activeTab === 'zones' && (
                    <div className="flex flex-col gap-4">
                      <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                        Desglose Detallado de Intensidad
                      </h3>
                      <Card padding="lg" radius="lg" className="flex flex-col gap-4 border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                        {session.zones.map((z) => (
                          <div key={z.zone} className="flex items-center justify-between border-b last:border-b-0 border-[color:var(--color-border-soft)] pb-3 last:pb-0">
                            <div className="flex items-center gap-3">
                              <span
                                className="size-3 rounded-full"
                                style={{ backgroundColor: z.colorToken }}
                              />
                              <div className="flex flex-col">
                                <span className="text-xs font-bold text-[color:var(--color-text-strong)]">{z.label}</span>
                                <span className="text-3xs font-semibold text-[color:var(--color-text-muted)]">
                                  {z.zone === 'Z1' ? 'Recuperación / Suave' : z.zone === 'Z2' ? 'Resistencia aeróbica' : z.zone === 'Z3' ? 'Tempo / Umbral' : z.zone === 'Z4' ? 'Capacidad anaeróbica' : 'Potencia Máxima'}
                                </span>
                              </div>
                            </div>
                            <div className="flex items-center gap-4">
                              <span className="text-xs font-semibold text-[color:var(--color-text-muted)]">{z.percentage}% del total</span>
                              <span className="text-sm font-extrabold text-[color:var(--color-text-strong)] w-12 text-right">{z.minutes}m</span>
                            </div>
                          </div>
                        ))}
                      </Card>
                    </div>
                  )}

                  {/* Tab 3: Evolutivo */}
                  {activeTab === 'evolution' && (
                    <div className="flex flex-col gap-4">
                      <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                        Evolutivo de Carga y Esfuerzo
                      </h3>
                      <Card padding="lg" radius="lg" className="flex flex-col gap-4 border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                        <div className="flex items-center justify-between">
                          <Text tone="muted" className="text-xs font-semibold">Tendencia de las últimas 4 semanas</Text>
                          <span className="text-xs font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded-full">+12% Progreso</span>
                        </div>
                        <div className="h-32 flex items-end justify-between gap-3 pt-4 px-2">
                          {[
                            { label: 'Sem 1', val: 40, active: false },
                            { label: 'Sem 2', val: 65, active: false },
                            { label: 'Sem 3', val: 80, active: false },
                            { label: 'Esta sem', val: 95, active: true },
                          ].map((item) => (
                            <div key={item.label} className="flex flex-col items-center gap-2 flex-1">
                              <div
                                className={cn(
                                  'w-full rounded-t-md transition-all',
                                  item.active ? 'bg-[color:var(--color-primary)]' : 'bg-[color:var(--color-surface-muted)]',
                                )}
                                style={{ height: `${item.val}%` }}
                              />
                              <span className="text-3xs font-bold text-[color:var(--color-text-muted)]">{item.label}</span>
                            </div>
                          ))}
                        </div>
                      </Card>
                    </div>
                  )}

                  {/* Tab 4: Métricas */}
                  {activeTab === 'metrics' && (
                    <div className="flex flex-col gap-4">
                      <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                        Métricas Registradas
                      </h3>
                      <div className="grid grid-cols-2 gap-3">
                        <Card padding="md" radius="lg" className="border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                          <Text tone="muted" className="text-3xs font-bold uppercase tracking-wider">Potencia Media</Text>
                          <Text className="text-lg font-black text-[color:var(--color-text-strong)] mt-1">{session.metrics.avgPowerWatts || 0} W</Text>
                        </Card>
                        <Card padding="md" radius="lg" className="border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                          <Text tone="muted" className="text-3xs font-bold uppercase tracking-wider">Frecuencia Cardíaca</Text>
                          <Text className="text-lg font-black text-[color:var(--color-text-strong)] mt-1">{session.metrics.avgHrBpm || 0} ppm</Text>
                        </Card>
                        <Card padding="md" radius="lg" className="border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                          <Text tone="muted" className="text-3xs font-bold uppercase tracking-wider">Calorías</Text>
                          <Text className="text-lg font-black text-[color:var(--color-text-strong)] mt-1">{session.metrics.caloriesKcal || 0} kcal</Text>
                        </Card>
                        <Card padding="md" radius="lg" className="border-[color:var(--color-border)] bg-[color:var(--color-surface)]">
                          <Text tone="muted" className="text-3xs font-bold uppercase tracking-wider">Duración Total</Text>
                          <Text className="text-lg font-black text-[color:var(--color-text-strong)] mt-1">{session.durationFormatted}</Text>
                        </Card>
                      </div>
                    </div>
                  )}
                </div>

                {/* Columna Derecha: Tarjetas Lateral (Duración e Intensidad) */}
                <div className="flex flex-col gap-4">
                  <Card padding="lg" radius="lg" className="border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-2xs">
                    <div className="flex flex-col gap-5">
                      {/* Bloque 1: Duración */}
                      <div className="flex flex-col gap-1">
                        <span className="text-2xs font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]">
                          Duración
                        </span>
                        <span className="font-[family-name:var(--font-display)] text-2xl font-black text-[color:var(--color-text-strong)]">
                          {session.durationFormatted}
                        </span>
                      </div>

                      <div className="h-px w-full bg-[color:var(--color-border-soft)]" />

                      {/* Bloque 2: Intensidad */}
                      <div className="flex flex-col gap-1.5">
                        <span className="text-2xs font-bold uppercase tracking-wider text-[color:var(--color-text-muted)]">
                          Intensidad
                        </span>
                        <div className="flex items-center gap-2.5 mt-1">
                          <div className="flex gap-1">
                            {[1, 2, 3, 4, 5].map((lvl) => {
                              const active = lvl <= session.intensityLevel;
                              return (
                                <div
                                  key={lvl}
                                  className="h-1.5 w-4 rounded-full transition-colors"
                                  style={{
                                    backgroundColor: active
                                      ? session.sport
                                        ? `var(--color-sport-${session.sport})`
                                        : 'var(--color-primary)'
                                      : 'var(--color-border)',
                                  }}
                                />
                              );
                            })}
                          </div>
                          <span className="text-xs font-bold text-[color:var(--color-text-strong)]">
                            {session.intensityLabel}
                          </span>
                        </div>
                      </div>
                    </div>
                  </Card>
                </div>
              </div>
            )}
          </div>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

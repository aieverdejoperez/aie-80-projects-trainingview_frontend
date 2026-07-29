'use client';

import { ActivityIcon } from '@/components/ui/sport-icon';
import { cn } from '@/lib/utils/cn';
import { NEUTRAL_SPORT_COLOR } from '@/shared/sports-catalog';
import { Button } from '@/shared/ui';
import * as Dialog from '@radix-ui/react-dialog';
import { Calendar, CheckCircle2, Dumbbell, X } from 'lucide-react';
import type { CalendarSportGlyph } from './calendar-view-props';

interface SessionDetailModalProps {
  open: boolean;
  onClose: () => void;
  sessionId: string | null;
}

export function SessionDetailModal({ open, onClose, sessionId }: SessionDetailModalProps) {
  // Mock data to match Figma (since GET /sessions/{id} is not yet implemented)
  const session = {
    title: 'Fuerza · core',
    category: 'Fuerza',
    sport: 'strength' as CalendarSportGlyph,
    time: '18:00',
    duration: '1h 30m',
    intensity: 'Moderado',
    zones: [
      { name: 'Z1', value: 10, max: 90, color: 'oklch(0.85 0.05 180)' }, // Gris/Suave
      { name: 'Z2', value: 50, max: 90, color: 'oklch(0.7 0.1 200)' }, // Azul
      { name: 'Z3', value: 30, max: 90, color: 'oklch(0.65 0.15 150)' }, // Verde
      { name: 'Z4', value: 0, max: 90, color: 'oklch(0.65 0.2 60)' }, // Amarillo/Naranja
      { name: 'Z5', value: 0, max: 90, color: 'oklch(0.55 0.2 25)' }, // Rojo
    ],
    description:
      'Circuito de core: 4 vueltas de 45s trabajo x 15s descanso. Planchas, russian twists, dead bugs.',
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-1/2 z-50 flex max-h-[90vh] w-[min(700px,calc(100vw-32px))] -translate-x-1/2 -translate-y-1/2 flex-col overflow-hidden rounded-2xl bg-[color:var(--color-surface)] shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-SessionDetailModal"
        >
          {/* Header */}
          <div className="flex items-center justify-between border-b border-[color:var(--color-border)] px-6 py-4">
            <div className="flex items-center gap-3">
              {/* Sin sesión real no hay deporte que consultar en el catálogo, así que
                  tampoco hay color: NEUTRO. Antes esto tiraba de
                  un token de deporte escrito a mano en theme.css (la paleta duplicada,
                  ya retirada; su variante `-soft` ni siquiera existía). */}
              <div
                className="flex h-10 w-10 items-center justify-center rounded-lg"
                style={{
                  background: `color-mix(in oklch, ${NEUTRAL_SPORT_COLOR} 12%, transparent)`,
                  color: NEUTRAL_SPORT_COLOR,
                }}
              >
                <ActivityIcon
                  icon={Dumbbell}
                  customSportIcon="strength"
                  size={20}
                  strokeWidth={2.5}
                />
              </div>
              <div className="flex flex-col">
                <Dialog.Title className="font-[family-name:var(--font-display)] text-lg font-bold leading-tight text-[color:var(--color-text-strong)]">
                  {session.title}
                </Dialog.Title>
                <div className="flex items-center gap-2 text-sm text-[color:var(--color-text-muted)]">
                  <span
                    className="font-semibold uppercase tracking-wider text-2xs"
                    style={{ color: NEUTRAL_SPORT_COLOR }}
                  >
                    {session.category}
                  </span>
                  <span>·</span>
                  <span className="flex items-center gap-1">
                    <Calendar size={14} />
                    Hoy, {session.time}
                  </span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Button
                eventId="planning.calendar.session_detail.complete"
                variant="ghost"
                className="flex h-8 items-center gap-1.5 rounded-md border border-[color:var(--color-border)] px-3 text-sm font-medium text-[color:var(--color-text-strong)] transition hover:bg-[color:var(--color-surface-muted)]"
              >
                <CheckCircle2 size={16} className="text-[color:var(--color-text-muted)]" />
                Completar
              </Button>
              <Button
                eventId="planning.calendar.session_detail.close"
                variant="ghost"
                onClick={onClose}
                className="flex h-8 w-8 items-center justify-center rounded-md p-0 text-[color:var(--color-text-muted)] transition hover:bg-[color:var(--color-surface-muted)]"
              >
                <X size={18} />
              </Button>
            </div>
          </div>

          {/* Body */}
          <div className="flex flex-1 overflow-auto bg-[color:var(--color-surface-muted)]/30 p-6">
            <div className="grid w-full grid-cols-[2fr_1fr] gap-6">
              {/* Left Column */}
              <div className="flex flex-col gap-6">
                {/* Tabs */}
                <div className="flex gap-6 border-b border-[color:var(--color-border)]">
                  {['Resumen', 'Zonas', 'Evolutivo', 'Métricas'].map((tab, i) => (
                    <Button
                      key={tab}
                      eventId="planning.calendar.session_detail.change_tab"
                      variant="ghost"
                      className={cn(
                        'h-auto rounded-none bg-transparent px-0 pb-3 text-sm font-medium transition-colors hover:bg-transparent',
                        i === 0
                          ? 'border-b-2 border-[color:var(--color-primary)] text-[color:var(--color-text-strong)]'
                          : 'text-[color:var(--color-text-muted)] hover:text-[color:var(--color-text)]',
                      )}
                    >
                      {tab}
                    </Button>
                  ))}
                </div>

                <div className="flex flex-col gap-4">
                  <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    Descripción
                  </h3>
                  <div className="rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-4 text-sm text-[color:var(--color-text)]">
                    {session.description}
                  </div>
                </div>

                <div className="flex flex-col gap-4">
                  <h3 className="text-sm font-bold text-[color:var(--color-text-strong)]">
                    Tiempo en zonas
                  </h3>
                  <div className="flex flex-col gap-3 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5">
                    {session.zones.map((zone) => (
                      <div key={zone.name} className="flex items-center gap-3">
                        <span className="w-6 text-sm font-medium text-[color:var(--color-text-muted)]">
                          {zone.name}
                        </span>
                        <div className="h-2 flex-1 rounded-full bg-[color:var(--color-surface-muted)] overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all"
                            style={{
                              width: `${(zone.value / zone.max) * 100}%`,
                              backgroundColor: zone.color,
                            }}
                          />
                        </div>
                        <span className="w-12 text-right text-sm font-medium text-[color:var(--color-text-strong)]">
                          {zone.value}m
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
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
                        {session.duration}
                      </span>
                    </div>

                    <div className="h-px w-full bg-[color:var(--color-border-soft)]" />

                    <div className="flex flex-col gap-1">
                      <span className="text-xs font-medium text-[color:var(--color-text-muted)] uppercase tracking-wider">
                        Intensidad
                      </span>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex gap-1">
                          {[1, 2, 3, 4, 5].map((i) => (
                            <div
                              key={i}
                              className={cn(
                                'h-1.5 w-4 rounded-full',
                                i > 3 && 'bg-[color:var(--color-border)]',
                              )}
                              style={i <= 3 ? { backgroundColor: NEUTRAL_SPORT_COLOR } : undefined}
                            />
                          ))}
                        </div>
                        <span className="text-sm font-medium text-[color:var(--color-text-strong)]">
                          {session.intensity}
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

'use client';

// R011 Calendar — modal de creación rápida (Radix Dialog: focus-trap + Escape automáticos).
// Cuando exista backend, replace por mutation Zod-tipada.

import { Button } from '@/components/ui/button';
import { useCalendarStore } from '@/lib/data/calendar-store';
import type { ActivityType, CalendarSession, IntensityZone } from '@/lib/data/calendar-types';
import { ALL_ACTIVITY_TYPES, getActivityMeta, isoDate } from '@/lib/data/calendar-utils';
import { cn } from '@/lib/utils/cn';
import * as Dialog from '@radix-ui/react-dialog';
import { X } from 'lucide-react';
import { useEffect, useState } from 'react';

interface NewSessionModalProps {
  open: boolean;
  initialDate?: string;
  onClose: () => void;
}

const ZONES: IntensityZone[] = ['Z1', 'Z2', 'Z3', 'Z4', 'Z5'];

export function NewSessionModal({ open, initialDate, onClose }: NewSessionModalProps) {
  const addSession = useCalendarStore((s) => s.addSession);
  const athleteId = useCalendarStore((s) => s.athleteId);

  const [type, setType] = useState<ActivityType>('running');
  const [title, setTitle] = useState('');
  const [date, setDate] = useState(initialDate ?? isoDate(new Date()));
  const [duration, setDuration] = useState<number | ''>(60);
  const [distance, setDistance] = useState<number | ''>('');
  const [zone, setZone] = useState<IntensityZone | null>(null);
  const [description, setDescription] = useState('');

  useEffect(() => {
    if (open) {
      setType('running');
      setTitle('');
      setDate(initialDate ?? isoDate(new Date()));
      setDuration(60);
      setDistance('');
      setZone(null);
      setDescription('');
    }
  }, [open, initialDate]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    const sess: CalendarSession = {
      id: `sess_${Date.now().toString(36)}`,
      date,
      type,
      title: title.trim(),
      description: description.trim() || undefined,
      metrics: {
        durationMin: typeof duration === 'number' && duration > 0 ? duration : undefined,
        distanceKm: typeof distance === 'number' && distance > 0 ? distance : undefined,
        intensityZone: zone ?? undefined,
      },
      status: 'planned',
      source: 'manual',
      athleteId,
    };
    addSession(sess);
    onClose();
  };

  return (
    <Dialog.Root open={open} onOpenChange={(o) => !o && onClose()}>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-50 bg-[color:var(--color-text-strong)]/30 backdrop-blur-[2px] data-[state=open]:animate-in data-[state=open]:fade-in-0" />
        <Dialog.Content
          className="fixed left-1/2 top-[10%] z-50 w-[min(520px,calc(100vw-32px))] -translate-x-1/2 rounded-xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-[var(--shadow-lg)] outline-none data-[state=open]:animate-in data-[state=open]:zoom-in-95"
          data-component-id="CMP-R011.C001-CAL-NewSessionModal"
        >
          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            <header className="flex items-start justify-between gap-3">
              <div>
                <Dialog.Title className="font-[family-name:var(--font-display)] text-[20px] font-bold leading-tight tracking-[-0.01em] text-[color:var(--color-text-strong)]">
                  Nueva sesión
                </Dialog.Title>
                <Dialog.Description className="mt-0.5 text-[12.5px] text-[color:var(--color-text-muted)]">
                  Crea una sesión manual. Para generación SIKU usa el botón “Nueva sesión IA”.
                </Dialog.Description>
              </div>
              <Dialog.Close asChild>
                <button
                  type="button"
                  aria-label="Cerrar"
                  className="flex h-8 w-8 items-center justify-center rounded-md text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)] hover:text-[color:var(--color-text)] focus-visible:outline-2 focus-visible:outline-[color:var(--color-primary)]"
                >
                  <X size={16} strokeWidth={2} />
                </button>
              </Dialog.Close>
            </header>

            <div>
              <Label>Tipo de actividad</Label>
              <div className="grid grid-cols-4 gap-1.5">
                {ALL_ACTIVITY_TYPES.map((t) => {
                  const m = getActivityMeta(t);
                  const Icon = m.icon;
                  const active = type === t;
                  return (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setType(t)}
                      className={cn(
                        'flex flex-col items-center gap-1 rounded-md border px-2 py-2 text-[10.5px] font-medium transition outline-none',
                        active
                          ? 'border-transparent text-[color:var(--color-text-strong)]'
                          : 'border-[color:var(--color-border-soft)] text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
                        'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                      )}
                      style={active ? { background: m.surface, color: m.color } : undefined}
                      aria-pressed={active}
                    >
                      <Icon size={14} strokeWidth={2} />
                      {m.short}
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <Label>Nombre de la sesión</Label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ej. Rodaje Z2 + 4×30''"
                required
                className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13.5px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Fecha</Label>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                />
              </div>
              <div>
                <Label>Duración (min)</Label>
                <input
                  type="number"
                  min={0}
                  value={duration}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === '') return setDuration('');
                    const n = Math.max(0, Number(v));
                    setDuration(Number.isFinite(n) ? n : '');
                  }}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                />
              </div>
              <div>
                <Label>Distancia (km)</Label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  value={distance}
                  onChange={(e) => {
                    const v = e.target.value;
                    if (v === '') return setDistance('');
                    const n = Math.max(0, Number(v));
                    setDistance(Number.isFinite(n) ? n : '');
                  }}
                  className="h-10 w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)]"
                />
              </div>
              <div>
                <Label>Zona</Label>
                <div className="flex h-10 items-center gap-1 rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-1.5">
                  {ZONES.map((z) => (
                    <button
                      key={z}
                      type="button"
                      onClick={() => setZone(zone === z ? null : z)}
                      className={cn(
                        'flex-1 rounded-[5px] px-1 py-1 font-mono text-[11px] font-semibold transition outline-none',
                        zone === z
                          ? 'bg-[color:var(--color-primary-soft)] text-[color:var(--color-primary)]'
                          : 'text-[color:var(--color-text-muted)] hover:bg-[color:var(--color-surface-muted)]',
                        'focus-visible:ring-2 focus-visible:ring-[color:var(--color-primary)]',
                      )}
                      aria-pressed={zone === z}
                    >
                      {z}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div>
              <Label>Notas (opcional)</Label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Descripción, intervalos, condiciones…"
                className="w-full rounded-md border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-3 py-2 text-[13px] text-[color:var(--color-text)] outline-none transition focus:border-[color:var(--color-primary)] focus:ring-2 focus:ring-[color:var(--color-primary-soft)] resize-none"
              />
            </div>

            <footer className="mt-2 flex items-center justify-end gap-2">
              <Dialog.Close asChild>
                <Button type="button" variant="ghost" size="sm">
                  Cancelar
                </Button>
              </Dialog.Close>
              <Button type="submit" size="sm">
                Crear sesión
              </Button>
            </footer>
          </form>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Label({ children }: { children: React.ReactNode }) {
  return (
    <span className="mb-1.5 block font-mono text-[10.5px] font-semibold uppercase tracking-[0.1em] text-[color:var(--color-text-faint)]">
      {children}
    </span>
  );
}

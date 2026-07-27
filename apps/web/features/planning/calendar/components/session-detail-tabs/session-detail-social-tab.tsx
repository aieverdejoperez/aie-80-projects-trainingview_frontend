'use client';

import { cn } from '@/lib/utils/cn';
import { Button } from '@/shared/ui';
import { Camera, Share2, ThumbsUp, UserPlus } from 'lucide-react';

export function SessionDetailSocialTab() {
  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailSocialTab">
      <div className="flex flex-col gap-2 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
        <div className="h-3 w-full rounded-full overflow-hidden flex shadow-2xs">
          <div style={{ width: '12%', backgroundColor: 'var(--color-zone-1)' }} className="h-full" />
          <div style={{ width: '34%', backgroundColor: 'var(--color-zone-2)' }} className="h-full" />
          <div style={{ width: '28%', backgroundColor: 'var(--color-zone-3)' }} className="h-full" />
          <div style={{ width: '19%', backgroundColor: 'var(--color-zone-4)' }} className="h-full" />
          <div style={{ width: '7%', backgroundColor: 'var(--color-zone-5)' }} className="h-full" />
        </div>
        <div className="flex items-center justify-between text-xs font-semibold text-[color:var(--color-text-muted)] pt-1">
          <div className="flex items-center gap-4 flex-wrap">
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-1)]" /> Z1 Recuperación <b>12%</b> 19:14</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-2)]" /> Z2 Fondo <b>34%</b> 54:26</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-3)]" /> Z3 Tempo <b>28%</b> 44:52</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-4)]" /> Z4 Umbral <b>19%</b> 30:25</span>
            <span className="flex items-center gap-1.5"><span className="size-2 rounded-full bg-[color:var(--color-zone-5)]" /> Z5 VO2 máx <b>7%</b> 11:16</span>
          </div>
          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="text-3xs font-extrabold text-[color:var(--color-text-strong)] hover:underline p-0 h-auto">
            Ver análisis completo
          </Button>
        </div>
      </div>

      <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        <div className="grid grid-cols-1 md:grid-cols-[180px_1fr_auto] gap-6 items-center">
          <div className="relative h-28 w-full rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)]">
            <svg className="h-full w-full" viewBox="0 0 180 110" fill="none">
              <path d="M 30 70 C 50 30, 130 20, 150 60 C 160 80, 80 90, 30 70 Z" stroke="var(--color-sport-cycling)" strokeWidth="4" fill="none" />
            </svg>
            <span className="absolute bottom-2 left-2 rounded-md bg-[color:var(--color-surface)] px-2 py-0.5 text-3xs font-extrabold text-[color:var(--color-text-strong)] border border-[color:var(--color-border)]">
              3,6 vueltas
            </span>
          </div>

          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2 flex-wrap">
              <h4 className="text-sm font-extrabold text-[color:var(--color-text-strong)]">Laura Pons completó este circuito</h4>
              <span className="text-xs text-[color:var(--color-text-muted)]">61,2 km · 2:28:40 · 486 m+ · ayer 9:15 · <b>1 PR</b></span>
            </div>

            <div className="flex items-center gap-2 text-xs font-semibold text-[color:var(--color-text-muted)]">
              <div className="flex -space-x-1.5">
                <span className="flex size-5 items-center justify-center rounded-full bg-slate-800 text-white text-3xs font-black">S</span>
                <span className="flex size-5 items-center justify-center rounded-full bg-indigo-600 text-white text-3xs font-black">L</span>
                <span className="flex size-5 items-center justify-center rounded-full bg-purple-600 text-white text-3xs font-black">M</span>
                <span className="flex size-5 items-center justify-center rounded-full bg-emerald-600 text-white text-3xs font-black">A</span>
              </div>
              <span>12 me gusta · dale ánimos por su primer PR aquí</span>
            </div>

            <div className="flex flex-col gap-1.5 pt-1 text-xs font-medium text-[color:var(--color-text-strong)]">
              <div className="flex items-center justify-between">
                <span><b>Sergi</b> ¡Bestial ese PR en el repecho! 💪</span>
                <span className="text-3xs text-[color:var(--color-text-faint)]">hace 2 h</span>
              </div>
              <div className="flex items-center justify-between">
                <span><b>Martí</b> La semana que viene te llevo yo la rueda 😃</span>
                <span className="text-3xs text-[color:var(--color-text-faint)]">hace 1 h</span>
              </div>
            </div>
          </div>

          <div className="flex flex-col gap-2">
            <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-extrabold px-5 border-0">
              <ThumbsUp size={14} className="mr-1.5" /> Me gusta
            </Button>
            <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)] px-5">
              <Share2 size={14} className="mr-1.5" /> Compartir
            </Button>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
        <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
          <span>FOTOS DE LA SALIDA · 12</span>
          <span>Las fotos se comparten con quien tenga acceso a la actividad</span>
        </div>
        <div className="grid grid-cols-4 gap-4">
          <div className="h-24 rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)]" />
          <div className="h-24 rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)]" />
          <div className="relative h-24 rounded-2xl bg-[color:var(--color-surface-muted)] overflow-hidden border border-[color:var(--color-border-soft)] flex items-center justify-center">
            <span className="text-xs font-black text-[color:var(--color-text-strong)]">+9</span>
          </div>
          <div className="h-24 rounded-2xl border-2 border-dashed border-[color:var(--color-border)] flex flex-col items-center justify-center gap-1 text-xs font-bold text-[color:var(--color-text-muted)] cursor-pointer hover:bg-[color:var(--color-surface-muted)] transition">
            <Camera size={18} />
            <span>Añadir foto</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
            <span>VUELTA MÁS RÁPIDA · CIRCUITO PALMA-BINISSALEM</span>
            <span className="text-[color:var(--color-text-muted)]">17,0 km por vuelta · 138 m+ por vuelta · 4 pasadas hoy</span>
          </div>

          <div className="flex flex-col gap-2">
            {[
              { pos: 1, name: 'Martí Verdejo', sub: 'Vuelta 3 · esta actividad', time: '38:05', badge: 'PR', active: true },
              { pos: 2, name: 'Sergi Costa', sub: 'hace 3 días', time: '38:40', badge: '+0:35' },
              { pos: 3, name: 'Laura Pons', sub: 'hace 1 semana', time: '39:12', badge: '+1:07' },
              { pos: 4, name: 'Marc Ferrer', sub: 'hace 2 semanas', time: '40:01', badge: '+1:56' },
            ].map((row) => (
              <div key={row.pos} className={cn('flex items-center justify-between rounded-xl p-3 text-xs font-bold', row.active ? 'bg-[color:var(--color-surface-muted)] text-[color:var(--color-text-strong)]' : 'text-[color:var(--color-text-strong)]')}>
                <div className="flex items-center gap-3">
                  <span className="w-4 text-center font-extrabold text-[color:var(--color-text-faint)]">{row.pos}</span>
                  <span className="flex size-7 items-center justify-center rounded-full bg-slate-800 text-white text-3xs font-black">{row.name.charAt(0)}</span>
                  <div className="flex flex-col">
                    <span>{row.name}</span>
                    <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">{row.sub}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-extrabold">{row.time}</span>
                  <span className="text-3xs font-bold text-[color:var(--color-text-faint)]">{row.badge}</span>
                </div>
              </div>
            ))}
          </div>

          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="text-3xs font-extrabold text-[color:var(--color-text-strong)] p-0 hover:underline h-auto self-center">
            Ver clasificación completa · 128 ciclistas &gt;
          </Button>
        </div>

        <div className="flex flex-col gap-4">
          <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
            <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">COMPAÑEROS DE RUTA</span>
            <p className="text-xs font-semibold text-[color:var(--color-text-muted)]">Comparte el circuito o invita a tu grupo a rodarlo contigo la próxima vez.</p>
            <div className="flex items-center gap-2 text-xs font-bold text-[color:var(--color-text-strong)]">
              <div className="flex -space-x-1.5">
                <span className="flex size-6 items-center justify-center rounded-full bg-slate-800 text-white text-3xs font-black">S</span>
                <span className="flex size-6 items-center justify-center rounded-full bg-indigo-600 text-white text-3xs font-black">L</span>
                <span className="flex size-6 items-center justify-center rounded-full bg-purple-600 text-white text-3xs font-black">M</span>
                <span className="flex size-6 items-center justify-center rounded-full bg-slate-200 text-slate-700 text-3xs font-black">+5</span>
              </div>
              <span>8 compañeros han completado esta ruta</span>
            </div>
            <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] font-extrabold border-0">
              <UserPlus size={14} className="mr-1.5" /> Invitar a la ruta
            </Button>
            <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)]">
              Copiar enlace de la ruta
            </Button>
          </div>

          <div className="flex flex-col gap-2 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
            <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">PRÓXIMA SALIDA GRUPAL</span>
            <div className="flex items-center justify-between text-xs font-bold text-[color:var(--color-text-strong)] pt-1">
              <div className="flex flex-col">
                <span>Sábado · 8:00 · Palma centro</span>
                <span className="text-3xs text-[color:var(--color-text-faint)]">3 confirmados · mismo circuito</span>
              </div>
              <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] text-[color:var(--color-text-strong)]">
                Unirme
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

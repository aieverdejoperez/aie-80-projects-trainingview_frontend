'use client';

import { Sparkles } from 'lucide-react';

export function SessionDetailGraficaTab() {
  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailGraficaTab">
      <div className="flex flex-col gap-4 rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
        <div className="flex items-center justify-between">
          <h4 className="text-sm font-bold text-[color:var(--color-text-strong)]">STREAMS DE ACTIVIDAD</h4>
          <div className="flex items-center gap-2">
            <span className="rounded-full bg-sky-100 text-sky-800 px-3 py-1 text-xs font-bold">● Velocidad</span>
            <span className="rounded-full bg-rose-100 text-rose-800 px-3 py-1 text-xs font-bold">● FC</span>
            <span className="rounded-full bg-amber-100 text-amber-800 px-3 py-1 text-xs font-bold">● Potencia</span>
            <span className="rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-bold">Cadencia</span>
            <span className="rounded-full bg-slate-100 text-slate-600 px-3 py-1 text-xs font-bold">Altitud</span>
          </div>
        </div>

        <div className="h-48 w-full flex items-end justify-between gap-1 pt-6 px-2 bg-[color:var(--color-surface-muted)] rounded-xl">
          {[40, 55, 60, 80, 75, 90, 85, 65, 70, 95, 88, 92, 78, 60, 50].map((h, idx) => (
            <div key={idx} className="flex-1 bg-[color:var(--color-primary)] rounded-t-xs" style={{ height: `${h}%` }} />
          ))}
        </div>

        <div className="rounded-2xl bg-[color:var(--color-accent)]/20 p-4 border border-[color:var(--color-accent)] text-xs font-bold text-[color:var(--color-text-strong)] flex items-center gap-2">
          <Sparkles size={16} />
          <span>SIKU: en la V4 tu potencia cae un 12 % con FC estable — fatiga muscular, no cardiovascular. Prueba +5 rpm de cadencia en las subidas de la próxima salida.</span>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4">
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">VEL. MÁXIMA</span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)]">39,3 km/h</span>
          <span className="text-3xs text-[color:var(--color-text-faint)]">en km 13,4 - bajada</span>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">FC MÁXIMA</span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)]">166 ppm</span>
          <span className="text-3xs text-[color:var(--color-text-faint)]">en km 43,1 - 3ª subida</span>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">POTENCIA MÁXIMA</span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)]">842 W</span>
          <span className="text-3xs text-[color:var(--color-text-faint)]">pico de 1 s - ver curva</span>
        </div>
        <div className="rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 flex flex-col gap-1">
          <span className="text-3xs font-extrabold text-[color:var(--color-text-faint)] uppercase">CADENCIA MEDIA</span>
          <span className="text-2xl font-black text-[color:var(--color-text-strong)]">89 rpm</span>
          <span className="text-3xs text-[color:var(--color-text-faint)]">estable toda la salida</span>
        </div>
      </div>
    </div>
  );
}

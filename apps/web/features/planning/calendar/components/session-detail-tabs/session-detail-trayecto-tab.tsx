'use client';

import { Button } from '@/shared/ui';

interface SessionDetailTrayectoTabProps {
  sportColor: string;
}

export function SessionDetailTrayectoTab({ sportColor }: SessionDetailTrayectoTabProps) {
  return (
    <div className="flex flex-col gap-6" data-component-id="CMP-SessionDetailTrayectoTab">
      {/* Interactive Map */}
      <div className="relative h-[300px] w-full overflow-hidden rounded-3xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] shadow-xs">
        <div className="absolute top-4 left-4 z-10 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-md">
          <span>67,97 km · 4 vueltas · 552 m+ · circuito Palma-Binissalem</span>
        </div>
        <div className="absolute top-14 left-4 z-10 flex items-center gap-2 rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-1.5 text-xs font-semibold text-[color:var(--color-text-muted)] shadow-xs">
          <span>Viento 14 km/h NE · 16,1 °C</span>
        </div>
        <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2">
          <Button eventId="planning.calendar.session_detail.complete" variant="primary" size="sm" className="rounded-full bg-[color:var(--color-accent)] text-[color:var(--color-text-strong)] px-4 py-2 text-xs font-extrabold border-0 shadow-sm">
            Usar como ruta
          </Button>
          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-xs">
            Rutas similares
          </Button>
          <Button eventId="planning.calendar.session_detail.complete" variant="ghost" size="sm" className="rounded-full border border-[color:var(--color-border)] bg-[color:var(--color-surface)] px-4 py-2 text-xs font-bold text-[color:var(--color-text-strong)] shadow-xs">
            GPX
          </Button>
        </div>
        <svg className="h-full w-full" viewBox="0 0 900 300" fill="none" preserveAspectRatio="none">
          <path d="M 200 200 L 400 120 L 650 100 L 500 220 Z" stroke={sportColor} strokeWidth="6" strokeLinecap="round" />
        </svg>
      </div>

      {/* Elevation Profile — 1:1 Identical to Resumen Chart */}
      <div className="flex flex-col gap-3 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-5 shadow-xs">
        <div className="flex items-center justify-between text-3xs font-extrabold tracking-wider text-[color:var(--color-text-faint)] uppercase">
          <span>PERFIL DE ELEVACIÓN</span>
          <span>DESNIVEL 552 m · ALT. MÁX 128 m</span>
        </div>

        <div className="relative h-28 w-full pt-2">
          <svg className="h-full w-full" viewBox="0 0 800 90" fill="none" preserveAspectRatio="none">
            <line x1="0" y1="10" x2="800" y2="10" stroke="var(--color-border-soft)" strokeWidth="1" />
            <line x1="0" y1="45" x2="800" y2="45" stroke="var(--color-border-soft)" strokeWidth="1" />
            <line x1="0" y1="75" x2="800" y2="75" stroke="var(--color-border-soft)" strokeWidth="1" />

            <text x="10" y="14" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">150 m</text>
            <text x="10" y="49" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">75 m</text>
            <text x="10" y="79" fill="var(--color-text-faint)" fontSize="8" fontWeight="bold">0 m</text>

            <path
              d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75 L 760 75 L 30 75 Z"
              fill="var(--color-surface-muted)"
            />
            <path
              d="M 30 75 Q 60 70 80 50 T 130 35 T 180 20 T 220 55 T 270 45 T 320 18 T 370 50 T 420 58 T 470 20 T 520 50 T 570 70 T 630 18 T 670 45 T 720 70 T 760 75"
              stroke="var(--color-text-muted)"
              strokeWidth="1.5"
            />

            <line x1="477" y1="20" x2="477" y2="75" stroke="var(--color-border)" strokeWidth="1" strokeDasharray="2 2" />
            <circle cx="477" cy="20" r="3" style={{ fill: sportColor }} stroke="var(--color-surface)" strokeWidth="1.5" />
          </svg>

          <div className="absolute top-1 left-[58%] -translate-x-1/2 bg-[color:var(--color-surface)] px-2 py-0.5 rounded-full border border-[color:var(--color-border)] shadow-2xs text-3xs font-extrabold text-[color:var(--color-text-strong)]">
            km 40,5 · 95 m
          </div>

          <div className="flex justify-between px-6 pt-1 text-3xs font-bold text-[color:var(--color-text-faint)]">
            <span>0</span>
            <span>10</span>
            <span>20</span>
            <span>30</span>
            <span>40</span>
            <span>50</span>
            <span>60 km</span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_360px] gap-6 items-start">
        <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <div className="flex items-center justify-between text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">
            <span>RUTAS ALTERNATIVAS</span>
            <div className="flex items-center gap-2">
              <span className="rounded-full bg-[color:var(--color-accent)] px-2.5 py-0.5 text-3xs font-black text-[color:var(--color-text-strong)]">SIKU</span>
              <span>Comunidad · 34</span>
              <span>Manual</span>
            </div>
          </div>

          <div className="flex flex-col gap-3">
            {[
              { title: 'Palma - Sóller por la costa', dist: '68 km · 610 m+ · ~2:45', badge: 'similar 92%' },
              { title: 'Es Pla, llana y rápida', dist: '61 km · 240 m+ · ~2:10', badge: 'más llana · -312 m' },
              { title: 'Vuelta a la Serra de Tramuntana', dist: '82 km · 1.450 m+ · ~3:30', badge: 'reto · +898 m' },
            ].map((item, idx) => (
              <div key={idx} className="flex items-center justify-between rounded-xl bg-[color:var(--color-surface-muted)]/50 p-4 text-xs font-bold text-[color:var(--color-text-strong)]">
                <div className="flex flex-col">
                  <span>{item.title}</span>
                  <span className="text-3xs font-semibold text-[color:var(--color-text-faint)]">{item.dist}</span>
                </div>
                <span className="rounded-full bg-[color:var(--color-surface)] border border-[color:var(--color-border)] px-3 py-1 text-3xs font-extrabold">{item.badge}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4 rounded-2xl border border-[color:var(--color-border)] bg-[color:var(--color-surface)] p-6 shadow-xs">
          <span className="text-3xs font-extrabold tracking-widest text-[color:var(--color-text-faint)] uppercase">TUS SEGMENTOS · 2 LOGROS</span>
          <div className="flex flex-col gap-3 text-xs font-bold text-[color:var(--color-text-strong)]">
            <div className="flex items-center justify-between">
              <span>🏆 Subida a Binissalem (6,6 km · 2,1%)</span>
              <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-3xs font-black">PR 14:22</span>
            </div>
            <div className="flex items-center justify-between">
              <span>⚡ Sprint Badia de Palma (0,8 km · 402 W)</span>
              <span className="rounded bg-amber-100 text-amber-800 px-1.5 py-0.5 text-3xs font-black">PR 1:18</span>
            </div>
            <div className="flex items-center justify-between">
              <span>🥈 Repecho de Santa Eugènia (1,8 km · 5,2%)</span>
              <span className="rounded bg-slate-100 text-slate-700 px-1.5 py-0.5 text-3xs font-black">2º 4:05</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
